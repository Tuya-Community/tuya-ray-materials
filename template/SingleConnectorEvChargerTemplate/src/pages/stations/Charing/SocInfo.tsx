import React from 'react';
import { Text, View } from '@ray-js/ray';
import { DpCodes } from '@/config';
import { useDevice, useProps, utils } from '@ray-js/panel-sdk';
import Strings from '@/i18n';
import clsx from 'clsx';
import styles from './SocInfo.module.less';

const SocInfo = ({ className }: { className?: string }) => {
  const schema = useDevice(d => d.dpSchema[DpCodes.battery_percentage]);
  const battery_percentage = useProps(d => d[DpCodes.battery_percentage]);
  const batteryPercentage = utils.scaleNumber(schema?.property?.scale, battery_percentage);

  return (
    <View className={clsx(styles.socContainer, className)}>
      <Text className={styles.socValue}>{batteryPercentage ?? Strings.getLang('emptySymbol')}</Text>
      <Text className={styles.socUnit}>{schema?.property?.unit || ''}</Text>
    </View>
  );
};

export default SocInfo;
