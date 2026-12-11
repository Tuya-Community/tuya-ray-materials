import Strings from '@/i18n';
import { Image, PageContainer, View, usePageEvent } from '@ray-js/ray';
import React, { FC, useCallback, useEffect, useRef, useState } from 'react';
import { useActions, useProps } from '@ray-js/panel-sdk';
import { DpCodes, EvseStateCharingValue, startChargingMaxCountSeconds } from '@/config';
import clsx from 'clsx';
import Svg from '@ray-js/svg';
import { charger, chargerLight } from '@/res';
import { useSelector } from 'react-redux';
import { selectThemeType } from '@/redux/modules/themeSlice';
import styles from './index.module.less';

export const ChargingDialogInstance: {
  show: (onHide?: () => void) => void;
  hide: () => void;
} = {
  show: () => {
    console.warn('need add global ChargingDialog at you page');
  },
  hide: () => {
    console.warn('need add global ChargingDialog at you page');
  },
};

const strokeWidth = 6;
const circleRadius = 155 / 2;
const cx = circleRadius;
const circleWidth = 2 * Math.PI * circleRadius;
const startChargingTimeoutMs = startChargingMaxCountSeconds * 1000;

const ChargingDialog: FC = () => {
  const actions = useActions();
  const evse_state = useProps(d => d[DpCodes.evse_state]);
  const evse_state_ref = useRef(evse_state);
  const [visible, setVisible] = useState(false);
  const [visibleFault, setVisibleFault] = useState(false);
  const onHideRef = useRef<() => void>();
  const hideTimerRef = useRef<ReturnType<typeof setTimeout>>();

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = undefined;
    }
  }, []);

  const hide = useCallback(() => {
    clearHideTimer();
    const onHide = onHideRef.current;
    onHideRef.current = undefined;
    try {
      onHide?.();
    } catch {
      //
    }
    setVisible(false);
  }, [clearHideTimer]);

  const startHideTimer = useCallback(() => {
    clearHideTimer();
    // 首页隐藏时全局实例会置空，超时仍须关闭当前组件。
    hideTimerRef.current = setTimeout(hide, startChargingTimeoutMs);
  }, [clearHideTimer, hide]);

  const show = useCallback(
    onHide => {
      onHideRef.current = onHide;
      const isFault = evse_state_ref.current === 'fault';
      setVisibleFault(isFault);
      setVisible(true);
      if (isFault) {
        clearHideTimer();
      } else {
        startHideTimer();
      }
    },
    [clearHideTimer, startHideTimer]
  );

  const handleRetry = useCallback(() => {
    actions[DpCodes.charge_discharge]?.set?.('charge');
    setVisibleFault(false);
    startHideTimer();
  }, [actions, startHideTimer]);

  usePageEvent('onShow', () => {
    ChargingDialogInstance.show = show;
    ChargingDialogInstance.hide = hide;
    // 从二级页返回时，充电页可能已挂载，按当前状态补关等待弹窗。
    if (visible && evse_state === EvseStateCharingValue) {
      hide();
    }
  });
  usePageEvent('onHide', () => {
    ChargingDialogInstance.show = () => {
      console.warn('need add global ActionSheet at you page');
    };
    ChargingDialogInstance.hide = () => {
      console.warn('need add global ActionSheet at you page');
    };
  });
  useEffect(() => {
    ChargingDialogInstance.show = show;
    ChargingDialogInstance.hide = hide;
  }, [hide, show]);

  useEffect(() => {
    if (evse_state_ref.current !== evse_state && evse_state === 'plugged_in_demand') {
      setVisibleFault(false);
      setVisible(true);
      startHideTimer();
    } else if (evse_state_ref.current !== evse_state && evse_state === 'fault') {
      setVisibleFault(true);
      setVisible(true);
      clearHideTimer();
    } else if (
      visible &&
      // 充电确认由弹窗自行收口，避免隐藏期间首次挂载的全局 hide 失效。
      (evse_state_ref.current !== evse_state || evse_state === EvseStateCharingValue) &&
      evse_state !== 'plugged_in_demand' &&
      evse_state !== 'fault'
    ) {
      hide();
    }
    evse_state_ref.current = evse_state;
  }, [clearHideTimer, evse_state, hide, startHideTimer, visible]);

  useEffect(() => clearHideTimer, [clearHideTimer]);

  const stokeDashArray = visibleFault ? circleWidth : 0.75 * circleWidth;
  const theme = useSelector(selectThemeType);
  const chargerImg = theme === 'dark' ? charger : chargerLight;

  return (
    <PageContainer
      overlay
      round
      overlayStyle={{ backgroundColor: 'var(--pagecontainer-overlay-color)' }}
      customStyle={{ backgroundColor: 'transparent', display: 'flex', alignItems: 'center' }}
      show={visible}
      position="center"
    >
      <View
        className={clsx(
          styles.modalContentContainer,
          visibleFault && styles.modalContentContainerError
        )}
      >
        <View className={styles.progressContainer}>
          <View className={styles.blackCircle} />
          <View className={styles.blackEllipse} />
          <View className={styles.svg}>
            <Svg
              style={{ position: 'relative', width: 322, height: 322 }}
              width="161px"
              height="161px"
              viewBox="0 0 161 161"
            >
              <circle
                cx={cx + strokeWidth / 2}
                cy={cx + strokeWidth / 2}
                r={circleRadius}
                stroke={visibleFault ? '#F04C4C' : '#41D980'}
                fill="none"
                transform="matrix(0,-1,1,0,0,161)"
                style={{
                  strokeWidth,
                  strokeDasharray: `${stokeDashArray} ${circleWidth}`,
                  strokeLinecap: 'round',
                }}
              />
            </Svg>
          </View>

          <Image src={chargerImg} mode="aspectFit" className={styles.charger} />
        </View>
        <View className={styles.chargeStatus}>
          {Strings.getLang(visibleFault ? 'startingChargingErrorTips' : 'startingChargingTips')}
        </View>
        <View className={styles.chargeStatusTips}>
          {Strings.getLang(visibleFault ? 'startingChargingErrorTips2' : 'startingChargingTips2')}
        </View>

        {visibleFault && (
          <View className={styles.modalButtonContainer}>
            <View className={clsx(styles.modalButton, styles.cancelButton)} onClick={hide}>
              {Strings.getLang('cancel')}
            </View>
            <View className={clsx(styles.modalButton)} onClick={handleRetry}>
              {Strings.getLang('retry')}
            </View>
          </View>
        )}
      </View>
    </PageContainer>
  );
};

export default ChargingDialog;
