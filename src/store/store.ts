import { configureStore } from '@reduxjs/toolkit';
import { useSelector } from 'react-redux';
import cart from './slices/cartSlice';

export const store = configureStore({ reducer: { cart } });
export const useCart = () => useSelector((state: ReturnType<typeof store.getState>) => state.cart);
