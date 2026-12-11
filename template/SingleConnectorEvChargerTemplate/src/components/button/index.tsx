import React from 'react';
import { View } from '@ray-js/ray';
import clsx from 'clsx';
import styles from './index.module.less';

export interface Props extends React.ComponentProps<typeof View> {
  /**
   * 根节点样式
   */
  style?: React.CSSProperties;
  /**
   * 根节点 className
   */
  className?: string;

  size?: 'small';

  disabled?: boolean;
}

export const Button: React.FC<Props> = props => {
  const { style, className, children, disabled, size, ...rest } = props;
  return (
    <View
      {...rest}
      style={style}
      className={clsx(
        styles.button,
        size === 'small' && styles.small,
        disabled && styles.disabled,
        className
      )}
    >
      {children}
    </View>
  );
};
