import React, { useEffect, useState } from 'react';
import { Text, View } from '@ray-js/ray';
import { useDevice } from '@ray-js/panel-sdk';
import { loadChargingRecords, ChargingRecord } from '@/api/chargingRecords';
import { DpCodes } from '@/config';
import Strings from '@/i18n';
import { useTimezone } from '@/hooks/useTimezone';
import { getDurationParts } from '@/utils/duration';
import styles from './LastChargeInfo.module.less';

export default function LastChargeInfo() {
  const devId = useDevice(d => d.devInfo?.devId);
  const { timezoneDayjs } = useTimezone();
  const supported = useDevice(d => !!d.dpSchema[DpCodes.charge_record]);
  const [record, setRecord] = useState<ChargingRecord>();
  useEffect(() => {
    if (!devId || !supported) return undefined;
    let cancelled = false;
    loadChargingRecords(devId, 1).then(result => {
      if (!cancelled) setRecord(result.records.find(item => !!item.endedAt));
    }).catch(() => console.warn('Failed to load last charging record'));
    return () => { cancelled = true; };
  }, [devId, supported]);
  if (!record?.endedAt) return <View className={styles.placeholder} />;
  const { hours, minutes } = getDurationParts(record.endedAt - record.startedAt);
  return <View className={styles.chargeInfoContainer}>
    <View className={styles.chargeInfoItem}>
      <View className={styles.chargeInfoLabel}>{Strings.getLang('lastChargingFinishedAt')}</View>
      <Text className={styles.chargeInfoValue}>{timezoneDayjs(record.endedAt).format('YYYY.MM.DD HH:mm')}</Text>
    </View>
    <View className={styles.chargeInfoItem}>
      <View className={styles.chargeInfoLabel}>{Strings.getLang('lastChargeTime')}</View>
      <View className={styles.chargeInfoRight}>
        <Text className={styles.chargeInfoValue}>{hours}</Text><Text className={styles.chargeInfoUnit}>{Strings.getLang('hourUnit')}</Text>
        <Text className={styles.chargeInfoValue}>{minutes}</Text><Text className={styles.chargeInfoUnit}>{Strings.getLang('minuteUnit')}</Text>
      </View>
    </View>
  </View>;
}
