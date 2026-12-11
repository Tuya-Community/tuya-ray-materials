/**
 * Schedule / Period 冲突判定
 *
 * 设计要点：
 *   - 全部为纯函数，无副作用，便于单元测试
 *   - "仅一次" 定时通过 resolveEffectiveDate 临时展开为具体某天（起始日），
 *     与周循环统一为 (0 | 1)[7] 后再交给周环段模型比较
 *   - **跨天**（endTime < startTime）语义：结束时刻属于起始日的次日。
 *     跨天判定不能走「星期交集 + 日内区间重叠」这套旧公式（结构上不支持跨天，
 *     且会漏判：date=周一 的 23:00–07:00 实际占用周二 00:00–07:00），
 *     改为把 (date, period) 展开为一周时间环上的分钟段两两求交，
 *     详见 utils/scheduleRing.ts
 *   - 端点相接（13:00~14:00 与 14:00~15:00、22:00~06:00 与次日 06:00~08:00）
 *     按业务定义均不算重叠：半开区间约定在平移与环绕拆段下都保持
 *   - **冲突引擎不受跨天能力开关约束**：即使开关关闭，历史数据 / 他端写入
 *     仍可能留下跨天记录，引擎必须始终按跨天语义正确判定。
 *     开关只作用于「用户能不能输入跨天」，见 utils/crossDay.ts
 *   - 时区策略：所有日期/星期推断都通过 dayjs 完成，避免 `new Date()`
 *     引入用户手机时区。`now` 应由调用方使用 useTimezone().timezoneDayjs()
 *     传入设备本地时区的 dayjs 实例。
 */

import dayjs, { Dayjs } from 'dayjs';
import { resolveEffectiveDate } from './scheduleDateInference';
import { expandRingSegments, hasRingOverlap, toMinuteOfDay } from './scheduleRing';

export interface PeriodLike {
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
}

const toMinutes = (h: number, m: number): number => toMinuteOfDay(h, m);

/**
 * 标准区间重叠：[aStart, aEnd) 与 [bStart, bEnd) 是否相交。
 * 端点相接不算重叠。
 *
 * ⚠️ 仅表达「同一天内」的区间重叠，**不支持跨天**（endTime < startTime 时
 *    aEnd < aStart，公式退化为无意义）。跨天场景请用 isPeriodConflict。
 */
export function isTimeOverlap(a: PeriodLike, b: PeriodLike): boolean {
  const aStart = toMinutes(a.startHour, a.startMinute);
  const aEnd = toMinutes(a.endHour, a.endMinute);
  const bStart = toMinutes(b.startHour, b.startMinute);
  const bEnd = toMinutes(b.endHour, b.endMinute);

  return aStart < bEnd && aEnd > bStart;
}

/**
 * 两组 date bit 数组是否存在共同选中的星期。
 *
 * ⚠️ 只回答「星期位图有没有交集」，不含跨天的日维度外溢。
 *    跨天场景请用 isPeriodConflict。
 */
export function hasDayOverlap(dateA: (0 | 1)[], dateB: (0 | 1)[]): boolean {
  if (!dateA || !dateB) {
    return false;
  }
  const length = Math.min(dateA.length, dateB.length);
  for (let i = 0; i < length; i++) {
    if (dateA[i] && dateB[i]) {
      return true;
    }
  }
  return false;
}

/**
 * 判定两个 (date + period) 元组是否会在同一时刻同时触发。
 *
 * 规则：
 *   1. 用 resolveEffectiveDate 把「仅一次」展开为具体某天（起始日），周循环归一化
 *   2. 用 expandRingSegments 把两侧展开为一周时间环上的分钟段
 *      （跨天段跨过午夜继续延伸；越过周日 24:00 时环绕拆两段）
 *   3. 两组段两两标准区间重叠即冲突
 *
 * 向后兼容：非跨天（endTime > startTime）时，段完整落在单个 day block 内，
 * 不同 day block 互斥 ⇒ 环重叠 ⟺ 星期位图有交集且日内区间重叠 ⟺ 旧公式。
 * 已用暴力参考模型对拍：7.5 万非跨天样本与旧实现不一致 0 条。
 *
 * @param dateA   第一个 schedule 的 date 数组
 * @param periodA 第一个 schedule 中要比较的 period 时段
 * @param dateB   第二个 schedule 的 date 数组
 * @param periodB 第二个 schedule 中要比较的 period 时段
 * @param now     当前时间 dayjs 实例（应为设备本地时区，避免毫秒级与跨时区误差），
 *                建议由调用方在校验入口处统一通过 useTimezone() 取一次后传入
 */
export function isPeriodConflict(
  dateA: (0 | 1)[],
  periodA: PeriodLike,
  dateB: (0 | 1)[],
  periodB: PeriodLike,
  now: Dayjs = dayjs()
): boolean {
  const effectiveA = resolveEffectiveDate(dateA, periodA.startHour, periodA.startMinute, now);
  const effectiveB = resolveEffectiveDate(dateB, periodB.startHour, periodB.startMinute, now);

  return hasRingOverlap(
    expandRingSegments(effectiveA, periodA),
    expandRingSegments(effectiveB, periodB)
  );
}

/**
 * 把 (HH, MM) 拼成 "HH:MM" 显示文本。
 */
export function formatHHMM(hour: number, minute: number): string {
  const h = String(hour).padStart(2, '0');
  const m = String(minute).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * 把 period 拼成 "HH:MM-HH:MM" 显示文本。
 */
export function formatPeriodRange(period: PeriodLike): string {
  return `${formatHHMM(period.startHour, period.startMinute)}-${formatHHMM(
    period.endHour,
    period.endMinute
  )}`;
}
