import React, { FC, useEffect } from 'react';
import { View } from '@ray-js/ray';
import { useDpSchema, useProps } from '@ray-js/panel-sdk';
import { DpCodes } from '@/config';
import { ChargingDialogInstance } from '@/components/charging-dialog';
import CharingInfo from './CharingInfo';
import StopChargeButton from './StopChargeButton';
import Product from './Product';
import styles from './index.module.less';
import SocInfo from './SocInfo';
import RecordInfo from './RecordInfo';
import TimeInfo from './TimeInfo';

const Charing: FC = () => {
  const get_soc = useProps(d => d[DpCodes.get_soc]);
  const dpSchema = useDpSchema();
  const isSupportSoC = !!get_soc;

  useEffect(() => {
    ChargingDialogInstance.hide();
  }, []);

  return (
    <View className={styles.view}>
      <View className={isSupportSoC ? styles.orderSoc : styles.order}>
        {isSupportSoC && <SocInfo className={styles.soc} />}
        {!!dpSchema[DpCodes.charge_energy_once] && (
          <RecordInfo className={styles.record} isSupportSoC={isSupportSoC} />
        )}

        {!!dpSchema[DpCodes.charge_start_moment] && <TimeInfo className={styles.time} />}
        <Product className={styles.product} isSupportSoC={isSupportSoC} />
      </View>

      <CharingInfo />
      <StopChargeButton />
    </View>
  );
};

export default Charing;
