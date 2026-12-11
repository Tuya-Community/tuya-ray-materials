import type { SmartDeviceSchema } from 'typings/sdm';
import { createDpKit, SmartDeviceModel, SmartGroupModel } from '@ray-js/panel-sdk';
import { getLaunchOptionsSync } from '@ray-js/ray';
import { protocols } from '@/devices/protocols';
import { onDpDataChange, publishDps } from './interceptor';

const isGroupDevice = !!getLaunchOptionsSync()?.query?.groupId;

export const dpKit = createDpKit<SmartDeviceSchema>({ protocols });

const options = {
  interceptors: {
    ...dpKit.interceptors,
    request: {
      ...dpKit.interceptors.request,
      publishDps: [...dpKit.interceptors.request.publishDps, publishDps],
    },
    response: {
      ...dpKit.interceptors.response,
      onDpDataChange: [onDpDataChange, ...dpKit.interceptors.response.onDpDataChange],
    },
  },
};

/**
 * SmartDevices 定义来自于 typings/sdm.d.ts，非 TypeScript 开发者可忽略
 * The SmartDevices definition comes from typings/sdm.d.ts and can be ignored by non-TypeScript developers
 */
export const devices = {
  /**
   * 此处建议以智能设备的名称作为键名赋值
   * It is recommended to assign the name of the smart device as the key name.
   */
  // common: new SmartDeviceModel<SmartDeviceSchema>(options),
  common: isGroupDevice
    ? new SmartGroupModel<SmartDeviceSchema>()
    : new SmartDeviceModel<SmartDeviceSchema>(options),
};
