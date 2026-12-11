import React from 'react';
import { Image, View } from '@ray-js/ray';
import { Button } from '@ray-js/smart-ui';
import Strings from '@/i18n';
import { scheduleEmpty, scheduleEmptyDark } from '@/res';
import styles from './index.module.less';
import { useSelector } from 'react-redux';
import { selectSystemInfoByKey } from '@/redux/modules/systemInfoSlice';

interface EmptyScheduleProps {
  canManage: boolean;
  onAdd: () => void;
  unavailableReason?: string;
}

export const EmptySchedule = ({ canManage, onAdd, unavailableReason }: EmptyScheduleProps) => {
  const theme = useSelector(selectSystemInfoByKey('theme'));
  let img = scheduleEmpty;
  if (theme === 'dark') {
    img = scheduleEmptyDark;
  }
  return (
    <View className={styles.emptyViewContainer}>
      <Image className={styles.emptyViewImg} mode="aspectFit" src={img} />
      <View className={styles.emptyViewText}>
        {canManage
          ? Strings.getLang('emptyScheduleText')
          : unavailableReason || Strings.getLang('emptyScheduleText_readonly')}
      </View>
      {canManage && (
        <Button className={styles.emptyBtn} type="primary" round onClick={onAdd}>
          {Strings.getLang('emptyScheduleBtn')}
        </Button>
      )}
    </View>
  );
};
