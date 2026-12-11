import React, { FC, useCallback, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { navigateBack, router, showToast } from '@ray-js/ray';
import clsx from 'clsx';
import { View } from '@ray-js/components';
import { Button, Dialog, DialogInstance, Switch } from '@ray-js/smart-ui';
import NavigationBar from '@/components/NavigationBar';
import Strings from '@/i18n';
import SectionList from '@/components/SectionList';
import ScheduleLimit from '@/components/SettingItem/ScheduleLimit';
import TimeRange from '@/components/time-range';
import { selectScheduleItem } from '@/redux/modules/scheduleSlice';
import {
  ScheduleEmptyValue,
  useScheduleList,
  useScheduleSend,
  type CardItem,
} from '@/hooks/useSchedule';
import { createPeriodDefaults } from '@/hooks/scheduleProtocol';
import { formatPeriodRangeText } from '@/utils';
import { isPeriodConflict, type PeriodLike } from '@/utils/scheduleConflict';
import { validateTimeRange } from '@/utils/crossDay';
import { useTimezone } from '@/hooks/useTimezone';
import { useDevice } from '@ray-js/panel-sdk';
import { DebounceHandleWaitMs, DpCodes, SmartSchedulePowerUnit, ToastTimeoutMs } from '@/config';
import { getSchedulePowerLimit } from '@/utils/outputLimit';
import { debounce } from 'lodash-es';
import styles from './index.module.less';

const PeriodAdd: FC = () => {
  const powerSchema = useDevice(d => d.dpSchema[DpCodes.charging_power_set]);
  const powerLimit = getSchedulePowerLimit(powerSchema);
  const { sendDp } = useScheduleSend();
  // 跨天门控的入参：version 用于按协议版本收紧，versionKnown 区分「真 V1」与「版本不可知」
  const { version, versionKnown } = useScheduleList();
  const info = useSelector(selectScheduleItem());
  const isEdit = info?.startHour != null;
  const { timezoneDayjs } = useTimezone();
  const initTime = useMemo(() => {
    const now = new Date();
    if (info?.startHour != null) {
      return {
        startHour: info.startHour,
        startMinute: info.startMinute,
        endHour: info.endHour,
        endMinute: info.endMinute,
      };
    }
    return {
      startHour: now.getHours(),
      startMinute: now.getMinutes(),
      // 跨天放开后默认值按 24 小时环回绕，不再钳到 23 点：
      // 原先的 Math.min(23, h+2) 在 22:00 之后会退化成不足 2 小时甚至零长度
      // （23:30 打开 → 默认 23:30–23:30，用户不动 picker 直接保存就被拦）。
      // 无条件生效、不看门控值，避免 initTime 随异步到达的门控值变化 ——
      // components/time-range 内部是 useState(initTime) 且没有回灌的 useEffect。
      endHour: (now.getHours() + 2) % 24,
      endMinute: now.getMinutes(),
    };
  }, [info]);

  const [current, setCurrent] = useState<number>(info?.maxCurrent ?? ScheduleEmptyValue);
  const [power, setPower] = useState<number>(info?.maxPower ?? ScheduleEmptyValue);

  const [checkedRemind, setCheckedRemind] = useState(info?.remind || false);

  const [disabled, setDisabled] = useState(false);
  const [inputFouce, setInputFouce] = useState(false);
  const handleFouce = is => {
    setInputFouce(is);
  };

  const saveDataRef = useRef({ current, power });
  const onSaveableChange = saveData => {
    if (saveData === false) {
      setDisabled(true);
    } else {
      setDisabled(false);
      saveDataRef.current = saveData;
    }
  };

  const handleSave = useCallback(
    debounce(async () => {
      const { id, name, date } = info;

      const { startHour, startMinute, endHour, endMinute } = timeRef.current;
      const { current, power } = saveDataRef.current;

      // 时段合法性校验（跨天能力门控的唯一消费点，详见 utils/crossDay.ts）：
      //   - 起止相同 → 恒拦（0 时长 / 24h 语义歧义）
      //   - 结束早于开始 → 跨天，按门控放行或拦截
      // 无「既有跨天记录未改时间则放行」这类特判：产品决策不考虑存量数据迁移。
      const rejection = validateTimeRange(
        { startHour, startMinute, endHour, endMinute },
        version,
        versionKnown
      );
      if (rejection) {
        showToast({
          title: Strings.getLang(
            rejection === 'zeroLength' ? 'timeRangeErrorEqual' : 'crossDayNotSupported'
          ),
          icon: 'none',
        });

        return;
      }

      if (power !== ScheduleEmptyValue) {
        if (power < powerLimit.min || power > powerLimit.max) {
          showToast({
            title: Strings.formatValue(
              'scheduleMaxPower_placeholder',
              powerLimit.min,
              powerLimit.max,
              SmartSchedulePowerUnit
            ),
            icon: 'none',
          });

          return;
        }
      }

      // 时段冲突校验（统一逻辑，覆盖三种入口）：
      //   1. 编辑现有 schedule 的某个 period（id 定义、info.startHour 定义）
      //   2. 给现有 schedule 新增 period（id 定义、info.startHour 未定义）
      //   3. 新建 schedule 的第一个 period（id 未定义，info.list 全是其他 schedule 的 period）
      // 实现：把「仅一次」临时推断为具体某天，与所有非自身的 period 两两比对。
      // 详见 utils/scheduleConflict.ts、utils/scheduleDateInference.ts
      const editingDate: (0 | 1)[] = info?.date || [0, 0, 0, 0, 0, 0, 0];
      const newPeriod: PeriodLike = { startHour, startMinute, endHour, endMinute };
      // 时区：基于设备本地时区取一次 dayjs，避免手机时区差异导致跨日推断错误。
      const now = timezoneDayjs();
      const list: CardItem[] = info?.list || [];

      // 用 list 下标锁定自身，避免 V1 脏数据下「同四元组双胞胎 period」被一起当 self 排除；
      // 仅在编辑既有 period（info.startHour 定义）时才需要排除自身。
      // 优先 periodId 匹配；混合 V1/V2 脏数据下 periodId 可能丢失，回退到 id+四元组。
      const selfIndex: number = (() => {
        if (info?.startHour == null) {
          return -1;
        }
        if (info.periodId != null) {
          const byPeriodId = list.findIndex(item => item.periodId === info.periodId);
          if (byPeriodId >= 0) {
            return byPeriodId;
          }
        }
        return list.findIndex(
          item =>
            item.id === info.id &&
            item.startHour === info.startHour &&
            item.startMinute === info.startMinute &&
            item.endHour === info.endHour &&
            item.endMinute === info.endMinute
        );
      })();

      const conflictItem = list.find((item: CardItem, idx: number) => {
        if (idx === selfIndex) {
          return false;
        }
        return isPeriodConflict(editingDate, newPeriod, item.date, item, now);
      });

      if (conflictItem) {
        const isSameSchedule = info?.id != null && conflictItem.id === info.id;
        const otherName = info?.scheduleNames?.[conflictItem.id] ?? '';
        // 跨天时段的区间文案要标「次日」，否则用户看不出 07:00 是第二天
        const range = formatPeriodRangeText(conflictItem);
        let message: string;
        if (isSameSchedule) {
          // 同一定时内的时段冲突：避免出现「与定时『自己』冲突」这种迷惑文案
          message = Strings.formatValue('period_warning_periodConflictSelf', range);
        } else if (otherName) {
          message = Strings.formatValue('period_warning_periodConflict', otherName, range);
        } else {
          message = Strings.formatValue('period_warning_periodConflictNoName', range);
        }
        // 告知式弹窗：此处一律无法保存。
        // 原先用 confirm 的双按钮，但「确认」回调是空的、随后直接 return，
        // 用户点确认会以为保存成功了 —— 周环模型抓住了此前大量漏判的冲突，
        // 这个弹窗从冷门变高频，「假成功」必须消掉。
        DialogInstance.alert({
          title: Strings.getLang('warning'),
          message,
          confirmButtonText: Strings.getLang('dsc_confirm'),
        }).catch(() => {
          // 关闭
        });
        return;
      }

      if (id) {
        if (info.startHour != null) {
          // 修改 Period：优先用 periodId 唯一定位，避免同 schedule 内多条同小时 period 被误更新
          const newList = info.list.map(item => {
            if (item.id !== id) {
              return item;
            }
            const matched =
              info.periodId != null && item.periodId != null
                ? item.periodId === info.periodId
                : item.startHour === info.startHour &&
                  item.startMinute === info.startMinute &&
                  item.endHour === info.endHour &&
                  item.endMinute === info.endMinute;
            if (!matched) {
              return item;
            }
            return {
              ...item,
              startHour,
              startMinute,
              endHour,
              endMinute,
              maxCurrent: current,
              maxPower: power,
              remind: checkedRemind,
            };
          });
          await sendDp(newList);
        } else {
          // 添加 Period
          await sendDp([
            ...info.list,
            {
              id,
              ...createPeriodDefaults(info.list, id),

              name,
              date,

              startHour,
              startMinute,
              endHour,
              endMinute,
              maxCurrent: current,
              maxPower: power,
              remind: checkedRemind,
            },
          ]);
        }
        showToast({
          icon: 'success',
          title: Strings.getLang('save_success'),
          mask: true,
        });
        setTimeout(() => {
          router.back();
        }, ToastTimeoutMs);
      } else {
        // 添加 Schedule
        const newId = info.list.length ? info.list[info.list.length - 1].id + 1 : 1;

        await sendDp(
          [
            ...info.list,
            {
              id: newId,
              ...createPeriodDefaults(info.list, newId),

              name,
              date,

              startHour,
              startMinute,
              endHour,
              endMinute,
              maxCurrent: current,
              maxPower: power,
              remind: checkedRemind,
            },
          ],
          name,
          newId
        );

        // router.go(2);
        showToast({
          icon: 'success',
          title: Strings.getLang('save_success'),
          mask: true,
        });
        setTimeout(() => {
          navigateBack({
            delta: 2,
          });
        }, ToastTimeoutMs);
      }
    }, DebounceHandleWaitMs),
    // version / versionKnown 必须进 deps：DP 是异步到达的，
    // 漏了会让 debounce 闭包一直持有首帧的「版本不可知」状态，
    // 一旦把 CROSS_DAY_MIN_VERSION 收紧到 2/3 就会误拦。
    [info, current, power, checkedRemind, powerLimit.min, powerLimit.max, version, versionKnown]
  );

  const timeRef = useRef<any>({});
  const handleTimeChange = val => {
    timeRef.current = val;
  };

  const handleDelete = debounce(() => {
    DialogInstance.confirm({
      title: Strings.getLang('deletePeriodConfirmDesc'),
      cancelButtonText: Strings.getLang('cancel'),
      confirmButtonText: Strings.getLang('dsc_confirm'),
      confirmButtonColor: '#F04C4C',
    })
      .then(async () => {
        // 确认

        const { list, id, startHour, startMinute, endHour, endMinute, periodId } = info;
        await sendDp(
          list.filter(item => {
            if (item.id !== id) {
              return true;
            }
            if (periodId != null && item.periodId != null) {
              return item.periodId !== periodId;
            }
            return !(
              item.startHour === startHour &&
              item.startMinute === startMinute &&
              item.endHour === endHour &&
              item.endMinute === endMinute
            );
          })
        );
        router.back();
      })
      .catch(() => {
        // 取消
      });
  }, DebounceHandleWaitMs);

  const renderNavigationBar = () => {
    return (
      <NavigationBar
        title={Strings.getLang(isEdit ? 'title_periodEdit' : 'title_periodAdd')}
        showBack
        rightElement={
          isEdit ? (
            <View className={styles.delete} onClick={handleDelete}>
              {Strings.getLang('delete')}
            </View>
          ) : null
        }
      />
    );
  };

  const sectionData = useMemo(() => {
    const list = [
      {
        key: 'section1',
        data: [
          {
            itemKey: 'limit',
            Content: (
              <ScheduleLimit current={current} power={power} onSaveableChange={onSaveableChange} />
            ),
          },
        ],
      },
      // [下期]
      // 需要云端接 app 通知
      // {
      //   key: 'section2',
      //   data: [
      //     {
      //       itemKey: 'limit',
      //       title: Strings.getLang('remind'),
      //       Action: <Switch checked={checkedRemind} onChange={e => setCheckedRemind(e.detail)} />,
      //       desc: Strings.getLang('remindDesc'),
      //     },
      //   ],
      // },
    ];

    return list;
  }, [current, power, checkedRemind]);

  return (
    <>
      <View
        className={clsx(
          styles.homeContainer
          //  inputFouce && styles.viewAutoHeight
        )}
      >
        {renderNavigationBar()}

        <View className={styles.content}>
          <TimeRange initTime={initTime} onChange={handleTimeChange} />
          <SectionList data={sectionData} style={{ marginTop: 0 }} />
        </View>

        <View className={styles.footerPlaceholder} />
        <View className={styles.footer}>
          <Button type="primary" disabled={disabled} round block onClick={handleSave}>
            {Strings.getLang('save')}
          </Button>
        </View>
      </View>
      <Dialog id="smart-dialog" />
    </>
  );
};

export default PeriodAdd;
