import React from 'react';
import { View } from '@ray-js/ray';
import { Icon } from '@ray-js/smart-ui';
import Strings from '@/i18n';
import { edit as editIcon } from '@/res/icons';

import styles from './ScheduleActionMenu.module.less';

interface ScheduleActionMenuProps {
  visible: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export const ScheduleActionMenu = ({
  visible,
  onClose,
  onEdit,
  onDelete,
}: ScheduleActionMenuProps) => {
  if (!visible) {
    return null;
  }

  return (
    <>
      <View className={styles.actionMenuMask} onClick={onClose} />
      <View className={styles.actionMenu}>
        <View className={styles.actionMenuItem} onClick={onEdit}>
          <Icon name={editIcon} className={styles.actionMenuEditIcon} />
          <View>{Strings.getLang('edit')}</View>
        </View>
        <View className={styles.actionMenuItem} onClick={onDelete}>
          <View className={styles.actionMenuDeleteIcon} />
          <View className={styles.actionMenuDeleteText}>{Strings.getLang('delete')}</View>
        </View>
      </View>
    </>
  );
};
