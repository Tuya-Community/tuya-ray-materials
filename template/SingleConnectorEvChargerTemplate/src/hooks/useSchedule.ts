import { DpCodes, EvseStateCharingValue, ScheduleNamePropertyKey } from '@/config';
import Strings from '@/i18n';
import { useAdmin } from '@/hooks/useAdmin';
import {
  fetchScheduleName,
  selectProtocolVersion,
  selectScheduleNames,
  updateProtocolVersion,
  updateScheduleNames,
} from '@/redux/modules/scheduleSlice';
import { formatTime } from '@/utils';
import { useActions, useDevice, useProps } from '@ray-js/panel-sdk';
import { device, showToast } from '@ray-js/ray';
import { useCallback, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  type CardItem,
  PROTOCOL_V1,
  detectVersion,
  parseSchedule,
  formatSchedule,
} from './scheduleProtocol';

export type { CardItem };

export const ScheduleEmptyValue = parseInt('ff', 16);
export const ScheduleCurrentAutoValue = parseInt('00', 16);

const code = DpCodes.smart_schedule;
const EmptyValue = 'ff';

function formatList(list: CardItem[]) {
  const schedules: {
    id: number;
    date: (0 | 1)[];
    period: Omit<CardItem, 'id' | 'date'>[];
    scheduleEnabled?: boolean;
  }[] = [];

  list.forEach(({ id, date, scheduleEnabled, ...item }) => {
    let target = schedules.find(i => i.id === id);
    if (!target) {
      target = { id, date, period: [], scheduleEnabled };
      schedules.push(target);
    }

    target.period.push({
      ...item,
    });
  });

  return schedules;
}

export const useScheduleList = () => {
  const dispatch = useDispatch();
  const schema = useDevice(d => d.dpSchema[code]);
  const dpValue = useProps(d => d?.[code]);
  /**
   * 协议版本是否可信。
   *
   * 下面的空值分支会**硬编码**回落到 PROTOCOL_V1 —— 也就是「设备还没写过任何
   * 定时」时，V2/V3 固件同样被判成 V1。任何按协议版本做的能力门控
   * （见 utils/crossDay.ts 的 isCrossDayAllowed）都必须能区分
   * 「确定是 V1 固件」与「版本不可知」，否则会在「建第一条定时」这条主路径上误判。
   */
  const received = !!schema && typeof dpValue === 'string' && dpValue.length > 0;
  const versionKnown = received && dpValue !== EmptyValue;
  const { version, list } = (() => {
    if (!versionKnown) {
      return { version: PROTOCOL_V1, list: [] as CardItem[] };
    }
    return parseSchedule(dpValue);
  })();

  useEffect(() => {
    dispatch(updateProtocolVersion(version));
  }, [version]);

  return {
    version,
    versionKnown,
    received,
    list,
    formatedList: formatList(list),
    ids: list.map(item => `${item.id}_${item.date.join('')}`).join(','),
  };
};

export const useScheduleName = () => {
  const dispatch = useDispatch();
  const devId = useDevice(d => d.devInfo.devId);
  const dpValue = useProps(d => d?.[code]);
  const names = useSelector(selectScheduleNames());

  useEffect(() => {
    if (dpValue) {
      dispatch(fetchScheduleName(devId));
    }
  }, [dpValue]);

  return {
    names,
  };
};

export const useScheduleSend = () => {
  const canManage = useAdmin();
  const dispatch = useDispatch();
  const devId = useDevice(d => d.devInfo.devId);
  const schema = useDevice(d => d.dpSchema[code]);
  const actions = useActions();
  const names = useSelector(selectScheduleNames());
  const dpValue = useProps(d => d?.[code]);
  const protocolVersion = useSelector(selectProtocolVersion());
  const evse_state = useProps(d => d?.[DpCodes.evse_state]);
  const evseState = useRef(evse_state);

  useEffect(() => {
    evseState.current = evse_state;
  }, [evse_state]);

  const sendDp = useCallback(
    async (data: CardItem[], newName?: string, newNameId?: number) => {
      if (!canManage || !schema || typeof dpValue !== 'string' || !dpValue.length) {
        showToast({ icon: 'none', title: Strings.getLang('templateScheduleUnavailable') });
        throw new Error('scheduleUnavailable');
      }
      if (evseState.current === EvseStateCharingValue) {
        showToast({ icon: 'none', title: Strings.getLang('charingSetDisabled') });
        throw new Error('charingSetDisabled');
      }

      if (newName && newName.length > 50) {
        showToast({
          icon: 'none',
          title: Strings.getLang('scheduleNameTooLong'),
        });
        // return;
        throw new Error('scheduleNameTooLong');
      }

      const idMap: Record<number, number> = {};
      const newNames: Record<number, string> = {};
      let newId = 1;

      const newData = data.map(item => {
        const newItem = {
          ...item,
        };
        const sourceId = newItem.id;
        if (idMap[sourceId]) {
          newItem.id = idMap[sourceId];
        } else {
          idMap[sourceId] = newId;
          newItem.id = newId;
          newNames[newId] = newNameId === sourceId ? newName ?? '' : names[sourceId];
          newId++;
        }

        return newItem;
      });

      const sorted = newData.sort((a, b) =>
        a.id === b.id
          ? formatTime(a.startHour, a.startMinute) < formatTime(b.startHour, b.startMinute)
            ? -1
            : 1
          : a.id - b.id
      );

      const targetVersion =
        dpValue && dpValue !== EmptyValue ? detectVersion(dpValue) : protocolVersion;
      const targetValue = formatSchedule(sorted, targetVersion);

      // 完整报文先过设备容量校验，避免名称已保存而设备计划无法写入。
      const maxlen = schema?.property?.maxlen;
      if (maxlen != null && targetValue.length / 2 > maxlen) {
        showToast({ icon: 'none', title: Strings.getLang('scheduleCapacityExceeded') });
        throw new Error('scheduleCapacityExceeded');
      }

      await changeName(newNames);

      const onlyName = targetValue === dpValue;

      await new Promise((resolve, reject) => {
        actions[code].set(targetValue, {
          success: resolve,
          fail: reject,
        });
      });

      if (onlyName) {
        dispatch(updateScheduleNames(newNames));
      }
    },
    [canManage, dpValue, names, protocolVersion, schema, actions, dispatch, devId]
  );

  const changeName = useCallback(names => {
    return new Promise((resolve, reject) => {
      device.setDeviceProperty({
        deviceId: devId,
        code: ScheduleNamePropertyKey,
        value: JSON.stringify({
          ...names,
        }),
        success(res) {
          resolve(res);
        },
        fail() {
          reject();
        },
      });
    });
  }, [devId]);

  return {
    sendDp,
  };
};
