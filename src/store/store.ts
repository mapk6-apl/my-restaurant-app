import { configureStore } from '@reduxjs/toolkit';
import { useSelector } from 'react-redux';
import cart, { type CartLine } from './slices/cartSlice';

export function createStore(lines: CartLine[]) {
  return configureStore({ reducer: { cart }, preloadedState: { cart: lines } });
}

export const useCart = () => useSelector((state: { cart: CartLine[] }) => state.cart);
