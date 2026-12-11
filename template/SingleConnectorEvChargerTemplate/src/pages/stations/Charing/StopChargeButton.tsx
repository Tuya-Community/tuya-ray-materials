import React, { FC, useCallback, useEffect, useMemo, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useUnmount } from 'ahooks';
import type { Dayjs } from 'dayjs';
import clsx from 'clsx';
import {
  hideLoading,
  device,
  showLoading,
  showToast,
  Text,
  useAppEvent,
  View,
} from '@ray-js/ray';
import { DialogInstance } from '@ray-js/smart-ui';
import { useActions, useDevice, useProps } from '@ray-js/panel-sdk';
import Strings from '@/i18n';
import { DpCodes, EvseStateCharingValue } from '@/config';
import { useScheduleList } from '@/hooks/useSchedule';
import { minuteCountToString } from '@/utils';
import { isEndOnLaterDay, resolveActiveOccurrence } from '@/utils/scheduleOccurrence';
import { selectSystemInfoByKey } from '@/redux/modules/systemInfoSlice';
import BigButton from '@/components/BigButton';
import { useTimezone } from '@/hooks/useTimezone';
import { useAdmin } from '@/hooks/useAdmin';
import styles from './StopChargeButton.module.less';

/** 停止充电 loading 的超时兜底时长（ms）：> 设备正常回报往返，< 用户可忍受的假死窗口 */
const STOP_CHARGE_TIMEOUT_MS = 8000;

const StopChargeButton: FC = () => {
  const isAdmin = useAdmin();
  const actions = useActions();
  const { timezoneDayjs } = useTimezone();

  const [devId, evseStateSchemaId] = useDevice(d => [
    d.devInfo.devId,
    d.dpSchema[DpCodes.evse_state]?.id,
  ]);
  const is24Hour = useSelector(selectSystemInfoByKey('is24Hour'));
  const smart_charger_switch = useProps(d => d[DpCodes.smart_charger_switch]);
  const auto_start_enabled = useProps(d => d[DpCodes.auto_start_enabled]);

  const { list: timerList } = useScheduleList();

  /**
   * 「充电将结束于 XX」的展示文案。
   *
   * 取所有**正在执行中**的时段里最早结束的那一个。
   * 判定走 utils/scheduleOccurrence 的绝对时刻模型，不再用「同日区间」假设 ——
   * 跨天时段（endTime < startTime）在同日假设下任何时刻都命中不到，
   * 会让整块提示静默消失。
   *
   * 结束时刻若落在次日，文案加「次日」前缀；该判定基于 endDayjs 与 now 的日期比较，
   * **不能**复用列表行那套「相对起始日」的 needsNextDayLabel ——
   * 跨天段 23:00–07:00 在 01:30 时真实结束就是当天 07:00。
   */
  const nextTimerEndTime = useMemo(() => {
    if (auto_start_enabled || !smart_charger_switch || !timerList || !timerList.length) return '';

    const now = timezoneDayjs();

    let earliestEnd: Dayjs | null = null;
    timerList.forEach(timer => {
      // 已停用的 schedule / period 不参与提示
      if (timer.scheduleEnabled === false || timer.periodEnabled === false) {
        return;
      }
      const occurrence = resolveActiveOccurrence(timer.date, timer, now);
      if (occurrence && (!earliestEnd || occurrence.endDayjs.isBefore(earliestEnd))) {
        earliestEnd = occurrence.endDayjs;
      }
    });

    if (!earliestEnd) {
      return '';
    }

    const end = earliestEnd as Dayjs;
    const timeText = minuteCountToString(end.hour(), end.minute(), is24Hour);
    return isEndOnLaterDay(end, now) ? Strings.formatValue('nextDayTime', timeText) : timeText;
  }, [timerList, auto_start_enabled, smart_charger_switch, timezoneDayjs, is24Hour]);

  const stopingRef = useRef(false);
  const stopTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 收尾：清超时定时器 + 隐藏 loading + 复位停充标记，确保任何路径都不会残留 mask
  // 仅在本组件确有停充流程在进行时才 hideLoading，避免 onHide/unmount 误关其它组件的全局 loading
  const finishStopping = useCallback(() => {
    const wasActive = stopTimeoutRef.current !== null || stopingRef.current;
    if (stopTimeoutRef.current) {
      clearTimeout(stopTimeoutRef.current);
      stopTimeoutRef.current = null;
    }
    stopingRef.current = false;
    if (wasActive) {
      hideLoading();
    }
  }, []);

  const handleStopCharge = useCallback(() => {
    actions[DpCodes.charge_discharge]?.set?.('disabled');
    stopingRef.current = true;
    showLoading({ title: Strings.getLang('stoppingCharging'), mask: true });
    // 超时兜底：设备若不上报 evse_state，约 8s 后自动隐藏 mask + 提示，
    // 避免 mask 永久挡屏导致面板假死（需杀后台才能恢复）
    if (stopTimeoutRef.current) {
      clearTimeout(stopTimeoutRef.current);
    }
    stopTimeoutRef.current = setTimeout(() => {
      stopTimeoutRef.current = null;
      stopingRef.current = false;
      hideLoading();
      showToast({ icon: 'error', title: Strings.getLang('receive_timeout') });
    }, STOP_CHARGE_TIMEOUT_MS);
  }, []);

  const handleChange = useCallback(({ deviceId, dps }) => {
    if (deviceId === devId && dps) {
      if (
        typeof dps[DpCodes.evse_state] !== 'undefined' ||
        typeof dps[evseStateSchemaId] !== 'undefined'
      ) {
        if (stopingRef.current) {
          // 收到 evse_state 上报，正常收尾（清超时 + 隐藏 loading + 复位标记）
          finishStopping();

          const value = dps[DpCodes.evse_state] ?? dps[evseStateSchemaId];

          if (value === EvseStateCharingValue) {
            // 终止失败
            DialogInstance.confirm({
              icon: true,
              title: Strings.getLang('endCharing_fail'),
              message: Strings.getLang('endCharing_fail_desc'),
              showCancelButton: false,
              confirmButtonText: Strings.getLang('dsc_confirm'),
              closeOnClickOverlay: true,
            })
              .then(() => {
                // 确认
              })
              .catch(() => {
                // 取消
              });
          } else {
            // 终止成功
          }
        }
      }
    }
  }, []);

  useEffect(() => {
    device.onDpDataChange(handleChange);
    return () => {
      device.offDpDataChange(handleChange);
    };
  }, []);

  // 退到后台时强制收尾，避免回前台残留 mask
  useAppEvent('onHide', () => {
    finishStopping();
  });

  useUnmount(() => {
    device.offDpDataChange(handleChange);
    finishStopping();
  });

  return (
    <>
      <BigButton
        disabled={!isAdmin}
        className={clsx(styles.btn, !nextTimerEndTime && styles.btnBottom)}
        onClick={handleStopCharge}
      >
        {Strings.getLang('stopCharging')}
      </BigButton>

      {!!nextTimerEndTime && (
        <View className={styles.scheduledEndTimeContainer}>
          <Text>{Strings.getLang('chargingScheduledEnd')}</Text>
          <Text className={styles.scheduledEndTime}>{nextTimerEndTime}</Text>
        </View>
      )}
    </>
  );
};

export default StopChargeButton;
