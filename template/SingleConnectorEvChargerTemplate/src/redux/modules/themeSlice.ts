import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { ReduxState } from '..';

type ThemeType = 'dark' | 'light';

const themeSlice = createSlice({
  name: 'theme',
  initialState: { type: 'light' as ThemeType },
  reducers: {
    updateThemeType(state, action: PayloadAction<ThemeType>) {
      state.type = action.payload;
    },
  },
});

export const { updateThemeType } = themeSlice.actions;
export const selectThemeType = (state: ReduxState) => state.theme.type;

export default themeSlice.reducer;
