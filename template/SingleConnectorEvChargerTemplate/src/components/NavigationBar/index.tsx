import React, { FC, useEffect } from 'react';
import clsx from 'clsx';
import { getSystemInfoSync, hideMenuButton, navigateBack, showMenuButton, usePageEvent } from '@ray-js/ray';
import { View, Text } from '@ray-js/components';
import { Icon } from '@ray-js/smart-ui';
import { Left as LeftIcon } from '@tuya-miniapp/icons';
import styles from './index.module.less';

const prefix = 'navigation-bar';
const navigationBarHeight = 44;
const { statusBarHeight } = getSystemInfoSync();

interface NavigationBarProps {
  className?: string;
  leftElement?: React.ReactNode;
  centerElement?: React.ReactNode;
  rightElement?: React.ReactNode;
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
}

const getElement = (element: React.ReactNode) => {
  return React.isValidElement(element) ? element : null;
};

const NavigationBar: FC<NavigationBarProps> = ({
  className,
  leftElement,
  centerElement,
  rightElement,
  title,
  showBack,
  onBack,
}) => {
  const handleBackClick = () => {
    typeof onBack === 'function' ? onBack() : navigateBack();
  };

  // 只有 首页 有右上角的胶囊
  usePageEvent('onReady', () => {
    !showBack ? showMenuButton() : hideMenuButton();
  });
  useEffect(() => {
    // 兼容处理
    !showBack ? showMenuButton() : hideMenuButton();
  }, []);

  return (
    <View className={clsx(styles[`${prefix}`], className)}>
      <View
        className={clsx(styles[`${prefix}-placeholder`])}
        style={{ height: `${statusBarHeight + navigationBarHeight}px` }}
      />

      <View className={clsx(styles[`${prefix}-real-content`])}>
        <View
          className={clsx(styles[`${prefix}-status-bar`])}
          style={{ height: `${statusBarHeight}px` }}
        />

        <View
          className={clsx(styles[`${prefix}-content`])}
          style={{ height: `${navigationBarHeight}px` }}
        >
          <View className={clsx(styles[`${prefix}-content-left`])}>
            {showBack ? (
              <Icon
                className={clsx(styles[`${prefix}-content-left-arrow`])}
                name={LeftIcon}
                onClick={handleBackClick}
              />
            ) : (
              // <View
              //   className={clsx(styles[`${prefix}-content-left-arrow`])}
              //   onClick={handleBackClick}
              // />
              getElement(leftElement)
            )}
          </View>
          <View
            className={clsx(
              styles[`${prefix}-content-center`],
              showBack && styles[`${prefix}-content-center_small`]
            )}
            style={{ justifyContent: !showBack && !leftElement ? 'flex-start' : 'center' }}
          >
            {title ? (
              <Text className={!showBack && styles.title}>{title}</Text>
            ) : (
              getElement(centerElement)
            )}
          </View>
          <View className={clsx(styles[`${prefix}-content-right`])}>
            {getElement(rightElement)}
          </View>
        </View>
      </View>
    </View>
  );
};

NavigationBar.defaultProps = {
  className: '',
  leftElement: null,
  centerElement: null,
  rightElement: null,
  title: '',
  showBack: false,
  onBack: undefined,
};

export default NavigationBar;
