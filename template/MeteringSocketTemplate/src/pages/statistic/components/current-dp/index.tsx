import React, { useMemo, useState } from 'react';
import { View, Text, onAppShow, onAppHide, offAppShow, offAppHide } from '@ray-js/ray';
import { useDpSchema, useProps, useDevice } from '@ray-js/panel-sdk';
import { Icon } from '@ray-js/smart-ui';
import Strings from '@/i18n';
import { svgIcons } from '@/res/svgIcons';
import { formatCurrentDpList, CurrentDpKey } from '@/utils/statistics';
import { Popover } from '@/components';
import styles from './index.module.less';

const VALUE_FORMAT_KEY: Record<CurrentDpKey, 'powerValue' | 'currentValue' | 'voltageValue'> = {
  power: 'powerValue',
  current: 'currentValue',
  voltage: 'voltageValue',
};

const TITLE_KEY: Record<CurrentDpKey, 'powerTitle' | 'currentTitle' | 'voltageTitle'> = {
  power: 'powerTitle',
  current: 'currentTitle',
  voltage: 'voltageTitle',
};

/** 统计页顶部实时计量行：按 Schema 只展示存在的电流/功率/电压，在线时每 5s 同步一次 DP */
const CurrentDp: React.FC = () => {
  const dpSchema = useDpSchema();
  const { devId, isOnline } = useDevice(device => ({
    devId: device.devInfo.devId,
    isOnline: device.devInfo.isOnline,
  }));
  const dpStates = useProps(states => ({
    cur_power: states.cur_power,
    cur_current: states.cur_current,
    cur_voltage: states.cur_voltage,
  }));
  const [open, setOpen] = useState(false);

  const dpList = useMemo(
    () => formatCurrentDpList(dpSchema, dpStates),
    [dpSchema, dpStates.cur_current, dpStates.cur_power, dpStates.cur_voltage]
  );

  React.useEffect(() => {
    if (!isOnline) return undefined;
    const syncDps = () => {
      ty.device.queryDps({
        deviceId: devId,
        dpIds: [
          dpSchema?.cur_power?.id,
          dpSchema?.cur_current?.id,
          dpSchema?.cur_voltage?.id,
        ].filter((id): id is number => typeof id === 'number'),
        queryType: 1,
      });
    };
    let timer: ReturnType<typeof setInterval>;
    const stopSyncDps = () => {
      clearInterval(timer);
    };
    const startSyncDps = () => {
      stopSyncDps();
      timer = setInterval(syncDps, 5000);
    };

    syncDps();
    startSyncDps();

    onAppShow(startSyncDps);
    onAppHide(stopSyncDps);

    return () => {
      stopSyncDps();
      offAppShow(startSyncDps);
      offAppHide(stopSyncDps);
    };
  }, [isOnline, devId, dpSchema]);

  return (
    <View className={styles.container}>
      {dpList.map(dp => (
        <View key={dp.key} className={styles.text_content}>
          <Text className={styles.dpItem}>{Strings.getLang(TITLE_KEY[dp.key])}</Text>
          <Text className={styles.dpValue}>
            {Strings.formatValue(VALUE_FORMAT_KEY[dp.key], dp.value)}
          </Text>
        </View>
      ))}

      <Popover
        open={open}
        content={Strings.getLang('dpShowTip')}
        onClickOverlay={() => {
          setOpen(false);
        }}
        onClick={() => setOpen(true)}
      >
        <View style={{ width: '40rpx', height: '40rpx' }}>
          <Icon name={svgIcons.info} size="40rpx" color="var(--font-gray-2)" />
        </View>
      </Popover>
    </View>
  );
};

CurrentDp.displayName = 'CurrentDp';

export default CurrentDp;
