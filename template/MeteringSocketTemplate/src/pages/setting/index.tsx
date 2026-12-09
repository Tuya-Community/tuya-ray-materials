import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  Text,
  View,
  setNavigationBarTitle,
  showLoading,
  hideLoading,
  showToast,
  router,
} from '@ray-js/ray';
import { Cell, Switch, Dialog } from '@ray-js/smart-ui';
import { useActions, useDevice, useDpSchema, useProps } from '@ray-js/panel-sdk';
import { cleanDeviceData, getDeviceData, IndicatorCode, DateType } from '@tuya-miniapp/cloud-api';
import Strings from '@/i18n';
import { useThemeColor } from '@/hooks/panelConfig';
import { formatDate } from '@/utils';
import styles from './index.module.less';

/**
 * 设备设置页：按运行时 Schema 动态生成入口（DP 日志 / 上电状态 / 指示灯 / 过充保护 / 童锁），
 * 群组设备隐藏日志与清除入口；产测校准 DP 不进入设置。能源历史数据清除带双步确认。
 */
const Setting = () => {
  const dpSchema = useDpSchema();
  const themeColor = useThemeColor();
  const actions = useActions();
  const dpStates = useProps() as unknown as Record<string, string | boolean>;
  const looseSchema = dpSchema as unknown as Record<string, { code: string }>;

  const devId = useDevice(device => device.devInfo.devId);
  const isGroupDevice = useDevice(device => !!device.devInfo.groupId);
  const [showClearEntry, setShowClearEntry] = useState(false);
  const [dialogStep, setDialogStep] = useState(0);
  const [clearVisible, setClearVisible] = useState(false);

  useEffect(() => {
    setNavigationBarTitle({ title: Strings.getLang('setting') });
    // 公开云包未提供能力查询接口，清除入口显隐按能源取数是否成功判定
    const today = formatDate(new Date());
    getDeviceData({
      devId,
      indicatorCode: IndicatorCode.EleUsage,
      dateType: DateType.Day,
      beginDate: today,
      endDate: today,
    })
      .then(() => setShowClearEntry(true))
      .catch(() => setShowClearEntry(false));
  }, [devId]);

  const onOverchargeChange = (value: boolean) => {
    actions.overcharge_switch.set(value);
  };

  const onChildLockChange = (value: boolean) => {
    actions.child_lock.set(value);
  };

  // 双步确认后的真实清除：成功/失败由接口结果决定
  const onCleanData = async () => {
    showLoading({ title: Strings.getLang('cleaning'), mask: true });
    try {
      await cleanDeviceData({ devId });
      hideLoading();
      showToast({ title: Strings.getLang('cleanSuccess'), icon: 'success', mask: true });
    } catch (error) {
      hideLoading();
      showToast({ title: Strings.getLang('cleanFail'), icon: 'error', mask: true });
    }
  };

  const clearDialogContent = [
    {
      title: Strings.getLang('alert'),
      message: Strings.getLang('alertCostContent'),
    },
    {
      title: Strings.getLang('alert2'),
      message: Strings.getLang('alertCost2Content'),
    },
  ];

  const renderSwitchTitle = (
    title: string,
    checked: boolean,
    onChange: (value: boolean) => void
  ) => (
    <View className={styles.switchTitle}>
      <Text>{title}</Text>
      <Switch activeColor={themeColor} checked={checked} onChange={e => onChange(e.detail)} />
    </View>
  );

  return (
    <ScrollView className={styles.view} scrollY>
      <View className={styles.cards}>
        {/* DP 日志：群组设备不展示 */}
        {!isGroupDevice && (
          <Cell
            customClass={styles.card}
            title={Strings.getLang('dpLog')}
            isLink
            border={false}
            onClick={() => router.push('/dpLog')}
          />
        )}
        {/* 兼容 relay_status 和 relay_status_1 两种上电状态 DP 命名 */}
        {(dpSchema.relay_status || looseSchema.relay_status_1) && (
          <Cell
            customClass={styles.card}
            valueClass={styles.value}
            title={Strings.getDpLang((dpSchema.relay_status || looseSchema.relay_status_1).code)}
            value={Strings.getDpLang(
              (dpSchema.relay_status || looseSchema.relay_status_1).code,
              dpSchema.relay_status ? dpStates.relay_status : dpStates.relay_status_1
            )}
            isLink
            border={false}
            onClick={() => router.push('/relayStatus')}
          />
        )}
        {/* 指示灯状态 */}
        {dpSchema.light_mode && (
          <Cell
            customClass={styles.card}
            valueClass={styles.value}
            title={Strings.getDpLang(dpSchema.light_mode.code)}
            value={Strings.getDpLang(dpSchema.light_mode.code, dpStates.light_mode)}
            isLink
            border={false}
            onClick={() => router.push('/lightMode')}
          />
        )}
        {/* 过充保护 */}
        {dpSchema.overcharge_switch && (
          <Cell
            customClass={styles.card}
            labelClass={styles.label}
            label={Strings.getDpLang(`${dpSchema.overcharge_switch.code}_subtitle`)}
            border={false}
            slot={{
              title: renderSwitchTitle(
                Strings.getDpLang(dpSchema.overcharge_switch.code),
                !!dpStates.overcharge_switch,
                onOverchargeChange
              ),
            }}
          />
        )}
        {/* 童锁开关 */}
        {dpSchema.child_lock && (
          <Cell
            customClass={styles.card}
            labelClass={styles.label}
            label={Strings.getDpLang(
              dpStates.child_lock
                ? `${dpSchema.child_lock.code}_subtitle_true`
                : `${dpSchema.child_lock.code}_subtitle_false`
            )}
            border={false}
            slot={{
              title: renderSwitchTitle(
                Strings.getDpLang(dpSchema.child_lock.code),
                !!dpStates.child_lock,
                onChildLockChange
              ),
            }}
          />
        )}
        {/* 能源历史数据清除（双步确认） */}
        {!isGroupDevice && showClearEntry && (
          <Cell
            customClass={styles.card}
            labelClass={styles.label}
            title={Strings.getLang('clearEleUsageAndCost')}
            label={Strings.getLang('cleanDataTip')}
            clickable
            border={false}
            onClick={() => {
              setDialogStep(0);
              setClearVisible(true);
            }}
          />
        )}
      </View>

      <Dialog
        show={clearVisible}
        showCancelButton
        title={clearDialogContent[dialogStep].title}
        message={clearDialogContent[dialogStep].message}
        confirmButtonText={Strings.getLang('confirm')}
        cancelButtonText={Strings.getLang('cancel')}
        onConfirm={() => {
          if (dialogStep === 0) {
            setDialogStep(1);
            return;
          }
          setDialogStep(0);
          setClearVisible(false);
          onCleanData();
        }}
        onCancel={() => {
          setDialogStep(0);
          setClearVisible(false);
        }}
      />
    </ScrollView>
  );
};

export default Setting;
