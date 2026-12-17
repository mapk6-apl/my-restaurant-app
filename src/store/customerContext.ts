import { createContext } from 'react';
import type { User } from '../types/restaurant';

export const CustomerContext = createContext<User | null>(null);
