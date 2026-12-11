import React from 'react';
import { makePhoneCall, router, showToast, ScrollView, Text, View } from '@ray-js/ray';
import { useDevice, useProps } from '@ray-js/panel-sdk';
import { DialogInstance } from '@ray-js/smart-ui';
import SectionList from '@/components/SectionList';
import SettingItem from '@/components/SettingItem';
import ChargeLimit from '@/components/SettingItem/ChargeLimit';
import OutputLimit from '@/components/SettingItem/OutputLimit';
import DelaySet from '@/components/SettingItem/DelaySet';
import { DpCodes, EvseStateCharingValue } from '@/config';
import Strings from '@/i18n';
import { useAdmin } from '@/hooks/useAdmin';
import { isValidCardListPayload } from '@/hooks/useIcList';
import styles from './index.module.less';

export default function Setting() {
  const schema = useDevice(d => d.dpSchema);
  const isAdmin = useAdmin();
  const charging = useProps(d => d[DpCodes.evse_state]) === EvseStateCharingValue;
  const phone = useProps(d => d[DpCodes.phonecall]);
  const cards = useProps(d => d[DpCodes.update_all_card]);
  const servicePhone = typeof phone === 'string' ? phone.trim() : '';
  const sections = [
    {
      key: 'device',
      data: [
        ...(schema[DpCodes.sn] ? [{ itemKey: DpCodes.sn, Content: <SettingItem code={DpCodes.sn} readonly /> }] : []),
        ...(schema[DpCodes.update_all_card] && schema[DpCodes.chargecard_id] ? [{ itemKey: 'icCard', title: Strings.getLang('title_icCard'), arrow: true, onClick: () => {
          if (!isValidCardListPayload(cards)) {
            showToast({ icon: 'none', title: Strings.getLang('templateCardsUnavailable') });
            return;
          }
          router.push('/ic-list');
        } }] : []),
        ...(schema[DpCodes.charge_limit_switch] || schema[DpCodes.max_charge_limit] ? [{ itemKey: 'chargeLimit', Content: <ChargeLimit /> }] : []),
      ],
    },
    {
      key: 'output',
      data: schema[DpCodes.charge_cur_set] || schema[DpCodes.charging_power_set]
        ? [{ itemKey: 'outputLimit', Content: <OutputLimit /> }]
        : [],
    },
    {
      key: 'charging',
      data: [
        ...(schema[DpCodes.delay_set] ? [{ itemKey: DpCodes.delay_set, Content: <DelaySet /> }] : []),
        ...(schema[DpCodes.auto_start_enabled] ? [{
          itemKey: DpCodes.auto_start_enabled,
          Content: <View onClick={isAdmin && charging ? () => showToast({ icon: 'none', title: Strings.getLang('charingSetDisabled') }) : undefined}>
            <SettingItem code={DpCodes.auto_start_enabled} title={Strings.getLang('templateAutoStart')} desc={Strings.getLang('dpDesc__auto_start_enabled')} readonly={charging} />
          </View>,
        }] : []),
      ],
    },
    {
      key: 'version',
      data: schema[DpCodes.system_version]
        ? [{ itemKey: DpCodes.system_version, title: Strings.getDpLang(DpCodes.system_version), arrow: true, onClick: () => router.push('/version') }]
        : [],
    },
  ].filter(section => section.data.length);

  const callService = () => {
    DialogInstance.confirm({
      title: Strings.getLang('callServiceTitle'),
      message: Strings.formatValue('callServiceDesc', servicePhone),
      cancelButtonText: Strings.getLang('cancel'),
      confirmButtonText: Strings.getLang('callOut'),
      confirmButtonColor: 'var(--main-theme)',
    }).then(() => makePhoneCall({ phoneNumber: servicePhone })).catch(() => {});
  };

  return (
    <ScrollView scrollY className={styles.view}>
      <SectionList data={sections} />
      {!!schema[DpCodes.phonecall] && !!servicePhone && (
        <View className={styles.contactUs} onClick={callService}>
          <Text className={styles.contactLabel}>{Strings.getLang('contactUs')}: </Text>
          <Text className={styles.contactPhone}>{servicePhone}</Text>
        </View>
      )}
    </ScrollView>
  );
}
