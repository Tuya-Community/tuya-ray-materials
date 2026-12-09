import React from 'react';
import { View } from '@ray-js/ray';
import clsx from 'clsx';
import { useProps, useDpSchema } from '@ray-js/panel-sdk';
import { useSystemInfo } from '@/hooks/useSystemInfo';
import Strings from '@/i18n';
import { formatClock } from '@/utils';
import styles from './index.module.less';

interface IProps {
  style?: React.CSSProperties;
  className?: string;
}

/** 中央开关下方的倒计时提示：仅在开关与倒计时 DP 就绪且倒计时有效时可见 */
const CountdownTip: React.FC<IProps> = props => {
  const { style, className } = props;

  const dpSchema = useDpSchema();
  const sysInfo = useSystemInfo();

  // Schema 存在对应 DP 时才读取（提示只在 countdown_1 存在的设备上渲染）
  const { power, countdown } = useProps(state =>
    dpSchema.countdown_1 ? { power: state.switch_1, countdown: state.countdown_1 } : {}
  );

  const hideCountdown =
    power === null ||
    power === undefined ||
    countdown === null ||
    countdown === undefined ||
    countdown === 0;

  const is24Hour = !!sysInfo?.is24Hour;
  const countdownText = formatClock(new Date(Date.now() + (countdown || 0) * 1000), is24Hour);

  const onOffText = Strings.getLang(power ? 'off' : 'on');

  return (
    <View
      className={clsx(className, styles.textHint)}
      style={{ ...style, visibility: hideCountdown ? 'hidden' : 'inherit' }}
    >
      {Strings.formatValue('countdownTip', countdownText, onOffText)}
    </View>
  );
};

export default CountdownTip;
