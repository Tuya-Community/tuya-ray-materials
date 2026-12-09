export const CUSTOM_CURRENCY_UNIT_PROPERTY_CODE = 'unitList';

export type CustomCurrencyUnit = {
  code: string;
  symbol: string;
};

type DevicePropertyResponse = {
  properties?: Record<string, unknown>;
};

function readPropertyValue(properties: Record<string, unknown> | undefined, code: string) {
  const { [code]: property } = properties || {};
  if (typeof property === 'string') return property;
  if (property && typeof property === 'object') {
    const { value } = property as { value?: unknown };
    return typeof value === 'string' ? value : undefined;
  }
  return undefined;
}

/** DeviceKit 回调式 API 的 Promise 包装，reject 即明确失败。 */
function requestDeviceProperties(devId: string): Promise<DevicePropertyResponse> {
  return new Promise((resolve, reject) => {
    ty.device.getDeviceProperty({
      deviceId: devId,
      success: resolve,
      fail: reject,
    });
  });
}

function saveDeviceProperty(devId: string, code: string, value: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    ty.device.setDeviceProperty({
      deviceId: devId,
      code,
      value,
      success: response => resolve(response.result),
      fail: reject,
    });
  });
}

export function parseCustomCurrencyUnits(value: string): CustomCurrencyUnit[] {
  const parsed: unknown = JSON.parse(value);
  if (
    !Array.isArray(parsed) ||
    !parsed.every(
      item =>
        item &&
        typeof item === 'object' &&
        typeof (item as CustomCurrencyUnit).code === 'string' &&
        typeof (item as CustomCurrencyUnit).symbol === 'string'
    )
  ) {
    throw new TypeError('Invalid custom currency unit property');
  }
  return parsed;
}

export const getCustomCurrencyUnits = async (devId: string): Promise<CustomCurrencyUnit[]> => {
  const response = await requestDeviceProperties(devId);
  const value = readPropertyValue(response.properties, CUSTOM_CURRENCY_UNIT_PROPERTY_CODE);
  return value ? parseCustomCurrencyUnits(value) : [];
};

export const setCustomCurrencyUnits = (devId: string, units: readonly CustomCurrencyUnit[]) =>
  saveDeviceProperty(devId, CUSTOM_CURRENCY_UNIT_PROPERTY_CODE, JSON.stringify(units));

/**
 * 设备可达性探测：设备属性读取成功即视为设备当前可交互，
 * 供定时入口在跳转前判断在线状态。
 */
export const checkDeviceReachable = async (devId: string): Promise<void> => {
  await requestDeviceProperties(devId);
};
