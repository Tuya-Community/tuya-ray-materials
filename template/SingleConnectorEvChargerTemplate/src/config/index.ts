import Strings from '@/i18n';
import { history, stations, schedule, setting } from '@/res/icons';
import DpCodes from './dpCodes';

export enum TabBarKey {
  stations = 'stations',
  history = 'history',
  schedule = 'schedule',
  setting = 'setting',
}

const weekList = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** 开始充电后，最多轮询持续时长 */
const startChargingMaxCountSeconds = 30;

const tabBarConfig = [
  {
    key: TabBarKey.stations,
    text: Strings.getLang('tab_stations'),
    icon: stations,
  },
  {
    key: TabBarKey.history,
    text: Strings.getLang('tab_history'),
    icon: history,
  },
  {
    key: TabBarKey.schedule,
    text: Strings.getLang('templateTabSchedule'),
    icon: schedule,
  },
  {
    key: TabBarKey.setting,
    text: Strings.getLang('tab_setting'),
    icon: setting,
  },
];

const DebounceHandleWaitMs = 200;
const ToastTimeoutMs = 800;
const MaxIcCardSum = 5;
const IcSearchTimeoutMs = 30000;
/** 绑定等待设备卡列表回执的最长时间。 */
const IcBindTimeoutMs = 10000;
const MaxScheduleLength = 3;
const MaxPeriodLength = 5;
const SmartScheduleCurrentUnit = 'A';
const SmartScheduleCurrentMin = 6;
const SmartScheduleCurrentMax = 80;
const SmartSchedulePowerUnit = 'kW';
const SmartSchedulePowerMin = 0;
const SmartSchedulePowerMax = 22;

// const ConnectionStateConnectedValues = ['02', '03', '04', '05', '06'];
// const ConnectionStatePreparValues = ['02', '03'];
// const ConnectionStateErrorValue = '06';
const ConnectionStateConnectedValues = [
  'controlpi_9v',
  'controlpi_9v_pwm',
  'controlpi_6v',
  'controlpi_6v_pwm',
  'controlpi_error',
];
// const ConnectionStatePreparValues = ['controlpi_9v', 'controlpi_9v_pwm'];
const ConnectionStateErrorValue = 'controlpi_error';

const ChargingElapsedRefreshMs = 15_000;

const EvseStateCharingValue = 'plugged_in_charging';

const ScheduleNamePropertyKey = 'ScheduleNames';

export {
  DebounceHandleWaitMs,
  ToastTimeoutMs,
  DpCodes,
  weekList,
  startChargingMaxCountSeconds,
  tabBarConfig,
  MaxIcCardSum,
  MaxScheduleLength,
  MaxPeriodLength,
  IcSearchTimeoutMs,
  IcBindTimeoutMs,
  SmartScheduleCurrentUnit,
  SmartScheduleCurrentMin,
  SmartScheduleCurrentMax,
  SmartSchedulePowerUnit,
  SmartSchedulePowerMin,
  SmartSchedulePowerMax,
  ConnectionStateConnectedValues,
  // ConnectionStatePreparValues,
  ConnectionStateErrorValue,
  ChargingElapsedRefreshMs,
  EvseStateCharingValue,
  ScheduleNamePropertyKey,
};
