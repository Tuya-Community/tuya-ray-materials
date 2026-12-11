import Strings from '@/i18n';
import type { CardItem } from '@/hooks/useSchedule';
import type { SchedulePeriod } from './types';

export const loopsToWeekStrings = (loops: (1 | 0)[]) => {
  const showIndex = loops.map((d, index) => (d === 1 ? index : -1)).filter(d => d !== -1);
  if (showIndex.length === 0) {
    return Strings.getLang('onlyOnce');
  }
  if (showIndex.length > 3) {
    return showIndex
      .map(i => Strings.getLang(`dsc_week_short_${(i + 1) % 7}` as 'dsc_week_short_1'))
      .join(' ');
  }

  return showIndex
    .map(i => Strings.getLang(`dsc_week_short_m_${(i + 1) % 7}` as 'dsc_week_short_m_1'))
    .join(' ');
};

export const getScheduleKey = (id: number, date: (0 | 1)[]) => `${id}_${date.join('')}`;

export const isSamePeriod = (item: CardItem, scheduleId: number, period: SchedulePeriod) => {
  if (item.id !== scheduleId) {
    return false;
  }

  if (item.periodId != null && period.periodId != null) {
    return item.periodId === period.periodId;
  }

  return item.startHour === period.startHour && item.startMinute === period.startMinute;
};
