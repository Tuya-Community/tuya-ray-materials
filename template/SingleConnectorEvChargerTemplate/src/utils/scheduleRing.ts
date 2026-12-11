/**
 * 周环分钟段模型（Weekly Ring Minute Segments）
 *
 * 用途：把「星期位图 + 时段」这种带跨天语义的定时表达，展开成一周时间环上的
 *       若干半开区间 [start, end)，从而把「跨天」「跨周边界」全部收敛成
 *       一维标准区间重叠问题，不再需要星期维度的特判。
 *
 * 环定义：
 *   - 一周 = 7 * 1440 = 10080 分钟，环原点 = 周一 00:00
 *     （与项目内 date 数组索引对齐：0=周一 … 6=周日）
 *   - 跨天（endTime < startTime）语义：结束时刻属于「起始日的次日」，
 *     段跨过午夜继续延伸。DP 协议字节零改动，跨天只是这一条语义约定。
 *   - 段越过周日 24:00 时环绕拆成两段（尾段 + 周一头段）
 *
 * 关键不变量：
 *   跨天要求 endMin < startMin ⇒ duration = endMin + 1440 - startMin <= 1439 < 1440。
 *   即任何单条 period 占用严格小于 24 小时。由此可推出两条重要性质：
 *     1) 同一条 (date, period) 展开出的多段之间永不互相重叠
 *        （相邻段间距 1440 > 段长）⇒ 调用方只需在 record 级排除自身，
 *        不必特判「同一条不跟自己比」
 *     2) 每个 day bit 最多产出 1 段，只有周日可能因环绕拆成 2 段 ⇒ 单条最多 8 段
 *
 * 全部纯函数、无副作用、不读时钟、不依赖 dayjs。
 * 「仅一次」的执行日推断在上层（scheduleConflict / scheduleOccurrence）完成。
 */

/** 一小时的分钟数 */
const MINUTES_PER_HOUR = 60;
/** 一天的分钟数 */
export const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
/** 一周的天数（date 数组长度） */
export const DAYS_PER_WEEK = 7;
/** 一周的分钟数，即周环的周长 */
export const MINUTES_PER_WEEK = MINUTES_PER_DAY * DAYS_PER_WEEK;

/** 时段的最小形状，与 PeriodLike / CardItem 字段对齐，可直接传入 */
export interface TimeRangeLike {
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
}

/** 周环上的半开区间 [start, end)，单位分钟，值域 [0, MINUTES_PER_WEEK] */
export interface RingSegment {
  start: number;
  end: number;
}

/**
 * (HH, MM) → 当日分钟偏移。
 * 对脏数据（undefined / null / NaN）按 0 兜底，避免 NaN 污染下游比较。
 */
export const toMinuteOfDay = (hour: number, minute: number): number =>
  (Number(hour) || 0) * MINUTES_PER_HOUR + (Number(minute) || 0);

/** 分钟偏移是否落在合法当日值域 [0, 1439] */
const isValidMinuteOfDay = (value: number): boolean =>
  Number.isFinite(value) && value >= 0 && value < MINUTES_PER_DAY;

/**
 * 是否为跨天时段（结束时刻早于开始时刻 → 结束时刻属于起始日的次日）。
 *
 * 注意：endTime = 00:00 也落在本分支，语义为「起始日的 24:00 结束」，
 *       duration 恰好到午夜、不产生任何次日占用。
 *       所以展示层判断要不要打「次日」角标不能直接用本函数，
 *       用 utils/crossDay.ts 的 needsNextDayLabel。
 */
export function isCrossDayRange(range: TimeRangeLike): boolean {
  if (!range) {
    return false;
  }
  return (
    toMinuteOfDay(range.endHour, range.endMinute) <
    toMinuteOfDay(range.startHour, range.startMinute)
  );
}

/**
 * 时段真实占用时长（分钟）。
 *
 *   end > start  → 当日时长
 *   end < start  → 跨天：end + 1440 - start（数学上必然 <= 1439）
 *   end === start→ 退化，返回 0（视为「不占用任何时间」，不与任何段冲突）
 *
 * 退化语义说明：起止相同在业务上被写入侧校验拦截（validateTimeRange 返回
 * 'zeroLength'），此处只用于兜住历史脏数据 / 他端写入。
 * 若产品后续把「起止相同」定义为整 24 小时，只需把下面 `return 0` 改成
 * `return MINUTES_PER_DAY`（一行）。
 *
 * 越界脏数据（如 V1 遗留的 endHour = 0xff）返回 0，避免展开出跨越多周的
 * 荒谬段而在全局制造假阳。
 */
export function getRangeDurationMinutes(range: TimeRangeLike): number {
  if (!range) {
    return 0;
  }
  const start = toMinuteOfDay(range.startHour, range.startMinute);
  const end = toMinuteOfDay(range.endHour, range.endMinute);
  if (!isValidMinuteOfDay(start) || !isValidMinuteOfDay(end)) {
    return 0;
  }
  if (end > start) {
    return end - start;
  }
  if (end < start) {
    return end + MINUTES_PER_DAY - start;
  }
  return 0;
}

/**
 * 把「单个起始日 + 时段」展开为周环段。
 * 跨过周日 24:00 时环绕拆两段；end 恰好等于 10080 时不拆（避免产出空段 [0,0)）。
 *
 * @param dayIndex 起始日索引，0=周一 … 6=周日
 */
function expandDayToRingSegments(dayIndex: number, range: TimeRangeLike): RingSegment[] {
  if (!Number.isInteger(dayIndex) || dayIndex < 0 || dayIndex >= DAYS_PER_WEEK) {
    return [];
  }
  const duration = getRangeDurationMinutes(range);
  if (duration <= 0) {
    return [];
  }
  const start = dayIndex * MINUTES_PER_DAY + toMinuteOfDay(range.startHour, range.startMinute);
  const end = start + duration;
  if (end <= MINUTES_PER_WEEK) {
    return [{ start, end }];
  }
  return [
    { start, end: MINUTES_PER_WEEK },
    { start: 0, end: end - MINUTES_PER_WEEK },
  ];
}

/**
 * 把「已解析的星期位图 + 时段」展开为周环段集合。
 *
 * @param effectiveDate 已由上层处理过的 date 位图（「仅一次」应先展开为单个具体日，
 *   见 utils/scheduleDateInference.ts 的 resolveEffectiveDate）。
 *   ⚠️ 这里对长度做 min(length, 7) 截断：dpUtils 的 `type:'bit'` 解出来的
 *   date 实测是**长度 8**（0x7f → [1,1,1,1,1,1,1,0]，第 8 位是填充），
 *   若直接传原始 item.date，dayIndex=7 会算出 base=10080 越出环。
 */
export function expandRingSegments(effectiveDate: (0 | 1)[], range: TimeRangeLike): RingSegment[] {
  if (!effectiveDate || effectiveDate.length === 0) {
    return [];
  }
  const length = Math.min(effectiveDate.length, DAYS_PER_WEEK);
  const segments: RingSegment[] = [];
  effectiveDate.slice(0, length).forEach((selected, dayIndex) => {
    if (selected) {
      segments.push(...expandDayToRingSegments(dayIndex, range));
    }
  });
  return segments;
}

/** 标准半开区间重叠。端点相接不算重叠（与既有业务约定一致）。 */
const isRingSegmentOverlap = (a: RingSegment, b: RingSegment): boolean =>
  a.start < b.end && a.end > b.start;

/**
 * 两组周环段是否存在重叠。
 *
 * 无需特判「同一条 (date, period) 展开出的段之间不比较」——
 * 单条内部段永不自重叠（见文件头不变量 1）。
 */
export function hasRingOverlap(segmentsA: RingSegment[], segmentsB: RingSegment[]): boolean {
  if (!segmentsA || !segmentsB) {
    return false;
  }
  return segmentsA.some(a => segmentsB.some(b => isRingSegmentOverlap(a, b)));
}
