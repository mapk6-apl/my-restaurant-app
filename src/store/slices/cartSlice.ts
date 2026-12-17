import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { MenuItem } from '../../types/restaurant';

export type MenuOption = { id: string; group: string; name: string; extraCents: number };
export type ItemDetails = MenuItem & { options: MenuOption[] };
type Selection = { replaces?: string; item: MenuItem; options: MenuOption[]; quantity: number };
export type CartLine = Selection & { key: string };

export function lineTotal({ item, options, quantity }: Selection) {
  const extras = options.reduce((sum, option) => sum + option.extraCents, 0);
  return (item.basePriceCents + extras) * quantity;
}

const cart = createSlice({
  name: 'cart',
  initialState: [] as CartLine[],
  reducers: {
    addItem(lines, { payload }: PayloadAction<Selection>) {
      const { replaces, ...selection } = payload;
      const index = lines.findIndex(line => line.key === replaces);
      if (replaces && index < 0) return;
      if (index >= 0) lines.splice(index, 1);

      // The same options can be selected in a different order.
      const key = [payload.item.id, ...payload.options.map(option => option.id).sort()].join(':');
      const existing = lines.find(line => line.key === key);
      if (existing) existing.quantity += payload.quantity;
      else lines.splice(index < 0 ? lines.length : index, 0, { ...selection, key });
    },
    setQuantity(lines, { payload }: PayloadAction<{ key: string; quantity: number }>) {
      const line = lines.find(entry => entry.key === payload.key);
      if (line && payload.quantity > 0) line.quantity = payload.quantity;
    },
    removeItem: (lines, action: PayloadAction<string>) => lines.filter(line => line.key !== action.payload),
    clearCart: () => [],
  },
});

export const { addItem, setQuantity, removeItem, clearCart } = cart.actions;
export default cart.reducer;
