import React from 'react';
import { SdmProvider } from '@ray-js/panel-sdk';
import PanelErrorBoundary from '@/components/PanelErrorBoundary';
import { devices } from '@/devices';
import './app.less';

import composeLayout from './composeLayout';

interface Props {
  children: React.ReactNode;
}

class App extends React.Component<Props> {
  render() {
    return (
      <PanelErrorBoundary>
        <SdmProvider value={devices.common}>{this.props.children}</SdmProvider>
      </PanelErrorBoundary>
    );
  }
}

export default composeLayout(App);
