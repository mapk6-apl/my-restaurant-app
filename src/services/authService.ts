import * as SecureStore from 'expo-secure-store';
import type { User } from '../types/restaurant';
import { api } from './api';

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
