import { getAnalyticsLogsStatusLog } from '@tuya-miniapp/cloud-api';

type GetAnalyticsLogsParams = Parameters<typeof getAnalyticsLogsStatusLog>[0];
type AnalyticsDpId = number | string;

export type DeviceLogQuery = {
  devId: string;
  dpIds: readonly number[];
  page?: number;
  pageSize?: number;
  startTime?: number;
  endTime?: number;
  sortType?: 'ASC' | 'DESC';
  queryType?: '0' | '1' | '2';
};

export type DeviceLogEntry = {
  dpIds: number[];
  value: unknown;
  timestampMs: number;
  timeText: string;
};

export type DeviceLogPage = {
  list: DeviceLogEntry[];
  page: number;
  pageSize: number;
  hasNext: boolean;
  total: number;
};

export const parseDpIds = (dpId: AnalyticsDpId): number[] =>
  String(dpId)
    .split(',')
    .map(value => Number(value.trim()))
    .filter(Number.isFinite);

// 日志接口兼容秒和毫秒时间戳，现代日志的毫秒值至少为 13 位。
const MIN_MILLISECOND_TIMESTAMP = 1_000_000_000_000;

export const toMilliseconds = (timestamp: number) =>
  timestamp > 0 && timestamp < MIN_MILLISECOND_TIMESTAMP ? timestamp * 1000 : timestamp;

export function createLogRequest(params: DeviceLogQuery): {
  request: GetAnalyticsLogsParams;
  page: number;
  pageSize: number;
} {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 30;
  if (page < 1 || pageSize < 1 || pageSize > 1000 || params.dpIds.length === 0) {
    throw new RangeError('Invalid device log query');
  }

  // Android 的 Highway 桥会转发未定义的可选字段，缺省时省略这些键。
  return {
    page,
    pageSize,
    request: {
      devId: params.devId,
      dpIds: params.dpIds.join(','),
      offset: (page - 1) * pageSize,
      limit: pageSize,
      ...(params.startTime !== undefined && { startTime: String(params.startTime) }),
      ...(params.endTime !== undefined && { endTime: String(params.endTime) }),
      sortType: params.sortType ?? 'DESC',
      ...(params.queryType !== undefined && { queryType: params.queryType }),
    },
  };
}

export const getDeviceStatusLogs = async (params: DeviceLogQuery): Promise<DeviceLogPage> => {
  const { request, page, pageSize } = createLogRequest(params);
  const result = await getAnalyticsLogsStatusLog(request);
  return {
    page,
    pageSize,
    hasNext: result.hasNext,
    total: result.total,
    list: (result.dps || []).map(item => ({
      dpIds: parseDpIds(item.dpId),
      value: item.value,
      timestampMs: toMilliseconds(item.timeStamp),
      timeText: item.timeStr,
    })),
  };
};
