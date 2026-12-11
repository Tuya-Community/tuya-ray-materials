import React, { FC } from 'react';
import clsx from 'clsx';
import { Button, Text, View } from '@ray-js/ray';
import styles from './index.module.less';

const prefix = 'big-button';

export type BigButtonProps = {
  className?: string;
  disabled?: boolean;
  allowClickWhenDisabled?: boolean;
  background?: string;
  color?: string;
  containerStyle?: React.CSSProperties;
  buttonStyle?: React.CSSProperties;
  textStyle?: React.CSSProperties;
  text?: string;
  children?: string | React.ReactElement;
  onClick?: (key?: string | number) => void;
};

const BigButton: FC<BigButtonProps> = ({
  disabled,
  allowClickWhenDisabled,
  background,
  color,
  className,
  containerStyle,
  buttonStyle,
  textStyle,
  text,
  children,
  onClick,
}) => {
  const handleOnClick = () => {
    if (disabled && !allowClickWhenDisabled) return;
    typeof onClick === 'function' && onClick();
  };

  return (
    <View
      className={clsx(styles[prefix], className)}
      style={containerStyle}
      onClick={handleOnClick}
    >
      <Button
        className={styles[`${prefix}-content`]}
        style={{ background, opacity: disabled ? 0.3 : 1, ...buttonStyle }}
      >
        <Text className={styles[`${prefix}-text`]} style={{ color, ...textStyle }}>
          {text || children}
        </Text>
      </Button>
    </View>
  );
};

BigButton.defaultProps = {
  disabled: false,
  allowClickWhenDisabled: false,
  className: '',
  containerStyle: {},
  buttonStyle: {},
  textStyle: {},
  text: '',
};

export default BigButton;
