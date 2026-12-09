import { getDeviceData as requestDeviceData, IndicatorCode } from '@tuya-miniapp/cloud-api';
import type { GetDeviceDataParams } from '@tuya-miniapp/cloud-api';

export type RuntimeDataQuery = Omit<GetDeviceDataParams, 'indicatorCode'>;

export const getRuntimeData = (params: RuntimeDataQuery) =>
  requestDeviceData({
    ...params,
    indicatorCode: 'runtime' as IndicatorCode,
  });
