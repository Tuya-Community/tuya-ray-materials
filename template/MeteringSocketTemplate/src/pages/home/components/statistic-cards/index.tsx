import React, { useState, useEffect, useCallback } from 'react';
import { View, router, useAppEvent, usePageEvent, stopPullDownRefresh } from '@ray-js/ray';
import { Icon, Dialog } from '@ray-js/smart-ui';
import { useDevice } from '@ray-js/panel-sdk';
import { getDeviceData, getDeviceCurrency, IndicatorCode, DateType } from '@tuya-miniapp/cloud-api';
import { svgIcons, SvgIconName } from '@/res/svgIcons';
import Strings from '@/i18n';
import { getRuntimeData } from '@/api';
import { formatDate } from '@/utils';
import { currencySymbol } from '@/utils/currency';
import { getTodayRange } from '@/utils/statistics';
import { Popover } from '@/components';
import styles from './index.module.less';

type CardType = 'eleCostData' | 'eleUsageData' | 'todayRuntime';

type DailyCardData = {
  value: number;
  diffValue: number;
  unit: string;
};

const StatisticCard = (props: {
  icon: SvgIconName;
  value: number;
  unit: string;
  desc: string;
  tooltip?: string;
  diffValue?: number;
  onClick?: () => void;
  style?: React.CSSProperties;
  type: CardType;
}) => {
  const { icon, value, unit, desc, tooltip, diffValue, onClick, style, type } = props;
  const [open, setOpen] = useState(false);

  const getValueText = useCallback(() => {
    if (type === 'eleCostData') {
      return value < 0.01 && value > 0 ? '<0.01' : value?.toFixed(2);
    }
    return value?.toFixed(3);
  }, [value, type]);

  const getDiffValueText = useCallback(() => {
    if (type === 'eleCostData') {
      return Math.abs(diffValue) < 0.01 && Math.abs(diffValue) > 0
        ? '<0.01'
        : Math.abs(diffValue)?.toFixed(2);
    }
    return Math.abs(diffValue)?.toFixed(3);
  }, [diffValue, type]);

  return (
    <View
      className={styles.card}
      style={style}
      onClick={() => {
        onClick?.();
      }}
    >
      <Icon name={svgIcons[icon]} size="48rpx" color="var(--font-gray-1)" className={styles.icon} />

      <View className={styles.cardContent}>
        <View style={{ display: 'flex', alignItems: 'center' }}>
          <View className={styles.value}>{getValueText()}</View>
          <View className={styles.valueUnit}>{unit}</View>
          {diffValue !== undefined && (
            <>
              <Icon
                name={diffValue >= 0 ? svgIcons.rise : svgIcons.fall}
                color={diffValue >= 0 ? '#76D38F' : '#FF4444'}
                size="24rpx"
                className={styles.diffIcon}
              />
              <View
                className={styles.diffText}
                style={{ color: diffValue >= 0 ? '#76D38F' : '#FF4444' }}
              >
                {getDiffValueText()}
              </View>
            </>
          )}
        </View>
        <View className={styles.desc}>{desc}</View>
      </View>
      {tooltip && (
        <Popover
          open={open}
          content={tooltip}
          onClickOverlay={() => {
            setOpen(false);
          }}
          style={{
            position: 'absolute',
            right: '16rpx',
            top: '16rpx',
            zIndex: 1,
          }}
          onClick={() => setOpen(true)}
        >
          <View
            style={{
              width: '32rpx',
              height: '32rpx',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name={svgIcons.info} size="32rpx" color="var(--font-gray-1)" />
          </View>
        </Popover>
      )}
    </View>
  );
};

const StatisticCards = () => {
  const devId = useDevice(device => device.devInfo.devId);
  const [eleUsageData, setEleUsageData] = useState<DailyCardData>({
    value: 0,
    diffValue: 0,
    unit: '',
  });
  const [eleCostData, setEleCostData] = useState<DailyCardData>({
    value: 0,
    diffValue: 0,
    unit: '',
  });
  const [isEnableBasicBattery, setIsEnableBasicBattery] = useState(false);
  const [isEnableRuntime, setIsEnableRuntime] = useState(false);
  const [todayRuntime, setTodayRuntime] = useState(0);
  const [currency, setCurrency] = useState('');
  const [showEleCostTips, setShowEleCostTips] = useState(false);

  useEffect(() => {
    initData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  usePageEvent('onShow', async () => {
    try {
      const deviceCurrency = await getDeviceCurrency({ devId });
      setCurrency(currencySymbol(deviceCurrency));
    } catch (error) {
      setCurrency('');
    }
  });

  // 刷新缓存
  useAppEvent('onResume', async () => {
    try {
      await refreshData();
    } catch (error) {
      // 刷新失败保持现有展示
    }
  });

  usePageEvent('onPullDownRefresh', async () => {
    try {
      await initData();
      stopPullDownRefresh();
    } catch (error) {
      stopPullDownRefresh();
    }
  });

  /** 查询近两日的日维度指标，list[0] 为昨日、list[1] 为今日 */
  const getDailyData = async (indicatorCode: IndicatorCode) => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    return getDeviceData({
      devId,
      indicatorCode,
      dateType: DateType.Day,
      beginDate: formatDate(yesterday),
      endDate: formatDate(now),
    });
  };

  /** 将近两日查询结果换算为今日值与环比差值 */
  const toDailyCardData = (data: Awaited<ReturnType<typeof getDailyData>>): DailyCardData => {
    const todayValue = data?.list[1]?.value || 0;
    const yesterdayValue = data?.list[0]?.value || 0;
    return {
      value: todayValue,
      diffValue: todayValue - yesterdayValue,
      unit: data.unit,
    };
  };

  /** 查询今日运行时长，返回的分钟数换算为小时 */
  const getRuntimeHours = async () => {
    const result = await getRuntimeData({
      devId,
      dateType: DateType.Day,
      ...getTodayRange(new Date()),
    }).catch(() => null);
    // 请求失败视为运行时能力不可用，隐藏卡片且不伪造数值
    return result ? (result.total || 0) / 60 : null;
  };

  const initData = async () => {
    // 公开云包未提供能力查询接口，电量/电费卡显隐按取数是否成功判定
    const usage = await getDailyData(IndicatorCode.EleUsage).catch(() => null);
    if (!usage) {
      setIsEnableBasicBattery(false);
    } else {
      setIsEnableBasicBattery(true);
      setEleUsageData(toDailyCardData(usage));
      const cost = await getDailyData(IndicatorCode.EleCost).catch(() => null);
      if (cost) {
        setEleCostData(toDailyCardData(cost));
      }
    }

    const runtimeHours = await getRuntimeHours();
    setIsEnableRuntime(runtimeHours !== null);
    if (runtimeHours !== null) {
      setTodayRuntime(runtimeHours);
    }
  };

  const refreshData = async () => {
    const tasks: Promise<void>[] = [];
    if (isEnableBasicBattery) {
      tasks.push(
        (async () => {
          const [usage, cost] = await Promise.all([
            getDailyData(IndicatorCode.EleUsage).catch(() => null),
            getDailyData(IndicatorCode.EleCost).catch(() => null),
          ]);
          if (usage) {
            setEleUsageData(toDailyCardData(usage));
          }
          if (cost) {
            setEleCostData(toDailyCardData(cost));
          }
        })()
      );
    }
    if (isEnableRuntime) {
      tasks.push(
        (async () => {
          const runtimeHours = await getRuntimeHours();
          if (runtimeHours !== null) {
            setTodayRuntime(runtimeHours);
          }
        })()
      );
    }
    await Promise.all(tasks);
  };

  const cardCount = React.useMemo(() => {
    const enable = [isEnableBasicBattery, isEnableBasicBattery, isEnableRuntime].filter(
      item => item
    );
    return enable.length;
  }, [isEnableBasicBattery, isEnableRuntime]);

  // 内部页面跳转走 Ray router（识别路由别名）；navigateTo 仅用于 functional:// 功能页
  const goToStatistic = (key: IndicatorCode) => {
    router.push(`/statistic?tabKey=${key}`);
  };
  const handleUsageClick = () => {
    goToStatistic(IndicatorCode.EleUsage);
  };
  const handleCostClick = () => {
    if (currency === '') {
      setShowEleCostTips(true);
    } else {
      goToStatistic(IndicatorCode.EleCost);
    }
  };
  const handleRuntimeClick = () => {
    router.push('/runtime');
  };

  const content = (
    <>
      {/* 用电量属于电量统计基础版 */}
      {isEnableBasicBattery && (
        <StatisticCard
          icon="electricity"
          value={eleUsageData?.value}
          diffValue={eleUsageData.diffValue}
          unit={eleUsageData.unit}
          desc={Strings.getLang('eleUsageDesc')}
          tooltip={Strings.getLang('eleUsageTooltip')}
          type="eleUsageData"
          onClick={handleUsageClick}
          style={{ marginRight: !isEnableRuntime && '32rpx' }}
        />
      )}
      {/* 电量统计基础版下电费全部放开 */}
      {isEnableBasicBattery && (
        <StatisticCard
          icon="bill"
          value={eleCostData.value}
          diffValue={eleCostData.diffValue}
          unit={currency}
          desc={Strings.getLang('eleCostDesc')}
          tooltip={Strings.getLang('eleCostTooltip')}
          type="eleCostData"
          onClick={handleCostClick}
          style={{ marginRight: !isEnableBasicBattery && !isEnableRuntime && '32rpx' }}
        />
      )}
      {isEnableRuntime && (
        <StatisticCard
          icon="runtime"
          value={todayRuntime}
          type="todayRuntime"
          unit="H"
          desc={Strings.getLang('runtime')}
          onClick={handleRuntimeClick}
        />
      )}
    </>
  );
  return (
    <>
      {cardCount === 1 ? (
        <View
          className={styles.container}
          style={{
            justifyContent: 'center',
            display: 'flex',
          }}
        >
          {content}
        </View>
      ) : (
        <View className={styles.scroller}>
          <View className={styles['scroller-content']}>{content}</View>
        </View>
      )}
      {/* 未配置费用单位时先提示再进入电费统计 */}
      <Dialog
        show={showEleCostTips}
        title={Strings.getLang('tipTitle')}
        message={Strings.getLang('eleCostSettingTip')}
        showCancelButton={false}
        confirmButtonText={Strings.getLang('confirm')}
        onConfirm={() => {
          setShowEleCostTips(false);
          goToStatistic(IndicatorCode.EleCost);
        }}
      />
    </>
  );
};

StatisticCards.displayName = 'StatisticCards';

export default StatisticCards;
