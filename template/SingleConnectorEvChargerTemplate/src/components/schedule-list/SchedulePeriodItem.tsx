import React from 'react';
import { Image, Text, View } from '@ray-js/ray';
import { Icon, SwipeCell, Switch } from '@ray-js/smart-ui';
import clsx from 'clsx';
import { ScheduleCurrentAutoValue, ScheduleEmptyValue } from '@/hooks/useSchedule';
import Strings from '@/i18n';
import { SmartScheduleCurrentUnit, SmartSchedulePowerUnit } from '@/config';
import { current, power } from '@/res/icons';
import { minuteCountToString } from '@/utils';
import { needsNextDayLabel } from '@/utils/crossDay';
import type { SchedulePeriod, ScheduleViewStrategy } from './types';

import styles from './index.module.less';

interface SchedulePeriodItemProps {
  item: SchedulePeriod;
  is24Hour: boolean;
  canManage: boolean;
  isEditing: boolean;
  disabled?: boolean;
  viewStrategy: ScheduleViewStrategy;
  onOpenDetail: (item: SchedulePeriod) => void;
  onDelete: (item: SchedulePeriod) => void;
  onToggle: (item: SchedulePeriod, checked: boolean) => void;
}

export const SchedulePeriodItem = ({
  item,
  is24Hour,
  canManage,
  isEditing,
  disabled,
  viewStrategy,
  onOpenDetail,
  onDelete,
  onToggle,
}: SchedulePeriodItemProps) => {
  const { startHour, startMinute, endHour, endMinute, maxCurrent, maxPower } = item;

  return (
    <SwipeCell
      rightWidth={48}
      slot={{
        right: <View className={styles.deleteIcon} onClick={() => onDelete(item)} />,
      }}
      disabled={!canManage || disabled}
    >
      <View className={clsx(styles.period, viewStrategy.period, disabled && styles.periodDisabled)}>
        <View
          className={clsx(styles.periodContent, viewStrategy.periodContent)}
          onClick={disabled ? undefined : () => onOpenDetail(item)}
        >
          <View className={styles.times}>
            <View className={styles.timeInfo}>
              <View className={styles.timeInfoValue}>
                {minuteCountToString(startHour, startMinute, is24Hour)}
              </View>
            </View>
            <View className={styles.separator} />
            <View className={styles.timeInfo}>
              <View className={styles.timeInfoValue}>
                {minuteCountToString(endHour, endMinute, is24Hour)}
              </View>
              {/*
                跨天时段（endTime < startTime）的「次日」角标 —— 相对**起始日**的判定。
                endTime = 00:00 语义是「起始日 24:00 结束」，不打角标，
                所以用 needsNextDayLabel 而不是 isCrossDayRange。
                以上标形式绝对定位在结束时间右上（样式见 .nextDayTag），零行内占位。
              */}
              {needsNextDayLabel(item) && (
                <Text className={styles.nextDayTag}>{Strings.getLang('nextDay')}</Text>
              )}
            </View>
          </View>
          {maxCurrent !== ScheduleEmptyValue && (
            <View className={styles.tag}>
              <Icon
                name={current}
                className={styles.icon}
                customStyle={{
                  // @ts-ignore
                  '--icon-color': '#41D9C5',
                }}
              />
              <Text className={styles.label}>{Strings.getLang('scheduleMaxCurrent')}:</Text>
              {maxCurrent === ScheduleCurrentAutoValue ? (
                <Text className={styles.value}>{Strings.getLang('auto')}</Text>
              ) : (
                <>
                  <Text className={styles.value}>{maxCurrent}</Text>
                  <Text className={styles.unit}>{SmartScheduleCurrentUnit}</Text>
                </>
              )}
            </View>
          )}
          {maxPower !== ScheduleEmptyValue && (
            <View className={styles.tag}>
              <Icon
                name={power}
                className={styles.icon}
                customStyle={{
                  // @ts-ignore
                  '--icon-color': '#A1D941',
                }}
              />
              <Text className={styles.label}>{Strings.getLang('scheduleMaxPower')}:</Text>
              <Text className={styles.value}>{maxPower}</Text>
              <Text className={styles.unit}>{SmartSchedulePowerUnit}</Text>
            </View>
          )}
        </View>
        {viewStrategy.showPeriodSwitch && (
          <Switch
            checked={item.periodEnabled ?? true}
            disabled={!canManage || isEditing || disabled}
            onChange={e => onToggle(item, e.detail)}
          />
        )}
      </View>
    </SwipeCell>
  );
};
