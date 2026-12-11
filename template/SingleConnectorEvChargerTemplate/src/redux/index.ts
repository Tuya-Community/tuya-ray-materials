import { configureStore } from '@reduxjs/toolkit';
import { useDispatch } from 'react-redux';

import systemInfoReducer from './modules/systemInfoSlice';
import themeReducer from './modules/themeSlice';
import commonReducer from './modules/commonSlice';
import scheduleReducer from './modules/scheduleSlice';
import faultReducer from './modules/faultSlice';

const store = configureStore({
  reducer: {
    systemInfo: systemInfoReducer,
    theme: themeReducer,
    common: commonReducer,
    schedule: scheduleReducer,
    fault: faultReducer,
  },
});

export type ReduxState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch = () => useDispatch<AppDispatch>();

export default store;
