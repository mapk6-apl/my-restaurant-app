import * as SecureStore from 'expo-secure-store';
import { api, ApiError } from './api';

export type Card = { id: string; brand: string; lastFour: string };

async function cards<T>(path: string, method: string, body?: string) {
  const token = await SecureStore.getItemAsync('sombr.session');
  if (!token) throw new ApiError('Please sign in again.', 401);
  return api<T>('/cards' + path, { method, body, headers: { Authorization: 'Bearer ' + token } });
}

export const listCards = () => cards<Card[]>('', 'GET');
export const removeCard = (id: string) => cards('/' + id, 'DELETE');
export const startSetup = () => cards<{ id: string; url: string }>('/setup', 'POST');
export const confirmSetup = (id: string) => cards<{ id: string }>('/confirm', 'POST', JSON.stringify({ id }));
