export interface Category {
  id: string;
  name: string;
  icon: string;
}

export interface ExtraOption {
  id: string;
  name: string;
  price: number;
}

export interface FoodItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  extras: ExtraOption[];
}

export interface CartItem {
  foodItem: FoodItem;
  selectedExtras: ExtraOption[];
  quantity: number;
  totalPrice: number;
}

export type UserRole = 'customer' | 'admin';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  surname: string;
  phone: string;
  address: string;
}

export type OrderStatus = 'pending' | 'preparing' | 'out_for_delivery' | 'completed';

export interface OrderSummary {
  id: string;
  status: OrderStatus;
  createdAt: string;
  totalCents: number;
}

export interface Order extends OrderSummary {
  subtotalCents: number;
  deliveryFeeCents: number;
  deliveryAddress: string;
  items: { id: string; name: string; quantity: number; options: string; totalCents: number }[];
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  available: boolean;
  category: string;
  basePriceCents: number;
  priceCents: number;
}

export interface Restaurant {
  name: string;
  address: string;
  phone: string;
  openingHours: string;
  deliveryFeeCents: number;
}
