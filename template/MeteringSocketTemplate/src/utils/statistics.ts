/**
 * 统计与运行时长的纯逻辑集合：DP 换算、日期区间与图表数据组装。
 * 全部为无副作用的纯函数，独立于页面，可被单元测试直接覆盖。
 */

/** DP 原始值按 scale 换算为真实值（value / 10^scale） */
export const scaleDpValue = (value: number | undefined, scale = 0): number => {
  if (value === undefined || value === null || Number.isNaN(Number(value))) return 0;
  return Number(value) / 10 ** scale;
};

export type CurrentDpKey = 'power' | 'current' | 'voltage';

type CurrentDpSchemaItem = { property?: { scale?: number } } | undefined;

export type CurrentDpValue = { key: CurrentDpKey; value: string };

/**
 * 组装实时计量展示项：仅返回 Schema 中存在的 DP。
 * 电流按 mA 原值展示（本 PID scale 为 0）；功率、电压按 Schema scale 换算，
 * 保留一位小数。缺失 DP 不占位。
 */
export const formatCurrentDpList = (
  dpSchema: {
    cur_power?: CurrentDpSchemaItem;
    cur_current?: CurrentDpSchemaItem;
    cur_voltage?: CurrentDpSchemaItem;
  },
  dpStates: {
    cur_power?: number;
    cur_current?: number;
    cur_voltage?: number;
  }
): CurrentDpValue[] => {
  const result: CurrentDpValue[] = [];
  if (dpSchema.cur_power) {
    result.push({
      key: 'power',
      value: scaleDpValue(dpStates.cur_power, dpSchema.cur_power.property?.scale).toFixed(1),
    });
  }
  if (dpSchema.cur_current) {
    result.push({ key: 'current', value: `${Math.round(dpStates.cur_current || 0)}` });
  }
  if (dpSchema.cur_voltage) {
    result.push({
      key: 'voltage',
      value: scaleDpValue(dpStates.cur_voltage, dpSchema.cur_voltage.property?.scale).toFixed(1),
    });
  }
  return result;
};

/** 解析接口返回的紧凑日期串：YYYYMMDDHH / YYYYMMDD / YYYYMM */
export const parseCompactDate = (dateStr: string): Date => {
  const s = `${dateStr}`;
  const year = Number(s.slice(0, 4));
  const month = Number(s.slice(4, 6));
  const day = Number(s.slice(6, 8) || '1');
  const hour = Number(s.slice(8, 10) || '0');
  return new Date(year, month - 1, day, hour);
};

const pad2 = (n: number) => `${n}`.padStart(2, '0');

export const formatYmd = (date: Date) =>
  `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;

export const formatYm = (date: Date) => `${date.getFullYear()}${pad2(date.getMonth() + 1)}`;

export const formatYmdH = (date: Date) => `${formatYmd(date)}${pad2(date.getHours())}`;

/** 基于 Date 的天数回退（跨月、闰年由 Date 构造器天然处理） */
export const subtractDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - days);

export type DayRange = { beginDate: string; endDate: string };

/** 运行时长-今日区间：当天当天 */
export const getTodayRange = (now: Date): DayRange => ({
  beginDate: formatYmd(now),
  endDate: formatYmd(now),
});

/**
 * 运行时长-近 N 个完整自然日区间：today-N 至 today-1，历史区间不包含当天。
 * 近 7 日取 N=7、近 30 日取 N=30。
 */
export const getCompleteDaysRange = (now: Date, days: number): DayRange => ({
  beginDate: formatYmd(subtractDays(now, days)),
  endDate: formatYmd(subtractDays(now, 1)),
});

/** 与 charts-library 的 DateGranularity 对齐（custom 场景按日粒度兜底） */
export type ChartGranularity = 'day' | 'week' | 'month' | 'year' | 'custom';

/** 统计粒度到云接口查询参数的映射：日 → 小时粒度，周/月 → 天粒度，年 → 月粒度 */
export const granularityToQuery = (
  granularity: ChartGranularity,
  range: { start: number; end: number }
) => {
  const startDate = new Date(range.start);
  const endDate = new Date(range.end);
  switch (granularity) {
    case 'day':
      return {
        dateType: 'hour' as const,
        beginDate: formatYmdH(startDate),
        endDate: formatYmdH(endDate),
      };
    case 'week':
    case 'month':
      return {
        dateType: 'day' as const,
        beginDate: formatYmd(startDate),
        endDate: formatYmd(endDate),
      };
    case 'year':
      return {
        dateType: 'month' as const,
        beginDate: formatYm(startDate),
        endDate: formatYm(endDate),
      };
    default:
      return {
        dateType: 'day' as const,
        beginDate: formatYmd(startDate),
        endDate: formatYmd(endDate),
      };
  }
};

const weekKeys = ['day0', 'day1', 'day2', 'day3', 'day4', 'day5', 'day6'] as const;

/** 在逻辑层生成显示文案，避免图表渲染层接收到无法执行的 JS 回调。 */
export const toChartLabels = (
  dates: string[],
  granularity: ChartGranularity,
  translateWeekday: (key: (typeof weekKeys)[number]) => string
): string[] => {
  return dates.map(dateStr => {
    const date = parseCompactDate(dateStr);
    switch (granularity) {
      case 'day':
        return `${date.getHours()}:00`;
      case 'week':
        return translateWeekday(weekKeys[date.getDay()]);
      case 'month':
        return `${date.getDate()}`;
      case 'year':
        return `${date.getMonth() + 1}`;
      default:
        return dateStr;
    }
  });
};

/** 组装 common-charts 所需的柱状图 ECharts option */
export const buildBarChartOption = (
  labels: string[],
  values: number[],
  themeColor: string,
  seriesName: string,
  theme: 'light' | 'dark' = 'light'
) => {
  const dark = theme === 'dark';
  const axisLabel = { color: dark ? '#b3b3b3' : '#667085', fontSize: 10 };

  return {
    grid: { left: 8, right: 8, top: 24, bottom: 0, containLabel: true },
    tooltip: {
      trigger: 'axis' as const,
      axisPointer: {
        type: 'shadow' as const,
        shadowStyle: { color: dark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)' },
      },
      backgroundColor: dark ? '#303030' : '#ffffff',
      borderColor: dark ? '#444444' : '#e5e7eb',
      textStyle: { color: dark ? '#f5f5f5' : '#3e5265' },
      confine: true,
    },
    xAxis: {
      type: 'category' as const,
      data: labels,
      axisLabel,
      axisLine: { show: false },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value' as const,
      axisLabel,
      splitLine: { lineStyle: { color: dark ? '#383838' : '#e5e7eb' } },
    },
    series: [
      {
        name: seriesName,
        type: 'bar' as const,
        data: values,
        barMaxWidth: 18,
        itemStyle: { color: themeColor, borderRadius: [6, 6, 0, 0] },
      },
    ],
  };
};
