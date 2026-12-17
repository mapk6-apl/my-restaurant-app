import { router, useFocusEffect } from 'expo-router';
import { useCallback, useContext, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { ApiError } from '../services/api';
import { fetchOrders } from '../services/orderService';
import { CustomerContext } from '../store/customerContext';
import type { Order, OrderSummary } from '../types/restaurant';

export function useOrderUpdates<T extends Order | OrderSummary[]>(path: string) {
  const customer = useContext(CustomerContext);
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const refresh = useRef<() => void>(() => {});

  useFocusEffect(useCallback(() => {
    if (!customer) {
      router.replace('/(auth)/login');
      return;
    }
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
        const result = await fetchOrders<T>(path, signal);
        if (signal.aborted) return;
        setData(result);
        setError('');
        if (!Array.isArray(result) && result.status === 'completed') return;
      } catch (reason) {
        if (signal.aborted) return;
        if (reason instanceof ApiError && reason.status === 401) {
          router.replace('/(auth)/login');
          return;
        }
        setError(reason instanceof Error ? reason.message : 'Could not refresh orders.');
        if (reason instanceof ApiError && reason.status === 404) return;
      }
      // Schedule after the request finishes so refreshes never overlap.
      timer = setTimeout(load, 10000);
    }
    refresh.current = load;
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void load();
      else stop();
    });
    if (AppState.currentState !== 'background') void load();
    return () => {
      stop();
      refresh.current = () => {};
      subscription.remove();
    };
  }, [customer, path]));

  return { data, error, retry: () => refresh.current() };
}
