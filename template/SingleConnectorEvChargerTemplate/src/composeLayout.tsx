import React, { Component } from 'react';
import { Provider } from 'react-redux';
import { getSystemInfoSync, onThemeChange } from '@ray-js/ray';
import { devices, dpKit } from './devices';
import { updateThemeType } from './redux/modules/themeSlice';
import { initializeSystemInfo } from './redux/modules/systemInfoSlice';
import { fetchBeforeScheduleCheck, fetchHomeInfo } from './redux/modules/commonSlice';
import { fetchScheduleName } from './redux/modules/scheduleSlice';
import store from './redux';

const composeLayout = (App: React.ComponentType<any>) =>
  class PanelLayout extends Component {
    onLaunch() {
      const { dispatch } = store;
      const systemInfo = getSystemInfoSync();
      dispatch(initializeSystemInfo(systemInfo));
      dispatch(updateThemeType(systemInfo.theme));
      dispatch(fetchHomeInfo());
      dispatch(fetchBeforeScheduleCheck());
      onThemeChange(({ theme }) => dispatch(updateThemeType(theme)));

      devices.common.onInitialized(device => {
        dpKit.init(device);
        const { devId } = device.getDevInfo();
        if (devId) dispatch(fetchScheduleName(devId));
      });
      devices.common.init();
    }

    render() {
      return (
        <Provider store={store}>
          <App {...this.props} />
        </Provider>
      );
    }
  };

export default composeLayout;
