import type { ReduxState } from '@/redux';
import { useDevice } from '@ray-js/panel-sdk';
import { useSelector } from 'react-redux';

export const useAdmin = () => {
  const device = useDevice(model => model.devInfo);
  const isHomeAdmin = useSelector((state: ReduxState) => state.common.isHomeAdmin);
  return !!device?.devId && device.isOnline === true && isHomeAdmin && !device.isShare;
};
