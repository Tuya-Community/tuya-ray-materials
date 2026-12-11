import Strings from '@/i18n';
import { useActions, useDevice, useProps } from '@ray-js/panel-sdk';
import React, { FC, useCallback } from 'react';
import { ActionSheetInstance } from '../action-sheet';
import FlatListItem, { FlatListItemProps } from '../FlatListItem';

interface Props extends FlatListItemProps {
  code: string;
  disabled?: boolean;
  readonly?: boolean;
}

const EnumItem: FC<Props> = ({ code, readonly, disabled, ...props }) => {
  const actions = useActions();
  const {
    mode,
    property: { range },
  } = useDevice(d => d.dpSchema[code]);
  const value = useProps(d => d[code]);
  const handleEdit = useCallback(() => {
    if (readonly || disabled || mode === 'ro') {
      return;
    }
    ActionSheetInstance.show({
      title: Strings.getDpLang(code),
      actions: range.map(item => ({
        key: item,
        name: Strings.getDpLang(code, item),
        value: item,
        checked: value === item,
      })),
      onSelect: event => {
        actions[code].set(event.detail.value);
      },
    });
  }, [code, value, disabled, readonly]);

  return (
    <FlatListItem
      {...props}
      arrow={!readonly && !disabled && mode !== 'ro'}
      title={Strings.getDpLang(code)}
      value={value == null ? '' : Strings.getDpLang(code, value)}
      onClick={handleEdit}
    />
  );
};

export default EnumItem;
