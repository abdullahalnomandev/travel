import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  value: 0,
  data: null,
  isLoading: false,
  error: null,
};

const demoSlice = createSlice({
  name: "demo",
  initialState,
  reducers: {
    increment: (state) => {
      state.value += 1;
    },
    decrement: (state) => {
      state.value -= 1;
    },
    setValue: (state, action) => {
      state.value = action.payload;
    },
    setData: (state, action) => {
      state.data = action.payload;
    },
    setLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    resetDemoState: () => initialState,
  },
});

export const {
  increment,
  decrement,
  setValue,
  setData,
  setLoading,
  setError,
  resetDemoState,
} = demoSlice.actions;

export default demoSlice.reducer;
