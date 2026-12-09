import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  setNavigationBarTitle,
  View,
  Text,
  ScrollView,
  getCurrentPages,
  router,
  usePageEvent,
} from '@ray-js/ray';
import { Tabs, Tab, Button, Icon } from '@ray-js/smart-ui';
import { useDevice } from '@ray-js/panel-sdk';
import { EleChartCard, DateGranularity } from '@ray-js/charts-library';
import {
  getDeviceData,
  getDeviceCurrency,
  getPeakValleyPrice,
  IndicatorCode,
  DateType,
} from '@tuya-miniapp/cloud-api';
import Strings from '@/i18n';
import { useThemeColor } from '@/hooks/panelConfig';
import { useSystemInfo } from '@/hooks/useSystemInfo';
import { svgIcons } from '@/res/svgIcons';
import {
  granularityToQuery,
  toChartLabels,
  buildBarChartOption,
  formatYmdH,
} from '@/utils/statistics';
import CurrentDp from './components/current-dp';
import styles from './index.module.less';

/** 电费维度不支持按日（小时粒度）查看 */
const COST_GRANULARITY_OPTIONS: DateGranularity[] = ['week', 'month', 'year'];
const USAGE_GRANULARITY_OPTIONS: DateGranularity[] = ['day', 'week', 'month', 'year'];

/** 读取当前页面路由参数（tabKey 用于首页摘要卡直达对应维度） */
const getPageQuery = () => {
  const pages = getCurrentPages();
  return (pages[pages.length - 1] as unknown as { query?: Record<string, string> })?.query || {};
};

/** 统计页：实时计量 + 用量/电费历史图表 + 预算/电费设置入口 */
const Statistic = () => {
  const themeColor = useThemeColor();
  const { theme: systemTheme } = useSystemInfo();
  const theme = systemTheme === 'dark' ? 'dark' : 'light';
  const devId = useDevice(device => device.devInfo.devId);
  const [indicatorCode, setIndicatorCode] = useState<IndicatorCode>(
    getPageQuery().tabKey === IndicatorCode.EleCost ? IndicatorCode.EleCost : IndicatorCode.EleUsage
  );
  const [unit, setUnit] = useState('');
  const [currency, setCurrency] = useState('');
  const [hasNormalPrice, setHasNormalPrice] = useState<boolean>();
  const refreshId = useRef(0);

  useEffect(() => {
    setNavigationBarTitle({ title: Strings.getLang('eleStatisticTitle') });
  }, []);

  usePageEvent('onShow', () => {
    const requestId = ++refreshId.current;
    const hourRange = formatYmdH(new Date());
    setHasNormalPrice(undefined);

    getPeakValleyPrice({ devId })
      .then(result => {
        if (requestId === refreshId.current) {
          setHasNormalPrice(Boolean(result?.config?.normalPrice));
        }
      })
      .catch(() => undefined);

    getDeviceCurrency({ devId })
      .then(result => {
        if (requestId === refreshId.current) setCurrency(typeof result === 'string' ? result : '');
      })
      .catch(() => undefined);

    getDeviceData({
      devId,
      indicatorCode: IndicatorCode.EleUsage,
      dateType: DateType.Hour,
      beginDate: hourRange,
      endDate: hourRange,
    })
      .then(result => {
        if (requestId === refreshId.current) {
          setUnit(typeof result?.unit === 'string' ? result.unit : '');
        }
      })
      .catch(() => undefined);
  });

  const isCost = indicatorCode === IndicatorCode.EleCost;
  const noPrice = isCost && hasNormalPrice === false;
  const seriesName = Strings.getLang(isCost ? 'eleCost' : 'eleUsage');

  /** charts-library 的数据装载：保持公开 getDeviceData 数据流，按粒度换算查询区间 */
  const loadData = useCallback(
    async ({
      granularity,
      range,
    }: {
      granularity: DateGranularity;
      range: { start: number; end: number };
    }) => {
      const query = granularityToQuery(granularity, range);
      const dateType =
        query.dateType === 'hour'
          ? DateType.Hour
          : query.dateType === 'month'
          ? DateType.Month
          : DateType.Day;
      const result = await getDeviceData({
        devId,
        indicatorCode,
        dateType,
        beginDate: query.beginDate,
        endDate: query.endDate,
        options: JSON.stringify({ scale: 3 }),
      }).catch(() => {
        // 图表错误区会直接展示 Error.message，统一处理 SDK 返回的错误对象。
        throw new Error(Strings.getLang('eleStatisticLoadFail'));
      });
      const labels = toChartLabels(
        (result?.list || []).map(item => item.date),
        granularity,
        key => Strings.getLang(key)
      );
      const values = (result?.list || []).map(item => item.value);
      const total = result?.total || 0;
      return {
        option: buildBarChartOption(labels, values, themeColor, seriesName, theme),
        summary: {
          value: isCost
            ? total < 0.01 && total > 0
              ? '<0.01'
              : total.toFixed(2)
            : total.toFixed(3),
          unit: isCost ? currency : unit,
        },
      };
    },
    [currency, devId, indicatorCode, isCost, seriesName, theme, themeColor, unit]
  );

  const onTabChange = (event: { detail?: { name?: string; title?: string } }) => {
    const key = event?.detail?.name ?? event?.detail?.title;
    if (key && key !== indicatorCode) {
      setIndicatorCode(key as IndicatorCode);
    }
  };

  const entry = isCost
    ? { title: Strings.getLang('eleCostSettingTitle'), path: '/eleCostSetting' }
    : { title: Strings.getLang('eleUsageWarnTitle'), path: '/eleUsageWarn' };

  const granularityLabels = {
    day: Strings.getLang('type_day'),
    week: Strings.getLang('type_week'),
    month: Strings.getLang('type_month'),
    year: Strings.getLang('type_year'),
  };

  return (
    <View className={styles.page}>
      <Tabs
        type="line"
        color={themeColor}
        active={indicatorCode}
        onChange={onTabChange}
        lineWidth="64rpx"
        lineHeight="6rpx"
      >
        <Tab name={IndicatorCode.EleUsage} title={Strings.getLang('eleUsage')} />
        <Tab name={IndicatorCode.EleCost} title={Strings.getLang('eleCost')} />
      </Tabs>
      <ScrollView className={styles.scrollContent} scrollY>
        <View className={styles.tabContent}>
          <CurrentDp />
          {noPrice ? (
            <View className={styles.statistic}>
              <View className={styles.emptyMask}>
                <View style={{ marginBottom: '36rpx' }}>{Strings.getLang('noEleCostInfo')}</View>
                <Button
                  type="primary"
                  color={themeColor}
                  onClick={() => router.push('/eleCostSetting')}
                >
                  {Strings.getLang('settingEleCostInfo')}
                </Button>
              </View>
            </View>
          ) : (
            <EleChartCard
              key={indicatorCode}
              theme={theme}
              title={isCost ? seriesName : Strings.getLang('eleUsageTotal')}
              style={{
                backgroundColor: 'var(--statistics-card-background)',
                borderRadius: '24rpx',
              }}
              loadData={loadData}
              getSummary={data => (data == null ? { value: '—', unit: '' } : undefined)}
              initialGranularity={isCost ? 'week' : 'day'}
              granularityOptions={isCost ? COST_GRANULARITY_OPTIONS : USAGE_GRANULARITY_OPTIONS}
              granularityLabels={granularityLabels}
              noDataText={Strings.getLang('noData')}
              chartHeight="640rpx"
              unit={isCost ? currency : unit}
            />
          )}
          <View
            className={styles.entryRow}
            hoverClassName={styles.entryHover}
            onClick={() => router.push(entry.path)}
          >
            <Text className={styles.entryTitle}>{entry.title}</Text>
            <Icon name={svgIcons.chevronRight} size="32rpx" color="var(--font-gray-2)" />
          </View>
          <View className={styles.bottomTip}>* {Strings.getLang('eleDataDelayTip')}</View>
        </View>
      </ScrollView>
    </View>
  );
};

export default Statistic;
