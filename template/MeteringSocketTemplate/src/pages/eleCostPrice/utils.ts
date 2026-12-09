/**
 * 峰谷电价时段校验的纯逻辑（无 UI 依赖，可被单元测试直接覆盖）。
 * 把每个时段展开成覆盖的小时桶，出现重复桶即视为重叠；
 * 跨午夜时段在"两天"的小时轴上展开。
 */

export type TimePeriod = { startTime: string; endTime: string; price: string };

/** 校验结果码：1 通过 / 2 起止相同 / 3 时段重叠 */
export type TimePeriodValidateCode = 1 | 2 | 3;

const HOURS = Array.from({ length: 24 }, (_, i) => `${i}`.padStart(2, '0'));
const TWO_DAY_HOURS = HOURS.concat(HOURS);

type CoveredResult = { allTime: string[]; crossTime: TimePeriod | null };

/** 展开时段列表覆盖的小时桶；跨午夜时段记录在 crossTime */
const collectCoveredHours = (timePeriodList: TimePeriod[]): CoveredResult => {
  const allTime: string[] = [];
  let crossTime: TimePeriod | null = null;

  timePeriodList.forEach(item => {
    const { startTime, endTime } = item;
    // 00:00 ~ 00:00 的空时段不参与覆盖计算
    if (startTime === '00' && endTime === '00') return;
    // 同日时段：直接在单日小时轴上展开（半开区间 [start, end)）
    if (parseInt(endTime, 10) - parseInt(startTime, 10) > 0) {
      const startIndex = HOURS.indexOf(startTime);
      const endIndex = HOURS.indexOf(endTime);
      for (let i = startIndex; i < endIndex; i++) allTime.push(HOURS[i]);
      return;
    }
    // 跨午夜时段：在两天的小时轴上展开（end 取第二份中的位置）
    crossTime = item;
    const startIndex = TWO_DAY_HOURS.indexOf(startTime);
    const endIndex = TWO_DAY_HOURS.indexOf(endTime, 24);
    for (let i = startIndex; i < endIndex; i++) allTime.push(TWO_DAY_HOURS[i]);
  });

  return { allTime, crossTime };
};

/**
 * 校验"修改某个时段后"的列表是否仍合法。
 * newPeriod 携带 idx，指明替换列表中的第几项；起止相同返回 2，出现重叠返回 3。
 */
export const validateTimePeriod = (
  newPeriod: TimePeriod & { idx: number },
  preTimePeriodList: TimePeriod[]
): { code: TimePeriodValidateCode; crossTime: TimePeriod | null } => {
  const merged = preTimePeriodList.map((item, index) =>
    index === newPeriod.idx ? { ...item, ...newPeriod } : item
  );

  if (newPeriod.startTime === newPeriod.endTime) {
    return { code: 2, crossTime: null };
  }

  const { allTime, crossTime } = collectCoveredHours(merged);
  const unique = new Set(allTime);
  return { code: unique.size < allTime.length ? 3 : 1, crossTime };
};

export type PeakValleyValidateResult =
  | { reason: 'normal'; cleaned?: undefined }
  | { reason: 'price'; cleaned?: undefined }
  | { reason: null; cleaned: TimePeriod[] };

/** 保存前的整体校验：常规电价必填、峰谷电价必填；空时段（00~00）保存时剔除 */
export const validatePeakValley = (
  normalPrice: string | undefined,
  peakValleyPrice: TimePeriod[]
): PeakValleyValidateResult => {
  if (normalPrice === '' || normalPrice === undefined) {
    return { reason: 'normal' };
  }
  if (peakValleyPrice.find(item => item.price === '')) {
    return { reason: 'price' };
  }
  return {
    reason: null,
    cleaned: peakValleyPrice.filter(item => !(item.startTime === '00' && item.endTime === '00')),
  };
};

/** 峰谷数量上限（含空时段占位） */
export const MAX_PEAK_VALLEY_COUNT = 5;
