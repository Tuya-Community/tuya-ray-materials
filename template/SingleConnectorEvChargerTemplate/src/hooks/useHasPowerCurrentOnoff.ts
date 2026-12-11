import { useDevice } from '@ray-js/panel-sdk';
import { DpCodes } from '@/config';

export function useHasPowerCurrentOnoff(): boolean {
  const schema = useDevice(d => d.dpSchema[DpCodes.Power_Current_onoff]);
  return !!schema;
}
