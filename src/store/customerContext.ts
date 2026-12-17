import { createContext } from 'react';
import type { User } from '../types/restaurant';

export const CustomerContext = createContext<{
  user: User;
  updateUser: (user: User) => void;
} | null>(null);
