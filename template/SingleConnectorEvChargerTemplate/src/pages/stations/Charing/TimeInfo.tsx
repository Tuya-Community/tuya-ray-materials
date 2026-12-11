import React, { useEffect, useState } from 'react';
import { View } from '@ray-js/ray';
import { useUnmount } from 'ahooks';
import Strings from '@/i18n';
import { useProps } from '@ray-js/panel-sdk';
import { ChargingElapsedRefreshMs, DpCodes } from '@/config';
import clsx from 'clsx';
import { getTimeValue } from '@/utils';
import { getDurationParts } from '@/utils/duration';
import { useTimezone } from '@/hooks/useTimezone';
import { selectSystemInfoByKey } from '@/redux/modules/systemInfoSlice';
import { useSelector } from 'react-redux';
import styles from './TimeInfo.module.less';

let timer;

function formatTime(timeStr, is24Hour) {
  if (!timeStr) return Strings.getLang('emptySymbol');
  if (is24Hour) return timeStr;

  const [hourStr, minuteStr] = timeStr.split(':');
  let hour = parseInt(hourStr, 10);

  if (hour === 0) {
    hour = 12;
    return Strings.formatValue('am_value', `12:${minuteStr}`);
  }
  if (hour === 12) {
    return Strings.formatValue('pm_value', `12:${minuteStr}`);
  }
  if (hour > 12) {
    return Strings.formatValue('pm_value', `${hour - 12}:${minuteStr}`);
  }

  return Strings.formatValue('am_value', `${hour}:${minuteStr}`);
}

const TimeInfo = ({ className }: { className?: string }) => {
  const is24Hour = useSelector(selectSystemInfoByKey('is24Hour'));
  const { timezoneDayjs } = useTimezone();
  const charge_start_moment = useProps(d => d[DpCodes.charge_start_moment]);

  const [times, setTimes] = useState({
    hours: 0,
    minutes: Strings.getLang('emptySymbol'),
  });
  const timeStr = charge_start_moment
    ? formatTime(timezoneDayjs(getTimeValue(charge_start_moment)).format('H:mm'), is24Hour)
    : Strings.getLang('emptySymbol');

  useEffect(() => {
    clearInterval(timer);

    setTimes(
      getTimeValue(charge_start_moment)
        ? getDurationParts(Date.now() - +getTimeValue(charge_start_moment))
        : {
            hours: 0,
            minutes: Strings.getLang('emptySymbol'),
          }
    );

    // 定期刷新显示的已充电时长，无需等待设备再次上报开始时间。
    timer = setInterval(() => {
      setTimes(
        getTimeValue(charge_start_moment)
          ? getDurationParts(Date.now() - +getTimeValue(charge_start_moment))
          : {
              hours: 0,
              minutes: Strings.getLang('emptySymbol'),
            }
      );
    }, ChargingElapsedRefreshMs);
  }, [charge_start_moment]);

  useEffect(() => {
    return () => {
      clearInterval(timer);
    };
  }, []);

  useUnmount(() => {
    clearInterval(timer);
  });

  return (
    <View className={clsx(styles.chargeTimeInfoContainer, className)}>
      <View className={styles.chargeTimeInfoLabel}>
        {`${
          times.hours
            ? `${times.hours} ${
                times.hours === 1 ? Strings.getLang('hourUnit') : Strings.getLang('hourUnits')
              } `
            : ''
        }${times.minutes} ${
          times.minutes && times.minutes === 1
            ? Strings.getLang('minuteUnit')
            : Strings.getLang('minuteUnits')
        }`}
      </View>
      <View className={styles.chargeTimeInfoRight}>
        {Strings.formatValue('templateChargeStartedAt', timeStr)}
      </View>
    </View>
  );
};

export default TimeInfo;
