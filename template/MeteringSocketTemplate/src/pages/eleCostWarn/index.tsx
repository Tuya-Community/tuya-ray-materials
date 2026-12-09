import React, { useEffect, useRef, useState } from 'react';
import {
  setNavigationBarTitle,
  View,
  ScrollView,
  showLoading,
  hideLoading,
  showToast,
  router,
} from '@ray-js/ray';
import { Button, Field } from '@ray-js/smart-ui';
import { useDevice } from '@ray-js/panel-sdk';
import Strings from '@/i18n';
import { useThemeColor } from '@/hooks/panelConfig';
import {
  getDeviceCurrency,
  getDeviceCostBudget,
  batchSaveCostBudget,
  BudgetDataType,
} from '@tuya-miniapp/cloud-api';
import { replaceCommasAndValidate } from '@/utils';
import { currencySymbol } from '@/utils/currency';
import styles from './index.module.less';

/** 电费预算页：日/周/月三档阈值，货币单位展示，小数范围校验，批量保存 */
const EleCostWarn = () => {
  const themeColor = useThemeColor();
  const devId = useDevice(device => device.devInfo.devId);
  const [unit, setUnit] = useState('');
  const [form, setForm] = useState<Record<string, string>>({});
  const saving = useRef(false);
  const backTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(backTimer.current), []);

  useEffect(() => {
    setNavigationBarTitle({ title: Strings.getLang('eleCostWarnTitle') });
    initData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initData = async () => {
    const [budget, currency] = await Promise.all([
      getDeviceCostBudget({ devId }).catch(() => []),
      getDeviceCurrency({ devId }).catch(() => ''),
    ]);
    const result: Record<string, string> = {};
    (budget || []).forEach(value => {
      result[value.dateType] = value.budget || '';
    });
    setUnit(currency ? currencySymbol(currency) : '');
    setForm(result);
  };

  const onInput = (dateType: string, value: string) => {
    const { replacedInput } = replaceCommasAndValidate(value);
    setForm(prev => ({ ...prev, [dateType]: replacedInput }));
  };

  /** 合法数字、范围 [0, 9999.99)、最多 3 位小数；空值视为未设置 */
  const validateValue = (value: string) => {
    if (value === '') return true;
    const { isValidNumber } = replaceCommasAndValidate(value);
    if (!isValidNumber) {
      showToast({ title: Strings.getLang('costPriceRangeTip'), icon: 'none' });
      return false;
    }
    if (Number(value) < 0 || Number(value) >= 9999.99) {
      showToast({ title: Strings.getLang('costPriceRangeTip'), icon: 'none' });
      return false;
    }
    if ((value.split('.')[1] || '').length > 3) {
      showToast({ title: Strings.getLang('costPriceDigitalTip'), icon: 'none' });
      return false;
    }
    return true;
  };

  const validateForm = () => !Object.values(form).some(value => !validateValue(value));

  const onSave = async () => {
    if (saving.current || !validateForm()) return;
    saving.current = true;
    showLoading({ title: Strings.getLang('saving') });
    try {
      await batchSaveCostBudget({
        devId,
        budgetConfig: Object.entries(form).map(([dateType, budget]) => ({
          dateType: dateType as BudgetDataType,
          budget,
        })),
      });
      hideLoading();
      showToast({
        title: Strings.getLang('saveSuccess'),
        icon: 'success',
      });
      backTimer.current = setTimeout(() => router.back(), 2000);
    } catch (error) {
      saving.current = false;
      hideLoading();
      showToast({ title: Strings.getLang('saveFail'), icon: 'error' });
    }
  };

  const itemList = [
    { title: Strings.getLang('dayEleCost'), dateType: BudgetDataType.Day },
    { title: Strings.getLang('weekEleCost'), dateType: BudgetDataType.Week },
    { title: Strings.getLang('monthEleCost'), dateType: BudgetDataType.Month },
  ];

  return (
    <View className={styles.container}>
      <ScrollView className={styles.scrollContent} scrollY>
        <View className={styles.content}>
          <View className={styles.tip}>{Strings.getLang('eleCostWarnTip')}</View>
          {itemList.map(item => (
            <View key={item.dateType} className={styles.card}>
              <Field
                customStyle={{ minHeight: '112rpx' }}
                labelClass={styles.label}
                label={unit ? `${item.title}(${unit})` : item.title}
                titleWidth="62%"
                placeholder={Strings.getLang('pleaseInput')}
                inputAlign="right"
                type="text"
                border={false}
                adjustPosition
                value={form[item.dateType] || ''}
                onInput={e => onInput(item.dateType, e.detail)}
                onBlur={e => {
                  validateValue(replaceCommasAndValidate(e.detail.value).replacedInput);
                }}
              />
            </View>
          ))}
        </View>
      </ScrollView>
      <View className={styles.footer}>
        <Button type="primary" color={themeColor} block onClick={onSave}>
          {Strings.getLang('save')}
        </Button>
      </View>
    </View>
  );
};

export default EleCostWarn;
