import React from 'react';
import { Image, View } from '@ray-js/ray';
import { ViewProps } from '@ray-js/components/lib/View';
import Strings from '@/i18n';
import { cardBg } from '@/res';
import styles from './index.module.less';

function formartIcNumber(txt: string) {
  return txt.replace(/^(.{4})(.{5})/, '$1 $2 ');
}

export interface Props extends ViewProps {
  content?: string;
}

export const IcCard: React.FC<Props> = props => {
  const { content } = props;

  return (
    <View className={styles.card}>
      <Image className={styles.cardBg} src={cardBg} />
      <View className={styles.cardCode}>{formartIcNumber(content)}</View>
      <View className={styles.cardType}>{Strings.getLang('ic_type')}</View>
    </View>
  );
};
