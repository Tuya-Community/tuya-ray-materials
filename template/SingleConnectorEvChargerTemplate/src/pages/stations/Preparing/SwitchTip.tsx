import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Text, View } from '@ray-js/ray';
import type { Dayjs } from 'dayjs';
import clsx from 'clsx';
import { debounce } from 'lodash-es';
import { useActions, useDevice, useProps } from '@ray-js/panel-sdk';
import { Checkbox, Dialog, DialogInstance, Icon } from '@ray-js/smart-ui';
import { Right as rightIcon } from '@tuya-miniapp/icons';
import {
  ConnectionStateConnectedValues,
  ConnectionStateErrorValue,
  DpCodes,
} from '@/config';
import SliderButton from '@/components/SliderButton';
import Strings from '@/i18n';
import { useScheduleList } from '@/hooks/useSchedule';
import { minuteCountToString } from '@/utils';
import { resolveActiveOccurrence, resolveNextStartOccurrence } from '@/utils/scheduleOccurrence';
import { selectSystemInfoByKey } from '@/redux/modules/systemInfoSlice';
import {
  BeforeScheduleCheckKey,
  selectNoBeforeScheduleCheck,
  updateBeforeScheduleCheck,
} from '@/redux/modules/commonSlice';
import storage from '@/api/storage';
import { ChargingDialogInstance } from '@/components/charging-dialog';
import { useTimezone } from '@/hooks/useTimezone';
import { useAdmin } from '@/hooks/useAdmin';
import styles from './SwitchTip.module.less';

const START_SLIDE_DEBOUNCE_MS = 30;

export default function SwitchTip() {
  const isAdmin = useAdmin();
  const dispatch = useDispatch();
  const actions = useActions();
  const { timezoneDayjs } = useTimezone();

  const is24Hour = useSelector(selectSystemInfoByKey('is24Hour'));
  const notBeforeScheduleCheck = useSelector(selectNoBeforeScheduleCheck());

  const auto_start_enabled = useProps(d => d[DpCodes.auto_start_enabled]);
  const connection_state = useProps(d => d[DpCodes.connection_state]);
  const smart_charger_switch = useProps(d => d[DpCodes.smart_charger_switch]);
  const hasChargingCommand = useDevice(d => Boolean(d.dpSchema?.[DpCodes.charge_discharge]));
  const { list: timerList } = useScheduleList();

  const isOn = ConnectionStateConnectedValues.includes(connection_state);
  const btnDisabled = !isAdmin || !isOn || !hasChargingCommand;
  const mountedRef = useRef(true);
  const canStartRef = useRef(false);
  canStartRef.current = !btnDisabled && connection_state !== ConnectionStateErrorValue;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  function checkShowError(state) {
    const showError = state === ConnectionStateErrorValue;
    if (showError) {
      ChargingDialogInstance.hide();

      DialogInstance.confirm({
        icon: true,
        title: Strings.getLang('connectionStateError'),
        message: Strings.getLang('connectionStateError_desc'),
        cancelButtonText: Strings.getLang('cancel'),
        confirmButtonText: Strings.getLang('dsc_confirm'),
        confirmButtonColor: '#F04C4C',
      })
        .then(() => {
          // 确认
        })
        .catch(() => {
          // 取消
        });
      return true;
    }
    DialogInstance.close();
    return false;
  }

  /**
   * 「开始充电于 XX 或立即滑动」里的 XX，同时驱动开始充电前的定时二次确认。
   *
   * 判定走 utils/scheduleOccurrence 的绝对时刻模型，不再用「同日 time < start」假设：
   *   - 跨天时段（endTime < startTime）正处于执行中时（如 01:00 落在 23:00–07:00 内），
   *     旧写法 `time < start` 仍成立 → 会把「定时正在执行中」说成「今晚 23:00 才开始」，
   *     并误触发二次确认弹窗。这里先判 active，命中则不给出「将于 XX 开始」的提示。
   *   - 星期索引由 scheduleOccurrence 内部统一换算（dayjs.day() 是 0=周日，
   *     项目内 date 索引是 0=周一，原实现直接用 now.day() 索引是既有错位 bug）。
   */
  const nextTimerStartTime = useMemo(() => {
    // 定时总开关处于关闭，或者定时列表为空 直接返回
    if (!smart_charger_switch || !timerList || !timerList.length) return '';

    const now = timezoneDayjs();
    // 已停用的 schedule / period 不参与提示
    const enabled = timerList.filter(
      timer => timer.scheduleEnabled !== false && timer.periodEnabled !== false
    );

    // 已有时段正在执行中 → 不提示「将于 XX 开始」，也不弹二次确认
    const hasActive = enabled.some(timer => !!resolveActiveOccurrence(timer.date, timer, now));
    if (hasActive) {
      return '';
    }

    let earliestStart: Dayjs | null = null;
    enabled.forEach(timer => {
      const start = resolveNextStartOccurrence(timer.date, timer, now);
      if (start && (!earliestStart || start.isBefore(earliestStart))) {
        earliestStart = start;
      }
    });

    if (!earliestStart) {
      return '';
    }

    const start = earliestStart as Dayjs;
    return minuteCountToString(start.hour(), start.minute(), is24Hour);
  }, [timerList, smart_charger_switch, is24Hour, timezoneDayjs]);

  const [check, setCheck] = useState(false);
  const [restartSlider, setRestartSlider] = useState(0);
  const checkRef = useRef(check);
  checkRef.current = check;

  const onSlideEnd = useCallback(
    debounce(() => {
      const resetSlider = () => {
        if (mountedRef.current) setRestartSlider(Date.now());
      };
      if (!mountedRef.current) return;
      setCheck(false);

      // 连接确认
      const error = checkShowError(connection_state);
      if (error) {
        resetSlider();
        return;
      }
      if (!canStartRef.current) {
        resetSlider();
        return;
      }
      const startCharging = () => {
        const command = actions[DpCodes.charge_discharge];
        if (!mountedRef.current || !canStartRef.current || !command?.set) {
          resetSlider();
          return;
        }
        command.set('charge');
        // 变成充电中的时候，在 src/pages/stations/Charing/index.tsx 中隐藏弹窗
        ChargingDialogInstance.show(resetSlider);
      };

      // 定时确认
      if (nextTimerStartTime && !notBeforeScheduleCheck) {
        DialogInstance.confirm({
          selector: '#smart-dialog-before-check',
          title: Strings.getLang('warning'),
          cancelButtonText: Strings.getLang('cancel'),
          confirmButtonText: Strings.getLang('dsc_confirm'),
        })
          .then(() => {
            // Permission or connection can change while the schedule confirmation is open.
            if (!mountedRef.current || !canStartRef.current) {
              resetSlider();
              return;
            }
            if (checkRef.current) {
              // 存
              storage.setItem(BeforeScheduleCheckKey, 'true');
              dispatch(updateBeforeScheduleCheck(true));
            }
            startCharging();
          })
          .catch(resetSlider);
      } else {
        startCharging();
      }
    }, START_SLIDE_DEBOUNCE_MS),
    [actions, connection_state, dispatch, nextTimerStartTime, notBeforeScheduleCheck]
  );

  useEffect(() => {
    // 连接确认
    checkShowError(connection_state);
  }, [connection_state]);

  const btn = !(auto_start_enabled && !isOn) && (
    <SliderButton
      key="3"
      className={clsx(
        styles.sliderButton,
        !auto_start_enabled && !isOn ? undefined : styles.sliderButtonO
      )}
      disabled={btnDisabled}
      onSlideEnd={onSlideEnd}
      restart={restartSlider}
    >
      <>
        {nextTimerStartTime ? (
          <Text className={styles.sliderContentTextWithSchedule}>
            {Strings.getLang('chargeAt')}
            <Text className={styles.sliderScheduleText}>{nextTimerStartTime}</Text>
            {Strings.getLang('orSwipeNow')}
          </Text>
        ) : (
          <Text className={styles.sliderContentText}>{Strings.getLang('startCharging')}</Text>
        )}
        <View className={clsx(styles.right, btnDisabled && styles.rightDisabled)}>
          <Icon name={rightIcon} className={styles.right1} />
          <Icon name={rightIcon} className={styles.right2} />
        </View>
      </>
    </SliderButton>
  );

  return (
    <>
      <View className={btn ? styles.containerWithBtn : styles.containerWithoutBtn}>
        {auto_start_enabled && !isOn && (
          <View key="1" className={styles.plugAndChargeTipsContainer}>
            <View className={styles.plugAndChargeMainTip}>
              {Strings.getLang('plugChargeMainTip')}
            </View>
            <View className={styles.plugAndChargeSubTip}>
              {Strings.getLang('plugChargeSubTip')}
            </View>
          </View>
        )}

        {!auto_start_enabled && !isOn && (
          <View key="2" className={styles.sliderTip}>
            {Strings.getLang('connectEVTip')}
          </View>
        )}

        {btn}
      </View>

      <Dialog id="smart-dialog-before-check" useSlot>
        <View className={styles.dialogMsg}>{Strings.getLang('beforeSchedule_warning')}</View>
        <View className={styles.dialogCheck}>
          <Checkbox iconSize={13} value={check} onChange={e => setCheck(e.detail)}>
            {Strings.getLang('notShowAgain')}
          </Checkbox>
        </View>
      </Dialog>
    </>
  );
}
