declare module '@tuya-miniapp/cloud-api/chargePile' {
  export function getChargePileRecordList(params: {
    devId: string;
    pageNum: number;
    pageSize: number;
  }): Promise<{
    data?: {
      id: string;
      startTime: number;
      endTime?: number | null;
      recordValue?: number | null;
      dataStatus: boolean;
    }[] | null;
    hasNext?: boolean | null;
  } | null>;
}
