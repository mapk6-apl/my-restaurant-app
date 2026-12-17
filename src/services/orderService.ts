import * as SecureStore from 'expo-secure-store';
import type { CartLine } from '../store/slices/cartSlice';
import { api, ApiError } from './api';

export type Quote = {
  totals: number[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
};

export async function quoteCart(cart: CartLine[]) {
  const token = await SecureStore.getItemAsync('sombr.session');
  if (!token) throw new ApiError('Please sign in again.', 401);
  const lines = cart.map(({ item, quantity, options }) => ({
    id: item.id, quantity, optionIds: options.map(option => option.id),
  }));
  return api<Quote>('/checkout/quote', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ lines }),
  });
}
