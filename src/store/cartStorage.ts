import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CartLine } from './slices/cartSlice';

// Finish earlier writes before reopening a cart.
let pending = Promise.resolve();

export async function readCart(key: string): Promise<CartLine[]> {
  await pending;
  const saved = await AsyncStorage.getItem(key);
  if (!saved) return [];
  const lines = JSON.parse(saved);
  if (!Array.isArray(lines) || !lines.every(line =>
    typeof line?.key === 'string' && typeof line.item?.imageUrl === 'string' &&
    Number.isInteger(line.item.basePriceCents) && Number.isInteger(line.quantity) && line.quantity > 0 &&
    Array.isArray(line.options))) {
    throw new Error('Invalid saved cart');
  }
  return lines;
}

export function saveCart(key: string, lines: CartLine[]) {
  const write = pending.then(() => lines.length
    ? AsyncStorage.setItem(key, JSON.stringify(lines))
    : AsyncStorage.removeItem(key));
  pending = write.catch(() => undefined);
  return write;
}
