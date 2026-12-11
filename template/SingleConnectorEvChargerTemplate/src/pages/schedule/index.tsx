import React, { FC } from 'react';
import Strings from '@/i18n';
import { showToast, Text, View } from '@ray-js/ray';
import { Button } from '@ray-js/smart-ui';
import SettingItem from '@/components/SettingItem';
import { useDevice, useProps } from '@ray-js/panel-sdk';
import { DpCodes, EvseStateCharingValue } from '@/config';
import { ScheduleList } from '@/components/schedule-list';
import { useAdmin } from '@/hooks/useAdmin';
import styles from './index.module.less';

const Schedule: FC<{ onOpenSettings: () => void }> = ({ onOpenSettings }) => {
  const isAdmin = useAdmin();
  const schema = useDevice(d => d.dpSchema);
  const smartChargerSwitch = useProps(d => d[DpCodes.smart_charger_switch]);
  const autoStartEnabled = useProps(d => d[DpCodes.auto_start_enabled]);
  const evse_state = useProps(d => d[DpCodes.evse_state]);

  return (
    <View className={styles.view}>
      <View
        onClick={
          isAdmin && evse_state === EvseStateCharingValue
            ? () => {
                showToast({ icon: 'none', title: Strings.getLang('charingSetDisabled') });
              }
            : undefined
        }
      >
        <SettingItem
          code={DpCodes.smart_charger_switch}
          subTitle={Strings.getLang('dpDesc__smart_charger_switch')}
          readonly={evse_state === EvseStateCharingValue}
        />
      </View>

      {!!schema[DpCodes.auto_start_enabled] && !!autoStartEnabled ? (
        <View className={styles.notice}>
          <Text>{Strings.getLang('schedulePlugAndChargeNotice')}</Text>
          <Button className={styles.settingsButton} type="primary" round onClick={onOpenSettings}>
            {Strings.getLang('scheduleGoToSettings')}
          </Button>
        </View>
      ) : !smartChargerSwitch ? (
        <View className={styles.notice}><Text>{Strings.getLang('scheduleEnableNotice')}</Text></View>
      ) : null}

      {/* 开启才有 */}
      {!!smartChargerSwitch && (
        <>
          {/* 非即插即充才能配置 */}
          {!!schema[DpCodes.smart_schedule] &&
            (!schema[DpCodes.auto_start_enabled] || !autoStartEnabled) && (
              <ScheduleList readonly={evse_state === EvseStateCharingValue} />
            )}
        </>
      )}
    </View>
  );
};

export default Schedule;
