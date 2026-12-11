import { getChargePileRecordList } from '@tuya-miniapp/cloud-api';

export interface ChargingRecord {
  id: string;
  startedAt: number;
  endedAt?: number;
  dataStatus: boolean;
  endThings?: string | null;
  rawEnergy?: number;
}

export interface ChargingRecordPage {
  records: ChargingRecord[];
  hasNext: boolean;
}

const pageSize = 20;

export async function loadChargingRecords(
  deviceId: string,
  pageNum: number
): Promise<ChargingRecordPage> {
  const result = await getChargePileRecordList({ devId: deviceId, pageNum, pageSize });
  const records: ChargingRecord[] = [];

  for (const record of result?.data ?? []) {
    const { id, startTime, endTime, dataStatus, endThings, recordValue } = record;
    if (
      !id ||
      !Number.isFinite(startTime) ||
      startTime <= 0
    ) {
      continue;
    }

    records.push({
      id: String(id),
      startedAt: startTime,
      endedAt: typeof endTime === 'number' && Number.isFinite(endTime) && endTime >= startTime ? endTime : undefined,
      dataStatus,
      endThings,
      rawEnergy:
        typeof recordValue === 'number' && Number.isFinite(recordValue) && recordValue >= 0
          ? recordValue
          : undefined,
    });
  }

  return { records, hasNext: result?.hasNext === true };
}
