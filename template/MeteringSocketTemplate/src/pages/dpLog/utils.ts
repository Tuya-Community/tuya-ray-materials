/**
 * DP 日志的纯逻辑（无 UI 依赖，可被单元测试直接覆盖）：
 * fault=0 过滤、故障位映射、稳定键去重与按日期分组。
 */

export type LogEntry = {
  dpIds: number[];
  value: unknown;
  timestampMs: number;
  timeText: string;
};

/** 过滤故障值为 0 的记录（fault=0 表示无故障，不展示） */
export const filterFaultZero = (list: LogEntry[], faultDpId?: number) => {
  if (!faultDpId) return list;
  return list.filter(entry => {
    if (!entry.dpIds.includes(faultDpId)) return true;
    return `${entry.value}` !== '0';
  });
};

/**
 * 构建 fault bitmap 值到故障文案的映射：
 * label 数组按 bit 位对应，index 0 同时映射到 1。
 */
export const buildFaultLabelMap = (labels: readonly string[] = []) => {
  const result: Record<number, string> = {};
  labels.forEach((item, index) => {
    if (index === 0) {
      result[1] = item;
    }
    result[2 ** index] = item;
  });
  return result;
};

/** 记录稳定键：DP 组合 + 时间戳，用于分页合并去重 */
export const logEntryKey = (entry: LogEntry) => `${entry.dpIds.join(',')}_${entry.timestampMs}`;

/** 按稳定键去重，保留先出现的记录 */
export const dedupeLogs = (list: LogEntry[]) => {
  const seen = new Set<string>();
  return list.filter(entry => {
    const key = logEntryKey(entry);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export type GroupedLogs = { title: string; data: LogEntry[] };

/** 按日期（timeText 的日期部分）分组，保持原有顺序 */
export const groupLogsByDate = (list: LogEntry[]): GroupedLogs[] => {
  const groups: GroupedLogs[] = [];
  const indexByTitle = new Map<string, number>();
  list.forEach(entry => {
    const title = (entry.timeText || '').split(' ')[0] || '';
    const idx = indexByTitle.get(title);
    if (idx === undefined) {
      indexByTitle.set(title, groups.length);
      groups.push({ title, data: [entry] });
    } else {
      groups[idx].data.push(entry);
    }
  });
  return groups;
};

/** 从 timeText 提取 HH:mm 时刻（无 timeText 时回退到时间戳） */
export const logTimeOfday = (entry: LogEntry) => {
  const timePart = (entry.timeText || '').split(' ')[1];
  if (timePart) return timePart;
  const date = new Date(entry.timestampMs);
  return `${`${date.getHours()}`.padStart(2, '0')}:${`${date.getMinutes()}`.padStart(2, '0')}`;
};
