"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api } from "@/lib/api";
import { safeReadStorage, safeWriteStorage } from "@/lib/format";
import type { Cart, Currency, User } from "@/lib/types";

interface Toast {
  id: number;
  message: string;
  tone: "neutral" | "success" | "error";
}

interface StoreContextValue {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  cart: Cart;
  cartLoading: boolean;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  navOpen: boolean;
  setNavOpen: (open: boolean) => void;
  user: User | null;
  accessToken: string | null;
  authReady: boolean;
  refreshCart: (overrideCurrency?: Currency, overrideToken?: string | null) => Promise<void>;
  addToCart: (variantId: string, quantity?: number) => Promise<boolean>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (fullName: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  notify: (message: string, tone?: Toast["tone"]) => void;
  toast: Toast | null;
}

const emptyCart = (currency: Currency): Cart => ({
  id: "",
  currency,
  items: [],
  item_count: 0,
  subtotal_minor: 0,
  shipping_minor: 0,
  total_minor: 0,
  free_shipping_above_minor: currency === "USD" ? 20000 : 25000000,
});

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>("NGN");
  const [cart, setCart] = useState<Cart>(() => emptyCart("NGN"));
  const [cartLoading, setCartLoading] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  const notify = useCallback((message: string, tone: Toast["tone"] = "neutral") => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const refreshCart = useCallback(
    async (overrideCurrency?: Currency, overrideToken?: string | null) => {
      const targetCurrency = overrideCurrency || currency;
      const tok = overrideToken !== undefined ? overrideToken : accessToken;
      try {
        const nextCart = await api.getCart(targetCurrency, tok);
        setCart(nextCart);
        safeWriteStorage("ignito_cart_cache", nextCart);
      } catch {
        setCart((prev) => ({ ...prev, currency: targetCurrency }));
      }
    },
    [currency, accessToken]
  );

  // Hydrate persisted currency, cached cart snapshot, and silently refresh auth session only when hinted.
  useEffect(() => {
    const saved = safeReadStorage<Currency>("ignito_currency", "NGN");
    const initialCurrency: Currency = saved === "USD" ? "USD" : "NGN";
    setCurrencyState(initialCurrency);
    const cachedCart = safeReadStorage<Cart | null>("ignito_cart_cache", null);
    if (cachedCart && cachedCart.currency === initialCurrency) {
      setCart(cachedCart);
    } else {
      setCart(emptyCart(initialCurrency));
    }

    let cancelled = false;
    (async () => {
      let tok: string | null = null;
      const hasSessionHint =
        typeof document !== "undefined" &&
        document.cookie.split(";").some((c) => c.trim().startsWith("ignito_has_session=1"));

      if (hasSessionHint) {
        try {
          const res = await api.refresh();
          if (!cancelled) {
            tok = res.access_token;
            setAccessToken(res.access_token);
            setUser(res.user);
          }
        } catch {
          // Stale or revoked cookie; remain guest cleanly.
        }
      }

      if (!cancelled) {
        setAuthReady(true);
        try {
          const c = await api.getCart(initialCurrency, tok);
          if (!cancelled) {
            setCart(c);
            safeWriteStorage("ignito_cart_cache", c);
          }
        } catch {
          // API may not be running yet during static inspection.
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const setCurrency = useCallback(
    (next: Currency) => {
      setCurrencyState(next);
      safeWriteStorage("ignito_currency", next);
      void refreshCart(next);
    },
    [refreshCart]
  );

  const addToCart = useCallback(
    async (variantId: string, quantity = 1): Promise<boolean> => {
      setCartLoading(true);
      try {
        const updated = await api.addToCart(variantId, quantity, currency, accessToken);
        setCart(updated);
        safeWriteStorage("ignito_cart_cache", updated);
        setCartOpen(true);
        notify("Added to your bag.", "success");
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not add item to bag.";
        notify(msg, "error");
        return false;
      } finally {
        setCartLoading(false);
      }
    },
    [currency, accessToken, notify]
  );

  const updateCartQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      setCartLoading(true);
      try {
        const updated = await api.updateCartItem(itemId, quantity, currency, accessToken);
        setCart(updated);
        safeWriteStorage("ignito_cart_cache", updated);
      } catch (err) {
        notify(err instanceof Error ? err.message : "Could not update quantity.", "error");
      } finally {
        setCartLoading(false);
      }
    },
    [currency, accessToken, notify]
  );

  const removeCartItem = useCallback(
    async (itemId: string) => {
      setCartLoading(true);
      try {
        const updated = await api.removeCartItem(itemId, currency, accessToken);
        setCart(updated);
        safeWriteStorage("ignito_cart_cache", updated);
      } catch (err) {
        notify(err instanceof Error ? err.message : "Could not remove item.", "error");
      } finally {
        setCartLoading(false);
      }
    },
    [currency, accessToken, notify]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      const res = await api.login(email, password);
      setAccessToken(res.access_token);
      setUser(res.user);
      await refreshCart(currency, res.access_token);
      notify(`Welcome back, ${res.user.full_name}.`, "success");
      return res.user;
    },
    [currency, refreshCart, notify]
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string): Promise<User> => {
      const res = await api.register(fullName, email, password);
      setAccessToken(res.access_token);
      setUser(res.user);
      await refreshCart(currency, res.access_token);
      notify("Your IGNITO account is ready.", "success");
      return res.user;
    },
    [currency, refreshCart, notify]
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setUser(null);
    setAccessToken(null);
    await refreshCart(currency, null);
    notify("Signed out.");
  }, [currency, refreshCart, notify]);

  const value = useMemo(
    () => ({
      currency,
      setCurrency,
      cart,
      cartLoading,
      cartOpen,
      setCartOpen,
      navOpen,
      setNavOpen,
      user,
      accessToken,
      authReady,
      refreshCart,
      addToCart,
      updateCartQuantity,
      removeCartItem,
      login,
      register,
      logout,
      notify,
      toast,
    }),
    [
      currency,
      setCurrency,
      cart,
      cartLoading,
      cartOpen,
      navOpen,
      user,
      accessToken,
      authReady,
      refreshCart,
      addToCart,
      updateCartQuantity,
      removeCartItem,
      login,
      register,
      logout,
      notify,
      toast,
    ]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 border px-5 py-3 text-xs tracking-[0.08em] uppercase shadow-lg transition-all ${
            toast.tone === "error"
              ? "border-[#8B2C2C] bg-[#FDF6F6] text-[#8B2C2C]"
              : toast.tone === "success"
              ? "border-[#2E5A44] bg-[#F4F8F5] text-[#2E5A44]"
              : "border-[#E4E1DA] bg-[#141414] text-[#F8F7F4]"
          }`}
        >
          {toast.message}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
