import React, { FC, useMemo } from 'react';
import { ScrollView, Text, View } from '@ray-js/ray';
import Strings from '@/i18n';
import { useDevice, useProps, utils } from '@ray-js/panel-sdk';
import { DpCodes } from '@/config';
import styles from './CharingInfo.module.less';

interface PhaseData {
  label: string;
  power: { value: string; unit: string } | null;
  voltage: { value: string; unit: string } | null;
  current: { value: string; unit: string } | null;
}

function scaleValue(schema: any, value: any): string {
  if (value == null || value === '') {
    return '';
  }
  const scaled =
    schema?.property?.scale != null ? utils.scaleNumber(schema.property.scale, value) : `${value}`;
  const num = Number(scaled);
  if (Number.isFinite(num)) {
    return num.toFixed(1);
  }
  return `${scaled ?? ''}`;
}

const CharingInfo: FC = () => {
  const [powerValue, voltageValue, currentValue] = useProps(d => [
    d[DpCodes.charge_power],
    d[DpCodes.charge_voltage],
    d[DpCodes.charge_current],
  ]);
  const [powerSchema, voltageSchema, currentSchema] = useDevice(d => [
    d.dpSchema[DpCodes.charge_power],
    d.dpSchema[DpCodes.charge_voltage],
    d.dpSchema[DpCodes.charge_current],
  ]);

  const [bVoltageValue, cVoltageValue, bCurrentValue, cCurrentValue, bPowerValue, cPowerValue] =
    useProps(d => [
      d[DpCodes.voltage_current_2],
      d[DpCodes.voltage_current_3],
      d[DpCodes.cur_current_2],
      d[DpCodes.cur_current_3],
      d[DpCodes.B_phase_power],
      d[DpCodes.C_phase_power],
    ]);
  const [
    bVoltageSchema,
    cVoltageSchema,
    bCurrentSchema,
    cCurrentSchema,
    bPowerSchema,
    cPowerSchema,
  ] = useDevice(d => [
    d.dpSchema[DpCodes.voltage_current_2],
    d.dpSchema[DpCodes.voltage_current_3],
    d.dpSchema[DpCodes.cur_current_2],
    d.dpSchema[DpCodes.cur_current_3],
    d.dpSchema[DpCodes.B_phase_power],
    d.dpSchema[DpCodes.C_phase_power],
  ]);

  const isThreePhase = !!bVoltageSchema || !!cVoltageSchema;

  const phases = useMemo<PhaseData[]>(() => {
    if (!isThreePhase) return [];
    return [
      {
        label: Strings.getLang('phaseA'),
        power: powerSchema
          ? { value: scaleValue(powerSchema, powerValue), unit: powerSchema.property.unit }
          : null,
        voltage: voltageSchema
          ? { value: scaleValue(voltageSchema, voltageValue), unit: voltageSchema.property.unit }
          : null,
        current: currentSchema
          ? { value: scaleValue(currentSchema, currentValue), unit: currentSchema.property.unit }
          : null,
      },
      {
        label: Strings.getLang('phaseB'),
        power: bPowerSchema
          ? { value: scaleValue(bPowerSchema, bPowerValue), unit: bPowerSchema.property.unit }
          : null,
        voltage: bVoltageSchema
          ? { value: scaleValue(bVoltageSchema, bVoltageValue), unit: bVoltageSchema.property.unit }
          : null,
        current: bCurrentSchema
          ? { value: scaleValue(bCurrentSchema, bCurrentValue), unit: bCurrentSchema.property.unit }
          : null,
      },
      {
        label: Strings.getLang('phaseC'),
        power: cPowerSchema
          ? { value: scaleValue(cPowerSchema, cPowerValue), unit: cPowerSchema.property.unit }
          : null,
        voltage: cVoltageSchema
          ? { value: scaleValue(cVoltageSchema, cVoltageValue), unit: cVoltageSchema.property.unit }
          : null,
        current: cCurrentSchema
          ? { value: scaleValue(cCurrentSchema, cCurrentValue), unit: cCurrentSchema.property.unit }
          : null,
      },
    ];
  }, [
    isThreePhase,
    powerSchema,
    voltageSchema,
    currentSchema,
    bPowerSchema,
    bVoltageSchema,
    bCurrentSchema,
    cPowerSchema,
    cVoltageSchema,
    cCurrentSchema,
    powerValue,
    voltageValue,
    currentValue,
    bPowerValue,
    bVoltageValue,
    bCurrentValue,
    cPowerValue,
    cVoltageValue,
    cCurrentValue,
  ]);

  if (isThreePhase) {
    return (
      <ScrollView className={styles.phaseScrollView} scrollX hideScrollbar enableFlex>
        <View className={styles.phaseContainer}>
          {phases.map(phase => (
            <View key={phase.label} className={styles.phaseCard}>
              <Text className={styles.phaseLabel}>{phase.label}</Text>
              <View className={styles.phaseContent}>
                {phase.power && (
                  <View className={styles.phaseRow}>
                    <Text className={styles.phaseRowLabel}>{Strings.getLang('chargingPower')}</Text>
                    <View className={styles.phaseRowRight}>
                      <Text className={styles.phaseRowValue}>{phase.power.value}</Text>
                      <Text className={styles.phaseRowUnit}>{phase.power.unit}</Text>
                    </View>
                  </View>
                )}
                {phase.voltage && (
                  <View className={styles.phaseRow}>
                    <Text className={styles.phaseRowLabel}>{Strings.getLang('voltage')}</Text>
                    <View className={styles.phaseRowRight}>
                      <Text className={styles.phaseRowValue}>{phase.voltage.value}</Text>
                      <Text className={styles.phaseRowUnit}>{phase.voltage.unit}</Text>
                    </View>
                  </View>
                )}
                {phase.current && (
                  <View className={styles.phaseRow}>
                    <Text className={styles.phaseRowLabel}>{Strings.getLang('current')}</Text>
                    <View className={styles.phaseRowRight}>
                      <Text className={styles.phaseRowValue}>{phase.current.value}</Text>
                      <Text className={styles.phaseRowUnit}>{phase.current.unit}</Text>
                    </View>
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    );
  }

  return (
    <View className={styles.otherElectricityInfoContainer}>
      {!!powerSchema && (
        <View className={styles.otherInfoItem}>
          <View className={styles.otherInfoLabel}>{Strings.getLang('chargingPower')}</View>
          <View className={styles.otherInfoRight}>
            <Text className={styles.otherInfoValue}>
              {utils.scaleNumber(powerSchema.property.scale, powerValue)}
            </Text>
            <Text className={styles.otherInfoUnit}>{powerSchema.property.unit}</Text>
          </View>
        </View>
      )}
      {!!voltageSchema && (
        <View className={styles.otherInfoItem}>
          <View className={styles.otherInfoLabel}>{Strings.getLang('voltage')}</View>
          <View className={styles.otherInfoRight}>
            <Text className={styles.otherInfoValue}>
              {utils.scaleNumber(voltageSchema.property.scale, voltageValue)}
            </Text>
            <Text className={styles.otherInfoUnit}>{voltageSchema.property.unit}</Text>
          </View>
        </View>
      )}
      {!!currentSchema && (
        <View className={styles.otherInfoItem}>
          <View className={styles.otherInfoLabel}>{Strings.getLang('current')}</View>
          <View className={styles.otherInfoRight}>
            <Text className={styles.otherInfoValue}>
              {utils.scaleNumber(currentSchema.property.scale, currentValue)}
            </Text>
            <Text className={styles.otherInfoUnit}>{currentSchema.property.unit}</Text>
          </View>
        </View>
      )}
    </View>
  );
};

export default CharingInfo;
