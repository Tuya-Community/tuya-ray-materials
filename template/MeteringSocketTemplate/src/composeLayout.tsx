import React, { Component } from 'react';
import { devices } from './devices';

interface Props {
  devInfo: DevInfo;
  // eslint-disable-next-line react/require-default-props
  extraInfo?: Record<string, any>;
}

/**
 * 面板布局包装：在应用启动时初始化设备模型。
 * 模板不使用 redux，页面数据一律通过 panel-sdk hooks 与组件本地状态管理。
 */
const composeLayout = (SubComp: React.ComponentType<any>) => {
  return class PanelComponent extends Component<Props> {
    async onLaunch() {
      devices.common.init();
    }

    render() {
      const { extraInfo } = this.props;

      return (
        // @ts-ignore
        <SubComp extraInfo={extraInfo} {...this.props} />
      );
    }
  };
};

export default composeLayout;
