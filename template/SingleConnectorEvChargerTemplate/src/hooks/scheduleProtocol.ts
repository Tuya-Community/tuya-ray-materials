import dpUtils, { DpMap } from '@ray-js/tuya-dp-transform';

// ─── 协议版本常量 ───────────────────────────────────────────
export const PROTOCOL_V1 = 1;
export const PROTOCOL_V2 = 2;

const V1_BYTES_PER_RECORD = 9;
const V2_BYTES_PER_RECORD = 12;
const V2_HEADER_BYTES = 2; // 2 hex chars per byte → 4 hex chars

const EMPTY_VALUE = 'ff';

const formatVersionByte = (version: number) => version.toString(16).padStart(2, '0').slice(-2);

export const formatV2Header = (version: number = PROTOCOL_V2) => `00${formatVersionByte(version)}`;

// ─── V1 dpUtils 配置（当前线上协议，9 字节/period） ─────────
export const V1_DPCONFIG: DpMap = [
  {
    name: 'list',
    loop: true,
    type: 'child',
    bytes: V1_BYTES_PER_RECORD,
    childMap: [
      { name: 'id', type: 'number' },
      { name: 'date', type: 'bit' },
      { name: 'startHour', type: 'number' },
      { name: 'startMinute', type: 'number' },
      { name: 'endHour', type: 'number' },
      { name: 'endMinute', type: 'number' },
      { name: 'maxCurrent', type: 'number' },
      { name: 'maxPower', type: 'number' },
      { name: 'remind', type: 'boolean' },
    ],
  },
];

// ─── V2 dpUtils 配置（新协议，2 字节头 + 12 字节/period） ──
// V2 载荷布局：
//   [0x00][version] | [schSwitch][id][date][perSwitch][perId][sH][sM][eH][eM][cur][pow][rem] × N
//   └── header(2) ──┘ └─────────────── 12 bytes per record ───────────────────────────────────┘
export const V2_DPCONFIG: DpMap = [
  { name: 'versionHigh', type: 'number' },
  { name: 'versionLow', type: 'number' },
  {
    name: 'list',
    loop: true,
    type: 'child',
    bytes: V2_BYTES_PER_RECORD,
    childMap: [
      { name: 'scheduleEnabled', type: 'boolean' },
      { name: 'id', type: 'number' },
      { name: 'date', type: 'bit' },
      { name: 'periodEnabled', type: 'boolean' },
      { name: 'periodId', type: 'number' },
      { name: 'startHour', type: 'number' },
      { name: 'startMinute', type: 'number' },
      { name: 'endHour', type: 'number' },
      { name: 'endMinute', type: 'number' },
      { name: 'maxCurrent', type: 'number' },
      { name: 'maxPower', type: 'number' },
      { name: 'remind', type: 'boolean' },
    ],
  },
];

// ─── V1 CardItem（兼容现有接口） ────────────────────────────
export interface CardItemV1 {
  id: number;
  date: (0 | 1)[];
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  maxCurrent: number;
  maxPower: number;
  remind: boolean;
}

// ─── V2 CardItem（在 V1 基础上扩展） ───────────────────────
export interface CardItemV2 extends CardItemV1 {
  scheduleEnabled: boolean;
  periodEnabled: boolean;
  periodId: number;
}

// ─── 统一类型（V2 新字段可选，兼容 V1 调用方） ──────────────
export type CardItem = CardItemV1 & {
  scheduleEnabled?: boolean;
  periodEnabled?: boolean;
  periodId?: number;
};

// ─── 协议版本自动检测 ───────────────────────────────────────
//
// 原理：
//   V1 首字节 = schedule_id (1~8)，永远 ≠ 0x00
//   V2 首字节 = 0x00（版本标记），第二字节 = 具体版本号
//
// 同时做长度校验：
//   V1 总长度必须是 9 的倍数（每条 9 字节 = 18 hex chars）
//   V2 去掉 2 字节头后必须是 12 的倍数
//
export function detectVersion(hex: string): number {
  if (!hex || hex === EMPTY_VALUE || hex.length < 4) {
    return PROTOCOL_V1;
  }

  const firstByte = parseInt(hex.substring(0, 2), 16);

  if (firstByte === 0x00) {
    const versionByte = parseInt(hex.substring(2, 4), 16);
    if (versionByte >= PROTOCOL_V2) {
      return versionByte;
    }
  }

  return PROTOCOL_V1;
}

// ─── V1 解析 ────────────────────────────────────────────────
function parseV1(hex: string): CardItemV1[] {
  const result = dpUtils.parse(hex, V1_DPCONFIG);
  return result?.list || [];
}

// ─── V2 解析 ────────────────────────────────────────────────
function parseV2(hex: string): CardItemV2[] {
  const result = dpUtils.parse(hex, V2_DPCONFIG);
  return (result?.list || [])
    .filter((item: any) => typeof item.id === 'number' && Array.isArray(item.date))
    .map((item: any) => ({
      ...item,
      scheduleEnabled: !!item.scheduleEnabled,
      periodEnabled: !!item.periodEnabled,
    }));
}

// ─── V1 → V2 迁移（为 V1 数据补全 V2 默认字段） ────────────
export function migrateV1ToV2(items: CardItemV1[]): CardItem[] {
  let periodCounter = 1;
  return items.map(item => ({
    ...item,
    scheduleEnabled: true,
    periodEnabled: true,
    periodId: periodCounter++,
  }));
}

export function createPeriodDefaults(
  items: CardItem[],
  scheduleId: number
): Pick<CardItem, 'scheduleEnabled' | 'periodEnabled' | 'periodId'> {
  const schedule = items.find(item => item.id === scheduleId);
  const maxPeriodId = items.reduce((max, item) => Math.max(max, item.periodId || 0), 0);

  return {
    scheduleEnabled: schedule?.scheduleEnabled ?? true,
    periodEnabled: true,
    periodId: maxPeriodId + 1,
  };
}

// ─── 统一解析入口 ───────────────────────────────────────────
export interface ParseResult {
  version: number;
  list: CardItem[];
}

export function parseSchedule(hex: string): ParseResult {
  if (!hex || hex === EMPTY_VALUE) {
    return { version: PROTOCOL_V1, list: [] };
  }

  const version = detectVersion(hex);

  if (version >= PROTOCOL_V2) {
    return {
      version,
      list: parseV2(hex),
    };
  }

  // V1: 长度需是 18 hex chars (9 bytes) 的倍数
  if (hex.length < V1_BYTES_PER_RECORD * 2) {
    return { version: PROTOCOL_V1, list: [] };
  }

  const v1Items = parseV1(hex);
  return {
    version: PROTOCOL_V1,
    list: migrateV1ToV2(v1Items),
  };
}

// ─── V1 编码 ────────────────────────────────────────────────
function formatV1(items: CardItem[]): string {
  const v1Items = items.map(({ scheduleEnabled, periodEnabled, periodId, ...rest }) => rest);
  return dpUtils.format({ list: v1Items }, V1_DPCONFIG) || EMPTY_VALUE;
}

// ─── V2 编码 ────────────────────────────────────────────────
function formatV2(items: CardItem[], version: number = PROTOCOL_V2): string {
  if (!items.length) {
    return formatV2Header(version);
  }

  const v2Items = items.map(item => ({
    ...item,
    scheduleEnabled: item.scheduleEnabled ?? true,
    periodEnabled: item.periodEnabled ?? true,
    periodId: item.periodId ?? 0,
  }));

  return (
    dpUtils.format(
      {
        versionHigh: 0x00,
        versionLow: version,
        list: v2Items,
      },
      V2_DPCONFIG
    ) || EMPTY_VALUE
  );
}

// ─── 统一编码入口 ───────────────────────────────────────────
//
// version 参数决定输出格式：
//   - PROTOCOL_V1: 编码为旧 9 字节协议（兼容旧固件）
//   - PROTOCOL_V2: 编码为新 12 字节协议（带版本头）
//
export function formatSchedule(items: CardItem[], version: number): string {
  if (!items || items.length === 0) {
    return version >= PROTOCOL_V2 ? formatV2Header(version) : EMPTY_VALUE;
  }

  if (version >= PROTOCOL_V2) {
    return formatV2(items, version);
  }

  return formatV1(items);
}
