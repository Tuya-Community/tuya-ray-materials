import React, { useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  setNavigationBarTitle,
  usePageEvent,
  stopPullDownRefresh,
} from '@ray-js/ray';
import { Empty } from '@ray-js/smart-ui';
import { useDevice, useDpSchema } from '@ray-js/panel-sdk';
import Strings from '@/i18n';
import { getDeviceStatusLogs } from '@/api';
import {
  LogEntry,
  filterFaultZero,
  buildFaultLabelMap,
  dedupeLogs,
  groupLogsByDate,
  logTimeOfday,
} from './utils';
import styles from './index.module.less';

/** 每页条数（与 foundation 日志适配器默认值一致） */
const PAGE_SIZE = 30;

/**
 * DP 历史日志页：查询 switch_1 与可选 fault，倒序分页；
 * fault=0 过滤、按日期分组、稳定键去重、触底加载与下拉刷新。
 */
const DpLog = () => {
  const dpSchema = useDpSchema();
  const { devId, idCodes } = useDevice(device => ({
    devId: device.devInfo.devId,
    idCodes: device.devInfo.idCodes,
  }));
  const [loading, setLoading] = useState(false);
  const [requestFailed, setRequestFailed] = useState(false);
  const [groups, setGroups] = useState<{ title: string; data: LogEntry[] }[]>([]);

  const curPage = useRef(1);
  const hasNext = useRef(true);

  useEffect(() => {
    setNavigationBarTitle({ title: Strings.getLang('dpLog') });
    getLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  usePageEvent('onPullDownRefresh', async () => {
    refreshState();
    await getLogs();
    stopPullDownRefresh();
  });

  usePageEvent('onReachBottom', () => {
    getLogs();
  });

  const refreshState = () => {
    curPage.current = 1;
    hasNext.current = true;
    setGroups([]);
  };

  const getLogs = async () => {
    if (!hasNext.current) return;
    setLoading(true);
    try {
      const dpIds = [dpSchema.switch_1?.id, dpSchema.fault?.id].filter(
        (id): id is number => typeof id === 'number'
      );
      const result = await getDeviceStatusLogs({
        devId,
        dpIds,
        page: curPage.current,
        pageSize: PAGE_SIZE,
      });
      setRequestFailed(false);

      if (result.hasNext) {
        curPage.current += 1;
      } else {
        hasNext.current = false;
      }

      const faultDpId = typeof dpSchema.fault?.id === 'number' ? dpSchema.fault.id : undefined;
      setGroups(prev => {
        // 稳定键去重后按日期分组，刷新与加载下一页共用同一条合并路径
        const merged = dedupeLogs([
          ...prev.flatMap(item => item.data),
          ...filterFaultZero(result.list, faultDpId),
        ]);
        return groupLogsByDate(merged);
      });
    } catch (error) {
      // 请求失败与成功空记录区分展示
      setRequestFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const faultLabelMap = buildFaultLabelMap(dpSchema.fault?.property?.label);

  /** DP 值文案：fault 走故障位映射，其余走 DP 多语言 */
  const getValueText = (entry: LogEntry) => {
    const dpId = entry.dpIds[0];
    const code = idCodes[dpId];
    if (dpSchema.fault && dpId === dpSchema.fault.id) {
      const numeric = Number(entry.value);
      return Number.isNaN(numeric) ? `${entry.value}` : faultLabelMap[numeric] || `${entry.value}`;
    }
    return Strings.getDpLang(code, entry.value as string);
  };

  return (
    <ScrollView className={styles.view} scrollY onScrollToLower={getLogs}>
      {groups.map(({ title, data }) => (
        <View key={title} className={styles.logCard}>
          <View className={styles.logCardHeader}>{title}</View>
          <View className={styles.logCardDivider} />
          <View className={styles.logCardContent}>
            {data.map(entry => (
              <View
                key={`${entry.dpIds.join('_')}_${entry.timestampMs}`}
                className={styles.logItem}
              >
                <Text className={styles.logItemLeft}>{logTimeOfday(entry)}</Text>
                <Text>{getValueText(entry)}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}

      {groups.length === 0 && !loading && (
        <Empty description={Strings.getLang(requestFailed ? 'dpLogLoadFail' : 'noData')} />
      )}
    </ScrollView>
  );
};

export default DpLog;
