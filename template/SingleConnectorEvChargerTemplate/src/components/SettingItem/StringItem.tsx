import Strings from '@/i18n';
import { useActions, useDevice, useProps } from '@ray-js/panel-sdk';
import { DialogInstance } from '@ray-js/smart-ui';
import React, { FC, useCallback } from 'react';
import FlatListItem, { FlatListItemProps } from '../FlatListItem';

interface Props extends FlatListItemProps {
  code: string;
  disabled?: boolean;
  maxLen?: number;
  placeholder?: string;
  readonly?: boolean;
}

const StringItem: FC<Props> = ({ code, disabled, maxLen, placeholder, ...props }) => {
  const actions = useActions();
  const { mode, property } = useDevice(d => d.dpSchema[code]);
  const value = useProps(d => d[code]);
  const handleEdit = useCallback(() => {
    if (disabled || mode === 'ro') {
      return;
    }
    DialogInstance.input({
      title: Strings.getDpLang(code),
      value: (value || '').toString(),
      maxlength: maxLen ?? property?.maxlen ?? 255,
      placeholder: placeholder || Strings.getLang('common_placehloder'),
      confirmButtonText: Strings.getLang('dsc_confirm'),
      cancelButtonText: Strings.getLang('cancel'),
      beforeClose: async (action, value) => {
        if (action === 'confirm') {
          actions[code].set(value);
        }
        return true;
      },
    }).catch(() => {
      // 取消会产生reject,这里捕获下异常，不做其他处理
    });
  }, [code, value, disabled]);

  return (
    <FlatListItem
      {...props}
      arrow={!disabled && mode !== 'ro'}
      title={Strings.getDpLang(code)}
      value={value}
      onClick={handleEdit}
    />
  );
};

export default StringItem;
