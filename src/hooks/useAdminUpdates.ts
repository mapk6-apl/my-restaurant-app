import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { adminRequest } from '../services/adminService';
import { ApiError } from '../services/api';

export function useAdminUpdates<T>(path: string, interval: number) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const refresh = useRef<() => void>(() => {});

  useFocusEffect(useCallback(() => {
    let timer: ReturnType<typeof setTimeout>;
    let request: AbortController | undefined;
    function stop() {
      clearTimeout(timer);
      request?.abort();
    }
    async function load() {
      stop();
      request = new AbortController();
      const { signal } = request;
      try {
        const result = await adminRequest<T>(path, { signal });
        if (signal.aborted) return;
        setData(result);
        setError('');
      } catch (reason) {
        if (signal.aborted) return;
        if (reason instanceof ApiError && (reason.status === 401 || reason.status === 403)) {
          router.replace('/(auth)/login');
          return;
        }
        setError('Couldn’t refresh. Check your connection.');
      }
      timer = setTimeout(load, interval);
    }
    refresh.current = load;
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void load();
      else stop();
    });
    if (AppState.currentState !== 'background') void load();
    return () => {
      refresh.current = () => {};
      subscription.remove();
      stop();
    };
  }, [path, interval]));

  return { data, error, refresh: () => refresh.current() };
}
