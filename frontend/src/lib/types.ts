export type Currency = "NGN" | "USD";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: "customer" | "admin";
  created_at: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
  image_url?: string;
}

export interface ProductImage {
  id: string;
  url: string;
  alt_text: string;
  sort_order: number;
  is_primary: boolean;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  label: string;
  finish: string;
  size?: string;
  price_ngn_kobo: number;
  price_usd_cents: number;
  stock_quantity: number;
  reserved_quantity: number;
  available_quantity: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  material: string;
  care_notes: string;
  provenance_note: string;
  badge?: string;
  artwork_key: string;
  base_price_ngn_kobo: number;
  base_price_usd_cents: number;
  is_featured: boolean;
  is_new_arrival: boolean;
  is_best_seller: boolean;
  status: string;
  categories: string[];
  images?: ProductImage[];
  variants?: ProductVariant[];
  total_available: number;
  created_at: string;
  updated_at: string;
}

export interface HomePayload {
  categories: Category[];
  most_coveted: Product[];
  spotlight_ring?: Product;
  popular_earrings: Product[];
}

export interface CartItem {
  id: string;
  variant_id: string;
  product_id: string;
  product_slug: string;
  product_name: string;
  artwork_key: string;
  image_url?: string;
  variant_sku: string;
  variant_label: string;
  quantity: number;
  available_stock: number;
  price_ngn_kobo: number;
  price_usd_cents: number;
  unit_price_minor: number;
  line_total_minor: number;
}

export interface Cart {
  id: string;
  currency: Currency;
  items: CartItem[];
  item_count: number;
  subtotal_minor: number;
  shipping_minor: number;
  total_minor: number;
  free_shipping_above_minor: number;
}

export interface OrderItem {
  id: string;
  product_id: string;
  variant_id: string;
  product_title: string;
  variant_sku: string;
  variant_label: string;
  quantity: number;
  unit_price_minor: number;
  line_total_minor: number;
  currency: Currency;
}

export interface Order {
  id: string;
  order_number: string;
  transaction_reference: string;
  user_id?: string;
  customer_email: string;
  customer_first_name: string;
  customer_last_name: string;
  customer_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_country: string;
  currency: Currency;
  subtotal_minor: number;
  shipping_minor: number;
  total_minor: number;
  status: string;
  payment_provider: string;
  payment_status: string;
  expires_at?: string;
  paid_at?: string;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
}

export interface PayazaCheckoutInit {
  merchant_key: string;
  connection_mode: "Test" | "Live";
  checkout_amount: number;
  currency_code: Currency;
  email_address: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  transaction_reference: string;
  order_number: string;
  configured: boolean;
}

export interface CheckoutResponse {
  order: Order;
  payaza: PayazaCheckoutInit;
}

export interface AdminSummary {
  products: number;
  orders: number;
  subscribers: number;
  low_stock_count: number;
  revenue_ngn_kobo: number;
  revenue_usd_cents: number;
}
