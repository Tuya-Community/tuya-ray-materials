import { usePanelConfig } from '@ray-js/panel-sdk/lib/hooks';

type Config = ReturnType<typeof usePanelConfig>;

type IConfig = Config & {
  iot?: {
    themeColor?: {
      value?: {
        initialize?: string[];
      };
    };
  };
};

/** 读取面板主题品牌色，未配置时回退默认绿色（须为 hex，供 rgb 拆解）。模板不做子 UI 素材适配，前景图等一律使用固定素材。 */
export const useThemeColor = () => {
  const { iot } = usePanelConfig() as IConfig;
  return iot?.themeColor?.value?.initialize?.[0] || '#76D38F';
};
