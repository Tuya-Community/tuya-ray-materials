import React, { useEffect, useState } from 'react';
import { View } from '@ray-js/ray';
import { Icon, Switch } from '@ray-js/smart-ui';
import clsx from 'clsx';
import { Cancel as CancelIcon } from '@tuya-miniapp/icons';
import { TriangleUp as TriangleUpIcon } from '@tuya-miniapp/icons';
import { TriangleDown as TriangleDownIcon } from '@tuya-miniapp/icons';
import { More as MoreIcon } from '@tuya-miniapp/icons';
import { edit } from '@/res/icons';
import Strings from '@/i18n';
import { useTimezone } from '@/hooks/useTimezone';
import {
  computeTimeUntilNextOnceFiring,
  isOnceSchedule,
} from '@/utils/scheduleDateInference';
import { loopsToWeekStrings } from './utils';
import { ScheduleActionMenu } from './ScheduleActionMenu';
import { SchedulePeriodItem } from './SchedulePeriodItem';
import type { ScheduleGroup, SchedulePeriod, ScheduleViewStrategy } from './types';

import styles from './index.module.less';

// 「仅一次」倒计时分钟级刷新间隔。
// 提醒只到「小时」精度，60s 一刷既够用又不会对 redux 渲染造成压力。
const ONCE_REMINDER_TICK_MS = 60 * 1000;

interface ScheduleCardProps {
  schedule: ScheduleGroup;
  name?: string;
  is24Hour: boolean;
  isCollapse: boolean;
  isEditing: boolean;
  canManage: boolean;
  menuVisible: boolean;
  viewStrategy: ScheduleViewStrategy;
  onToggleCollapse: () => void;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onOpenScheduleDetail: () => void;
  onOpenPeriodDetail: (item: SchedulePeriod) => void;
  onAddPeriod: () => void;
  onDeleteSchedule: () => void;
  onDeletePeriod: (item: SchedulePeriod) => void;
  onToggleSchedule: (checked: boolean) => void;
  onTogglePeriod: (item: SchedulePeriod, checked: boolean) => void;
}

export const ScheduleCard = ({
  schedule,
  name,
  is24Hour,
  isCollapse,
  isEditing,
  canManage,
  menuVisible,
  viewStrategy,
  onToggleCollapse,
  onToggleMenu,
  onCloseMenu,
  onOpenScheduleDetail,
  onOpenPeriodDetail,
  onAddPeriod,
  onDeleteSchedule,
  onDeletePeriod,
  onToggleSchedule,
  onTogglePeriod,
}: ScheduleCardProps) => {
  const { period, scheduleEnabled } = schedule;
  const showPeriods = !isEditing && (viewStrategy.alwaysExpanded || !isCollapse);
  // V2 视图下，定时计划被关闭时，禁用所有子时间段操作并以 opacity 呈现禁用态
  const periodsDisabled = viewStrategy.showHeaderSwitch && scheduleEnabled === false;

  // 「仅一次」倒计时提醒：只在 isOnceSchedule + schedule 已启用 + 至少 1 个 period 已启用 时显示。
  // 时区策略：与冲突校验保持一致，使用设备本地时区的 dayjs，避免手机时区差异导致跨日推断错误。
  const isOnce = isOnceSchedule(schedule.date);
  const scheduleActive = scheduleEnabled !== false;
  const { timezoneDayjs } = useTimezone();
  // 计时器只触发重渲染，剩余时间按设备时区重新计算。
  const [, setNowTick] = useState(0);
  useEffect(() => {
    if (!isOnce || !scheduleActive) {
      return undefined;
    }
    const timer = setInterval(() => {
      setNowTick(t => t + 1);
    }, ONCE_REMINDER_TICK_MS);
    return () => clearInterval(timer);
  }, [isOnce, scheduleActive]);

  const timeUntilNextFiring =
    isOnce && scheduleActive ? computeTimeUntilNextOnceFiring(period, timezoneDayjs()) : null;
  const showOnceReminder = timeUntilNextFiring != null;

  const handleMenuEdit = () => {
    onCloseMenu();
    onOpenScheduleDetail();
  };

  const handleMenuDelete = () => {
    onCloseMenu();
    onDeleteSchedule();
  };

  return (
    <View
      className={clsx(
        styles.scheduleItem,
        viewStrategy.scheduleItem,
        isEditing && styles.scheduleItemEditing
      )}
    >
      <View className={styles.deleteIcon} onClick={onDeleteSchedule} />
      <View className={clsx(styles.scheduleHeader, viewStrategy.scheduleHeader)}>
        <View
          className={clsx(styles.scheduleInfo, viewStrategy.scheduleInfo)}
          onClick={onOpenScheduleDetail}
        >
          <View className={styles.scheduleTitle}>
            {!!name && (
              <>
                <View className={styles.scheduleName}>{name}</View>
                {viewStrategy.showInlineEdit && <Icon name={edit} className={styles.editButton} />}
              </>
            )}
          </View>
          <View className={styles.scheduleWeekInfo}>{loopsToWeekStrings(schedule.date)}</View>
        </View>
        {viewStrategy.showCollapse && (
          <View className={styles.triangle} onClick={onToggleCollapse}>
            <Icon name={isEditing || isCollapse ? TriangleDownIcon : TriangleUpIcon} />
          </View>
        )}
        {viewStrategy.showHeaderSwitch && (
          <View className={styles.scheduleActions}>
            {viewStrategy.showActionMenu && (
              <View className={styles.moreButton} onClick={canManage ? onToggleMenu : undefined}>
                <Icon name={MoreIcon} />
              </View>
            )}
            <Switch
              checked={scheduleEnabled ?? true}
              disabled={!canManage || isEditing}
              onChange={e => onToggleSchedule(e.detail)}
            />
          </View>
        )}
      </View>
      <ScheduleActionMenu
        visible={menuVisible}
        onClose={onCloseMenu}
        onEdit={handleMenuEdit}
        onDelete={handleMenuDelete}
      />

      {showOnceReminder && (
        <View className={clsx(styles.onceReminder, viewStrategy.onceReminder)}>
          {Strings.formatValue(
            'schedule_onceReminder',
            timeUntilNextFiring.hours,
            timeUntilNextFiring.minutes
          )}
        </View>
      )}

      {showPeriods && (
        <>
          <View className={clsx(styles.periodTop, viewStrategy.periodTop)} />
          {period.map(item => (
            <SchedulePeriodItem
              key={item.periodId || `${item.startHour}_${item.startMinute}`}
              item={item}
              is24Hour={is24Hour}
              canManage={canManage}
              isEditing={isEditing}
              disabled={periodsDisabled}
              viewStrategy={viewStrategy}
              onOpenDetail={onOpenPeriodDetail}
              onDelete={onDeletePeriod}
              onToggle={onTogglePeriod}
            />
          ))}
          {canManage && (
            <View
              className={clsx(
                styles.periodAdd,
                viewStrategy.periodAdd,
                periodsDisabled && styles.periodAddDisabled
              )}
              onClick={periodsDisabled ? undefined : onAddPeriod}
            >
              <Icon name={CancelIcon} />
              {Strings.getLang('periodAddBtn')}
            </View>
          )}
        </>
      )}
    </View>
  );
};
