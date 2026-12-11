import { DpCodes } from '@/config';
import { useActions, useDevice, useProps } from '@ray-js/panel-sdk';
import { device, useAppEvent } from '@ray-js/ray';
import { useCallback, useEffect, useRef } from 'react';

function useHeartbeat() {
  const actions = useActions();
  const [devId, schema] = useDevice(d => [d.devInfo.devId, d.dpSchema[DpCodes.panel_heartbeat]]);
  const panel_heartbeat = useProps(d => d[DpCodes.panel_heartbeat]);
  const panelHeartbeat = useRef(panel_heartbeat);
  const appShow = useRef(true);

  panelHeartbeat.current = panel_heartbeat;

  const handleChange = useCallback(({ deviceId, dps }) => {
    // 原生回调可能没有DP数据，跳过空上报，保留正常心跳同步。
    if (deviceId === devId && schema && dps) {
      if (
        typeof dps[DpCodes.panel_heartbeat] !== 'undefined' ||
        typeof dps[schema.id] !== 'undefined'
      ) {
        const value = dps[DpCodes.panel_heartbeat] ?? dps[schema.id];

        // 当前 app 是展示的状态下，其他面板给下发了 false 指令，这里下发 true
        if (appShow.current && !value) {
          actions[DpCodes.panel_heartbeat].set(true);
        }
      }
    }
  }, []);

  useAppEvent('onShow', () => {
    if (!appShow.current) {
      appShow.current = true;
      if (schema && !panelHeartbeat.current) {
        actions[DpCodes.panel_heartbeat].set(true);
      }
      device.onDpDataChange(handleChange);
    }
  });

  useAppEvent('onHide', () => {
    if (appShow.current) {
      appShow.current = false;
      if (schema && panelHeartbeat.current) {
        actions[DpCodes.panel_heartbeat].set(false);
      }
      device.offDpDataChange(handleChange);
    }
  });

  useEffect(() => {
    appShow.current = true;
    if (schema && !panelHeartbeat.current) {
      actions[DpCodes.panel_heartbeat].set(true);
    }
    device.onDpDataChange(handleChange);
  }, []);
}

export default useHeartbeat;
