import React, { useRef } from 'react';
import { getSystemInfoSync, View } from '@ray-js/ray';
import { Button, Picker, Popup } from '@ray-js/smart-ui';
import Strings from '@/i18n';
import styles from './index.module.less';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00'];

type TimeRange = { startTime: string; endTime: string };
type TimePickerProps = {
  show: boolean;
  value?: TimeRange;
  onCancel?: () => void;
  onConfirm?: (value: TimeRange) => void;
};

const TimePickerBody: React.FC<Omit<TimePickerProps, 'show'>> = ({
  value,
  onCancel,
  onConfirm,
}) => {
  const startIndex = Math.max(HOURS.indexOf(value?.startTime), 0);
  const endIndex = Math.max(HOURS.indexOf(value?.endTime), 0);
  const selection = useRef({ startTime: HOURS[startIndex], endTime: HOURS[endIndex] });
  const columns = [
    { values: HOURS, defaultIndex: startIndex },
    { values: MINUTES },
    { values: HOURS, defaultIndex: endIndex },
    { values: MINUTES },
  ];

  return (
    <View>
      <View className={styles.header}>{Strings.getLang('timerRangeSetting')}</View>
      <View className={styles.subHeader}>
        <View>{Strings.getLang('startTime')}</View>
        <View>{Strings.getLang('endTime')}</View>
      </View>
      <View className={styles.wheelViewport}>
        <View className={styles.wheel}>
          <Picker
            columns={columns}
            itemHeight={(getSystemInfoSync().windowWidth * 68) / 750}
            visibleItemCount={7}
            onChange={e => {
              const [startTime, , endTime] = e.detail.value;
              if (startTime !== undefined && endTime !== undefined) {
                selection.current = { startTime, endTime };
              }
            }}
          />
        </View>
      </View>
      <View className={styles.footer}>
        <View className={styles.action}>
          <Button block square onClick={onCancel}>
            {Strings.getLang('cancel')}
          </Button>
        </View>
        <View className={styles.divider} />
        <View className={styles.action}>
          <Button block square onClick={() => onConfirm?.(selection.current)}>
            {Strings.getLang('confirm')}
          </Button>
        </View>
      </View>
    </View>
  );
};

const TimePicker: React.FC<TimePickerProps> = ({ show, ...props }) => (
  <Popup show={show} position="bottom" round safeAreaInsetBottom={false} onClose={props.onCancel}>
    {show && <TimePickerBody {...props} />}
  </Popup>
);

export default TimePicker;
