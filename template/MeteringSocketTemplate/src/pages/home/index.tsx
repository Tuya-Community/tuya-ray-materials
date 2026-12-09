import React from 'react';
import { stopPullDownRefresh, usePageEvent, View } from '@ray-js/ray';
import { useDevice } from '@ray-js/panel-sdk';
import { NavBar } from '@ray-js/smart-ui';
import styles from './index.module.less';
import StatisticCards from './components/statistic-cards';
import PowerSwitch from './components/power-switch';
import CountdownTip from './components/countdown-tip';
import LinkCards from './components/link-cards';
import SwitchCard from './components/switch-card';

/** 首页：标题栏 → 摘要卡 → 主开关 + 倒计时提示 → 横向入口卡 → 底部开关 */
const Home = () => {
  const isGroupDevice = useDevice(device => !!device.devInfo.groupId);
  const devName = useDevice(device => device.devInfo.name);

  // 群组设备没有统计卡片组件，下拉刷新需在此直接停止
  usePageEvent('onPullDownRefresh', () => {
    if (isGroupDevice) {
      stopPullDownRefresh();
    }
  });

  return (
    <View className={styles.container}>
      <NavBar
        leftText={devName}
        leftTextType="home"
        background="transparent"
        safeAreaInsetTop
        customClass={styles.navBar}
      />
      <View style={{ height: '32rpx' }} />
      {!isGroupDevice && <StatisticCards />}
      <View className={styles.center}>
        <PowerSwitch style={{ marginBottom: '42rpx' }} />
        <CountdownTip />
      </View>
      <View className={styles.footer}>
        <LinkCards style={{ marginBottom: '24rpx' }} />
        <SwitchCard />
      </View>
    </View>
  );
};

export default Home;
