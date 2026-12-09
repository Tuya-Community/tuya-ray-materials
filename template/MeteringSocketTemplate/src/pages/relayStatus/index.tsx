import React, { useEffect, useState } from 'react';
import { ScrollView, setNavigationBarTitle, View, showLoading, hideLoading } from '@ray-js/ray';
import { Icon } from '@ray-js/smart-ui';
import { useActions, useDpSchema, useProps } from '@ray-js/panel-sdk';
import Strings from '@/i18n';
import { useThemeColor } from '@/hooks/panelConfig';
import { svgIcons } from '@/res/svgIcons';
import styles from './index.module.less';

/**
 * 上电状态设置页：按 Schema 枚举渲染选项与说明。
 * 兼容上电状态 DP 的 relay_status 和 relay_status_1 两种命名。
 */
const RelayStatus = () => {
  const [selected, setSelected] = useState<string>();

  const actions = useActions();
  const dpSchema = useDpSchema();
  const looseSchema = dpSchema as unknown as Record<
    string,
    { code: string; property: { range: string[] } }
  >;
  const looseProps = useProps() as unknown as Record<string, string>;
  const dpState = dpSchema.relay_status ? looseProps.relay_status : looseProps.relay_status_1;
  const relayStatusSchema = dpSchema.relay_status || looseSchema.relay_status_1;
  const relayAction = useActions() as unknown as Record<
    string,
    { set: (v: string) => Promise<void> }
  >;
  const action = dpSchema.relay_status ? actions.relay_status : relayAction.relay_status_1;
  const themeColor = useThemeColor();

  useEffect(() => {
    setNavigationBarTitle({ title: Strings.getDpLang(relayStatusSchema.code) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setSelected(dpState as string);
  }, [dpState]);

  const onSelect = async (value: string) => {
    try {
      showLoading({ title: '' });
      await action.set(value);
      setSelected(value);
      hideLoading();
    } catch (error) {
      hideLoading();
    }
  };

  return (
    <ScrollView className={styles.container} scrollY>
      {relayStatusSchema.property.range.map(value => (
        <View
          className={styles.item}
          hoverClassName={styles.hover}
          key={value}
          onClick={() => onSelect(value)}
        >
          <View style={{ width: 'calc(100% - 28rpx)' }}>
            <View className={styles.title}>{Strings.getDpLang(relayStatusSchema.code, value)}</View>
            <View className={styles.subTitle}>
              {Strings.getDpLang(`relay_status_subtitle_${value}`)}
            </View>
          </View>
          <Icon
            name={svgIcons.selected}
            size="28rpx"
            color={themeColor}
            customStyle={{ visibility: selected === value ? 'visible' : 'hidden' }}
          />
        </View>
      ))}
    </ScrollView>
  );
};

export default RelayStatus;
