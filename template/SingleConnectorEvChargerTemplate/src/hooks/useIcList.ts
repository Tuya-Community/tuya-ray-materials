import { DpCodes } from '@/config';
import { useActions, useDevice, useProps } from '@ray-js/panel-sdk';
import dpUtils, { DpMap } from '@ray-js/tuya-dp-transform';
import { useCallback } from 'react';

export interface CardItem {
  id: number;
  content: string;
  able: boolean;
}

// A card record has a one-byte index, seven-byte card number, and one-byte binding flag.
const CARD_RECORD_BYTES = 9;
const CARD_NUMBER_BYTES = 7;
const HEX_DIGITS_PER_BYTE = 2;
const CARD_RECORD_HEX_LENGTH = CARD_RECORD_BYTES * HEX_DIGITS_PER_BYTE;

/**
 * 协议配置
 */
const dpConfig: DpMap = [
  {
    name: 'list',
    loop: true,
    type: 'child',
    bytes: CARD_RECORD_BYTES,
    childMap: [
      // 序号
      { name: 'id', type: 'number' },
      // 卡号
      { name: 'content', type: 'string', bytes: CARD_NUMBER_BYTES },
      // 是否绑定
      { name: 'able', type: 'boolean' },
    ],
  },
];

const code = DpCodes.update_all_card;
const EmptyValue = 'ff';

export function isValidCardListPayload(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.toLowerCase() === EmptyValue) return true;
  return value.length >= CARD_RECORD_HEX_LENGTH &&
    value.length % CARD_RECORD_HEX_LENGTH === 0 &&
    /^[0-9a-f]+$/i.test(value);
}

function parseCardList(value: unknown): CardItem[] {
  if (!isValidCardListPayload(value)) throw new Error('Invalid IC card list payload');
  if (value.toLowerCase() === EmptyValue) return [];
  return dpUtils.parse(value, dpConfig).list || [];
}

export const useIcList = () => {
  const actions = useActions();
  const schema = useDevice(d => d.dpSchema[code]);
  const dpValue = useProps(d => d[code]);

  const sendDp = useCallback((data: CardItem[]) => {
    return new Promise((resolve, reject) => {
      actions[code].set(dpUtils.format({ list: data }, dpConfig) || EmptyValue, {
        success: resolve,
        fail: reject,
      });
    });
  }, []);

  return {
    list: schema && isValidCardListPayload(dpValue) ? parseCardList(dpValue) : [],
    sendDp,
    parse: parseCardList,
  };
};
