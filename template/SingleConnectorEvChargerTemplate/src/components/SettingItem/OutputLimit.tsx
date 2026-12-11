import React, { useCallback } from 'react';
import { View, Text } from '@ray-js/ray';
import { useActions, useDevice, useProps, utils } from '@ray-js/panel-sdk';
import { Checkbox, DialogInstance } from '@ray-js/smart-ui';
import { showToast } from '@ray-js/ray';
import Strings from '@/i18n';
import { DpCodes } from '@/config';
import { getCurrentLimit, getPowerLimit } from '@/utils/outputLimit';
import { useAdmin } from '@/hooks/useAdmin';
import { useHasPowerCurrentOnoff } from '@/hooks/useHasPowerCurrentOnoff';
import FlatListItem from '../FlatListItem';
import styles from './index.module.less';

type OutputLimitMode = 'current' | 'power';

const OutputLimitModeDpValue: Record<OutputLimitMode, string> = {
  current: 'current',
  power: 'power',
};

const PowerCurrentOnoffValues: Record<OutputLimitMode, string> = {
  current: 'current_set_on',
  power: 'power_set_on',
};

export default function OutputLimit() {
  const isAdmin = useAdmin();
  const actions = useActions();
  const outputLimitMode = useProps(
    d =>
      (d as unknown as Record<string, string | undefined> | undefined)?.[DpCodes.output_limit_mode]
  );
  const powerCurrentOnoffValue = useProps(
    d =>
      (d as unknown as Record<string, string | undefined> | undefined)?.[
        DpCodes.Power_Current_onoff
      ]
  );

  const currentSchema = useDevice(d => d.dpSchema[DpCodes.charge_cur_set]);
  const powerSchema = useDevice(d => d.dpSchema[DpCodes.charging_power_set]);

  const currentValue = useProps(d => d?.[DpCodes.charge_cur_set] ?? 0);
  const powerValue = useProps(d => d?.[DpCodes.charging_power_set] ?? 0);

  const hasCurrent = !!currentSchema;
  const hasPower = !!powerSchema;
  const hasPowerCurrentOnoff = useHasPowerCurrentOnoff();
  const showModeSelector = hasPowerCurrentOnoff;

  const currentScale = currentSchema?.property?.scale ?? 0;
  const powerScale = powerSchema?.property?.scale ?? 0;
  const currentUnit = currentSchema?.property?.unit ?? 'A';
  const powerUnit = powerSchema?.property?.unit ?? 'kW';

  let activeType: OutputLimitMode | null = null;
  if (hasPowerCurrentOnoff) {
    if (powerCurrentOnoffValue === PowerCurrentOnoffValues.current) {
      activeType = 'current';
    } else if (powerCurrentOnoffValue === PowerCurrentOnoffValues.power) {
      activeType = 'power';
    }
  } else if (outputLimitMode === OutputLimitModeDpValue.current) {
    activeType = 'current';
  } else if (outputLimitMode === OutputLimitModeDpValue.power) {
    activeType = 'power';
  } else if (hasCurrent && currentValue > 0) {
    activeType = 'current';
  } else if (hasPower && powerValue > 0) {
    activeType = 'power';
  }

  const showCurrentInputDialog = useCallback(() => {
    const { min, max } = getCurrentLimit(currentSchema);
    DialogInstance.input({
      title: Strings.getDpLang(DpCodes.charge_cur_set),
      message: Strings.getLang('currentTips'),
      className: styles.dialogInputTips,
      placeholder: Strings.getLang('common_placehloder'),
      value: currentValue > 0 ? utils.scaleNumber(currentScale, currentValue).toString() : '',
      type: 'digit',
      confirmButtonText: Strings.getLang('dsc_confirm'),
      cancelButtonText: Strings.getLang('cancel'),
      beforeClose: (action, val) => {
        if (action === 'confirm') {
          const inputValue = val ?? '';
          if (/^\d+(\.\d+)?$/.test(inputValue)) {
            const num = Math.round(+inputValue * 10 ** currentScale);
            if (min <= num && num <= max) {
              actions[DpCodes.charge_cur_set].set(num);
              return true;
            }
          }
          showToast({
            icon: 'error',
            title: `${Strings.formatValue(
              'range_num_error',
              utils.scaleNumber(currentScale, min),
              utils.scaleNumber(currentScale, max)
            )}A`,
          });
          return false;
        }
        return true;
      },
    }).catch(() => undefined);
  }, [actions, currentValue, currentScale, currentSchema]);

  const showPowerInputDialog = useCallback(() => {
    const scale = powerScale;
    const { min, max } = getPowerLimit(powerSchema);
    DialogInstance.input({
      title: Strings.getDpLang(DpCodes.charging_power_set),
      message: Strings.getLang('powerTips'),
      className: styles.dialogInputTips,
      placeholder: Strings.getLang('common_placehloder'),
      value: powerValue > 0 ? utils.scaleNumber(scale, powerValue).toString() : '',
      type: 'digit',
      confirmButtonText: Strings.getLang('dsc_confirm'),
      cancelButtonText: Strings.getLang('cancel'),
      beforeClose: (action, val) => {
        if (action === 'confirm') {
          const inputValue = val ?? '';
          if (/^\d+(\.\d+)?$/.test(inputValue)) {
            const num = Math.round(+inputValue * 10 ** scale);
            if (min <= num && num <= max) {
              actions[DpCodes.charging_power_set].set(num);
              return true;
            }
          }
          showToast({
            icon: 'error',
            title: `${Strings.formatValue(
              'range_num_error',
              utils.scaleNumber(scale, min),
              utils.scaleNumber(scale, max)
            )}kW`,
          });
          return false;
        }
        return true;
      },
    }).catch(() => undefined);
  }, [actions, powerValue, powerScale, powerSchema]);

  const showModeSwitchDialog = useCallback(
    (targetType: OutputLimitMode) => {
      const isCurrent = targetType === 'current';
      const scale = isCurrent ? currentScale : powerScale;
      const { min, max } = isCurrent ? getCurrentLimit(currentSchema) : getPowerLimit(powerSchema);
      const dpCode = isCurrent ? DpCodes.charge_cur_set : DpCodes.charging_power_set;
      const currentVal = isCurrent ? currentValue : powerValue;
      const tips = isCurrent ? Strings.getLang('currentTips') : Strings.getLang('powerTips');

      DialogInstance.input({
        title: Strings.getLang('powerCurrentSwitchTitle'),
        message: `${Strings.getLang('powerCurrentSwitchDesc')}\n${tips}`,
        className: styles.dialogInputTips,
        placeholder: Strings.getLang('common_placehloder'),
        value: currentVal > 0 ? utils.scaleNumber(scale, currentVal).toString() : '',
        type: 'digit',
        confirmButtonText: Strings.getLang('dsc_confirm'),
        cancelButtonText: Strings.getLang('cancel'),
        confirmButtonColor: 'var(--main-theme)',
        beforeClose: (action, val) => {
          if (action === 'confirm') {
            const inputValue = val ?? '';
            if (/^\d+(\.\d+)?$/.test(inputValue)) {
              const num = Math.round(+inputValue * 10 ** scale);
              if (min <= num && num <= max) {
                const powerCurrentOnoffAction = (
                  actions as unknown as Record<string, { set?: (value: string) => void }>
                )?.[DpCodes.Power_Current_onoff];
                powerCurrentOnoffAction?.set?.(PowerCurrentOnoffValues[targetType]);
                actions[dpCode].set(num);
                return true;
              }
            }
            showToast({
              icon: 'error',
              title:
                Strings.formatValue(
                  'range_num_error',
                  utils.scaleNumber(scale, min),
                  utils.scaleNumber(scale, max)
                ) + (isCurrent ? 'A' : 'kW'),
            });
            return false;
          }
          return true;
        },
      }).catch(() => undefined);
    },
    [actions, currentValue, powerValue, currentScale, powerScale, currentSchema, powerSchema]
  );

  const handleEditCurrent = useCallback(() => {
    if (!isAdmin) return;
    if (hasPowerCurrentOnoff) {
      if (activeType !== 'current') {
        showModeSwitchDialog('current');
      } else {
        showCurrentInputDialog();
      }
      return;
    }
    showCurrentInputDialog();
  }, [isAdmin, hasPowerCurrentOnoff, activeType, showModeSwitchDialog, showCurrentInputDialog]);

  const handleEditPower = useCallback(() => {
    if (!isAdmin) return;
    if (hasPowerCurrentOnoff) {
      if (activeType !== 'power') {
        showModeSwitchDialog('power');
      } else {
        showPowerInputDialog();
      }
      return;
    }
    showPowerInputDialog();
  }, [isAdmin, hasPowerCurrentOnoff, activeType, showModeSwitchDialog, showPowerInputDialog]);

  const isCurrentInactive = showModeSelector && activeType === 'power';
  const isPowerInactive = showModeSelector && activeType === 'current';

  if (!hasCurrent && !hasPower) return null;

  return (
    <>
      <FlatListItem title={Strings.getLang('outputLimit')} />
      {hasCurrent && (
        <FlatListItem
          className={isCurrentInactive ? styles.outputLimitInactive : undefined}
          title={
            showModeSelector ? (
              <View className={styles.checkboxTitle}>
                <Checkbox
                  iconSize={18}
                  value={activeType === 'current'}
                  onChange={handleEditCurrent}
                />
                <Text>{Strings.getLang('maxCurrent')}</Text>
              </View>
            ) : (
              Strings.getLang('maxCurrent')
            )
          }
          arrow={isAdmin}
          Action={
            <Text className={styles.outputLimitNumValue}>
              {utils.scaleNumber(currentScale, currentValue)}
              {currentUnit}
            </Text>
          }
          onClick={handleEditCurrent}
        />
      )}
      {hasPower && (
        <FlatListItem
          className={isPowerInactive ? styles.outputLimitInactive : undefined}
          title={
            showModeSelector ? (
              <View className={styles.checkboxTitle}>
                <Checkbox iconSize={18} value={activeType === 'power'} onChange={handleEditPower} />
                <Text>{Strings.getLang('maxPower')}</Text>
              </View>
            ) : (
              Strings.getLang('maxPower')
            )
          }
          arrow={isAdmin}
          Action={
            <Text className={styles.outputLimitNumValue}>
              {utils.scaleNumber(powerScale, powerValue)}
              {powerUnit}
            </Text>
          }
          onClick={handleEditPower}
        />
      )}
    </>
  );
}
