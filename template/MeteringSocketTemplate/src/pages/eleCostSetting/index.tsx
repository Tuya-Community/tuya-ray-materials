import React, { useEffect, useRef, useState } from 'react';
import { setNavigationBarTitle, router, ScrollView, usePageEvent, View } from '@ray-js/ray';
import { Cell, Dialog } from '@ray-js/smart-ui';
import { useDevice } from '@ray-js/panel-sdk';
import Strings from '@/i18n';
import { getDeviceCurrency, getPeakValleyPrice } from '@tuya-miniapp/cloud-api';
import { currencySymbol } from '@/utils/currency';
import styles from './index.module.less';

/**
 * 电费设置聚合页：费用单位 / 峰谷电价 / 电费预算三个入口。
 * 未配置费用单位时，点击返回先弹确认。
 */
const EleCostSetting = () => {
  const devId = useDevice(device => device.devInfo.devId);
  const [currency, setCurrency] = useState('');
  const currencyRef = useRef('');
  const [price, setPrice] = useState('');
  const [exitVisible, setExitVisible] = useState(false);

  useEffect(() => {
    setNavigationBarTitle({ title: Strings.getLang('eleCostSettingTitle') });
    // 自定义导航返回：未配置费用单位时拦截
    ty.setNavigationBarBack({ type: 'custom' });
    ty.onNavigationBarBack(() => {
      if (currencyRef.current === '') {
        setExitVisible(true);
      } else {
        goBack();
      }
    });
  }, []);

  usePageEvent('onShow', () => {
    initData();
  });

  const initData = async () => {
    const [currencyCode, pvPrice] = await Promise.all([
      getDeviceCurrency({ devId }).catch(() => ''),
      getPeakValleyPrice({ devId }).catch(() => null),
    ]);
    setCurrency(currencyCode || '');
    currencyRef.current = currencyCode || '';
    setPrice(pvPrice?.config?.normalPrice || '');
  };

  const goBack = () => {
    // 恢复系统默认返回行为后再后退
    ty.setNavigationBarBack({ type: 'system' });
    ty.navigateBack();
  };

  return (
    <>
      <ScrollView className={styles.scrollContent} scrollY>
        <View className={styles.content}>
          <Cell
            customClass={styles.card}
            valueClass={styles.value}
            title={Strings.getLang('eleCostCurrencyTitle')}
            value={currency ? currencySymbol(currency) : Strings.getLang('noSetting')}
            isLink
            border={false}
            onClick={() => router.push('/eleCostCurrency')}
          />
          <Cell
            customClass={styles.card}
            valueClass={styles.value}
            title={Strings.getLang('eleCostPriceTitle')}
            value={price || Strings.getLang('noSetting')}
            isLink
            border={false}
            onClick={() => router.push('/eleCostPrice')}
          />
          <Cell
            customClass={styles.card}
            valueClass={styles.value}
            title={Strings.getLang('eleCostWarnTitle')}
            isLink
            border={false}
            onClick={() => router.push('/eleCostWarn')}
          />
          {Strings.getLang('elePriceRemind') && (
            <View className={styles.tip}>{Strings.getLang('elePriceRemind')}</View>
          )}
        </View>
      </ScrollView>
      <Dialog
        show={exitVisible}
        showCancelButton
        title={Strings.getLang('tipTitle')}
        message={Strings.getLang('noSettingTip')}
        confirmButtonText={Strings.getLang('confirm')}
        cancelButtonText={Strings.getLang('cancel')}
        onConfirm={() => {
          setExitVisible(false);
          goBack();
        }}
        onCancel={() => {
          setExitVisible(false);
        }}
      />
    </>
  );
};

export default EleCostSetting;
