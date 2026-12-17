import * as SecureStore from 'expo-secure-store';
import type { CartLine } from '../store/slices/cartSlice';
import { api, ApiError } from './api';

export type Quote = {
  orderId: string;
  totals: number[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
};

async function checkout<T>(path: string, cart: CartLine[], details: object = {}) {
  const token = await SecureStore.getItemAsync('sombr.session');
  if (!token) throw new ApiError('Please sign in again.', 401);
  const lines = cart.map(({ item, quantity, options }) => ({
    id: item.id, quantity, optionIds: options.map(option => option.id),
  }));
  return api<T>('/checkout/' + path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ lines, ...details }),
  });
}

export function quoteCart(cart: CartLine[]) {
  return checkout<Quote>('quote', cart);
}

export function startCardPayment(cart: CartLine[], quote: Quote, address: string, cardId: string | null) {
  const { orderId, totalCents } = quote;
  return checkout<{ orderId: string; url: string | null }>('card', cart, {
    orderId, totalCents, cardId, address,
  });
}

export function verifyCardPayment(orderId: string) {
  return checkout<{ orderId: string }>('verify', [], { orderId });
}

export async function fetchOrders<T>(path: string, signal: AbortSignal) {
  const token = await SecureStore.getItemAsync('sombr.session');
  if (!token) throw new ApiError('Please sign in again.', 401);
  return api<T>('/orders' + path, { signal, headers: { Authorization: 'Bearer ' + token } });
}
