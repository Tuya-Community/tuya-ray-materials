import type { CardItem } from '@/hooks/useSchedule';

export type SchedulePeriod = Omit<CardItem, 'id' | 'date'>;

export interface ScheduleGroup {
  id: number;
  date: (0 | 1)[];
  period: SchedulePeriod[];
  scheduleEnabled?: boolean;
}

export interface ScheduleViewStrategy {
  alwaysExpanded: boolean;
  showAreaEdit: boolean;
  showCollapse: boolean;
  showHeaderSwitch: boolean;
  showInlineEdit: boolean;
  showPeriodSwitch: boolean;
  showActionMenu: boolean;
  scheduleList?: string;
  scheduleItem?: string;
  scheduleHeader?: string;
  scheduleInfo?: string;
  periodTop?: string;
  period?: string;
  periodContent?: string;
  periodAdd?: string;
  bell?: string;
  notification?: string;
  onceReminder?: string;
}
