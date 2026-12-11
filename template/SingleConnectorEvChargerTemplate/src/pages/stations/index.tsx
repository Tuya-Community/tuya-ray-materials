import React, { FC } from 'react';
import { View } from '@ray-js/ray';
import { useProps } from '@ray-js/panel-sdk';
import { DpCodes, EvseStateCharingValue } from '@/config';
import { FaultPop } from '@/components/fault-pop';
import ChargingDialog from '@/components/charging-dialog';
import Preparing from './Preparing';
import Charing from './Charing';
import styles from './index.module.less';

const Stations: FC = () => {
  const evse_state = useProps(d => d[DpCodes.evse_state]);

  return (
    <>
      <View
        className={
          evse_state === EvseStateCharingValue ? styles.container : styles.preparingContainer
        }
      >
        {evse_state === EvseStateCharingValue ? <Charing /> : <Preparing />}

        {/* fail */}
        <FaultPop />
      </View>

      <ChargingDialog />
    </>
  );
};

export default Stations;
