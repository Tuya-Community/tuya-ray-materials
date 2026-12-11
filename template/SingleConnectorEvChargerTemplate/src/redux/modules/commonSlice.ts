import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { home } from '@ray-js/ray';
import type { ReduxState } from '..';
import storage from '@/api/storage';

export const BeforeScheduleCheckKey = 'notBeforeScheduleCheck';

export const fetchHomeInfo = createAsyncThunk('common/fetchHomeInfo', () =>
  new Promise<{ admin?: boolean }>((resolve, reject) => {
    home.getCurrentHomeInfo({ success: resolve, fail: reject });
  })
);

export const fetchBeforeScheduleCheck = createAsyncThunk('common/fetchSchedulePreference', async () => {
  const value = await storage.getItem(BeforeScheduleCheckKey);
  return value === true || value === 'true';
});

const commonSlice = createSlice({
  name: 'common',
  initialState: { isHomeAdmin: false, notBeforeScheduleCheck: false },
  reducers: {
    updateBeforeScheduleCheck(state, action: PayloadAction<boolean>) {
      state.notBeforeScheduleCheck = action.payload;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchHomeInfo.fulfilled, (state, action) => {
        state.isHomeAdmin = action.payload.admin === true;
      })
      .addCase(fetchBeforeScheduleCheck.fulfilled, (state, action) => {
        state.notBeforeScheduleCheck = action.payload;
      });
  },
});

export const { updateBeforeScheduleCheck } = commonSlice.actions;
export const selectNoBeforeScheduleCheck = () => (state: ReduxState) =>
  state.common.notBeforeScheduleCheck;

export default commonSlice.reducer;
