import React, { useCallback, useRef, useState } from 'react';
import { View, Text, navigateTo, router } from '@ray-js/ray';
import { Icon, Loading, Dialog } from '@ray-js/smart-ui';
import { useDevice, useDpSchema } from '@ray-js/panel-sdk';
import { svgIcons } from '@/res/svgIcons';
import Strings from '@/i18n';
import { checkDeviceReachable } from '@/api';
import { sleep } from '@/utils';
import styles from './index.module.less';

interface IProps {
  style?: React.CSSProperties;
}

const SETTING_PATH = '/setting';

/** 定时功能页能力参数按运行时 Schema 存在性判断的结构 */
type TimerSupportSchema = {
  countdown_1?: unknown;
  cycle_time?: unknown;
  random_time?: unknown;
  switch_inching?: unknown;
};

/** 按运行时 Schema 拼接公共定时功能页的能力参数 */
const buildTimerUrl = (path: string, devId: string, schema: TimerSupportSchema) => {
  const params = [`deviceId=${devId}`];
  if (schema.countdown_1) params.push('supportCountdown=y');
  if (schema.cycle_time) params.push('supportCycle=y');
  if (schema.random_time) params.push('supportRandom=y');
  if (schema.switch_inching) params.push('supportInching=y');
  return `functional://ElectricianTimer/${path}?${params.join('&')}`;
};

const LinkCard = (props: {
  icon: 'schedule' | 'countdown' | 'more';
  title: string;
  showLoading?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}) => {
  const [_loading, setLoading] = useState(false);
  const naving = useRef(false);
  const loading = props.showLoading && _loading;
  const timer = useRef<ReturnType<typeof setTimeout>>();

  // 跳转期间忽略重复点击，超过 600ms 展示加载提示
  const onClick = async () => {
    if (naving.current) return;
    naving.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setLoading(true);
    }, 600);
    try {
      await Promise.all([props.onClick?.(), sleep(300)]);
      setLoading(false);
    } catch (error) {
      setLoading(false);
    }
    naving.current = false;
    clearTimeout(timer.current);
  };

  return (
    <View
      className={styles.linkCard}
      hoverClassName={styles.hover}
      onClick={onClick}
      style={props.style}
    >
      {loading ? (
        <Loading size="46rpx" color="var(--font-gray-0)" />
      ) : (
        <Icon name={svgIcons[props.icon]} size="36rpx" color="var(--font-gray-0)" />
      )}
      <Text className={styles.linkText}>{props.title}</Text>
    </View>
  );
};

/** 首页底部横向入口：定时 / 倒计时 / 设置；群组设备仅保留设置 */
const LinkCards: React.FC<IProps> = props => {
  const devId = useDevice(device => device.devInfo.devId);
  const isGroupDevice = useDevice(device => !!device.devInfo.groupId);
  const dpSchema = useDpSchema();
  const [offlineVisible, setOfflineVisible] = useState(false);

  // 跳转前探测设备可达性
  const handleTimerClick = useCallback(
    (url: string) => () =>
      checkDeviceReachable(devId)
        .then(() => {
          navigateTo({ url });
        })
        .catch(() => {
          setOfflineVisible(true);
        }),
    [devId]
  );

  return (
    <View className={styles.container} style={props.style}>
      {!isGroupDevice && (
        <LinkCard
          icon="schedule"
          title={Strings.getLang('schedule')}
          onClick={handleTimerClick(buildTimerUrl('home', devId, dpSchema))}
          showLoading
        />
      )}
      {!isGroupDevice && dpSchema.countdown_1 && (
        <LinkCard
          icon="countdown"
          title={Strings.getLang('countdown')}
          onClick={handleTimerClick(
            `functional://ElectricianTimer/setCountdown?deviceId=${devId}&supportCountdown=y`
          )}
          showLoading
        />
      )}
      <LinkCard
        icon="more"
        title={Strings.getLang('setting')}
        onClick={() => {
          router.push(SETTING_PATH);
        }}
        showLoading={false}
        style={{ marginRight: '0rpx' }}
      />
      <Dialog
        show={offlineVisible}
        title={Strings.getLang('tipTitle')}
        message={Strings.getLang('mqttConnectFailTip')}
        showCancelButton={false}
        confirmButtonText={Strings.getLang('confirm')}
        onConfirm={() => {
          setOfflineVisible(false);
        }}
      />
    </View>
  );
};

LinkCards.displayName = 'LinkCards';

export default LinkCards;
