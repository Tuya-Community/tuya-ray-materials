/**
 * 「仅一次」定时执行日推断（暂行规则，后续可能调整）
 *
 * 暂行规则：
 *   - period 起始时间 <= 当前时间 → 推断为「明天」
 *   - period 起始时间 >  当前时间 → 推断为「今天」
 *
 * 注：等于当前时间归入「明天」，避免边界毫秒级抖动导致定时错过。
 *
 * 输出与 CardItem.date 索引对齐：0=周一, 1=周二, ..., 6=周日
 *
 * 时区策略：
 *   全部基于 dayjs 处理，避免直接调用 `new Date()` / `Date.getHours()` 等原生 API
 *   引入用户手机本地时区。调用方应传入「设备所在时区」的 dayjs 实例
 *   （建议使用 useTimezone().timezoneDayjs() 产出，参见 src/hooks/useTimezone.ts），
 *   不传时回退到 dayjs() 的运行时本地时区。
 *
 * 该模块独立封装、纯函数、无副作用，便于单元测试与替换。
 * 后续若推断规则改动（例如改为"按下一个未被周循环占用的日期"、
 * 或协议升级支持指定日期），仅需替换本文件，调用方接口保持不变。
 */

import dayjs, { Dayjs } from 'dayjs';

/**
 * 把 dayjs.day()（0=周日, 1=周一, ..., 6=周六）
 * 转换为项目内 date 数组索引（0=周一, ..., 6=周日）
 */
export const dayjsDayToDateIndex = (dayjsDay: number): number => (dayjsDay + 6) % 7;

/**
 * 推断「仅一次」定时的执行日索引（0=周一, ..., 6=周日）。
 *
 * @param startHour   period 起始小时（0~23）
 * @param startMinute period 起始分钟（0~59）
 * @param now         当前时间 dayjs 实例。建议由调用方通过 useTimezone()
 *                    取设备本地时区下的 dayjs 实例，未提供时回退到 dayjs()。
 * @returns date 数组索引（0=周一, ..., 6=周日）
 */
export function inferOnceFiringDayIndex(
  startHour: number,
  startMinute: number,
  now: Dayjs = dayjs()
): number {
  const startMinutes = startHour * 60 + startMinute;
  const nowMinutes = now.hour() * 60 + now.minute();

  // 小于或等于当前时间 → 明天；严格大于 → 今天
  const dayOffset = startMinutes <= nowMinutes ? 1 : 0;

  const dayjsDay = (now.day() + dayOffset) % 7;
  return dayjsDayToDateIndex(dayjsDay);
}

/**
 * 把 date 数组（仅一次时为全 0）展开为「具体某天」的 bit 数组。
 * 周循环 date 数组归一化为长度 7 后返回（始终复制，避免外部别名修改）。
 *
 * @param date        原始 date 数组（长度 7，0=周一, ..., 6=周日）
 * @param startHour   period 起始小时
 * @param startMinute period 起始分钟
 * @param now         当前时间 dayjs 实例（应为设备本地时区）
 */
export function resolveEffectiveDate(
  date: (0 | 1)[],
  startHour: number,
  startMinute: number,
  now: Dayjs = dayjs()
): (0 | 1)[] {
  const isOnce = !date || date.length === 0 || date.every(d => d === 0);
  if (isOnce) {
    const dayIndex = inferOnceFiringDayIndex(startHour, startMinute, now);
    const days: (0 | 1)[] = [0, 0, 0, 0, 0, 0, 0];
    days[dayIndex] = 1;
    return days;
  }

  // 周循环：复制并归一化到长度 7，避免外部别名共享 + 兼容历史 8 位写法
  const normalized: (0 | 1)[] = [0, 0, 0, 0, 0, 0, 0];
  const length = Math.min(date.length, 7);
  for (let i = 0; i < length; i++) {
    normalized[i] = date[i] ? 1 : 0;
  }
  return normalized;
}

/**
 * 判断 date 数组是否为「仅一次」。
 * 兼容历史 7 位与可能的 8 位全 0 写法。
 */
export function isOnceSchedule(date: (0 | 1)[]): boolean {
  if (!date || date.length === 0) {
    return true;
  }
  return date.every(d => d === 0);
}

/**
 * 「仅一次」定时倒计时提醒所用的最小 period 形状。
 * 与 SchedulePeriod 字段对齐，便于直接传入，无需在调用方再做映射。
 */
export interface OnceFiringPeriod {
  startHour: number;
  startMinute: number;
  periodEnabled?: boolean;
}

/**
 * 计算「仅一次」定时下一次实际触发时刻（具体到分钟）。
 *
 * 复用 inferOnceFiringDayIndex 的同一套判定规则：
 *   - period 起始时间 >  now 的 HH:MM → 今天
 *   - period 起始时间 <= now 的 HH:MM → 明天
 *
 * 若 schedule 下有多个 period，取所有「已启用」(periodEnabled !== false) 的
 * period 中最早的一次作为下一次触发。
 *
 * @param periods 该 schedule 下的全部 period（来自 SchedulePeriod[]）
 * @param now     当前时间 dayjs 实例（应为设备本地时区）
 * @returns 下一次触发的 dayjs；若无任何已启用 period 则返回 null
 */
export function computeNextOnceFiringDayjs(
  periods: OnceFiringPeriod[],
  now: Dayjs = dayjs()
): Dayjs | null {
  if (!periods || periods.length === 0) {
    return null;
  }

  let next: Dayjs | null = null;
  const nowMinutes = now.hour() * 60 + now.minute();

  // 用 filter + forEach 而不是 for...of + continue：项目 eslint 禁 no-restricted-syntax
  // （for...of 需 regenerator-runtime）与 no-continue，行为与原实现完全一致。
  periods
    .filter(p => p.periodEnabled !== false)
    .forEach(p => {
      const startMinutes = p.startHour * 60 + p.startMinute;
      const dayOffset = startMinutes <= nowMinutes ? 1 : 0;
      const candidate = now
        .startOf('day')
        .add(dayOffset, 'day')
        .hour(p.startHour)
        .minute(p.startMinute)
        .second(0)
        .millisecond(0);

      if (!next || candidate.isBefore(next)) {
        next = candidate;
      }
    });

  return next;
}

/**
 * 「仅一次」定时下一次触发距 now 的「小时 + 分钟」时长。
 *
 * 精度规则：
 *   - 取 next - now 的总分钟数，向上取整（Math.ceil(diffMs / 60000)），下限 1 分钟。
 *     这样能避免出现「0 小时 0 分钟后执行」既不友好又容易被误读为「已错过」的文案，
 *     同时保留分钟级精度，避免单一「小时」粒度在短间隔（如 30 分钟）时被四舍五入到不直观的数字。
 *   - 拆为 { hours, minutes }：hours = Math.floor(totalMin / 60), minutes = totalMin % 60。
 *
 * 返回 null 的情形：
 *   - `computeNextOnceFiringDayjs` 返回 null（空数组 / 全部 period 已禁用）
 *   - next.valueOf() - now.valueOf() <= 0（防御性兜底，规则上 start === now 会被推到明天，
 *     diff 不会 <= 0，但仍保留这条防御性判定）
 *
 * 调用方据 null 决定是否渲染提醒，这是「无启用计划时不展示任何数据」的判定入口。
 *
 * @param periods 该 schedule 下的全部 period
 * @param now     当前时间 dayjs 实例（应为设备本地时区）
 * @returns { hours, minutes }（总分钟数 >= 1）；无启用 period / diff <= 0 时返回 null
 */
export function computeTimeUntilNextOnceFiring(
  periods: OnceFiringPeriod[],
  now: Dayjs = dayjs()
): { hours: number; minutes: number } | null {
  const next = computeNextOnceFiringDayjs(periods, now);
  if (!next) {
    return null;
  }

  const diffMs = next.valueOf() - now.valueOf();
  if (diffMs <= 0) {
    return null;
  }

  const totalMinutes = Math.max(1, Math.ceil(diffMs / (60 * 1000)));
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}
