export type ProductCategory = 'silog' | 'inumin' | 'sari_sari';

export type SariSariSubcategoryValue =
  | 'drinks'
  | 'noodles'
  | 'pantry'
  | 'personal_care'
  | 'laundry';

export type SunshineTower = 'Tower 1' | 'Tower 2' | 'Tower 3';

export type PaymentMethod = 'cod' | 'gcash' | 'bank_transfer';

export type DropoffPreference = 'unit_door' | 'lobby' | 'hand_to_me' | 'leave_at_door';

export type EggChoice =
  | 'scrambled'
  | 'sunny_side_up'
  | 'hard_boiled'
  | 'soft_boiled'
  | 'tamagoyaki';

export type ExtraEggChoice = Exclude<EggChoice, 'tamagoyaki'>;

export type RiceChoice = 'plain' | 'garlic';

export interface OrderItemOptions {
  egg?: EggChoice;
  rice?: RiceChoice;
  extraEgg?: ExtraEggChoice | null;
  extraRice?: RiceChoice | null;
  addAtchara?: boolean;
}

export type OrderStatus =
  | 'to_pay'
  | 'pending'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'complete'
  | 'cancelled';

export interface Product {
  id: string;
  name: string;
  description: string;
  description_tl?: string;
  price: number;
  category: ProductCategory;
  subcategory?: SariSariSubcategoryValue | null;
  emoji: string;
  image_url?: string | null;
  modal_image_url?: string | null;
  badge: string | null;
  in_stock: boolean;
  is_coming_soon: boolean;
  sort_order: number;
}

export interface CartItem {
  key: string;
  product: Product;
  unitPrice: number;
  quantity: number;
  options?: OrderItemOptions;
}

export interface WishlistItem {
  id: string;
  item_name: string;
  requested_by_tower: string;
  votes: number;
}

export interface ProductReview {
  id: string;
  product_id: string;
  user_id: string;
  reviewer_name: string;
  tower: SunshineTower | null;
  rating: number;
  comment: string;
  image_urls?: string[];
  created_at: string;
  updated_at?: string;
}

export interface ProductRatingSummary {
  average: number;
  count: number;
}

export interface CustomerReviewWithProduct {
  id: string;
  product_id: string;
  user_id: string;
  reviewer_name: string;
  tower: SunshineTower | null;
  rating: number;
  comment: string;
  image_urls: string[];
  created_at: string;
  updated_at?: string;
  product: {
    id: string;
    name: string;
    image_url?: string | null;
    modal_image_url?: string | null;
    emoji: string;
    price: number;
  } | null;
}

export interface CustomerProfile {
  user_id: string;
  username: string;
  full_name: string;
  tower: SunshineTower;
  unit_number: string;
  contact_number: string;
  phone_verified: boolean;
  created_at?: string;
}

export interface CreateOrderInput {
  customer_name: string;
  tower: SunshineTower;
  unit_number: string;
  contact_number: string;
  dropoff_preference: DropoffPreference;
  payment_method: PaymentMethod;
  pay_later?: boolean;
  cod_change_for?: number | null;
  payment_reference?: string | null;
  notes?: string | null;
  auth?: {
    mode: 'signup' | 'login';
    username: string;
    password: string;
  };
  items: {
    product_id: string;
    product_name: string;
    unit_price: number;
    quantity: number;
    options?: OrderItemOptions | null;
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
    product_id?: string | null;
    product_name: string;
    unit_price: number;
    quantity: number;
    options?: OrderItemOptions | null;
  }[];
}
