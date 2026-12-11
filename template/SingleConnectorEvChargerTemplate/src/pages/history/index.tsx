import React, { useEffect, useState } from 'react';
import { Button, ScrollView, Text, View } from '@ray-js/ray';
import { useDevice, utils } from '@ray-js/panel-sdk';
import { loadChargingRecords } from '@/api/chargingRecords';
import type { ChargingRecord } from '@/api/chargingRecords';
import { DpCodes } from '@/config';
import Strings from '@/i18n';
import { useTimezone } from '@/hooks/useTimezone';
import { getDurationParts } from '@/utils/duration';
import styles from './index.module.less';
import Statistics from './Statistics';

interface HistoryState {
  records: ChargingRecord[];
  hasNext: boolean;
  status: 'loading' | 'ready' | 'error';
}

// The charging-record service defines reason codes 1 through 9 for completed or interrupted sessions.
const FIRST_END_REASON_CODE = 1;
const LAST_END_REASON_CODE = 9;

function endReason(record: ChargingRecord) {
  try {
    const reason = JSON.parse(record.endThings || '{}').endReason;
    const code = Number(reason);
    return Number.isInteger(code) && code >= FIRST_END_REASON_CODE && code <= LAST_END_REASON_CODE
      ? Strings.getLang(`recordEndReason_${reason}` as 'recordEndReason_1')
      : '';
  } catch {
    return '';
  }
}

function DeviceHistory({ deviceId }: { deviceId: string }) {
  const { timezoneDayjs } = useTimezone();
  const energyProperty = useDevice(
    model => model.dpSchema[DpCodes.charge_energy_once]?.property
  );
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<HistoryState>({
    records: [],
    hasNext: false,
    status: 'loading',
  });

  useEffect(() => {
    let cancelled = false;

    loadChargingRecords(deviceId, page)
      .then(({ records, hasNext }) => {
        if (cancelled) return;
        setState(current => {
          const byId = new Map(current.records.map(record => [record.id, record]));
          for (const record of records) byId.set(record.id, record);
          return { records: Array.from(byId.values()), hasNext, status: 'ready' };
        });
      })
      .catch(() => {
        if (cancelled) return;
        console.warn('Failed to load charging records');
        setState(current => ({ ...current, status: 'error' }));
      });

    return () => {
      cancelled = true;
    };
  }, [attempt, deviceId, page]);

  const displayTime = (timestamp: number) => timezoneDayjs(timestamp).format('YYYY.MM.DD HH:mm');
  const displayDuration = (record: ChargingRecord) => {
    if (!record.endedAt) return Strings.getLang('emptySymbol');
    const { hours, minutes } = getDurationParts(record.endedAt - record.startedAt);
    return `${hours} ${Strings.getLang('hourUnit')} ${minutes} ${Strings.getLang('minuteUnit')}`;
  };
  const displayEnergy = (rawEnergy?: number) => {
    if (rawEnergy == null || typeof energyProperty?.scale !== 'number') {
      return Strings.getLang('emptySymbol');
    }

    const value = utils.scaleNumber(energyProperty.scale, rawEnergy);
    return energyProperty.unit ? `${value} ${energyProperty.unit}` : `${value}`;
  };

  if (state.status === 'ready' && !state.records.length && !state.hasNext) {
    return <View className={styles.message}>{Strings.getLang('templateRecordsEmpty')}</View>;
  }

  if (state.status === 'loading' && !state.records.length) {
    return <View className={styles.message}>{Strings.getLang('templateRecordsLoading')}</View>;
  }

  return (
    <ScrollView scrollY refresherEnabled refresherTriggered={false} onRefresherrefresh={() => {
      setState({ records: [], hasNext: false, status: 'loading' });
      setPage(1);
      setAttempt(current => current + 1);
    }} className={styles.container} onScrollToLower={() => {
      if (state.status === 'ready' && state.hasNext) {
        setState(current => ({ ...current, status: 'loading' }));
        setPage(current => current + 1);
      }
    }}>
      {state.records.map(record => (
        <View key={record.id} className={styles.record}>
          <View className={styles.timeline}>
            <View className={styles.markerColumn}>
              <View className={styles.startPoint} />
              <View className={styles.line} />
              {!!record.endedAt && <View className={styles.endPoint} />}
            </View>
            <View className={styles.times}>
              <Text className={styles.timeTitle}>{Strings.getLang('startTime')}</Text>
              <Text className={`${styles.time} ${!record.dataStatus && !record.endedAt ? styles.failure : ''}`}>{displayTime(record.startedAt)}{!record.endedAt && endReason(record) ? ` | ${endReason(record)}` : ''}</Text>
              {!!record.endedAt && <>
                <Text className={styles.timeTitle}>{Strings.getLang('endTime')}</Text>
                <Text className={`${styles.time} ${!record.dataStatus ? styles.failure : ''}`}>{displayTime(record.endedAt)}{endReason(record) ? ` | ${endReason(record)}` : ''}</Text>
              </>}
            </View>
          </View>
          {(!!record.endedAt || !record.dataStatus) && <View className={styles.summary}>
            <Text>{displayDuration(record)}</Text>
            <Text>{displayEnergy(record.rawEnergy)}</Text>
          </View>}
        </View>
      ))}
      {state.status === 'error' && (
        <View className={styles.message}>
          <Text>{Strings.getLang('templateRecordsFailed')}</Text>
          <Button
            onClick={() => {
              setState(current => ({ ...current, status: 'loading' }));
              setAttempt(current => current + 1);
            }}
          >
            {Strings.getLang('templateRecordsRetry')}
          </Button>
        </View>
      )}
      {state.status !== 'error' && state.hasNext && (
        <Button
          disabled={state.status === 'loading'}
          onClick={() => {
            setState(current => ({ ...current, status: 'loading' }));
            setPage(current => current + 1);
          }}
        >
          {Strings.getLang(
            state.status === 'loading' ? 'templateRecordsLoading' : 'templateRecordsLoadMore'
          )}
        </Button>
      )}
    </ScrollView>
  );
}

export default function History() {
  const deviceId = useDevice(model => model.devInfo?.devId);
  const [tab, setTab] = useState<'records' | 'statistics'>('records');

  if (!deviceId) {
    return <View className={styles.message}>{Strings.getLang('templateRecordsLoading')}</View>;
  }

  return <View className={styles.history}>
    <View className={styles.historyTabs}>
      <Text className={tab === 'records' ? styles.historyTabActive : ''} onClick={() => setTab('records')}>{Strings.getLang('chargeRecord')}</Text>
      <Text className={tab === 'statistics' ? styles.historyTabActive : ''} onClick={() => setTab('statistics')}>{Strings.getLang('statistics')}</Text>
    </View>
    {tab === 'records' ? <DeviceHistory key={deviceId} deviceId={deviceId} /> : <Statistics key={deviceId} deviceId={deviceId} />}
  </View>;
}
