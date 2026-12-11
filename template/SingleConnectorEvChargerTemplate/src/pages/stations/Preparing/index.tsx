import React, { FC } from 'react';
import { View } from '@ray-js/ray';
import Product from './Product';
import SwitchTip from './SwitchTip';
import LastChargeInfo from './LastChargeInfo';
import styles from './index.module.less';

const Preparing: FC = () => {
  return (
    <View className={styles.container}>
      <LastChargeInfo />
      <Product />
      <SwitchTip />
    </View>
  );
};

export default Preparing;
