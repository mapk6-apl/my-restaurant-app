import * as SecureStore from 'expo-secure-store';
import type { User } from '../types/restaurant';
import { api, ApiError } from './api';

type Session = { user: User; token: string };
type Registration = Omit<User, 'id' | 'role'> & { password: string };

async function authenticate(path: string, details: Registration | { email: string; password: string }) {
  const session = await api<Session>(path, {
    method: 'POST',
    body: JSON.stringify(details),
  });
  await SecureStore.setItemAsync('sombr.session', session.token);
  return session.user;
}

export function loginUser(email: string, password: string) {
  return authenticate('/auth/login', { email, password });
}

export function registerUser(details: Registration) {
  return authenticate('/auth/register', details);
}

export function logoutUser() {
  return SecureStore.deleteItemAsync('sombr.session');
}

export async function getCurrentUser() {
  const token = await SecureStore.getItemAsync('sombr.session');
  if (!token) return null;

  try {
    return await api<User>('/profile', { headers: { Authorization: `Bearer ${token}` } });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    await logoutUser();
    return null;
  }
}

export type ProfileDetails = Pick<User, 'name' | 'surname' | 'email' | 'phone' | 'address'>;

export async function updateProfile(changes: Partial<ProfileDetails>) {
  const token = await SecureStore.getItemAsync('sombr.session');
  if (!token) throw new ApiError('Please sign in again.', 401);

  return api<User>('/profile', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(changes),
  });
}

type GoogleDetails = Pick<User, 'name' | 'surname' | 'phone' | 'address'>;
type GoogleSignup = Pick<User, 'name' | 'surname' | 'email'> & { needsProfile: true };

export async function redeemGoogleCode(code: string, profile?: GoogleDetails) {
  const result = await api<Session | GoogleSignup>('/auth/google/code', {
    method: 'POST',
    body: JSON.stringify({ code, profile }),
  });
  if ('needsProfile' in result) return result;
  await SecureStore.setItemAsync('sombr.session', result.token);
  return { user: result.user };
}
