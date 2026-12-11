import React, { FC, useCallback, useEffect, useRef, useState } from 'react';
import { View } from '@ray-js/components';
import NavigationBar from '@/components/NavigationBar';
import Strings from '@/i18n';
import { Button, Dialog, DialogInstance, Icon } from '@ray-js/smart-ui';
import {
  hideLoading,
  offDpDataChange,
  onDpDataChange,
  router,
  showLoading,
  showToast,
  usePageEvent,
} from '@ray-js/ray';
import {
  DpCodes,
  IcBindTimeoutMs,
  IcSearchTimeoutMs,
  MaxIcCardSum,
  ToastTimeoutMs,
} from '@/config';
import { useIcList } from '@/hooks/useIcList';
import { fail, search } from '@/res/icons';
import clsx from 'clsx';
import { IcCard } from '@/components/ic-card';
import { useActions, useDevice } from '@ray-js/panel-sdk';
import styles from './index.module.less';

enum Step {
  search = 1,
  searchTimeout = 2,
  find = 3,
  duplicate = 4,
  bound = 5,
}

const IcAdd: FC = () => {
  const [devId, chargecardIdSchemaId, updateAllCardSchemaId] = useDevice(d => [
    d.devInfo.devId,
    d.dpSchema[DpCodes.chargecard_id]?.id,
    d.dpSchema[DpCodes.update_all_card]?.id,
  ]);
  const actions = useActions();
  const { list, parse } = useIcList();
  const [step, setStep] = useState(Step.search);
  const [card, setCard] = useState('');
  const [binding, setBinding] = useState(false);

  const renderNavigationBar = () => {
    return <NavigationBar title={Strings.getLang('title_icCard')} showBack />;
  };

  const searchTimer = useRef<ReturnType<typeof setTimeout>>();
  const bindTimer = useRef<ReturnType<typeof setTimeout>>();
  const backTimer = useRef<ReturnType<typeof setTimeout>>();
  const stepRef = useRef(step);
  stepRef.current = step;
  const cardRef = useRef(card);
  cardRef.current = card;
  const activeRef = useRef(true);
  const feedbackOpenRef = useRef(false);
  const requestSequence = useRef(0);
  const bindingRef = useRef<number>();
  // 页面监听保持稳定，但查重和回执解析始终使用最新设备上下文。
  const contextRef = useRef({ devId, chargecardIdSchemaId, updateAllCardSchemaId, list, parse });
  contextRef.current = { devId, chargecardIdSchemaId, updateAllCardSchemaId, list, parse };

  const showDuplicate = useCallback(() => {
    clearTimeout(searchTimer.current);
    stepRef.current = Step.duplicate;
    setStep(Step.duplicate);
    feedbackOpenRef.current = true;
    DialogInstance.alert({
      icon: true,
      title: Strings.getLang('bind_ic_same'),
      message: Strings.getLang('bind_ic_same_desc'),
      confirmButtonText: Strings.getLang('dsc_confirm'),
    }).then(
      () => {
        feedbackOpenRef.current = false;
      },
      () => {
        feedbackOpenRef.current = false;
      }
    );
  }, []);

  const finishBind = useCallback((requestId: number, result: 'success' | 'fail' | 'timeout') => {
    // 超时、回包和发送回调只允许结算一次，旧请求回调不能干扰重试。
    if (!activeRef.current || bindingRef.current !== requestId) return;
    bindingRef.current = undefined;
    clearTimeout(bindTimer.current);
    hideLoading();
    setBinding(false);

    if (result === 'success') {
      stepRef.current = Step.bound;
      setStep(Step.bound);
      showToast({ icon: 'success', title: Strings.getLang('bind_ic_success') });
      backTimer.current = setTimeout(() => {
        if (activeRef.current) router.back();
      }, ToastTimeoutMs);
      return;
    }

    feedbackOpenRef.current = true;
    DialogInstance.confirm({
      icon: true,
      title: Strings.getLang('bind_ic_fail'),
      message: Strings.getLang(result === 'timeout' ? 'bind_ic_timeout_desc' : 'bind_ic_fail_desc'),
      cancelButtonText: Strings.getLang('cancel'),
      confirmButtonText: Strings.getLang('dsc_confirm'),
      closeOnClickOverlay: false,
    }).then(
      () => {
        feedbackOpenRef.current = false;
      },
      () => {
        feedbackOpenRef.current = false;
        if (activeRef.current) router.back();
      }
    );
  }, []);

  const handleBind = useCallback(() => {
    if (
      !activeRef.current ||
      stepRef.current !== Step.find ||
      bindingRef.current !== undefined ||
      feedbackOpenRef.current
    )
      return;
    if (contextRef.current.list.some(item => item.content === card)) {
      showDuplicate();
      return;
    }

    if (list.length >= MaxIcCardSum) {
      DialogInstance.confirm({
        title: Strings.getLang('warning'),
        message: Strings.getLang('add_ic_warning_max'),
        cancelButtonText: Strings.getLang('cancel'),
        confirmButtonText: Strings.getLang('dsc_confirm'),
      })
        .then(() => {
          // 确认
        })
        .catch(() => {
          // 取消
        });
      return;
    }

    const requestId = ++requestSequence.current;
    bindingRef.current = requestId;
    setBinding(true);
    showLoading({ title: '', mask: true });
    bindTimer.current = setTimeout(() => finishBind(requestId, 'timeout'), IcBindTimeoutMs);
    // 先进入等待再下发，避免同步失败或快速回包丢失；发送成功仍需设备卡列表确认。
    try {
      const action = actions[DpCodes.chargecard_id];
      if (!action?.set) {
        finishBind(requestId, 'fail');
        return;
      }
      Promise.resolve(action.set(card, { fail: () => finishBind(requestId, 'fail') })).then(
        sent => {
          if (sent === false) finishBind(requestId, 'fail');
        },
        () => finishBind(requestId, 'fail')
      );
    } catch (error) {
      finishBind(requestId, 'fail');
    }
  }, [actions, list, card, showDuplicate, finishBind]);

  useEffect(() => {
    clearTimeout(searchTimer.current);
    if (step === Step.search) {
      searchTimer.current = setTimeout(() => {
        clearTimeout(searchTimer.current);

        setStep(s => {
          if (s === Step.search) {
            stepRef.current = Step.searchTimeout;
            return Step.searchTimeout;
          }

          return s;
        });
      }, IcSearchTimeoutMs);
    }
    return () => clearTimeout(searchTimer.current);
  }, [step]);

  const handleChange = useCallback(
    ({ deviceId, dps }) => {
      const context = contextRef.current;
      if (activeRef.current && deviceId === context.devId && dps) {
        // 同包卡列表优先用于查重；裸 DP 事件兼容数字 id 和 code 两种键。
        const cardListValue = dps[DpCodes.update_all_card] ?? dps[context.updateAllCardSchemaId];
        let currentList = context.list;
        if (typeof cardListValue !== 'undefined') {
          try {
            currentList = context.parse(cardListValue);
            context.list = currentList;
          } catch (error) {
            if (bindingRef.current !== undefined) finishBind(bindingRef.current, 'fail');
            return;
          }
          if (bindingRef.current !== undefined) {
            finishBind(
              bindingRef.current,
              currentList.some(item => item.content === cardRef.current) ? 'success' : 'fail'
            );
          }
        }
        // 刷卡上报卡号
        if (
          typeof dps[DpCodes.chargecard_id] !== 'undefined' ||
          typeof dps[context.chargecardIdSchemaId] !== 'undefined'
        ) {
          const card = dps[DpCodes.chargecard_id] ?? dps[context.chargecardIdSchemaId];

          if (typeof card === 'string' && card && stepRef.current === Step.search) {
            clearTimeout(searchTimer.current);
            cardRef.current = card;
            setCard(card);
            if (currentList.some(item => item.content === card)) {
              showDuplicate();
            } else {
              stepRef.current = Step.find;
              setStep(Step.find);
            }
          }
        }
      }
    },
    [finishBind, showDuplicate]
  );

  const handleRetry = () => {
    if (feedbackOpenRef.current) return;
    cardRef.current = '';
    setCard('');
    stepRef.current = Step.search;
    setStep(Step.search);
  };

  usePageEvent('onLoad', () => {
    activeRef.current = true;
    onDpDataChange(handleChange);
  });
  usePageEvent('onUnload', () => {
    activeRef.current = false;
    clearTimeout(searchTimer.current);
    clearTimeout(bindTimer.current);
    clearTimeout(backTimer.current);
    if (bindingRef.current !== undefined) hideLoading();
    bindingRef.current = undefined;
    offDpDataChange(handleChange);
  });

  return (
    <>
      <View className={styles.homeContainer}>
        {renderNavigationBar()}

        <View className={styles.content}>
          {step === Step.search ? (
            <>
              <View className={styles.search}>
                <Icon name={search} />
              </View>

              <View className={styles.tip}>
                <View className={styles.title}>{Strings.getLang('templateIcSearchTitle')}</View>
                <View className={styles.desc}>
                  {Strings.formatValue('ic_search_desc', IcSearchTimeoutMs / 1000)}
                </View>
              </View>
            </>
          ) : step === Step.searchTimeout ? (
            <>
              <View className={clsx(styles.search, styles.searchError)}>
                <Icon name={fail} />
              </View>

              <View className={styles.tip}>
                <View className={styles.title}>{Strings.getLang('templateIcSearchTimeoutTitle')}</View>
                <View className={styles.desc}>{Strings.getLang('ic_search_timeout_desc')}</View>
              </View>
            </>
          ) : step >= Step.find ? (
            <View className={styles.cardBox}>
              <IcCard content={card} />
            </View>
          ) : (
            <></>
          )}
        </View>

        <View className={styles.footer}>
          {step === Step.searchTimeout || step === Step.duplicate ? (
            <Button type="primary" round block onClick={handleRetry}>
              {Strings.getLang('retry')}
            </Button>
          ) : step === Step.find ? (
            <View className={styles.btns}>
              <View className={styles.btnWrap}>
                <Button round block disabled={binding} onClick={() => router.back()}>
                  {Strings.getLang('cancel')}
                </Button>
              </View>
              <View className={styles.btnWrap}>
                <Button
                  type="primary"
                  round
                  block
                  loading={binding}
                  disabled={binding}
                  onClick={handleBind}
                >
                  {Strings.getLang('bind')}
                </Button>
              </View>
            </View>
          ) : (
            <></>
          )}
        </View>
      </View>
      <Dialog id="smart-dialog" />
    </>
  );
};

export default IcAdd;
