import {
  SmartScheduleCurrentMin,
  SmartScheduleCurrentMax,
  SmartSchedulePowerMin,
  SmartSchedulePowerMax,
} from '@/config';

/** DP schema 的最小结构（只取用 property.min/max/scale）。 */
export type DpSchemaLike =
  | { property?: { min?: number; max?: number; scale?: number } }
  | undefined;

/** 定时协议里 maxCurrent/maxPower 各占单字节，值上限 255。 */
const SCHEDULE_BYTE_MAX = 255;

/**
 * 「最大电流」输入校验区间（raw 整数，即 DP 值空间）。
 * 逐 DP 判定：schema 为默认模板（min=1 且 max=255）或 min/max 缺失时，沿用固定面板限制；
 * 否则采用 schema 协议的 min/max。
 */
export function getCurrentLimit(schema: DpSchemaLike): { min: number; max: number } {
  const min = schema?.property?.min;
  const max = schema?.property?.max;
  const isDefault = min === 1 && max === 255;
  const missing = min == null || max == null;
  if (isDefault || missing) {
    return { min: SmartScheduleCurrentMin, max: SmartScheduleCurrentMax };
  }
  return { min, max };
}

/**
 * 「最大功率」输入校验区间（raw 整数，即 DP 值空间）。
 * 逐 DP 判定：schema 为默认模板（min=0 且 max=99999）或 min/max 缺失时，沿用固定面板限制（×10^scale）；
 * 否则采用 schema 协议的 min/max。
 */
export function getPowerLimit(schema: DpSchemaLike): { min: number; max: number } {
  const min = schema?.property?.min;
  const max = schema?.property?.max;
  const scale = schema?.property?.scale ?? 0;
  const isDefault = min === 0 && max === 99999;
  const missing = min == null || max == null;
  if (isDefault || missing) {
    return { min: SmartSchedulePowerMin * 10 ** scale, max: SmartSchedulePowerMax * 10 ** scale };
  }
  return { min, max };
}

/**
 * raw 区间 → 定时显示单位整数区间：÷10^scale 转显示单位、向下取整，max 再 clamp 到单字节上限 255。
 * 定时协议 maxCurrent/maxPower 是无 scale 的单字节整数，与 OutputLimit 的 raw 值空间不同，故单独转换。
 */
function toScheduleLimit(
  raw: { min: number; max: number },
  scale: number
): { min: number; max: number } {
  const factor = 10 ** scale;
  return {
    min: Math.floor(raw.min / factor),
    max: Math.min(SCHEDULE_BYTE_MAX, Math.floor(raw.max / factor)),
  };
}

/** 定时「最大电流」显示单位整数区间（单字节，无 scale）。 */
export function getScheduleCurrentLimit(schema: DpSchemaLike): { min: number; max: number } {
  const scale = schema?.property?.scale ?? 0;
  return toScheduleLimit(getCurrentLimit(schema), scale);
}

/** 定时「最大功率」显示单位整数区间（单字节，无 scale）。 */
export function getSchedulePowerLimit(schema: DpSchemaLike): { min: number; max: number } {
  const scale = schema?.property?.scale ?? 0;
  return toScheduleLimit(getPowerLimit(schema), scale);
}
