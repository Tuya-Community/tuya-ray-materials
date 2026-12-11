import React, { useState } from 'react';
import { hideLoading, View } from '@ray-js/ray';
import { useDevice, useDpSchema } from '@ray-js/panel-sdk';
import { Dialog } from '@ray-js/smart-ui';
import { DpCodes, tabBarConfig, TabBarKey } from '@/config';
import TabBar from '@/components/TabBar';
import NavigationBar from '@/components/NavigationBar';
import GlobalActionSheet from '@/components/action-sheet';
import useHeartbeat from '@/hooks/useHeartbeat';

import Stations from '../stations';
import History from '../history';
import Schedule from '../schedule';
import Setting from '../setting';
import styles from './index.module.less';

export default function Home() {
  useHeartbeat();

  const device = useDevice(model => model.devInfo);
  const schema = useDpSchema();
  const [selectedTab, setSelectedTab] = useState(TabBarKey.stations);
  const hasSchedule = !!schema?.[DpCodes.smart_charger_switch] && !!schema?.[DpCodes.smart_schedule];
  const tabs = tabBarConfig.filter(tab => {
    if (tab.key === TabBarKey.schedule) return hasSchedule;
    return true;
  });
  const activeTab = tabs.some(tab => tab.key === selectedTab) ? selectedTab : TabBarKey.stations;

  return (
    <>
      <View className={styles.homeContainer}>
        <NavigationBar title={device?.name} />
        <TabBar
          value={activeTab}
          dataSource={tabs}
          onItemClick={key => {
            const tab = tabs.find(item => item.key === key);
            if (!tab) return;
            hideLoading();
            setSelectedTab(tab.key);
          }}
        />
        {activeTab === TabBarKey.history && <History key={device?.devId} />}
        {activeTab === TabBarKey.schedule && <Schedule key={device?.devId} onOpenSettings={() => setSelectedTab(TabBarKey.setting)} />}
        {activeTab === TabBarKey.setting && <Setting key={device?.devId} />}
        {activeTab === TabBarKey.stations && <Stations key={device?.devId} />}
      </View>
      <GlobalActionSheet />
      <Dialog id="smart-dialog" />
    </>
  );
}
