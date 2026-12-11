import React from 'react';
import { Text, View } from '@ray-js/ray';
import { useDevice, useProps, utils } from '@ray-js/panel-sdk';
import { Icon } from '@ray-js/smart-ui';
import clsx from 'clsx';

import { DpCodes } from '@/config';
import Strings from '@/i18n';
import { charge } from '@/res/icons';
import styles from './RecordInfo.module.less';

interface Props {
  isSupportSoC: boolean;
  className?: string;
}

export default function RecordInfo({ isSupportSoC, className }: Props) {
  const schema = useDevice(model => model.dpSchema[DpCodes.charge_energy_once]);
  const rawEnergy = useProps(values => values[DpCodes.charge_energy_once]);
  const property = schema?.property;
  const energy =
    typeof rawEnergy === 'number' && Number.isFinite(rawEnergy)
      ? utils.scaleNumber(property?.scale ?? 0, rawEnergy)
      : Strings.getLang('emptySymbol');

  if (isSupportSoC) {
    return (
      <View className={clsx(styles.electricityAndCostSubInfoContainer, className)}>
        <View className={styles.subInfoItem}>
          <Icon name={charge} className={styles.subInfoIcon} />
          <Text className={styles.subInfoText}>{`${energy} ${property?.unit || ''}`}</Text>
        </View>
      </View>
    );
  }

  return (
    <View className={clsx(styles.electricityAndCostMainInfoContainer, className)}>
      <View className={styles.mainInfoItem}>
        <View className={styles.mainInfoIntroduce}>
          <Icon name={charge} className={styles.mainInfoIcon} />
          <Text className={styles.mainInfoText}>{Strings.getLang('electricity')}</Text>
        </View>
        <View className={styles.mainInfoContent}>
          <Text className={styles.mainInfoValue}>{energy}</Text>
          <Text className={styles.mainInfoUnit}>{property?.unit || ''}</Text>
        </View>
      </View>
    </View>
  );
}
