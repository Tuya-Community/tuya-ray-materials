import React, { useEffect, useState } from 'react';
import { ScrollView, setNavigationBarTitle, View, showLoading, hideLoading } from '@ray-js/ray';
import { Icon } from '@ray-js/smart-ui';
import { useActions, useDpSchema, useProps } from '@ray-js/panel-sdk';
import Strings from '@/i18n';
import { useThemeColor } from '@/hooks/panelConfig';
import { svgIcons } from '@/res/svgIcons';
import styles from './index.module.less';

/** 指示灯状态设置页：按 Schema 枚举渲染选项及已配置的说明 */
const LightMode = () => {
  const [selected, setSelected] = useState<string>();

  const actions = useActions();
  const dpSchema = useDpSchema();
  const dpState = useProps(prop => prop.light_mode);
  const themeColor = useThemeColor();

  useEffect(() => {
    setNavigationBarTitle({ title: Strings.getDpLang(dpSchema.light_mode.code) });
  }, [dpSchema]);

  useEffect(() => {
    setSelected(dpState as string);
  }, [dpState]);

  const onSelect = async (value: string) => {
    try {
      showLoading({ title: '' });
      await actions.light_mode.set(value);
      setSelected(value);
      hideLoading();
    } catch (error) {
      hideLoading();
    }
  };

  return (
    <ScrollView className={styles.container} scrollY>
      {dpSchema.light_mode.property.range.map(value => {
        const subtitle = Strings.getDpName(`light_mode_subtitle_${value}`, '').trim();
        return (
          <View
            className={styles.item}
            hoverClassName={styles.hover}
            key={value}
            onClick={() => onSelect(value)}
          >
            <View style={{ width: 'calc(100% - 28rpx)' }}>
              <View className={styles.title}>
                {Strings.getDpLang(dpSchema.light_mode.code, value)}
              </View>
              {subtitle && <View className={styles.subTitle}>{subtitle}</View>}
            </View>
            <Icon
              name={svgIcons.selected}
              size="28rpx"
              color={themeColor}
              customStyle={{ visibility: selected === value ? 'visible' : 'hidden' }}
            />
          </View>
        );
      })}
    </ScrollView>
  );
};

export default LightMode;
