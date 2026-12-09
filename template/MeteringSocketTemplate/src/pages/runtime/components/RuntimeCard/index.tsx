import React from 'react';
import { View, Text } from '@ray-js/ray';
import styles from './index.module.less';

interface IProps {
  title: string;
  data: { value: number; desc: string }[];
}

/** 运行时长卡片：单值大号展示，多值左右分列 */
const RuntimeCard: React.FC<IProps> = props => {
  const { title, data } = props;
  return (
    <View className={styles.card}>
      <Text className={styles.title}>{title}</Text>
      <View className={styles.content}>
        {data.map((item, index) => (
          <View className={styles.statistic} key={`${item.desc}_${index}`}>
            <Text
              className={`${data.length === 1 && styles.value} ${
                data.length > 1 && styles.minValue
              }`}
            >
              {item.value === undefined ? '- -' : item.value.toFixed(1)}
            </Text>
            <Text className={styles.valueDesc}>{item.desc}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

RuntimeCard.displayName = 'RuntimeCard';
export default RuntimeCard;
