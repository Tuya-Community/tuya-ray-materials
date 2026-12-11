/**
 * 定时「某一次执行」的绝对时刻判定
 *
 * 为什么需要这一层：
 *   周环模型（utils/scheduleRing.ts）取模掉了「哪一周」，date 位图也表达不了
 *   「结束于今天 07:00 还是明天 07:00」。跨天放开后，「此刻是否处在某个时段内」
 *   第一次变成必须显式计算的量：
 *     - 充电中页要显示「充电将于 XX 结束」（相对此刻的绝对结束时刻）
 *     - 待充电页要区分「定时正在执行中」与「今晚 23:00 才开始」
 *   这两处原先都用「同日区间」假设（time > start && time < end），
 *   跨天段（start > end）在任何时刻都命中不到，会静默失效。
 *
 * 设计约定：
 *   - 纯函数、无副作用，now: Dayjs 显式注入（调用方用 useTimezone().timezoneDayjs()
 *     取设备本地时区，避免手机时区不一致导致跨日错算）
 *   - 时长复用 scheduleRing 的 getRangeDurationMinutes，保持「时长」单一信源
 *   - 星期换算统一走 scheduleDateInference 的 dayjsDayToDateIndex
 *     （dayjs.day() 是 0=周日，项目内 date 索引是 0=周一，
 *      两个页面原先直接用 now.day() 索引 date 数组，是既有的星期错位 bug）
 *   - 「仅一次」（date 全 0）不限定星期：与既有实现的 `once || date[dayIdx]`
 *     短路语义保持一致 —— date 全 0 时面板无法得知固件到底哪天执行，
 *     只能按「任何一天都可能」处理
 */

import dayjs, { Dayjs } from 'dayjs';
import { dayjsDayToDateIndex, isOnceSchedule, resolveEffectiveDate } from './scheduleDateInference';
import { getRangeDurationMinutes, type TimeRangeLike } from './scheduleRing';

/** 一次执行的绝对起止时刻 */
export interface ScheduleOccurrence {
  startDayjs: Dayjs;
  endDayjs: Dayjs;
}

/** 向前回看的天数：跨天段最长 1439 分钟，只可能从「昨天」延续到现在 */
const LOOKBACK_DAYS = 1;
/** 向后查找下一次开始的天数上限：周循环最坏要跨 7 天 */
const LOOKAHEAD_DAYS = 7;

/**
 * 构造「以 baseDay 为起始日」的那一次执行的绝对起止时刻。
 * duration 由调用方算好传入，避免循环内重复计算。
 */
const buildOccurrence = (
  baseDay: Dayjs,
  range: TimeRangeLike,
  durationMinutes: number
): ScheduleOccurrence => {
  const startDayjs = baseDay
    .hour(range.startHour)
    .minute(range.startMinute)
    .second(0)
    .millisecond(0);
  return {
    startDayjs,
    endDayjs: startDayjs.add(durationMinutes, 'minute'),
  };
};

/**
 * 该起始日是否被 date 位图选中。
 * 「仅一次」不限定星期（见文件头说明）。
 */
const isDayEnabled = (day: Dayjs, effectiveDate: (0 | 1)[], isOnce: boolean): boolean => {
  if (isOnce) {
    return true;
  }
  return !!effectiveDate[dayjsDayToDateIndex(day.day())];
};

/**
 * 此刻是否处在该 (date + period) 的某一次执行内；命中时返回该次执行的绝对起止时刻。
 *
 * 判定区间为半开 [start, end)，与冲突判定的区间约定一致。
 * 跨天段会回看**前一天**作为起始日 —— 例如「周一 23:00–07:00」在周二 01:00
 * 处于执行中，其起始日是周一。
 *
 * @param date   schedule 的 date 位图（0=周一 … 6=周日；全 0 表示「仅一次」）
 * @param period 时段（跨天时 end < start）
 * @param now    当前时间（应为设备本地时区的 dayjs 实例）
 * @returns 命中的那一次执行；未处在任何执行内返回 null
 */
export function resolveActiveOccurrence(
  date: (0 | 1)[],
  period: TimeRangeLike,
  now: Dayjs = dayjs()
): ScheduleOccurrence | null {
  const durationMinutes = getRangeDurationMinutes(period);
  if (durationMinutes <= 0) {
    return null;
  }

  const isOnce = isOnceSchedule(date);
  const effectiveDate = resolveEffectiveDate(date, period.startHour, period.startMinute, now);
  const today = now.startOf('day');

  // 起始日候选：今天，以及跨天段可能延续过来的前一天
  const offsets = Array.from({ length: LOOKBACK_DAYS + 1 }, (_, i) => -i);
  const hit = offsets
    .map(offset => today.add(offset, 'day'))
    .filter(baseDay => isDayEnabled(baseDay, effectiveDate, isOnce))
    .map(baseDay => buildOccurrence(baseDay, period, durationMinutes))
    .find(occurrence => !now.isBefore(occurrence.startDayjs) && now.isBefore(occurrence.endDayjs));

  return hit ?? null;
}

/**
 * 下一次「开始」的绝对时刻（严格晚于 now）。
 *
 * 「仅一次」的结果与 scheduleDateInference.inferOnceFiringDayIndex 的规则一致：
 * 起始时刻晚于此刻 → 今天，否则 → 明天。
 *
 * @returns 下一次开始时刻；找不到（如时段非法）返回 null
 */
export function resolveNextStartOccurrence(
  date: (0 | 1)[],
  period: TimeRangeLike,
  now: Dayjs = dayjs()
): Dayjs | null {
  const durationMinutes = getRangeDurationMinutes(period);
  if (durationMinutes <= 0) {
    return null;
  }

  const isOnce = isOnceSchedule(date);
  const effectiveDate = resolveEffectiveDate(date, period.startHour, period.startMinute, now);
  const today = now.startOf('day');

  const offsets = Array.from({ length: LOOKAHEAD_DAYS + 1 }, (_, i) => i);
  const next = offsets
    .map(offset => today.add(offset, 'day'))
    .filter(baseDay => isDayEnabled(baseDay, effectiveDate, isOnce))
    .map(baseDay => buildOccurrence(baseDay, period, durationMinutes).startDayjs)
    .find(startDayjs => startDayjs.isAfter(now));

  return next ?? null;
}

/**
 * 结束时刻是否落在「此刻之后的某一天」，即提示文案要不要标「次日」。
 *
 * ⚠️ 与列表行的 needsNextDayLabel（utils/crossDay.ts，相对**起始日**）语义不同：
 *    跨天段 23:00–07:00 在 01:30 时真实结束是**当天** 07:00，此处应返回 false。
 */
export function isEndOnLaterDay(endDayjs: Dayjs, now: Dayjs): boolean {
  return endDayjs.startOf('day').isAfter(now.startOf('day'));
}
