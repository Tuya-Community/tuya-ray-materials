import Strings from '@/i18n';
import { needsNextDayLabel } from './crossDay';
import { formatHHMM, formatPeriodRange, type PeriodLike } from './scheduleConflict';

export const JsonUtil = {
  parseJSON(str) {
    let rst;
    if (str && {}.toString.call(str) === '[object String]') {
      try {
        rst = JSON.parse(str);
      } catch (e) {
        try {
          // eslint-disable-next-line
          rst = eval(`(${str})`);
        } catch (e2) {
          rst = str;
        }
      }
    } else {
      rst = typeof str === 'undefined' ? {} : str;
    }

    return rst;
  },
};

export const minuteCountToString = (hour, minute, is24h = false): string => {
  const minutes = minute || 0;
  let hours = hour || 0;
  let isAM = true;

  if (!is24h) {
    if (hours % 24 === 0) {
      hours = 12;
    } else if (hours >= 12) {
      isAM = false;
      if (hours > 12) {
        hours -= 12;
      }
    }
  }

  const time = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  return is24h ? time : Strings.formatValue(isAM ? 'am_value' : 'pm_value', time);
};

const UNIX_MILLISECONDS_DIGITS = 13;
const UNIX_SECONDS_DIGITS = 10;

/** Firmware may send the start time as Unix seconds or milliseconds. Normalize those forms for dayjs. */
export function getTimeValue(value) {
  const digits = `${value}`.length;
  if (digits === UNIX_MILLISECONDS_DIGITS) return +value;
  if (digits === UNIX_SECONDS_DIGITS) return +`${value}000`;
  return value;
}

export function formatTime(hour, minute) {
  return `${hour.toString(10).padStart(2, '0')}${minute.toString(10).padStart(2, '0')}`;
}

/**
 * 时段区间的展示文案，跨天时标注「次日」。
 *
 * 非跨天：`09:00-18:00`
 * 跨天：  `23:00-次日07:00` / `23:00-07:00 (next day)`
 *
 * 与 scheduleConflict.formatPeriodRange 的分工：后者是不带 i18n 的纯文本拼接
 * （其输出已被单测锚定，不改），本函数在其之上叠加「次日」语义。
 * 弹窗 / 列表等需要用户理解「结束在次日」的地方都应该用本函数。
 */
export function formatPeriodRangeText(period: PeriodLike): string {
  if (!needsNextDayLabel(period)) {
    return formatPeriodRange(period);
  }
  return Strings.formatValue(
    'schedule_crossDayRange',
    formatHHMM(period.startHour, period.startMinute),
    formatHHMM(period.endHour, period.endMinute)
  );
}

export function formatTimezone(timezone) {
  if (timezone) {
    const [, a, b, c] = `${timezone}`.match(/^([-+])(\d+):(\d+)/);

    return `${a}${b.padStart(2, '0')}:${c.padStart(2, '0')}`;
  }

  return '';
}

/**
 * 数值型dp值转真实值
 * @param code dp code
 * @param value 值
 */
export const convertDpToValue = (value: number, dpSchema: any) => {
  let result = value;
  try {
    const {
      property: { scale = 0, min = 0, max = 100 },
    } = dpSchema;
    const temp = Math.min(max, Math.max(min, value));
    const divide = 10 ** scale;
    // 保留scale位小数
    const decimalValue = Math.round((temp / divide) * divide) / divide;
    result = Number(decimalValue.toFixed(scale));
  } catch {
    console.warn('Failed to convert DP value');
  }
  return result;
};
