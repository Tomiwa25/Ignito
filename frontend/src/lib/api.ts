import type {
  AdminSummary,
  Cart,
  CheckoutResponse,
  Currency,
  HomePayload,
  Order,
  Product,
  User,
} from "./types";

const PUBLIC_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) ||
  "http://localhost:8080/api/v1";

const SERVER_BASE =
  (typeof process !== "undefined" && process.env.INTERNAL_API_URL) || PUBLIC_BASE;

export class APIError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: RequestInit & {
    server?: boolean;
    currency?: Currency;
    token?: string | null;
  } = {}
): Promise<T> {
  const { server, currency, token, headers, ...rest } = options;
  const base = (server ? SERVER_BASE : PUBLIC_BASE).replace(/\/$/, "");
  const h = new Headers(headers);
  if (!h.has("Content-Type") && rest.body) {
    h.set("Content-Type", "application/json");
  }
  if (currency) {
    h.set("X-Currency", currency);
  }
  if (token) {
    h.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${base}${path}`, {
    ...rest,
    headers: h,
    credentials: server ? "omit" : "include",
    cache: server ? "no-store" : rest.cache,
  });

  const isJSON = res.headers.get("content-type")?.includes("application/json");
  const body = isJSON ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const code = body?.error?.code || "request_failed";
    const msg = body?.error?.message || `Request failed (${res.status})`;
    throw new APIError(res.status, code, msg);
  }
  return body as T;
}

export const api = {
  getHome: (server = false) =>
    request<HomePayload>("/catalog/home", { server }),

  getProducts: (
    params: {
      category?: string;
      material?: string;
      badge?: string;
      sort?: string;
      q?: string;
      in_stock?: boolean;
      max_price?: number;
      currency?: Currency;
    },
    server = false
  ) => {
    const qs = new URLSearchParams();
    if (params.category) qs.set("category", params.category);
    if (params.material) qs.set("material", params.material);
    if (params.badge) qs.set("badge", params.badge);
    if (params.sort) qs.set("sort", params.sort);
    if (params.q) qs.set("q", params.q);
    if (params.in_stock) qs.set("in_stock", "true");
    if (params.max_price) qs.set("max_price", String(params.max_price));
    if (params.currency) qs.set("currency", params.currency);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<{ products: Product[]; total: number }>(`/products${suffix}`, {
      server,
      currency: params.currency,
    });
  },

  getProduct: (slug: string, server = false) =>
    request<{ product: Product }>(`/products/${encodeURIComponent(slug)}`, { server }),

  getCart: (currency: Currency, token?: string | null) =>
    request<Cart>(`/cart?currency=${currency}`, { currency, token }),

  addToCart: (variantId: string, quantity: number, currency: Currency, token?: string | null) =>
    request<Cart>(`/cart/items?currency=${currency}`, {
      method: "POST",
      currency,
      token,
      body: JSON.stringify({ variant_id: variantId, quantity }),
    }),

  updateCartItem: (itemId: string, quantity: number, currency: Currency, token?: string | null) =>
    request<Cart>(`/cart/items/${itemId}?currency=${currency}`, {
      method: "PATCH",
      currency,
      token,
      body: JSON.stringify({ quantity }),
    }),

  removeCartItem: (itemId: string, currency: Currency, token?: string | null) =>
    request<Cart>(`/cart/items/${itemId}?currency=${currency}`, {
      method: "DELETE",
      currency,
      token,
    }),

  checkout: (
    payload: {
      currency: Currency;
      email: string;
      first_name: string;
      last_name: string;
      phone: string;
      shipping_address: string;
      shipping_city: string;
      shipping_country: string;
    },
    idempotencyKey: string,
    token?: string | null
  ) =>
    request<CheckoutResponse>("/checkout", {
      method: "POST",
      token,
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify(payload),
    }),

  verifyPayment: (reference: string) =>
    request<{ order: Order; payment_status: string }>(
      `/payments/verify/${encodeURIComponent(reference)}`,
      { method: "POST" }
    ),

  getOrder: (orderNumber: string, token?: string | null) =>
    request<{ order: Order }>(`/orders/${encodeURIComponent(orderNumber)}`, { token }),

  subscribeNewsletter: (email: string, consent: boolean) =>
    request<{ ok: boolean; message: string }>("/newsletter/subscribe", {
      method: "POST",
      body: JSON.stringify({ email, consent, source: "footer" }),
    }),

  register: (full_name: string, email: string, password: string) =>
    request<{ access_token: string; user: User }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ full_name, email, password }),
    }),

  login: (email: string, password: string) =>
    request<{ access_token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  refresh: () =>
    request<{ access_token: string; user: User }>("/auth/refresh", { method: "POST" }),

  logout: () =>
    request<{ ok: boolean }>("/auth/logout", { method: "POST" }),

  me: (token: string) =>
    request<{ user: User }>("/auth/me", { token }),

  myOrders: (token: string) =>
    request<{ orders: Order[] }>("/account/orders", { token }),

  adminSummary: (token: string) =>
    request<AdminSummary>("/admin/summary", { token }),

  adminProducts: (token: string) =>
    request<{ products: Product[] }>("/admin/products", { token }),

  adminCreateProduct: (
    token: string,
    payload: {
      slug: string;
      name: string;
      subtitle: string;
      description: string;
      material: string;
      badge: string;
      artwork_key: string;
      category_slug: string;
      base_price_ngn_kobo: number;
      base_price_usd_cents: number;
      initial_sku: string;
      initial_stock: number;
    }
  ) =>
    request<{ id: string; slug: string }>("/admin/products", {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    }),

  adminUpdateVariant: (
    token: string,
    variantId: string,
    payload: {
      stock_quantity: number;
      price_ngn_kobo?: number;
      price_usd_cents?: number;
    }
  ) =>
    request<{ ok: boolean }>(`/admin/variants/${variantId}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),

  adminOrders: (token: string) =>
    request<{ orders: Order[] }>("/admin/orders", { token }),

  adminUpdateOrderStatus: (token: string, orderId: string, status: string) =>
    request<{ ok: boolean; status: string }>(`/admin/orders/${orderId}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status }),
    }),
};
