import React, { useEffect, useRef, useState } from 'react';
import {
  setNavigationBarTitle,
  ScrollView,
  View,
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
  getUnitByIndicatorCode,
  IndicatorCode,
  getDeviceConsumeBudget,
  batchSaveConsumeBudget,
  BudgetDataType,
  DateType,
} from '@tuya-miniapp/cloud-api';
import { formatYmdH } from '@/utils/statistics';
import styles from './index.module.less';

const isValidBudget = (value: string) => value === '' || /^\d{1,5}$/.test(value);

/** 电量预算页：日/周/月三档阈值，整数校验，批量保存 */
const EleUsageWarn = () => {
  const themeColor = useThemeColor();
  const devId = useDevice(device => device.devInfo.devId);
  const [unit, setUnit] = useState('');
  const [form, setForm] = useState<Record<string, string>>({});
  const saving = useRef(false);
  const backTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(backTimer.current), []);

  useEffect(() => {
    setNavigationBarTitle({ title: Strings.getLang('eleUsageWarnTitle') });
    initData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initData = async () => {
    const now = new Date();
    const hour = formatYmdH(now);
    const [budget, usageUnit] = await Promise.all([
      getDeviceConsumeBudget({ devId }).catch(() => []),
      getUnitByIndicatorCode({
        devId,
        indicatorCode: IndicatorCode.EleUsage,
        dateType: DateType.Hour,
        beginDate: hour,
        endDate: hour,
      }).catch(() => ''),
    ]);
    const result: Record<string, string> = {};
    (budget || []).forEach(value => {
      result[value.dateType] = value.budget || '';
    });
    setUnit(usageUnit || '');
    setForm(result);
  };

  const onInput = (dateType: string, value: string) => {
    setForm(prev => ({ ...prev, [dateType]: value }));
  };

  const showInvalidBudget = () =>
    showToast({ title: Strings.getLang('validateFormTip'), icon: 'none' });

  const onSave = async () => {
    if (saving.current) return;
    if (!Object.values(form).every(isValidBudget)) {
      showInvalidBudget();
      return;
    }
    saving.current = true;
    showLoading({ title: Strings.getLang('saving') });
    try {
      await batchSaveConsumeBudget({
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
      backTimer.current = setTimeout(() => {
        saving.current = false;
        router.back();
      }, 2000);
    } catch (error) {
      saving.current = false;
      hideLoading();
      showToast({ title: Strings.getLang('saveFail'), icon: 'error' });
    }
  };

  const itemList = [
    { title: Strings.getLang('dayEleUsage'), dateType: BudgetDataType.Day },
    { title: Strings.getLang('weekEleUsage'), dateType: BudgetDataType.Week },
    { title: Strings.getLang('monthEleUsage'), dateType: BudgetDataType.Month },
  ];

  return (
    <View className={styles.container}>
      <ScrollView className={styles.scrollContent} scrollY>
        <View className={styles.content}>
          <View className={styles.tip}>{Strings.getLang('eleUsageWarnTip')}</View>
          {itemList.map(item => (
            <View key={item.dateType} className={styles.card}>
              <Field
                customStyle={{ minHeight: '112rpx' }}
                labelClass={styles.label}
                label={unit ? `${item.title}(${unit})` : item.title}
                titleWidth="62%"
                placeholder={Strings.getLang('pleaseInput')}
                inputAlign="right"
                type="number"
                border={false}
                adjustPosition
                value={form[item.dateType] || ''}
                onInput={e => onInput(item.dateType, e.detail)}
                onBlur={e => {
                  if (!isValidBudget(e.detail.value)) showInvalidBudget();
                }}
                maxlength={5}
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

export default EleUsageWarn;
