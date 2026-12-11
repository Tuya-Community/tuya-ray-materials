import { View } from '@ray-js/components';
import React, { FC } from 'react';
import clsx from 'clsx';
import FlatListItem, { FlatListItemProps } from '../FlatListItem';
import styles from './index.module.less';

const prefix = 'flat-list';

export type FlatListProps = {
  data: (FlatListItemProps & {
    Content?: React.ReactElement;
  })[];
  className?: string;
  style?: React.CSSProperties;
};

const FlatList: FC<FlatListProps> = ({ data, className, style }) => {
  return (
    <View className={clsx(styles[prefix], className)} style={style}>
      {Array.isArray(data)
        ? data.map(item => {
            const {
              itemKey,
              title,
              subTitle,
              disabled,
              arrow,
              value,
              theme,
              Action,
              Content,
              children,
              styles: customStyles,
              ...rest
            } = item;
            if (Content) {
              return <View key={itemKey}>{Content}</View>;
            }
            return (
              <FlatListItem
                key={itemKey}
                itemKey={itemKey}
                title={title}
                subTitle={subTitle}
                disabled={disabled}
                arrow={arrow}
                value={value}
                theme={theme}
                Action={Action}
                styles={customStyles}
                {...rest}
              >
                {children}
              </FlatListItem>
            );
          })
        : null}
      <View />
    </View>
  );
};

FlatList.defaultProps = {};

export default FlatList;
