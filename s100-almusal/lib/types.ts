export type ProductCategory = 'silog' | 'panaderya' | 'inumin' | 'sari_sari';

export type SunshineTower = 'Tower 1' | 'Tower 2' | 'Tower 3';

export type PaymentMethod = 'cod' | 'gcash' | 'bank_transfer';

export type DropoffPreference = 'hand_to_me' | 'leave_at_door';

export type OrderStatus =
  | 'pending'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: ProductCategory;
  emoji: string;
  badge: string | null;
  in_stock: boolean;
  is_coming_soon: boolean;
  sort_order: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface WishlistItem {
  id: string;
  item_name: string;
  requested_by_tower: string;
  votes: number;
}

export interface CreateOrderInput {
  customer_name: string;
  tower: SunshineTower;
  unit_number: string;
  contact_number: string;
  dropoff_preference: DropoffPreference;
  payment_method: PaymentMethod;
  cod_change_for?: number | null;
  payment_reference?: string | null;
  notes?: string | null;
  items: {
    product_id: string;
    product_name: string;
    unit_price: number;
    quantity: number;
  }[];
}

export interface OrderRecord {
  id: string;
  order_code: string;
  customer_name: string;
  tower: SunshineTower;
  unit_number: string;
  contact_number: string;
  dropoff_preference: DropoffPreference;
  payment_method: PaymentMethod;
  cod_change_for: number | null;
  payment_reference: string | null;
  notes: string | null;
  total_amount: number;
  status: OrderStatus;
  created_at: string;
  order_items?: {
    id: string;
    product_name: string;
    unit_price: number;
    quantity: number;
  }[];
}
