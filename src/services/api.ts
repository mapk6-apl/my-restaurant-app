import Constants from 'expo-constants';

function getApiUrl() {
  const url = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (url) return url.replace(/\/$/, '');

  // On an iPhone, localhost points to the phone. Expo provides the Mac's LAN address.
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (__DEV__ && host && /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    return `http://${host}:3000/api`;
  }
  throw new Error('Set EXPO_PUBLIC_API_URL to the Sombr API address.');
}

export function imageUrl(path: string) {
  return new URL(path, getApiUrl()).href;
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = getApiUrl() + path;
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(url, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new ApiError(data.error || 'Request failed.', response.status);
  return data;
}
