import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { ReduxState } from '..';
import { device } from '@ray-js/ray';
import { ScheduleNamePropertyKey } from '@/config';

interface ScheduleState {
  itemInfo: any;
  names: any;
  protocolVersion: number;
}

export const fetchScheduleName = createAsyncThunk('fetchScheduleName', async (devId: string) => {
  let result: Record<string, string> = {};
  try {
    const names = await new Promise<Record<string, string>>((resolve, reject) => {
      device.getDeviceProperty({
        deviceId: devId,
        success(res) {
          const data = res?.properties || res;

          const names = data?.[ScheduleNamePropertyKey];
          resolve(JSON.parse(typeof names === 'string' ? names : '{}'));
        },
        fail: reject,
      });
    });
    result = names;
  } catch {
    console.warn('Failed to load schedule names');
    return {};
  }
  return result;
});

/**
 * Slice
 */
const scheduleSlice = createSlice({
  name: 'schedule',
  initialState: {
    names: {},
    protocolVersion: 1,
  } as ScheduleState,
  reducers: {
    updateItemInfo(state, action) {
      state.itemInfo = action.payload;
    },
    updateScheduleNames(state, action) {
      state.names = action.payload;
    },
    updateProtocolVersion(state, action) {
      state.protocolVersion = action.payload;
    },
  },
  extraReducers(builder) {
    builder.addCase(fetchScheduleName.fulfilled, (state, action) => {
      state.names = action.payload;
    });
  },
});

export const { updateItemInfo, updateScheduleNames, updateProtocolVersion } =
  scheduleSlice.actions;

/**
 * Selectors
 */
export const selectScheduleItem = () => (state: ReduxState) => state.schedule.itemInfo;
export const selectScheduleNames = () => (state: ReduxState) => state.schedule.names;
export const selectProtocolVersion = () => (state: ReduxState) => state.schedule.protocolVersion;

export default scheduleSlice.reducer;
