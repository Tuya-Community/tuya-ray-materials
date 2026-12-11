import React from 'react';
import { Image, View } from '@ray-js/ray';
import productImage from '@/res/production.png';
import styles from './Product.module.less';

export default function Product() {
  return (
    <View className={styles.productImageContainer}>
      <Image src={productImage} mode="widthFix" className={styles.productImage} />
    </View>
  );
}
