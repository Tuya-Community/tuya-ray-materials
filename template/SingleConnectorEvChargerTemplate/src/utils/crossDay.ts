/**
 * 跨天时段（如 23:00–07:00）能力门控 —— 全项目唯一信源
 *
 * 协议前提：跨天**不改 DP 字节布局**。V1（9B/record）、V2（2B header + 12B/record）
 *   字节零变化，纯靠「endTime < startTime 隐含跨天，结束时刻属于起始日的次日」
 *   这一语义约定表达。hooks/scheduleProtocol.ts 不应因跨天有任何改动。
 *
 * ⚠️ 本文件里的「策略」只管一件事：**允不允许用户新建 / 改成跨天**。
 *    「这条 record 是不是跨天」是语义，恒生效，见 utils/scheduleRing.ts 的
 *    isCrossDayRange。读侧（冲突判定 / 列表展示 / 当前时段判定）一律不吃策略 ——
 *    否则门控关闭后，历史 / 他端写入的跨天数据会被按同日区间错算，静默漏判冲突。
 *
 * 落地策略（产品决策 2026-07-31）：
 *   先按 CROSS_DAY_MIN_VERSION = 1（全开）发体验版灰度小范围验证，
 *   固件对 end < start 的真实行为靠灰度真机实测收敛，再决定是否收紧。
 *   **不考虑存量跨天数据的迁移 / 降级 / 净化** ⇒ 写入侧没有任何放行特判。
 */

import { isCrossDayRange, toMinuteOfDay, type TimeRangeLike } from './scheduleRing';

export type { TimeRangeLike };

/**
 * ★★★ 唯一开关 —— 切策略只改这一行右值 ★★★
 *
 *   1        全量放开（当前产品决策：协议不变，所有版本都支持）
 *   2 / 3    仅该协议版本及以上放开（协议版本见 hooks/scheduleProtocol.ts）
 *   Infinity 紧急全局关闭
 */
export const CROSS_DAY_MIN_VERSION = 1;

/**
 * 门控求值的纯规则（挡位显式注入，便于单测覆盖全矩阵）。
 * 业务代码不要直接调用，走 isCrossDayAllowed。
 */
export function resolveCrossDayAllowed(
  minVersion: number,
  version: number,
  versionKnown: boolean
): boolean {
  if (minVersion <= 1) {
    // 全开：不看 version，也不看 versionKnown
    return true;
  }
  if (!versionKnown) {
    // 版本不可知 → 保守关闭，不在未知设备上放开写入
    return false;
  }
  return version >= minVersion;
}

/**
 * 当前设备是否允许「新建 / 改成」跨天时段。
 *
 * @param version smart_schedule 协议版本（detectVersion 的返回值）
 * @param versionKnown 版本是否可信。**必须由调用方显式给出**：
 *   hooks/useSchedule.ts 在 `!schema || !dpValue || dpValue === 'ff'` 时
 *   硬编码返回 PROTOCOL_V1，也就是「全新设备建第一条定时」这条主路径上
 *   V3 固件也会被判成 V1。不区分「真 V1」与「版本不可知」的话，
 *   任何 minVersion >= 2 的挡位在最需要它的场景永久为关。
 *   判据：versionKnown = !!dpValue && dpValue !== 'ff'（与 useSchedule 同一判据）
 */
export function isCrossDayAllowed(version: number, versionKnown: boolean): boolean {
  return resolveCrossDayAllowed(CROSS_DAY_MIN_VERSION, version, versionKnown);
}

/**
 * 列表行是否要打「次日」角标。
 *
 * 与 isCrossDayRange 的差别：endTime = 00:00 落在跨天分支，但语义是
 * 「起始日 24:00 结束」，不产生任何次日占用，不该打角标。
 *
 * ⚠️ 这是「相对起始日」的判定，只适用于**列表 / 编辑页展示配置本身**。
 *    充电中页「充电将于 XX 结束」那类**相对此刻**的提示不能用本函数 ——
 *    跨天段 23:00–07:00 在 01:30 时真实结束是当天 07:00，
 *    必须由 utils/scheduleOccurrence.ts 算出的 endDayjs 与 now 比日期得出。
 */
export function needsNextDayLabel(range: TimeRangeLike): boolean {
  if (!isCrossDayRange(range)) {
    return false;
  }
  return toMinuteOfDay(range.endHour, range.endMinute) !== 0;
}

/**
 * 时段保存前的合法性判定结果。null = 合法。
 *   'zeroLength'           起止时刻相同，任何策略下都不允许（0 时长 / 24h 语义歧义）
 *   'crossDayNotSupported' 结束早于开始，且当前策略不允许跨天
 */
export type TimeRangeRejection = 'zeroLength' | 'crossDayNotSupported' | null;

/**
 * 写入侧校验（policy 的唯一消费点）。
 *
 * 取代 pages/period-add 里原先的 `startTime >= endTime` 硬拦。
 * 原实现用 'HHmm' 零填充字符串比较，与这里的分钟数比较在数学上等价，
 * 因此「起止相同」这一分支行为完全不变。
 *
 * 无「既有跨天记录未改时间则放行」这类特判 —— 产品决策不考虑存量数据迁移。
 */
export function validateTimeRange(
  range: TimeRangeLike,
  version: number,
  versionKnown: boolean
): TimeRangeRejection {
  const start = toMinuteOfDay(range.startHour, range.startMinute);
  const end = toMinuteOfDay(range.endHour, range.endMinute);

  if (start === end) {
    return 'zeroLength';
  }
  if (end > start) {
    return null;
  }
  return isCrossDayAllowed(version, versionKnown) ? null : 'crossDayNotSupported';
}
