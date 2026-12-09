import React, { useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  View,
  setNavigationBarTitle,
  showLoading,
  hideLoading,
  showToast,
  router,
} from '@ray-js/ray';
import { Button, Field, SwipeCell } from '@ray-js/smart-ui';
import { useDevice } from '@ray-js/panel-sdk';
import Strings from '@/i18n';
import {
  getPeakValleyPrice,
  savePeakValleyPrice,
  getDeviceCurrency,
} from '@tuya-miniapp/cloud-api';
import { useThemeColor } from '@/hooks/panelConfig';
import { svgIcons } from '@/res/svgIcons';
import { replaceCommasAndValidate } from '@/utils';
import { currencySymbol } from '@/utils/currency';
import { validateTimePeriod, validatePeakValley, TimePeriod, MAX_PEAK_VALLEY_COUNT } from './utils';
import TimePicker from './components/TimePicker';
import styles from './index.module.less';

type PriceRow = TimePeriod & { id: number };

const VALIDATE_TIP: Record<number, string> = {
  2: Strings.getLang('start_equal_end_tip'),
  3: Strings.getLang('setting_time_repeat_tip'),
  4: Strings.getLang('setting_compare_time_tip'),
};

/** 峰谷电价页：常规电价 + 最多 5 个峰谷时段（滑动删除、小时选择、跨天重叠校验） */
const EleCostPrice = () => {
  const themeColor = useThemeColor();
  const devId = useDevice(device => device.devInfo.devId);
  const [currentPvIdx, setCurrentPvIdx] = useState(-1);
  const [show, setShow] = useState(false);
  const saving = useRef(false);
  const nextRowId = useRef(0);
  const [currency, setCurrency] = useState('');
  const [normalPrice, setNormalPrice] = useState('');
  const [peakValleyPrice, setPeakValleyPrice] = useState<PriceRow[]>([]);

  useEffect(() => {
    setNavigationBarTitle({ title: Strings.getLang('eleCostPriceTitle') });
    initData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initData = async () => {
    const [pvPrice, currencyCode] = await Promise.all([
      getPeakValleyPrice({ devId }).catch(() => null),
      getDeviceCurrency({ devId }).catch(() => ''),
    ]);
    setCurrency(currencyCode ? currencySymbol(currencyCode) : '');
    setNormalPrice(pvPrice?.config?.normalPrice || '');
    setPeakValleyPrice(
      (pvPrice?.config?.peakValleyPrice || []).map(item => ({ ...item, id: nextRowId.current++ }))
    );
  };

  const onNormalPriceChange = (value: string) => {
    const { replacedInput } = replaceCommasAndValidate(value);
    setNormalPrice(replacedInput);
  };

  const onPeakValleyPriceChange = (index: number, value: string) => {
    const { replacedInput } = replaceCommasAndValidate(value);
    setPeakValleyPrice(prev =>
      prev.map((item, i) => (i === index ? { ...item, price: replacedInput } : item))
    );
  };

  // 点击添加时段：需先填写常规电价
  const onAddInterval = () => {
    if (normalPrice === '') {
      showToast({ title: Strings.getLang('pleaseInputNormalPrice'), icon: 'none', duration: 2000 });
      return;
    }
    const row = { price: '', startTime: '00', endTime: '00', id: nextRowId.current++ };
    setPeakValleyPrice(prev => (prev.length < MAX_PEAK_VALLEY_COUNT ? [...prev, row] : prev));
  };

  const onShowPicker = (index: number) => {
    if (normalPrice === '') {
      showToast({ title: Strings.getLang('pleaseInputNormalPrice'), icon: 'none', duration: 2000 });
      return;
    }
    setShow(true);
    setCurrentPvIdx(index);
  };

  // Picker 确认：先做起止相同与重叠校验
  const onIntervalConfirm = (value: { startTime: string; endTime: string }) => {
    const { code } = validateTimePeriod(
      { ...value, price: '', idx: currentPvIdx },
      peakValleyPrice
    );
    if (code > 1) {
      showToast({ title: VALIDATE_TIP[code], icon: 'none', duration: 2000 });
      return;
    }
    setPeakValleyPrice(prev =>
      prev.map((item, i) => (i === currentPvIdx ? { ...item, ...value } : item))
    );
    setCurrentPvIdx(-1);
    setShow(false);
  };

  /** 合法数字、范围 (0, 9999.99)、最多 3 位小数 */
  const validateValue = (value: string) => {
    const { isValidNumber } = replaceCommasAndValidate(value);
    if (!isValidNumber) {
      showToast({ title: Strings.getLang('costPriceRangeTip'), icon: 'none' });
      return false;
    }
    if (Number(value) <= 0 || Number(value) >= 9999.99) {
      showToast({ title: Strings.getLang('costPriceRangeTip'), icon: 'none' });
      return false;
    }
    if ((value.split('.')[1] || '').length > 3) {
      showToast({ title: Strings.getLang('costPriceDigitalTip'), icon: 'none' });
      return false;
    }
    return true;
  };

  const onSave = async () => {
    if (saving.current || !validateValue(normalPrice)) return;
    if (peakValleyPrice.some(item => !validateValue(item.price))) return;

    const result = validatePeakValley(
      normalPrice,
      peakValleyPrice.map(({ price, startTime, endTime }) => ({ price, startTime, endTime }))
    );
    if (result.reason) {
      const tip =
        result.reason === 'normal'
          ? Strings.getLang('pleaseInputNormalPrice')
          : Strings.getLang('pleaseInputPeakValleyPrice');
      showToast({ title: tip, icon: 'none', duration: 2000 });
      return;
    }

    try {
      saving.current = true;
      showLoading({ title: Strings.getLang('saving') });
      await savePeakValleyPrice({
        devId,
        priceConfig: {
          normalPrice,
          peakValleyPrice: result.cleaned,
        },
      });
      saving.current = false;
      hideLoading();
      router.back();
    } catch (error) {
      saving.current = false;
      hideLoading();
      showToast({ title: Strings.getLang('saveFail'), icon: 'error' });
    }
  };

  const onDeletePVPrice = (index: number) => {
    setPeakValleyPrice(prev => prev.filter((_, i) => i !== index));
  };

  const priceTitle = currency
    ? `${Strings.getLang('elePrice')}(${currency})`
    : Strings.getLang('elePrice');

  const renderPriceField = (
    value: string,
    onInput: (value: string) => void,
    validateOnBlur = false
  ) => (
    <Field
      customStyle={{ minHeight: '112rpx' }}
      labelClass={styles.label}
      label={priceTitle}
      titleWidth="60%"
      placeholder={Strings.getLang('pleaseInput')}
      inputAlign="right"
      border={false}
      adjustPosition
      value={value}
      onInput={e => onInput(e.detail)}
      onBlur={
        validateOnBlur
          ? e => validateValue(replaceCommasAndValidate(e.detail.value).replacedInput)
          : undefined
      }
    />
  );

  return (
    <>
      <ScrollView className={styles.scrollContent} scrollY>
        <View className={styles.content}>
          <View className={styles.title}>{Strings.getLang('normalPriceSetting')}</View>
          <View className={styles.normalCard}>
            {renderPriceField(normalPrice, onNormalPriceChange)}
          </View>
          <View className={styles.title}>{Strings.getLang('peakValleyPriceSetting')}</View>
          {peakValleyPrice.map((item, index) => (
            <View className={styles.period} key={item.id}>
              <SwipeCell
                rightWidth={60}
                slot={{
                  right: (
                    <View className={styles.deleteAction}>
                      <Button
                        icon={svgIcons.close}
                        customStyle={{ color: 'var(--app-M2, #ff4444)' }}
                        onClick={() => onDeletePVPrice(index)}
                      />
                    </View>
                  ),
                }}
              >
                <View className={styles.card}>
                  {renderPriceField(
                    item.price,
                    value => onPeakValleyPriceChange(index, value),
                    true
                  )}
                  <View className={styles.range}>
                    <Button
                      block
                      customClass={styles.rangeButton}
                      onClick={() => onShowPicker(index)}
                    >
                      <View className={styles.rangeValues}>
                        <View>{item.startTime}:00</View>
                        <View className={styles.rangeSeparator}>~</View>
                        <View>{item.endTime}:00</View>
                      </View>
                    </Button>
                  </View>
                </View>
              </SwipeCell>
            </View>
          ))}
          {peakValleyPrice.length < MAX_PEAK_VALLEY_COUNT && (
            <View className={styles.add}>
              <Button block onClick={onAddInterval}>
                {Strings.getLang('addInterval')}
              </Button>
            </View>
          )}
          <View className={styles.save}>
            <Button type="primary" color={themeColor} block onClick={onSave}>
              {Strings.getLang('save')}
            </Button>
          </View>
        </View>
      </ScrollView>
      <TimePicker
        show={show}
        onConfirm={onIntervalConfirm}
        onCancel={() => setShow(false)}
        value={peakValleyPrice[currentPvIdx]}
      />
    </>
  );
};

export default EleCostPrice;
