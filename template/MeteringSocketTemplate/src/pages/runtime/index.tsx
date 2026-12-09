import React, { useEffect, useState } from 'react';
import { setNavigationBarTitle, ScrollView } from '@ray-js/ray';
import { useDevice } from '@ray-js/panel-sdk';
import Strings from '@/i18n';
import { getRuntimeData } from '@/api';
import { DateType } from '@tuya-miniapp/cloud-api';
import { getTodayRange, getCompleteDaysRange } from '@/utils/statistics';
import RuntimeCard from './components/RuntimeCard';
import styles from './index.module.less';

/**
 * 运行时长页：今日、前 7 个完整自然日、前 30 个完整自然日。
 * 以分钟为口径换算为小时，云端返回单位仍需实机核验。
 */
const Runtime = () => {
  const devId = useDevice(device => device.devInfo.devId);
  const [data, setData] = useState({
    today: 0,
    lastSevenDay: 0,
    lastThirtyDay: 0,
  });

  useEffect(() => {
    setNavigationBarTitle({ title: Strings.getLang('runtime') });
    initData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initData = async () => {
    const now = new Date();
    const today = getTodayRange(now);
    const lastSeven = getCompleteDaysRange(now, 7);
    const lastThirty = getCompleteDaysRange(now, 30);
    const [todayData, lastSevenDayData, lastThirtyDayData] = await Promise.all([
      getRuntimeData({ devId, dateType: DateType.Day, ...today }).catch(() => null),
      getRuntimeData({ devId, dateType: DateType.Day, ...lastSeven }).catch(() => null),
      getRuntimeData({ devId, dateType: DateType.Day, ...lastThirty }).catch(() => null),
    ]);
    setData({
      today: todayData?.total ? todayData.total / 60 : 0,
      lastSevenDay: lastSevenDayData?.total ? lastSevenDayData.total / 60 : 0,
      lastThirtyDay: lastThirtyDayData?.total ? lastThirtyDayData.total / 60 : 0,
    });
  };

  return (
    <ScrollView className={styles.container} scrollY>
      <RuntimeCard
        title={Strings.getLang('runtimeTodayTitle')}
        data={[{ desc: Strings.getLang('runtimeTotal'), value: data.today }]}
      />
      <RuntimeCard
        title={Strings.getLang('lastSevenDayTitle')}
        data={[
          { desc: Strings.getLang('runtimeDayAVG'), value: data.lastSevenDay / 7 },
          { desc: Strings.getLang('runtimeTotal'), value: data.lastSevenDay },
        ]}
      />
      <RuntimeCard
        title={Strings.getLang('lastThirtyDayTitle')}
        data={[
          { desc: Strings.getLang('runtimeDayAVG'), value: data.lastThirtyDay / 30 },
          { desc: Strings.getLang('runtimeTotal'), value: data.lastThirtyDay },
        ]}
      />
    </ScrollView>
  );
};

export default Runtime;
