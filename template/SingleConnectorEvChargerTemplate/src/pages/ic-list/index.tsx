import React, { FC, useCallback } from 'react';
import { Text, View } from '@ray-js/components';
import NavigationBar from '@/components/NavigationBar';
import Strings from '@/i18n';
import { Dialog, DialogInstance, Icon, SwipeCell } from '@ray-js/smart-ui';
import PlusIcon from '@tuya-miniapp/icons/dist/svg/Plus';
import { router } from '@ray-js/ray';
import { DebounceHandleWaitMs, DpCodes, EvseStateCharingValue, MaxIcCardSum } from '@/config';
import { useIcList } from '@/hooks/useIcList';
import { IcCard } from '@/components/ic-card';
import { useAdmin } from '@/hooks/useAdmin';
import { useProps } from '@ray-js/panel-sdk';
import { debounce } from 'lodash-es';
import styles from './index.module.less';

const IcList: FC = () => {
  const isAdmin = useAdmin();
  const evse_state = useProps(d => d[DpCodes.evse_state]);
  const { list, sendDp } = useIcList();

  const renderNavigationBar = () => {
    return <NavigationBar title={Strings.getLang('title_icCard')} showBack />;
  };

  const handleAdd = useCallback(() => {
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

    router.push('/ic-add');
  }, [list]);

  const deleteDevice = useCallback(
    debounce(data => {
      DialogInstance.confirm({
        title: Strings.getLang('delete_ic_confirm_desc'),
        cancelButtonText: Strings.getLang('cancel'),
        confirmButtonText: Strings.getLang('dsc_confirm'),
        confirmButtonColor: '#F04C4C',
      })
        .then(() => {
          // 确认

          sendDp(
            list
              .filter(item => item.id !== data.id)
              // 重置序号
              .map((item, i) => ({ ...item, id: i + 1 }))
          );
        })
        .catch(() => {
          // 取消
        });
    }, DebounceHandleWaitMs),
    [list, sendDp]
  );

  return (
    <>
      <View className={styles.homeContainer}>
        {renderNavigationBar()}

        <View className={styles.content}>
          {list.map(item => (
            <SwipeCell
              key={`${item.id}_${item.content}`}
              rightWidth={48}
              slot={{
                right: <View className={styles.deleteIcon} onClick={() => deleteDevice(item)} />,
              }}
              disabled={!isAdmin}
            >
              <IcCard content={item.content} />
            </SwipeCell>
          ))}

          {isAdmin && evse_state !== EvseStateCharingValue && (
            <View className={styles.add} onClick={handleAdd}>
              <Icon className={styles.addIcon} name={PlusIcon} />
              <Text>{Strings.getLang('add_ic')}</Text>
            </View>
          )}

          {!list.length && !(isAdmin && evse_state !== EvseStateCharingValue) && (
            <View className={styles.empty}>{Strings.getLang('noIc')}</View>
          )}
        </View>
      </View>
      <Dialog id="smart-dialog" />
    </>
  );
};

export default IcList;
