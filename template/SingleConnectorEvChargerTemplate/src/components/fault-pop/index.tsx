import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from '@ray-js/ray';
import Strings from '@/i18n';
import { Icon, Popup } from '@ray-js/smart-ui';
import { Warning as warningIcon } from '@tuya-miniapp/icons';
import { Xmark as closeIcon } from '@tuya-miniapp/icons';
import { Right as rightIcon } from '@tuya-miniapp/icons';
import { useDispatch, useSelector } from 'react-redux';
import { selectFaultClosed, updateFaultClosed } from '@/redux/modules/faultSlice';
import store from '@/redux';
import { useDevice, useProps } from '@ray-js/panel-sdk';
import { DpCodes } from '@/config';
import styles from './index.module.less';

export const FaultPop = () => {
  const dispatch = useDispatch();
  const closed = useSelector(selectFaultClosed());
  const [showPopup, setShowPopup] = useState(false);
  const faultLabels = useDevice(d => d.dpSchema[DpCodes.fault]?.property?.label);
  const fault = useProps(d => d[DpCodes.fault]);
  const faultList = useMemo(() => {
    const list = [];
    let key = 0;
    let value = +fault;

    while (value) {
      // eslint-disable-next-line no-bitwise
      const isFault = value & 1;

      if (isFault) {
        list.push(key);
      }

      // eslint-disable-next-line no-bitwise
      value >>= 1;
      key += 1;
    }

    return list;
  }, [fault]);

  useEffect(() => {
    const { closed } = store.getState().fault;
    const newC = {};

    faultList.forEach(item => {
      newC[item] = closed[item];
    });

    dispatch(updateFaultClosed(newC));
  }, [faultList]);

  const handleClose = useCallback(
    item => {
      dispatch(
        updateFaultClosed({
          ...closed,
          [item]: true,
        })
      );
    },
    [closed]
  );

  const warning = <Icon name={warningIcon} className={styles.warning} />;

  return (
    <>
      <View className={styles.box}>
        {faultList.length > 2 ? (
          <View className={styles.item} onClick={() => setShowPopup(true)}>
            {warning}
            <View className={styles.text}>
              <Text>{Strings.formatValue('faultMore', faultList.length)}</Text>
            </View>
            <Icon name={rightIcon} className={styles.more} />
          </View>
        ) : (
          faultList.map(item =>
            closed[item] ? null : (
              <View key={item} className={styles.item}>
                {warning}
                {/* Strings.getLang(`fault_${item}` as 'fault_0') */}
                <View className={styles.text}>
                  <Text>{Strings.getDpLang(DpCodes.fault, faultLabels[item])}</Text>
                </View>
                <Icon name={closeIcon} className={styles.close} onClick={() => handleClose(item)} />
              </View>
            )
          )
        )}
      </View>

      <Popup
        show={showPopup}
        round
        position="bottom"
        closeable={false}
        close-on-click-overlay={false}
        safe-area-inset-bottom={false}
        className={styles.popup}
      >
        <View className={styles.popTitle}>
          <Icon name={closeIcon} className={styles.close} onClick={() => setShowPopup(false)} />
          <View>{Strings.getLang('faultTitle')}</View>
        </View>
        <ScrollView className={styles.popScroll} scrollY hideScrollbar>
          <View className={styles.popBox}>
            {faultList.map(item => (
              <View key={item} className={styles.item}>
                {warning}
                <Text className={styles.text}>
                  {
                    Strings.getDpLang(DpCodes.fault, faultLabels[item])
                    // Strings.getLang(`fault_${item}` as 'fault_0')
                  }
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </Popup>
    </>
  );
};
