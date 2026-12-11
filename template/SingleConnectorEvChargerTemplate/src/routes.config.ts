import { Routes } from '@ray-js/types';

export const routes: Routes = [
  { route: '/', path: '/pages/home/index', name: 'Home' },
  { route: '/schedule-add', path: '/pages/schedule-add/index', name: 'ScheduleAdd' },
  { route: '/period-add', path: '/pages/period-add/index', name: 'PeriodAdd' },
  { route: '/ic-list', path: '/pages/ic-list/index', name: 'IcList' },
  { route: '/ic-add', path: '/pages/ic-add/index', name: 'IcAdd' },
  { route: '/version', path: '/pages/version/index', name: 'Version' },
];
