import React, { FC } from 'react';
import { Image, View } from '@ray-js/components';
import { useDevInfo, useProps } from '@ray-js/panel-sdk';
import NavigationBar from '@/components/NavigationBar';
import Strings from '@/i18n';
import { DpCodes } from '@/config';
import { version } from '@/res';
import styles from './index.module.less';

const ExportRecord: FC = () => {
  const value = useProps(d => d?.[DpCodes.system_version]);
  const { iconUrl } = useDevInfo();
  const renderNavigationBar = () => {
    return <NavigationBar showBack />;
  };
  return (
    <>
      <View className={styles.homeContainer}>
        {renderNavigationBar()}

        <View className={styles.content}>
          <Image src={iconUrl} mode="heightFix" className={styles.img} />
          <View className={styles.title}>{Strings.getLang('versionTitle')}</View>
          <View className={styles.value}>
            {Strings.getLang('version')} {value || Strings.getLang('emptySymbol')}
          </View>
        </View>
      </View>
    </>
  );
};

export default ExportRecord;
