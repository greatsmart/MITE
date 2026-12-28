export const PRODUCT_TYPES = ['T-shirts', 'Sweats', 'Shirts', 'Outerwear', 'Trousers', 'Shorts', 'Accessories'] as const;

export interface Variant {
  id: string;
  product_id: string;
  size: string;
  stock: number;
  position: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  type: (typeof PRODUCT_TYPES)[number];
  colour: string;
  colour_hex: string;
  price: number;
  description: string;
  details: string;
  care: string;
  images: string[];
  is_preview: boolean;
  is_published: boolean;
  released_at: string;
  position: number;
}

export interface Zone {
  id: string;
  name: string;
  states: string[];
  fee: number;
  eta: string;
  position: number;
}

export interface Settings {
  whatsapp: string;
  notice: string;
  payment_note: string;
  returns_note: string;
}

export interface Address {
  id: string;
  full_name: string;
  phone: string;
  state: string;
  city: string;
  street: string;
  landmark: string;
}

export type OrderStatus = 'new' | 'paid' | 'sent' | 'delivered' | 'cancelled';

export interface OrderItem {
  id: string;
  product_name: string;
  product_slug: string;
  image: string | null;
  colour: string;
  size: string;
  unit_price: number;
  quantity: number;
}

export interface Order extends Omit<Address, 'id'> {
  id: string;
  number: string;
  user_id: string | null;
  email: string;
  status: OrderStatus;
  subtotal: number;
  delivery_fee: number;
  total: number;
  zone_name: string;
  note: string;
  created_at: string;
  paid_at: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  cancelled_by_customer: boolean;
  order_items: OrderItem[];
}

export const STATUS_WORDS: Record<OrderStatus, string> = {
  new: 'Waiting for payment',
  paid: 'Paid',
  sent: 'On its way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
