import React, { useCallback } from 'react';
import { View } from '@ray-js/ray';
import { Switch } from '@ray-js/smart-ui';
import { useActions, useDevice, useProps } from '@ray-js/panel-sdk';
import Strings from '@/i18n';
import { DpCodes } from '@/config';
import { useAdmin } from '@/hooks/useAdmin';
import FlatListItem from '../FlatListItem';
import SettingItem from '.';

export default function DelaySet() {
  const actions = useActions();
  const isAdmin = useAdmin();
  const schema = useDevice(d => d.dpSchema[DpCodes.delay_set]);
  const value = useProps(d => d[DpCodes.delay_set]);

  const handleToggle = useCallback(
    e => {
      if (!isAdmin) {
        return;
      }

      actions[DpCodes.delay_set].set(
        e.detail ? schema.property.min + schema.property.step : schema.property.min
      );
    },
    [value, isAdmin]
  );

  if (!schema) return null;

  return (
    <FlatListItem
      title={Strings.getLang('randomDelay')}
      Action={
        <Switch
          checked={!!value && value !== schema.property.min}
          disabled={!isAdmin}
          onChange={handleToggle}
        />
      }
    >
      {!!value && (
        <View style={{ paddingTop: 4, paddingLeft: 24, paddingRight: 24, paddingBottom: 40 }}>
          <SettingItem code={DpCodes.delay_set} subTitle={Strings.getLang('maxDelayTimeDesc')} />
        </View>
      )}
    </FlatListItem>
  );
}
