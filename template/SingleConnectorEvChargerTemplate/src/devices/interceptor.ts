import type { OnDpDataChangeInterceptor, PublishDpsInterceptor } from '@ray-js/panel-sdk';
import { hideLoading, showLoading, showToast } from '@ray-js/ray';
import type { SmartDeviceSchema } from 'typings/sdm';
import Strings from '@/i18n';
import { DpCodes } from '@/config';

interface PendingReport {
  loadingTimer?: ReturnType<typeof setTimeout>;
  timeout?: ReturnType<typeof setTimeout>;
}

const pending = new Map<string, PendingReport>();
const handledSeparately = new Set<string>([DpCodes.panel_heartbeat, DpCodes.charge_discharge]);
// Give fast device reports time to arrive before displaying the loading indicator.
const REPORT_LOADING_DELAY_MS = 2_000;
// Stop waiting for a matching report and notify the user when the device times out.
const REPORT_TIMEOUT_MS = 10_000;
let loadingVisible = false;

function finish(key: string, entry: PendingReport) {
  if (pending.get(key) !== entry) return false;
  clearTimeout(entry.loadingTimer);
  clearTimeout(entry.timeout);
  pending.delete(key);

  if (loadingVisible && pending.size === 0) {
    hideLoading();
    loadingVisible = false;
  }
  return true;
}

export const publishDps: PublishDpsInterceptor<SmartDeviceSchema> = context => next => (data, options) => {
  const device = context.instance.getDevInfo();
  const submitted = new Map<string, PendingReport>();

  for (const code of Object.keys(data)) {
    const id = device.codeIds[code];
    const schema = device.schema.find(item => item.code === code);
    if (handledSeparately.has(code) || id == null || !schema || schema.mode === 'wr') continue;

    // Track each DP separately. A newer write to the same DP supersedes the previous wait.
    const key = `${device.devId}:${id}`;
    const previous = pending.get(key);
    if (previous) finish(key, previous);
    const entry: PendingReport = {};
    pending.set(key, entry);
    submitted.set(key, entry);
  }

  return next(data, {
    ...options,
    success(response) {
      // Transport success only acknowledges sending. The matching device report ends the wait.
      for (const [key, entry] of submitted) {
        if (pending.get(key) !== entry) continue;
        entry.loadingTimer = setTimeout(() => {
          if (!loadingVisible) showLoading({ title: '', mask: true });
          loadingVisible = true;
        }, REPORT_LOADING_DELAY_MS);
        entry.timeout = setTimeout(() => {
          if (finish(key, entry)) showToast({ icon: 'error', title: Strings.getLang('receive_timeout') });
        }, REPORT_TIMEOUT_MS);
      }
      if (typeof options?.success === 'function') options.success(response);
    },
    fail(error) {
      if (Array.from(submitted, ([key, entry]) => finish(key, entry)).some(Boolean)) {
        showToast({ icon: 'error', title: Strings.getLang('send_dps_error') });
      }
      if (typeof options?.fail === 'function') options.fail(error);
    },
  });
};

export const onDpDataChange: OnDpDataChangeInterceptor<SmartDeviceSchema> = context => next => data => {
  const device = context.instance.getDevInfo();
  const deviceId = data.deviceId || device.devId;
  for (const idOrCode of Object.keys(data.dps ?? {})) {
    const id = device.codeIds[idOrCode] ?? idOrCode;
    const key = `${deviceId}:${id}`;
    const entry = pending.get(key);
    if (entry) finish(key, entry);
  }
  return next(data);
};
