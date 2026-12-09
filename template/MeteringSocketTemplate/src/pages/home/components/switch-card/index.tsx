import React from 'react';
import clsx from 'clsx';
import { View } from '@ray-js/ray';
import { useProps, useActions } from '@ray-js/panel-sdk';
import { Icon } from '@ray-js/smart-ui';
import { svgIcons } from '@/res/svgIcons';
import { useThemeColor } from '@/hooks/panelConfig';
import styles from './index.module.less';

interface ISwitchCard {
  style?: React.CSSProperties;
}

/** 底部开关卡：与中央主开关操作同一个 switch_1 */
const SwitchCard = (props: ISwitchCard) => {
  const { style } = props;
  const actions = useActions();
  const switchState = useProps(state => state.switch_1);
  const themeColor = useThemeColor();

  return (
    <View
      className={clsx(styles.box, { [styles.active]: switchState })}
      hoverClassName="opacity-50"
      style={style}
      onClick={() => {
        actions.switch_1.toggle();
      }}
    >
      <Icon name={svgIcons.switch} size="48rpx" color={switchState ? '#ffffff' : themeColor} />
    </View>
  );
};

export default SwitchCard;
