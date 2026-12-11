import React, { useEffect, useState } from 'react';
import { Text, View } from '@ray-js/ray';
import { getChargePileStatistics } from '@tuya-miniapp/cloud-api';
import type { ChargePileStatistics } from '@tuya-miniapp/cloud-api/lib/chargePile/types';
import dayjs from 'dayjs';
import Strings from '@/i18n';
import { useTimezone } from '@/hooks/useTimezone';
import styles from './index.module.less';

type Period = 'day' | 'month' | 'year';
const periods: Period[] = ['day', 'month', 'year'];

export default function Statistics({ deviceId }: { deviceId: string }) {
  const { timezoneDayjs } = useTimezone();
  const [period, setPeriod] = useState<Period>('day');
  const [date, setDate] = useState(() => timezoneDayjs().valueOf());
  const [result, setResult] = useState<ChargePileStatistics>();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const selected = dayjs(date);
    const dateType = period === 'day' ? 'hour' : period === 'month' ? 'day' : 'month';
    const format = period === 'day' ? 'YYYYMMDDHH' : period === 'month' ? 'YYYYMMDD' : 'YYYYMM';
    setStatus('loading');
    getChargePileStatistics({ devId: deviceId, dateType, beginDate: selected.startOf(period).format(format), endDate: selected.endOf(period).format(format) })
      .then(data => { if (!cancelled) { setResult(data?.[0]); setStatus('ready'); } })
      .catch(() => {
        if (cancelled) return;
        console.warn('Failed to load charge statistics');
        setStatus('error');
      });
    return () => { cancelled = true; };
  }, [date, deviceId, period, attempt]);

  const items = (result?.list || []).map(item => ({ ...item, number: Number(item.value) })).filter(item => Number.isFinite(item.number) && item.number >= 0);
  const max = Math.max(0, ...items.map(item => item.number));
  const dateFormat = period === 'day' ? 'YYYY-MM-DD' : period === 'month' ? 'YYYY-MM' : 'YYYY';
  const next = dayjs(date).add(1, period);
  const canNext = next.startOf(period).valueOf() <= dayjs(timezoneDayjs().valueOf()).startOf(period).valueOf();
  return <View className={styles.statistics}>
    <Text className={styles.statisticsTitle}>{Strings.formatValue('totalEnergy', Strings.getLang(period))}</Text>
    <Text className={styles.statisticsTotal}>{status === 'ready' && result ? `${result.total} ${result.unit || ''}` : Strings.getLang('emptySymbol')}</Text>
    {status === 'loading' && <View className={styles.chartMessage}>{Strings.getLang('templateRecordsLoading')}</View>}
    {status === 'error' && <View className={styles.chartMessage} onClick={() => setAttempt(value => value + 1)}>{Strings.getLang('templateRecordsFailed')} · {Strings.getLang('templateRecordsRetry')}</View>}
    {status === 'ready' && (items.length ? <View className={styles.chart}>
      {items.map((item, index) => <View key={`${item.date}-${index}`} className={styles.chartColumn}>
        <View className={styles.chartBar} style={{ height: `${max ? Math.max(1, item.number / max * 100) : 0}%` }} />
        {(index === 0 || index === items.length - 1 || index === Math.floor(items.length / 2)) && <Text className={styles.chartLabel}>{item.date.slice(-2)}</Text>}
      </View>)}
    </View> : <View className={styles.chartMessage}>{Strings.getLang('noChartRecord')}</View>)}
    <View className={styles.dateChoose}>
      <Text onClick={() => setDate(dayjs(date).subtract(1, period).valueOf())}>‹</Text>
      <Text>{dayjs(date).format(dateFormat)}</Text>
      <Text style={{ opacity: canNext ? 1 : 0.3 }} onClick={() => { if (canNext) setDate(next.valueOf()); }}>›</Text>
    </View>
    <View className={styles.periods}>{periods.map(item => <Text key={item} className={item === period ? styles.periodActive : ''} onClick={() => setPeriod(item)}>{Strings.getLang(item)}</Text>)}</View>
  </View>;
}
