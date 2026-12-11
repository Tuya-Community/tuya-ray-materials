import React, { useCallback, useEffect, useState } from 'react';
import { router, Text, View } from '@ray-js/ray';
import { debounce } from 'lodash-es';
import { DialogInstance } from '@ray-js/smart-ui';
import clsx from 'clsx';
import { useDispatch, useSelector } from 'react-redux';
import Strings from '@/i18n';
import { useScheduleList, useScheduleName, useScheduleSend } from '@/hooks/useSchedule';
import { DebounceHandleWaitMs, MaxPeriodLength, MaxScheduleLength } from '@/config';
import { useAdmin } from '@/hooks/useAdmin';
import { useDevice } from '@ray-js/panel-sdk';
import { selectSystemInfoByKey } from '@/redux/modules/systemInfoSlice';
import { updateItemInfo } from '@/redux/modules/scheduleSlice';
import { EmptySchedule } from './EmptySchedule';
import { FloatingAddButton } from './FloatingAddButton';
import { ScheduleCard } from './ScheduleCard';
import { getScheduleViewStrategy } from './viewStrategies';
import { getScheduleKey, isSamePeriod } from './utils';
import type { SchedulePeriod } from './types';

import styles from './index.module.less';

interface ScheduleListProps {
  readonly?: boolean;
}

export { loopsToWeekStrings } from './utils';

export const ScheduleList = ({ readonly }: ScheduleListProps) => {
  const isAdmin = useAdmin();
  const isOnline = useDevice(device => device.devInfo?.isOnline);
  const { ids, list, formatedList: timerList, version, received } = useScheduleList();
  const { names: scheduleNames } = useScheduleName();
  const { sendDp } = useScheduleSend();
  const is24Hour = useSelector(selectSystemInfoByKey('is24Hour'));
  const dispatch = useDispatch();
  const viewStrategy = getScheduleViewStrategy(version);
  const canManage = isAdmin && !readonly && received;
  const unavailableReason = !isOnline
    ? Strings.getLang('scheduleDeviceOffline')
    : !isAdmin
    ? Strings.getLang('scheduleAdminRequired')
    : readonly
    ? Strings.getLang('scheduleChargingReadonly')
    : !received
    ? Strings.getLang('scheduleWaitingForDevice')
    : '';

  const [collapse, setCollapse] = useState<Record<string, boolean>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [activeMenuKey, setActiveMenuKey] = useState('');

  const syncEditContext = useCallback(
    (payload: Record<string, unknown> = {}) => {
      dispatch(
        updateItemInfo({
          ...payload,
          list,
          scheduleNames,
        })
      );
    },
    [dispatch, list, scheduleNames]
  );

  const handlePeriodAdd = useCallback(
    (id: number, date: (0 | 1)[], length: number) => {
      if (length >= MaxPeriodLength) {
        DialogInstance.confirm({
          title: Strings.getLang('warning'),
          message: Strings.getLang('add_period_warning_max'),
          cancelButtonText: Strings.getLang('cancel'),
          confirmButtonText: Strings.getLang('dsc_confirm'),
        });
        return;
      }

      syncEditContext({
        id,
        date,
        name: scheduleNames[id],
      });
      router.push('/period-add');
    },
    [scheduleNames, syncEditContext]
  );

  const toScheduleDetailPage = useCallback(
    (id: number, date: (0 | 1)[]) => {
      if (!canManage || isEditing) {
        return;
      }

      syncEditContext({
        id,
        date,
        name: scheduleNames[id],
      });
      router.push('/schedule-add');
    },
    [canManage, isEditing, scheduleNames, syncEditContext]
  );

  const toPeriodDetailPage = useCallback(
    (id: number, date: (0 | 1)[], item: SchedulePeriod) => {
      if (!canManage || isEditing) {
        return;
      }

      syncEditContext({
        ...item,
        id,
        date,
        name: scheduleNames[id],
      });
      router.push('/period-add');
    },
    [canManage, isEditing, scheduleNames, syncEditContext]
  );

  const handleCancelEdit = useCallback(() => {
    setIsEditing(false);
  }, []);

  const handleEdit = useCallback(() => {
    setIsEditing(true);
  }, []);

  const deleteSchedule = useCallback(
    debounce((id: number) => {
      DialogInstance.confirm({
        title: Strings.getLang('deleteScheduleConfirmDesc'),
        cancelButtonText: Strings.getLang('cancel'),
        confirmButtonText: Strings.getLang('dsc_confirm'),
        confirmButtonColor: '#F04C4C',
      })
        .then(() => {
          sendDp(list.filter(item => item.id !== id));
        })
        .catch(() => undefined);
    }, DebounceHandleWaitMs),
    [list, sendDp]
  );

  const deletePeriod = useCallback(
    debounce((id: number, period: SchedulePeriod) => {
      sendDp(list.filter(item => !isSamePeriod(item, id, period)));
    }, DebounceHandleWaitMs),
    [list, sendDp]
  );

  const handleScheduleSwitch = useCallback(
    (id: number, checked: boolean) => {
      if (!canManage || isEditing) {
        return;
      }

      setActiveMenuKey('');
      sendDp(list.map(item => (item.id === id ? { ...item, scheduleEnabled: checked } : item)));
    },
    [canManage, isEditing, list, sendDp]
  );

  const handlePeriodSwitch = useCallback(
    (id: number, period: SchedulePeriod, checked: boolean) => {
      if (!canManage || isEditing) {
        return;
      }

      sendDp(
        list.map(item =>
          isSamePeriod(item, id, period) ? { ...item, periodEnabled: checked } : item
        )
      );
    },
    [canManage, isEditing, list, sendDp]
  );

  const toScheduleAdd = useCallback(() => {
    if (timerList.length >= MaxScheduleLength) {
      DialogInstance.confirm({
        title: Strings.getLang('warning'),
        message: Strings.getLang('add_schedule_warning_max'),
        cancelButtonText: Strings.getLang('cancel'),
        confirmButtonText: Strings.getLang('dsc_confirm'),
      });
      return;
    }

    syncEditContext();
    router.push('/schedule-add');
  }, [syncEditContext, timerList.length]);

  const renderScheduleList = () => {
    return (
      <View className={clsx(styles.scheduleList, viewStrategy.scheduleList)}>
        {timerList.map(schedule => {
          const { id, date, period } = schedule;
          const collapseKey = getScheduleKey(id, date);
          const isCollapse = collapse[collapseKey];

          return (
            <ScheduleCard
              key={collapseKey}
              schedule={schedule}
              name={scheduleNames[id]}
              is24Hour={is24Hour}
              isCollapse={isCollapse}
              isEditing={isEditing}
              canManage={canManage}
              menuVisible={activeMenuKey === collapseKey}
              viewStrategy={viewStrategy}
              onToggleCollapse={() => {
                if (isEditing) {
                  return;
                }
                setCollapse(current => ({
                  ...current,
                  [collapseKey]: !isCollapse,
                }));
              }}
              onToggleMenu={() => {
                if (!canManage || isEditing) {
                  return;
                }
                setActiveMenuKey(current => (current === collapseKey ? '' : collapseKey));
              }}
              onCloseMenu={() => setActiveMenuKey('')}
              onOpenScheduleDetail={() => toScheduleDetailPage(id, date)}
              onOpenPeriodDetail={item => toPeriodDetailPage(id, date, item)}
              onAddPeriod={() => handlePeriodAdd(id, date, period.length)}
              onDeleteSchedule={() => deleteSchedule(id)}
              onDeletePeriod={item => deletePeriod(id, item)}
              onToggleSchedule={checked => handleScheduleSwitch(id, checked)}
              onTogglePeriod={(item, checked) => handlePeriodSwitch(id, item, checked)}
            />
          );
        })}
      </View>
    );
  };

  useEffect(() => {
    const scheduleKeys = ids.split(',').filter(Boolean);

    if (!scheduleKeys.length) {
      setIsEditing(false);
      setActiveMenuKey('');
    }

    setCollapse(current => {
      const nextCollapse: Record<string, boolean> = {};

      scheduleKeys.forEach(item => {
        nextCollapse[item] = current[item];
      });

      return nextCollapse;
    });

    setActiveMenuKey(current => (scheduleKeys.includes(current) ? current : ''));
  }, [ids]);

  useEffect(() => {
    if (readonly) {
      setIsEditing(false);
      setActiveMenuKey('');
    }
  }, [readonly]);

  return (
    <>
      <View className={styles.scheduleAreaContainer}>
        <View className={styles.scheduleAreaTitle}>
          <Text>{Strings.getLang('allSchedule')}</Text>
          {canManage &&
            viewStrategy.showAreaEdit &&
            !!timerList.length &&
            (isEditing ? (
              <Text className={styles.edit} onClick={handleCancelEdit}>
                {Strings.getLang('cancel')}
              </Text>
            ) : (
              <Text className={styles.edit} onClick={handleEdit}>
                {Strings.getLang('edit')}
              </Text>
            ))}
        </View>
        {!!timerList.length && !!unavailableReason && <View className={styles.unavailableReason}>{unavailableReason}</View>}
        {timerList.length ? (
          renderScheduleList()
        ) : (
          <EmptySchedule canManage={canManage} onAdd={toScheduleAdd} unavailableReason={unavailableReason} />
        )}
      </View>
      {!!timerList.length && canManage && <FloatingAddButton onAdd={toScheduleAdd} />}
    </>
  );
};
