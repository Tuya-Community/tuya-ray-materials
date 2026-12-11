import { PROTOCOL_V2 } from '@/hooks/scheduleProtocol';
import styles from './index.module.less';
import type { ScheduleViewStrategy } from './types';

const scheduleViewStrategies: Record<'legacy' | 'modern', ScheduleViewStrategy> = {
  legacy: {
    alwaysExpanded: false,
    showAreaEdit: true,
    showCollapse: true,
    showHeaderSwitch: false,
    showInlineEdit: true,
    showPeriodSwitch: false,
    showActionMenu: false,
    scheduleList: undefined,
    scheduleItem: undefined,
    scheduleHeader: undefined,
    scheduleInfo: undefined,
    periodTop: undefined,
    period: undefined,
    periodContent: undefined,
    periodAdd: undefined,
    bell: undefined,
    notification: undefined,
    onceReminder: undefined,
  },
  modern: {
    alwaysExpanded: true,
    showAreaEdit: false,
    showCollapse: false,
    showHeaderSwitch: true,
    showInlineEdit: false,
    showPeriodSwitch: true,
    showActionMenu: true,
    scheduleList: styles.scheduleListV2,
    scheduleItem: styles.scheduleItemV2,
    scheduleHeader: styles.scheduleHeaderV2,
    scheduleInfo: styles.scheduleInfoV2,
    periodTop: styles.periodTopV2,
    period: styles.periodV2,
    periodContent: styles.periodContentV2,
    periodAdd: styles.periodAddV2,
    bell: styles.bellV2,
    notification: styles.notificationV2,
    onceReminder: styles.onceReminderV2,
  },
};

export const getScheduleViewStrategy = (version: number) =>
  version >= PROTOCOL_V2 ? scheduleViewStrategies.modern : scheduleViewStrategies.legacy;
