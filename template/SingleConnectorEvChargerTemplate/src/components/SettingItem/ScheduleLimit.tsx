import React, { useCallback, useEffect, useState } from 'react';
import Strings from '@/i18n';
import clsx from 'clsx';
import { Input, View } from '@ray-js/ray';
import { useDevice } from '@ray-js/panel-sdk';
import { DpCodes, SmartScheduleCurrentUnit, SmartSchedulePowerUnit } from '@/config';
import { getScheduleCurrentLimit, getSchedulePowerLimit } from '@/utils/outputLimit';
import { Checkbox, Col, Row, Switch, Tab, Tabs } from '@ray-js/smart-ui';
import { ScheduleCurrentAutoValue, ScheduleEmptyValue } from '@/hooks/useSchedule';
import FlatListItem from '../FlatListItem';
import styles from './ScheduleLimit.module.less';

// const CurrentList = [16, 24, 32, 40, 63, ScheduleCurrentAutoValue];

enum TabEnum {
  current = '1',
  power = '2',
}

export default function ScheduleLimit({ current, power, onSaveableChange }) {
  const currentSchema = useDevice(d => d.dpSchema[DpCodes.charge_cur_set]);
  const powerSchema = useDevice(d => d.dpSchema[DpCodes.charging_power_set]);
  const currentLimit = getScheduleCurrentLimit(currentSchema);
  const powerLimit = getSchedulePowerLimit(powerSchema);

  const [checked, setChecked] = useState(
    !(current === ScheduleEmptyValue && power === ScheduleEmptyValue)
  );
  const [selectType, setSelectType] = useState<TabEnum>(
    power === ScheduleEmptyValue ? TabEnum.current : TabEnum.power
  );
  const [showCurrent, setShowCurrent] = useState(current !== ScheduleEmptyValue ? current : '');
  const [showPower, setShowPower] = useState(power !== ScheduleEmptyValue ? power : '');

  const handleToggle = useCallback(function handleToggle(e) {
    const target = e.detail;
    setChecked(target);
  }, []);

  const handleChangePower = useCallback(event => {
    const name = event.detail.value;
    setShowPower(name);
  }, []);

  useEffect(() => {
    if (!checked) {
      onSaveableChange({ current: ScheduleEmptyValue, power: ScheduleEmptyValue });
    } else {
      // eslint-disable-next-line no-lonely-if
      if (selectType === TabEnum.current) {
        const currentValue = parseInt(showCurrent, 10);
        if (
          showCurrent !== '' &&
          !isNaN(currentValue) &&
          currentValue >= currentLimit.min &&
          currentValue <= currentLimit.max &&
          currentValue !== ScheduleEmptyValue
        ) {
          onSaveableChange({ current: currentValue, power: ScheduleEmptyValue });
        } else {
          onSaveableChange(false);
        }
      } else {
        const powerValue = Number(showPower);
        if (
          showPower !== '' &&
          !isNaN(powerValue) &&
          powerValue >= powerLimit.min &&
          powerValue <= powerLimit.max &&
          powerValue !== ScheduleEmptyValue
        ) {
          onSaveableChange({ current: ScheduleEmptyValue, power: powerValue });
        } else {
          onSaveableChange(false);
        }
      }
    }
  }, [
    checked,
    selectType,
    showCurrent,
    showPower,
    currentLimit.min,
    currentLimit.max,
    powerLimit.min,
    powerLimit.max,
  ]);

  return (
    <>
      <FlatListItem
        title={Strings.getLang('outputLimit')}
        Action={<Switch checked={checked} onChange={handleToggle} />}
        desc={
          checked
            ? selectType === TabEnum.current
              ? `${Strings.getLang('scheduleMaxCurrent')}: ${
                  showCurrent || '-'
                }${SmartScheduleCurrentUnit}`
              : `${Strings.getLang('scheduleMaxPower')}: ${
                  showPower || '-'
                }${SmartSchedulePowerUnit}`
            : Strings.getLang('notSet')
        }
      />
      {checked && (
        <>
          <FlatListItem
            className={styles.item}
            title={Strings.getLang('scheduleMaxCurrent')}
            Action={
              <Checkbox
                iconSize={18}
                value={selectType === TabEnum.current}
                onChange={() => setSelectType(TabEnum.current)}
              />
            }
            desc={Strings.getLang('scheduleMaxCurrentDesc')}
          >
            {selectType === TabEnum.current && (
              <View className={styles.box}>
                <View className={styles.inputWarp}>
                  <Input
                    value={showCurrent}
                    className={styles.input}
                    onInput={evt => setShowCurrent(evt.detail.value)}
                    placeholder={Strings.formatValue(
                      'scheduleMaxPower_placeholder',
                      currentLimit.min,
                      currentLimit.max,
                      SmartScheduleCurrentUnit
                    )}
                    type="number"
                  />
                  <View className={styles.inputUnit}>{SmartScheduleCurrentUnit}</View>
                </View>
              </View>
            )}
          </FlatListItem>
          <FlatListItem
            className={styles.item}
            title={Strings.getLang('scheduleMaxPower')}
            Action={
              <Checkbox
                iconSize={18}
                value={selectType === TabEnum.power}
                onChange={() => setSelectType(TabEnum.power)}
              />
            }
            desc={Strings.getLang('scheduleMaxPowerDesc')}
          >
            {selectType === TabEnum.power && (
              <View className={styles.box}>
                <View className={styles.inputWarp}>
                  <Input
                    value={showPower}
                    className={styles.input}
                    onInput={handleChangePower}
                    placeholder={Strings.formatValue(
                      'scheduleMaxPower_placeholder',
                      powerLimit.min,
                      powerLimit.max,
                      SmartSchedulePowerUnit
                    )}
                    type="number"
                  />
                  <View className={styles.inputUnit}>{SmartSchedulePowerUnit}</View>
                </View>
              </View>
            )}
          </FlatListItem>
        </>
      )}
    </>
  );
}
