import * as SecureStore from 'expo-secure-store';
import { api, ApiError } from './api';
import type { OrderStatus } from '../types/restaurant';

export type Dashboard = {
  days: { date: string; orders: number; salesCents: number }[];
  active: Partial<Record<Exclude<OrderStatus, 'completed'>, number>>;
};

export async function adminRequest<T>(path: string, options: RequestInit = {}) {
  const token = await SecureStore.getItemAsync('sombr.session');
  if (!token) throw new ApiError('Please sign in again.', 401);
  const headers = new Headers(options.headers);
  headers.set('Authorization', 'Bearer ' + token);
  return api<T>('/admin' + path, { ...options, headers });
}
