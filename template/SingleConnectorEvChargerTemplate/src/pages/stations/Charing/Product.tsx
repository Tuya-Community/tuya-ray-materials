import React from 'react';
import { Image, Text, View } from '@ray-js/ray';
import { DpCodes } from '@/config';
import { useDevice, useProps, utils } from '@ray-js/panel-sdk';
import { car, floor, temprature } from '@/res';
import { Icon } from '@ray-js/smart-ui';
import { Play as playIcon } from '@tuya-miniapp/icons';
import clsx from 'clsx';
import Strings from '@/i18n';
import styles from './Product.module.less';

function getMaxChargeLimitNumber(value, schema) {
  if (schema?.property?.type === 'value') {
    const { scale } = schema.property;
    return value ? +utils.scaleNumber(scale, value) : 100;
  }

  return +(`${value}`.match(/\d+/)?.[0] ?? 100);
}

export default function Product({
  isSupportSoC,
  className,
}: {
  isSupportSoC: boolean;
  className?: string;
}) {
  const [schema1, schema2, tempSchema] = useDevice(d => [
    d.dpSchema[DpCodes.battery_percentage],
    d.dpSchema[DpCodes.max_charge_limit],
    d.dpSchema[DpCodes.temp_current],
  ]);
  const battery_percentage = useProps(d => d[DpCodes.battery_percentage]);
  const charge_limit_switch = useProps(d => d[DpCodes.charge_limit_switch]);
  const max_charge_limit = useProps(d => d[DpCodes.max_charge_limit]);
  const temp_current = useProps(d => d[DpCodes.temp_current]);
  const batteryPercentage = utils.scaleNumber(schema1?.property?.scale, battery_percentage);
  const maxChargeLimit = getMaxChargeLimitNumber(max_charge_limit, schema2);

  const showMax = !!charge_limit_switch && maxChargeLimit && maxChargeLimit !== 100;

  const tempShowUnit = tempSchema?.property?.unit;
  const tempShowValue =
    typeof temp_current === 'number' && Number.isFinite(temp_current)
      ? utils.scaleNumber(tempSchema?.property?.scale ?? 0, temp_current)
      : Strings.getLang('emptySymbol');

  return (
    <View className={clsx(styles.productImageContainer, className)}>
      <View className={styles.soc}>
        <View className={styles.socProgressBackground}>
          {isSupportSoC ? (
            <>
              {showMax && (
                <View
                  className={styles.maxSocBg}
                  style={
                    maxChargeLimit
                      ? {
                          width: `${maxChargeLimit}%`,
                        }
                      : undefined
                  }
                />
              )}
              <View
                className={styles.socProgress}
                style={{
                  width: `${batteryPercentage || 0}%`,
                }}
              />
              <View className={styles.socAnimateView} />
            </>
          ) : (
            <View className={styles.socAnimateView} />
          )}
        </View>
        {isSupportSoC && showMax && (
          <View
            className={styles.maxSoc}
            style={
              maxChargeLimit
                ? {
                    width: `${maxChargeLimit}%`,
                  }
                : undefined
            }
          >
            <View className={clsx(styles.maxSocText, maxChargeLimit > 80 && styles.maxSocTextLeft)}>
              <Icon name={playIcon} className={styles.maxSocIcon} />
              <Text>{maxChargeLimit}%</Text>
            </View>
          </View>
        )}
      </View>

      <Image src={floor} mode="heightFix" className={styles.floorImage} />
      <View className={styles.floorLight} />
      <Image src={car} mode="heightFix" className={styles.carImage} />
      <View className={styles.carLight} />

      {!!tempSchema && (
        <View className={styles.tempBadge}>
          <Image src={temprature} className={styles.tempIcon} />
          <Text className={styles.tempText}>
            {tempShowValue}
            {tempShowUnit ? ` ${tempShowUnit}` : ''}
          </Text>
        </View>
      )}
    </View>
  );
}
