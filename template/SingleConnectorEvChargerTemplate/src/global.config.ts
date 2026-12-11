import { GlobalConfig } from '@ray-js/types';

export const tuya = {
  themeLocation: 'theme.json',
  window: {
    backgroundColor: '@bgColor',
    navigationBarBackgroundColor: '@bgColor',
    navigationBarTextStyle: '@navTxtStyle',
    disableScroll: true,
  },
  darkmode: 'dark',
  functionalPages: {
    // Tuya's standard device-details page. The entry code resolves the host app's configured variant.
    settings: {
      appid: 'tycryc71qaug8at6yt',
      entryCode: 'entrye0n05idydmmfv',
    },
  },
};

const globalConfig: GlobalConfig = {
  basename: '',
};

export default globalConfig;
