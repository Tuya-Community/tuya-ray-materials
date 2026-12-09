import React from 'react';
import clsx from 'clsx';
import { View, Image } from '@ray-js/ray';
import { useProps, useActions } from '@ray-js/panel-sdk';
import res from '@/res';
import { useThemeColor } from '@/hooks/panelConfig';
import { hexToRgb } from '@/utils';
import styles from './index.module.less';

interface IPowerSwitch {
  style?: React.CSSProperties;
  className?: string;
}

/** 中央主开关：320rpx 圆角方形外壳 + 280rpx 内框，前景图固定使用默认素材 */
const PowerSwitch = (props: IPowerSwitch) => {
  const { style, className } = props;
  const switchState = useProps(state => state.switch_1) as boolean;
  const actions = useActions();
  const themeColor = useThemeColor();
  const [r, g, b] = hexToRgb(themeColor);

  return (
    <View
      className={clsx(styles.powerSwitch, className)}
      hoverClassName="opacity-50"
      style={{
        ...style,
        boxShadow: switchState
          ? `0rpx 20rpx 64rpx rgba(${r}, ${g}, ${b}, 0.39)`
          : `0rpx 20rpx 64rpx rgba(211, 211, 211, 0.39)`,
      }}
      onClick={() => {
        actions.switch_1.toggle();
      }}
    >
      <View
        className={styles.bgColor}
        hoverClassName="opacity-50"
        style={{
          background: switchState
            ? `linear-gradient(180deg, rgba(${r}, ${g}, ${b}) 0%, rgba(${r - 10}, ${g - 28}, ${
                b - 15
              }) 100%)`
            : 'linear-gradient(180deg, #E3EDF5 0%, #D8E0E8 100%)',
        }}
      >
        <Image src={res.defaultSwitch} style={{ width: '280rpx', height: '280rpx' }} />
      </View>
    </View>
  );
};

export default PowerSwitch;
