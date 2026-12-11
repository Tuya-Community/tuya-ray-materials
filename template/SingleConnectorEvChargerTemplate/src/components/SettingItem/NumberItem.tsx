import Strings from '@/i18n';
import { useActions, useDevice, useProps, utils } from '@ray-js/panel-sdk';
import { showToast, View, Text } from '@ray-js/ray';
import { DialogInstance } from '@ray-js/smart-ui';
import React, { FC, useCallback } from 'react';
import styles from './index.module.less';
import FlatListItem, { FlatListItemProps } from '../FlatListItem';

interface Props extends FlatListItemProps {
  code: string;
  disabled?: boolean;
  placeholder?: string;
  readonly?: boolean;
  tips?: string;
  min?: number;
  max?: number;
}

const NumberItem: FC<Props> = ({
  code,
  disabled,
  placeholder,
  tips,
  min: propMin,
  max: propMax,
  ...props
}) => {
  const actions = useActions();
  const value = useProps(d => d[code]);
  const {
    property: { max: dpMax, min: dpMin, scale, step, unit },
    mode,
  } = useDevice(d => d.dpSchema[code]);

  const max = propMax !== undefined ? propMax : dpMax;
  const min = propMin !== undefined ? propMin : dpMin;

  const handleEdit = useCallback(() => {
    if (disabled || mode === 'ro') {
      return;
    }
    DialogInstance.input({
      title: Strings.getDpLang(code),
      message: tips,
      className: tips ? styles.dialogInputTips : '',
      // 由于组件暂时不支持副标题，所以暂时注释
      // message: Strings.formatValue(
      //   'range_desc',
      //   utils.scaleNumber(scale, min),
      //   utils.scaleNumber(scale, max)
      // ),
      placeholder: placeholder || Strings.getLang('common_placehloder'),
      value: (utils.scaleNumber(scale, value) || '').toString(),
      type: 'digit',
      confirmButtonText: Strings.getLang('dsc_confirm'),
      cancelButtonText: Strings.getLang('cancel'),
      beforeClose: (action, value) => {
        if (action === 'confirm') {
          if (/^\d+(.\d+)?$/.test(value)) {
            const num = Math.round(+value * 10 ** scale);
            if (min <= num && num <= max) {
              actions[code].set(Math.floor(num / step) * step);
              return true;
            }
          }
          showToast({
            icon: 'error',
            title: Strings.formatValue(
              'range_num_error',
              utils.scaleNumber(scale, min),
              utils.scaleNumber(scale, max)
            ),
          });
          return false;
        }
        return true;
      },
    }).catch(() => {
      // 取消会产生reject,这里捕获下异常，不做其他处理
    });
  }, [code, value, scale, min, max, disabled, tips]);

  return (
    <FlatListItem
      {...props}
      arrow={!disabled && mode !== 'ro'}
      title={Strings.getDpLang(code)}
      Action={
        <View className={disabled ? styles.numValue : undefined}>
          {utils.scaleNumber(scale, value)}
          {!!unit && <Text className={styles.numUnit}>{unit}</Text>}
        </View>
      }
      onClick={handleEdit}
    />
  );
};

export default NumberItem;
