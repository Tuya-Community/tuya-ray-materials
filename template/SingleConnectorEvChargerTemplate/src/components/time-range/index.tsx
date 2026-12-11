import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Picker } from '@ray-js/smart-ui';
import Strings from '@/i18n';
import { selectSystemInfoByKey } from '@/redux/modules/systemInfoSlice';
import { needsNextDayLabel } from '@/utils/crossDay';
import { Text, View } from '@ray-js/ray';
import clsx from 'clsx';
import styles from './index.module.less';

const hourList = new Array(24).fill(1).map((x, i) => `${i >= 10 ? i : `0${i}`}`);
const minList = new Array(60).fill(1).map((x, i) => `${i >= 10 ? i : `0${i}`}`);

const TimeRange = ({ initTime, onChange }) => {
  const is24Hour = useSelector(selectSystemInfoByKey('is24Hour'));
  const [data, setData] = useState(
    initTime || {
      startHour: 0,
      startMinute: 0,
      endHour: 2,
      endMinute: 0,
    }
  );

  const columns = useMemo(() => {
    const hourIndex = hourList.findIndex(x => +x === data.startHour);
    const minIndex = minList.findIndex(x => +x === data.startMinute);
    const hourIndex1 = hourList.findIndex(x => +x === data.endHour);
    const minIndex1 = minList.findIndex(x => +x === data.endMinute);
    return [
      ...(is24Hour
        ? []
        : [
            {
              values: [Strings.getLang('common_am'), Strings.getLang('common_pm')],
              activeIndex: hourIndex >= 12 ? 1 : 0,
              fontStyle: { fontSize: '0.75em' },
            },
          ]),
      {
        values: is24Hour ? hourList : [12, ...hourList.slice(1, 12)],
        activeIndex: hourIndex >= 0 ? (is24Hour || hourIndex < 12 ? hourIndex : hourIndex - 12) : 0,
      },
      {
        values: minList,
        activeIndex: minIndex >= 0 ? minIndex : 0,
      },
      {
        values: ['-'],
        activeIndex: 0,
        disabled: true,
        fontStyle: { opacity: 0.5 },
      },
      {
        values: is24Hour ? hourList : [12, ...hourList.slice(1, 12)],
        activeIndex:
          hourIndex1 >= 0 ? (is24Hour || hourIndex1 < 12 ? hourIndex1 : hourIndex1 - 12) : 0,
      },
      {
        values: minList,
        activeIndex: minIndex1 >= 0 ? minIndex1 : 0,
      },
      ...(is24Hour
        ? []
        : [
            {
              values: [Strings.getLang('common_am'), Strings.getLang('common_pm')],
              activeIndex: hourIndex1 >= 12 ? 1 : 0,
              fontStyle: { fontSize: '0.75em' },
            },
          ]),
    ];
  }, [is24Hour, data]);

  const handleChangeColumns = useCallback(
    event => {
      const { value } = event.detail;
      const [value1, value2, value3, value4, value5, value6, value7] = value;

      let startHour;
      let startMinute;
      let endHour;
      let endMinute;

      if (!is24Hour) {
        startHour =
          +(value1 === Strings.getLang('common_am') ? 0 : 1) * 12 + (+value2 === 12 ? 0 : +value2);
        startMinute = value3;

        endHour =
          +(value7 === Strings.getLang('common_am') ? 0 : 1) * 12 + (+value5 === 12 ? 0 : +value5);
        endMinute = value6;
      } else {
        startHour = value1;
        startMinute = value2;
        endHour = value4;
        endMinute = value5;
      }

      setData({
        startHour: +startHour,
        startMinute: +startMinute,
        endHour: +endHour,
        endMinute: +endMinute,
      });
    },
    [is24Hour]
  );

  useEffect(() => {
    onChange(data);
  }, [data]);

  return (
    <>
      <View className={styles.title}>
        <View>{Strings.getLang('startTime')}</View>
        <View>
          {Strings.getLang('endTime')}
          {/*
            跨天即时反馈：用户滚到「结束早于开始」的组合时，标题上直接标「次日」，
            避免存下去之后才在列表里发现 07:00 其实是第二天。
            纯数据驱动 —— 由本组件自己的 data 现算，不接门控 prop
            （门控只作用于保存前校验，见 utils/crossDay.ts）。
          */}
          {needsNextDayLabel(data) && (
            <Text className={styles.nextDayHint}>{Strings.getLang('nextDay')}</Text>
          )}
        </View>
      </View>
      <View className={clsx(styles.picker, is24Hour && styles.small)}>
        <Picker columns={columns} onChange={handleChangeColumns} />
      </View>
    </>
  );
};

export default TimeRange;
