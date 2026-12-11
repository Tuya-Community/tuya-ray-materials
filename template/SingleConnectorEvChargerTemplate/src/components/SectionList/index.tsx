import { View } from '@ray-js/components';
import React, { FC } from 'react';
import clsx from 'clsx';
import FlatList, { FlatListProps } from '../FlatList';
import styles from './index.module.less';

const prefix = 'section-list';

type SectionItem = {
  key?: string | number;
  data: FlatListProps['data'];
  [props: string]: any;
};

type SectionListProps = {
  data: SectionItem[];
  className?: string;
  style?: React.CSSProperties;
};

const SectionList: FC<SectionListProps> = ({ data, className, style }) => {
  return (
    <View className={clsx(styles[prefix], className)} style={style}>
      {Array.isArray(data)
        ? data.map(({ key, data: itemData, ...restProps }) => {
            return (
              <FlatList
                {...restProps}
                className={styles[`${prefix}-list`]}
                key={key}
                data={itemData}
              />
            );
          })
        : null}
      <View />
    </View>
  );
};

SectionList.defaultProps = {};

export default SectionList;
