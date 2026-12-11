import React, { FC } from 'react';
import clsx from 'clsx';
import { View, Text } from '@ray-js/components';
import { Icon } from '@ray-js/smart-ui';
import { Right as RightIcon } from '@tuya-miniapp/icons';
import styles from './index.module.less';

const prefix = 'flat-list-item';

export type FlatListItemProps = {
  className?: string;
  itemKey?: string | number;
  title?: string | React.ReactElement;
  subTitle?: string;
  desc?: string;
  disabled?: boolean;
  arrow?: boolean;
  value?: string;
  theme?: {
    boardBg?: string;
    fontColor?: string;
    subFontColor?: string;
    descFontColor?: string;
    cellLine?: string;
    cellBg?: string;
    cellRadius?: number;
    margin?: string | number;
    padding?: string | number;
  };
  Action?: string | React.ReactElement;
  children?: React.ReactElement;
  styles?: {
    container?: React.CSSProperties;
    content?: React.CSSProperties;
    contentLeft?: React.CSSProperties;
    contentCenter?: React.CSSProperties;
    contentRight?: React.CSSProperties;
    title?: React.CSSProperties;
    subTitle?: React.CSSProperties;
  };
  onClick?: (key?: string | number) => void;
};

const FlatListItem: FC<FlatListItemProps> = ({
  className,
  itemKey,
  title,
  subTitle,
  desc,
  disabled,
  arrow,
  value,
  theme,
  Action,
  children,
  styles: customStyles,
  onClick,
}) => {
  const { boardBg, cellLine, cellBg, cellRadius, margin, padding } = theme || {};
  const {
    container,
    content,
    contentLeft,
    contentCenter,
    contentRight,
    title: customTitleStyles,
    subTitle: customSubTitleStyles,
  } = customStyles || {};

  const handleOnClick = () => {
    typeof onClick === 'function' && !disabled && onClick(itemKey);
  };

  return (
    <>
      <View
        className={clsx(
          styles[prefix],
          subTitle && styles[`${prefix}-small-padding`],
          disabled && styles[`${prefix}-disabled`],
          className
        )}
        style={{ margin, padding, ...container }}
        onClick={handleOnClick}
      >
        <View className={styles[`${prefix}-left`]} style={contentLeft}>
          {!!title && (
            <View className={styles[`${prefix}-title`]} style={{ ...customTitleStyles }}>
              {title}
            </View>
          )}
          {!!subTitle && (
            <View className={styles[`${prefix}-subTitle`]} style={{ ...customSubTitleStyles }}>
              {subTitle}
            </View>
          )}
        </View>
        <View className={styles[`${prefix}-right`]} style={contentRight}>
          {value ? <Text className={styles[`${prefix}-value`]}>{value}</Text> : null}
          {Action}
        </View>
        {!!arrow && <Icon name={RightIcon} className={styles[`${prefix}-arrow`]} />}
      </View>

      {!!desc && <View className={styles.desc}>{desc}</View>}

      {children}
    </>
  );
};

FlatListItem.defaultProps = {};

export default FlatListItem;
