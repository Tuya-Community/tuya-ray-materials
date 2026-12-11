import React, { useCallback, useEffect, useState } from 'react';
import Strings from '@/i18n';
import { useActions, useDevice, useProps, utils } from '@ray-js/panel-sdk';
import { Text, View } from '@ray-js/ray';
import { useAdmin } from '@/hooks/useAdmin';
import { Slider, Switch } from '@ray-js/smart-ui';
import { useSelector } from 'react-redux';
import { selectThemeType } from '@/redux/modules/themeSlice';
import { DpCodes } from '@/config';
import FlatListItem from '../FlatListItem';
import styles from './index.module.less';

// Default slider range used when the product provides no usable value or enum schema.
const DEFAULT_CHARGE_LIMIT = { min: 70, max: 100, step: 10 };

function getMaxChargeLimitNumber(value, schema) {
  if (schema?.property?.type === 'value') {
    const { scale } = schema.property;
    return value ? +utils.scaleNumber(scale, value) : DEFAULT_CHARGE_LIMIT.max;
  }

  return +(`${value}`.match(/\d+/)?.[0] ?? DEFAULT_CHARGE_LIMIT.max);
}

function formatMaxChargeLimitProperty(schema) {
  if (schema?.property?.type === 'value') {
    const { min, max, step, scale } = schema.property;
    return {
      min: +utils.scaleNumber(scale, min),
      max: +utils.scaleNumber(scale, max),
      step: +utils.scaleNumber(scale, step),
    };
  }
  if (schema?.property?.type === 'enum') {
    // Order enum codes such as `80_percent` by their numeric value while retaining the original code for writes.
    const values = (schema.property.range || [])
      .map(item => ({ number: `${item}`.match(/\d+/)?.[0], value: item }))
      .filter(item => item.number != null)
      .sort((a, b) => a.number - b.number);

    if (values.length) {
      return {
        min: +values[0].number,
        max: +values[values.length - 1].number,
        step: values.length > 1 ? +(
          (+values[values.length - 1].number - +values[0].number) /
          (values.length - 1)
        ).toFixed(0) : 1,
        values,
      };
    }
  }

  return { ...DEFAULT_CHARGE_LIMIT, values: undefined };
}

export default function ChargeLimit() {
  const [schema1, schema2] = useDevice(d => [
    d.dpSchema[DpCodes.charge_limit_switch],
    d.dpSchema[DpCodes.max_charge_limit],
  ]);
  const [charge_limit_switch, max_charge_limit] = useProps(d => [
    d[DpCodes.charge_limit_switch],
    d[DpCodes.max_charge_limit],
  ]);

  const isAdmin = useAdmin();
  const actions = useActions();
  const theme = useSelector(selectThemeType);

  const { min, max, step, values } = formatMaxChargeLimitProperty(schema2);

  const [sliderValue, setSliderValue] = useState(
    getMaxChargeLimitNumber(max_charge_limit, schema2)
  );

  const handleOnChange = useCallback(e => {
    actions[DpCodes.charge_limit_switch].set(e.detail);
  }, []);

  function handleOnValueChange(val) {
    setSliderValue(val);

    actions[DpCodes.max_charge_limit].set(
      values?.length
        ? values.find(item => `${item.number}` === `${val}`)?.value
        : Math.round(val * 10 ** ((schema2?.property as { scale?: number })?.scale || 0))
    );
  }

  useEffect(() => {
    setSliderValue(getMaxChargeLimitNumber(max_charge_limit, schema2));
  }, [max_charge_limit]);

  if (!schema1 && !schema2) return null;

  return (
    <View>
      <FlatListItem
        title={
          <>
            {Strings.getLang('templateChargeLimit')}
            {!!charge_limit_switch && (
              <>
                <Text>·</Text>
                <Text className={styles.highlight}>{sliderValue}%</Text>
              </>
            )}
          </>
        }
        Action={
          schema1 ? (
            <Switch checked={charge_limit_switch} disabled={!isAdmin} onChange={handleOnChange} />
          ) : undefined
        }
      />
      {(charge_limit_switch || !schema1) && !!schema2 && (
        <View className={styles.slider}>
          <Slider
            disabled={!isAdmin}
            isShowTicks
            step={step}
            min={min}
            max={max}
            minTrackColor="var(--main-theme)"
            value={sliderValue}
            onChange={value => setSliderValue(value)}
            onAfterChange={value => handleOnValueChange(value)}
            maxTrackHeight="12px"
            minTrackHeight="12px"
            maxTrackRadius="6px"
            tickRadius="4px"
            tickHeight="6px"
            tickWidth="6px"
            thumbHeight="30px"
            thumbWidth="30px"
            minTrackTickColor="#fff"
            maxTrackTickColor={theme === 'dark' ? '#fff' : 'rgba(0, 0, 0, 0.2)'}
          />
        </View>
      )}
    </View>
  );
}
