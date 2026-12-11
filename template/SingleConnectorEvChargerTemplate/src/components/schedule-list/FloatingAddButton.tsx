import React from 'react';
import { View } from '@ray-js/ray';
import { Icon } from '@ray-js/smart-ui';
import { Plus as PlusIcon } from '@tuya-miniapp/icons';

import styles from './index.module.less';

interface FloatingAddButtonProps {
  onAdd: () => void;
}

export const FloatingAddButton = ({ onAdd }: FloatingAddButtonProps) => {
  return (
    <View className={styles.addButtonContainer}>
      <View className={styles.addButton} onClick={onAdd}>
        <Icon name={PlusIcon} />
      </View>
    </View>
  );
};
