import { createSlice } from '@reduxjs/toolkit';
import { ReduxState } from '..';

interface FaultState {
  closed: any;
}

/**
 * Slice
 */
const faultSlice = createSlice({
  name: 'fault',
  initialState: {
    closed: {},
  } as FaultState,
  reducers: {
    updateFaultClosed(state, action) {
      state.closed = action.payload;
    },
  },
});

export const { updateFaultClosed } = faultSlice.actions;

/**
 * Selectors
 */
export const selectFaultClosed = () => (state: ReduxState) => state.fault.closed;

export default faultSlice.reducer;
