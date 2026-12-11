import React, { FC, useCallback, useMemo, useState } from 'react';
import { Input, View } from '@ray-js/components';
import NavigationBar from '@/components/NavigationBar';
import Strings from '@/i18n';
import clsx from 'clsx';
import { Button, Checkbox, Dialog, DialogInstance } from '@ray-js/smart-ui';
import SectionList from '@/components/SectionList';
import { router, showToast } from '@ray-js/ray';
import { selectScheduleItem, updateItemInfo } from '@/redux/modules/scheduleSlice';
import { useDispatch, useSelector } from 'react-redux';
import {
  type CardItem,
  useScheduleList,
  useScheduleName,
  useScheduleSend,
} from '@/hooks/useSchedule';
import { DebounceHandleWaitMs, ToastTimeoutMs } from '@/config';
import { isPeriodConflict } from '@/utils/scheduleConflict';
import { formatPeriodRangeText } from '@/utils';
import { useTimezone } from '@/hooks/useTimezone';
import { debounce } from 'lodash-es';
import styles from './index.module.less';

type ScheduleAddInfo = {
  id?: number;
  name?: string;
  date?: (0 | 1)[];
  list: CardItem[];
  scheduleNames: Record<number, string>;
};

const ScheduleAdd: FC = () => {
  const { sendDp } = useScheduleSend();
  const itemInfo = useSelector(selectScheduleItem()) || {};
  const { list } = useScheduleList();
  const { names: scheduleNames } = useScheduleName();
  const { timezoneDayjs } = useTimezone();
  const info = useMemo<ScheduleAddInfo>(
    () => ({
      ...itemInfo,
      list: itemInfo.list || list,
      scheduleNames: itemInfo.scheduleNames || scheduleNames,
    }),
    [itemInfo, list, scheduleNames]
  );
  const isEdit = info?.id != null;
  const dispatch = useDispatch();

  const [date, setDate] = useState<(0 | 1)[]>(info?.date || [0, 0, 0, 0, 0, 0, 0]);
  const [name, setName] = useState(info?.name || '');

  const [inputFouce, setInputFouce] = useState(false);
  const handleFouce = (is: boolean) => {
    setInputFouce(is);
  };

  const handleChangeName = useCallback(event => {
    const name = event.detail.value;
    setName(name);
  }, []);

  const handleAdd = useCallback(
    debounce(async () => {
      if (!name) {
        return;
      }

      // 验证name重复
      const oldNames = { ...info.scheduleNames };
      if (info.id) {
        delete oldNames[info.id];
      }
      const isDuplicateName = Object.values(oldNames).includes(name);

      // 验证 date 是否会引发 period 级时段冲突
      // 设计：把"日期组合冲突"下沉到 period 级，把「仅一次」临时推断为具体日期，
      //      与其他 schedule 的 period 两两比对，详见 utils/scheduleConflict.ts
      // 注：新建 schedule（无 id）此时还没有任何 period，跳过此处校验；
      //    period 级冲突会在后续 /period-add 页面中再次拦截。
      // 时区：基于设备本地时区取一次 dayjs，避免手机时区差异导致跨日推断错误。
      const now = timezoneDayjs();
      let conflictItem: CardItem | undefined;
      if (info.id) {
        const selfPeriods = info.list.filter((item: CardItem) => item.id === info.id);
        const otherPeriods = info.list.filter((item: CardItem) => item.id !== info.id);

        if (selfPeriods.length > 0) {
          conflictItem = otherPeriods.find((other: CardItem) =>
            selfPeriods.some((self: CardItem) =>
              isPeriodConflict(date, self, other.date, other, now)
            )
          );

          // 同一 schedule 内部的两两自比。
          // 跨天放开后这一步是必需的：跨天时段会外溢到次日，
          // 「同 schedule 内两个时段是否冲突」变成了 date 的函数。
          // 反例：date=周一 下 23:00~07:00 + 06:00~08:00 落在不同真实日、合法；
          // 用户把 date 改成「每天」后两者真实重叠，而 otherPeriods 为空
          // ⇒ 旧实现会直接放行下发。
          if (!conflictItem) {
            for (let i = 0; i < selfPeriods.length && !conflictItem; i++) {
              for (let j = i + 1; j < selfPeriods.length; j++) {
                if (isPeriodConflict(date, selfPeriods[i], date, selfPeriods[j], now)) {
                  conflictItem = selfPeriods[j];
                  break;
                }
              }
            }
          }
        } else {
          // 防御性回退：编辑现有 schedule 但其下没有 period（异常脏数据），
          // 退化到「日期星期组合是否有重叠」的旧式 schedule 级判定，避免静默放行。
          conflictItem = otherPeriods.find((item: CardItem) => {
            const selfIsOnce = date.every(d => !d);
            const itemIsOnce = (item.date || []).every(d => !d);
            if (selfIsOnce && itemIsOnce) {
              return true;
            }
            if (selfIsOnce || itemIsOnce) {
              return false;
            }
            return date.some((day, i) => !!day && !!item.date[i]);
          });
        }
      }

      if (isDuplicateName || conflictItem) {
        let message: string;
        if (conflictItem) {
          // 跨天时段会外溢到次日，冲突对象可能是本 schedule 内的另一个时段；
          // 此时不能套「与定时『xxx』冲突」的文案（xxx 就是自己，读起来迷惑）
          const isSameSchedule = conflictItem.id === info.id;
          const otherName = isSameSchedule ? '' : info.scheduleNames?.[conflictItem.id] ?? '';
          const range = formatPeriodRangeText(conflictItem);
          if (isSameSchedule) {
            message = Strings.formatValue('period_warning_periodConflictSelf', range);
          } else {
            message = otherName
              ? Strings.formatValue('schedule_warning_periodConflict', otherName, range)
              : Strings.formatValue('schedule_warning_periodConflictNoName', range);
          }
        } else {
          message = Strings.getLang('schedule_warning_sameName');
        }
        // 告知式弹窗：此处一律无法保存，不提供会让用户误以为「确认即可保存」的双按钮
        DialogInstance.alert({
          title: Strings.getLang('warning'),
          message,
          confirmButtonText: Strings.getLang('dsc_confirm'),
        }).catch(() => {
          // 关闭
        });
        return;
      }

      if (isEdit) {
        await sendDp(
          info.list.map((item: CardItem) => ({
            ...item,
            ...(item.id === info.id
              ? {
                  date,
                }
              : {}),
          })),
          name,
          info.id
        );
        showToast({
          icon: 'success',
          title: Strings.getLang('save_success'),
          mask: true,
        });
        setTimeout(() => {
          router.back();
        }, ToastTimeoutMs);
      } else {
        dispatch(
          updateItemInfo({
            ...info,
            name,
            date,
          })
        );
        router.push('/period-add');
      }
    }, DebounceHandleWaitMs),
    [info, name, date]
  );

  const handleDelete = debounce(() => {
    DialogInstance.confirm({
      title: Strings.getLang('deleteScheduleConfirmDesc'),
      cancelButtonText: Strings.getLang('cancel'),
      confirmButtonText: Strings.getLang('dsc_confirm'),
      confirmButtonColor: '#F04C4C',
    })
      .then(async () => {
        // 确认
        await sendDp(info.list.filter((item: CardItem) => item.id !== info.id));
        router.back();
      })
      .catch(() => {
        // 取消
      });
  }, DebounceHandleWaitMs);

  const renderNavigationBar = () => {
    return (
      <NavigationBar
        title={Strings.getLang(isEdit ? 'title_scheduleEdit' : 'title_scheduleAdd')}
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

  function handleCheck(checked: boolean, key: number) {
    setDate(date => {
      const newDate = [...date];

      newDate[key - 1] = checked ? 1 : 0;

      return newDate;
    });
  }

  const sectionData = useMemo(() => {
    const list = [
      {
        key: 'section1',
        data: [1, 2, 3, 4, 5, 6, 7].map(item => ({
          itemKey: item,
          title: Strings.getLang(`dsc_week_long_${item % 7}` as 'dsc_week_long_0'),
          Action: (
            // Ray 将原生事件放在 origin 上，阻止父行重复处理同一次点击。
            <View onClick={e => e?.origin?.stopPropagation?.()}>
              <Checkbox
                iconSize={18}
                value={!!date[item - 1]}
                onChange={e => handleCheck(e.detail, item)}
              />
            </View>
          ),
          onClick: () => handleCheck(!date[item - 1], item),
        })),
      },
    ];

    return list;
  }, [date]);

  return (
    <>
      <View
        className={clsx(
          styles.homeContainer
          // inputFouce && styles.viewAutoHeight
        )}
      >
        {renderNavigationBar()}

        <View className={styles.content}>
          <View className={styles.title}>{Strings.getLang('scheduleName')}</View>
          <Input
            value={name}
            className={styles.input}
            onInput={handleChangeName}
            placeholder={Strings.getLang('scheduleName_placeholder')}
            onFocus={() => handleFouce(true)}
            onBlur={() => handleFouce(false)}
            maxLength={50}
          />

          <View className={styles.title}>{Strings.getLang('scheduleDate')}</View>
          <View className={styles.desc}>{Strings.getLang('scheduleDateDesc')}</View>
          <SectionList data={sectionData} style={{ marginTop: 0 }} />
        </View>

        <View className={styles.footerPlaceholder} />
        <View className={styles.footer}>
          <Button type="primary" round block onClick={handleAdd} disabled={!name}>
            {isEdit ? Strings.getLang('save') : Strings.getLang('next')}
          </Button>
        </View>
      </View>
      <Dialog id="smart-dialog" />
    </>
  );
};

export default ScheduleAdd;
