import React, { FC } from 'react';
import clsx from 'clsx';
import { Tabbar, TabbarItem } from '@ray-js/smart-ui';
import { TabBarKey } from '@/config';
import styles from './index.module.less';

const prefix = 'tab-bar';

export type TabBarItem = {
  key: TabBarKey;
  text: string;
  icon: string;
};

export type TabBarProps = {
  value: TabBarKey;
  dataSource: TabBarItem[];
  onItemClick?: (key?: string | number) => void;
};

const TabBar: FC<TabBarProps> = ({ value, dataSource, onItemClick }) => {
  return (
    <Tabbar
      customClass={styles.tab}
      className={clsx(styles[`${prefix}`])}
      active={value}
      border={false}
      placeholder
      fixed
      onChange={event => {
        onItemClick?.(event.detail);
      }}
    >
      {dataSource.map(({ key, text, icon }) => (
        <TabbarItem key={key} name={key} icon={icon}>
          {text}
        </TabbarItem>
      ))}
    </Tabbar>
  );
};

export default TabBar;
