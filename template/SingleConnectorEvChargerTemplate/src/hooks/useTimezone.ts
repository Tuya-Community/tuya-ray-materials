import { useDevice } from '@ray-js/panel-sdk';
import dayjs from 'dayjs';

export function useTimezone() {
  const devTimezone = useDevice(model => model.devInfo?.devTimezoneId);

  const timezoneDayjs = (value?: number | string) => {
    if (!devTimezone) {
      return dayjs(new Date(value ?? Date.now()));
    }
    try {
      return dayjs(
        new Date(value ?? Date.now()).toLocaleString('en-US', { timeZone: devTimezone })
      );
    } catch {
      //
    }
    return dayjs(new Date(value ?? Date.now()));
  };

  const timezoneDiff = (() => {
    const now = new Date().setMilliseconds(0).valueOf();

    return now - timezoneDayjs(now).valueOf();
  })();

  return {
    timezoneDiff,
    timezoneDayjs,
  };
}
