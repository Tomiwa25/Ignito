"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { api } from "@/lib/api";
import { formatMoney, statusBadgeLabel } from "@/lib/format";
import type { AdminSummary, Order, Product } from "@/lib/types";

export function AdminClient() {
  const { user, accessToken, authReady, notify } = useStore();
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<"catalog" | "orders" | "new">("catalog");
  const [error, setError] = useState<string | null>(null);

  const [newForm, setNewForm] = useState({
    slug: "",
    name: "",
    subtitle: "",
    description: "",
    material: "18k Recycled Gold",
    badge: "New",
    artwork_key: "pearl-hoop",
    category_slug: "earrings",
    ngn_major: "650000",
    usd_major: "520",
    initial_sku: "",
    initial_stock: "10",
  });

  const refreshAll = useCallback(async () => {
    if (!accessToken || user?.role !== "admin") return;
    setError(null);
    try {
      const [s, p, o] = await Promise.all([
        api.adminSummary(accessToken),
        api.adminProducts(accessToken),
        api.adminOrders(accessToken),
      ]);
      setSummary(s);
      setProducts(p.products);
      setOrders(o.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load admin console.");
    }
  }, [accessToken, user?.role]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  async function saveStock(variantId: string, stock: number) {
    if (!accessToken) return;
    try {
      await api.adminUpdateVariant(accessToken, variantId, { stock_quantity: stock });
      notify("Stock level updated.", "success");
      await refreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not update stock.", "error");
    }
  }

  async function updateOrderStatus(orderId: string, status: string) {
    if (!accessToken) return;
    try {
      await api.adminUpdateOrderStatus(accessToken, orderId, status);
      notify(`Order updated to ${statusBadgeLabel(status)}.`, "success");
      await refreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Transition rejected.", "error");
    }
  }

  async function createPiece(e: React.FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    try {
      await api.adminCreateProduct(accessToken, {
        slug: newForm.slug.trim(),
        name: newForm.name.trim(),
        subtitle: newForm.subtitle.trim(),
        description: newForm.description.trim(),
        material: newForm.material.trim(),
        badge: newForm.badge.trim(),
        artwork_key: newForm.artwork_key,
        category_slug: newForm.category_slug,
        base_price_ngn_kobo: Math.round(Number(newForm.ngn_major) * 100),
        base_price_usd_cents: Math.round(Number(newForm.usd_major) * 100),
        initial_sku: newForm.initial_sku.trim(),
        initial_stock: Number(newForm.initial_stock) || 0,
      });
      notify("New piece added to catalog.", "success");
      setNewForm({ ...newForm, slug: "", name: "", subtitle: "", description: "", initial_sku: "" });
      setTab("catalog");
      await refreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not create piece.", "error");
    }
  }

  if (!authReady) {
    return <main className="mx-auto max-w-4xl px-5 py-20 text-sm text-[#6E6A63]">Loading console...</main>;
  }

  if (!user || user.role !== "admin") {
    return (
      <main className="mx-auto max-w-lg px-5 py-24 text-center">
        <p className="text-[11px] font-medium tracking-[0.22em] text-[#8B7553] uppercase">
          Restricted Access
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-light text-[#141414]">
          Studio Admin Console
        </h1>
        <p className="mt-3 text-sm text-[#6E6A63]">
          Sign in with your administrator account (configured via <code className="bg-[#F3F2EE] px-1">SEED_ADMIN_EMAIL</code> / <code className="bg-[#F3F2EE] px-1">SEED_ADMIN_PASSWORD</code>) to manage inventory and orders.
        </p>
        <Link
          href="/account"
          className="mt-8 inline-flex min-h-[44px] items-center bg-[#141414] px-8 text-[11px] font-medium tracking-[0.16em] text-[#F8F7F4] uppercase"
        >
          Go to Sign In
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium tracking-[0.22em] text-[#8B7553] uppercase">
            Atelier Operations
          </p>
          <h1 className="section-title mt-2 text-[#141414]">IGNITO Admin Console</h1>
        </div>
        <div className="flex gap-2">
          {(["catalog", "orders", "new"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`min-h-[42px] border px-4 text-[11px] font-medium tracking-[0.16em] uppercase ${
                tab === t
                  ? "border-[#141414] bg-[#141414] text-[#F8F7F4]"
                  : "border-[#E4E1DA] bg-white text-[#141414]"
              }`}
            >
              {t === "new" ? "+ New Piece" : t}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="mt-4 text-xs text-[#8B2C2C]">{error}</p>}

      {summary && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: "NGN Revenue", value: formatMoney(summary.revenue_ngn_kobo, "NGN") },
            { label: "USD Revenue", value: formatMoney(summary.revenue_usd_cents, "USD") },
            { label: "Orders", value: String(summary.orders) },
            { label: "Low Stock SKUs", value: String(summary.low_stock_count) },
            { label: "Inner Circle", value: String(summary.subscribers) },
          ].map((k) => (
            <div key={k.label} className="border border-[#E4E1DA] bg-white p-5">
              <p className="text-[10px] font-medium tracking-[0.18em] text-[#6E6A63] uppercase">
                {k.label}
              </p>
              <p className="tabular-nums font-editorial mt-2 text-3xl font-light text-[#141414]">
                {k.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === "catalog" && (
        <div className="mt-8 space-y-4">
          {products.map((p) => (
            <div key={p.id} className="border border-[#E4E1DA] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-2xl font-light text-[#141414]">{p.name}</h2>
                  <p className="text-xs text-[#6E6A63]">
                    {p.material} · {formatMoney(p.base_price_ngn_kobo, "NGN")} /{" "}
                    {formatMoney(p.base_price_usd_cents, "USD")}
                  </p>
                </div>
                <span className="text-xs text-[#6E6A63]">{p.total_available} available</span>
              </div>
              <div className="mt-4 divide-y divide-[#E4E1DA]">
                {p.variants?.map((v) => (
                  <VariantStockRow key={v.id} variant={v} onSave={saveStock} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "orders" && (
        <div className="mt-8 overflow-x-auto border border-[#E4E1DA] bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#E4E1DA] bg-[#F3F2EE] text-[10px] tracking-[0.16em] text-[#6E6A63] uppercase">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E1DA]">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="tabular-nums px-4 py-3 font-medium">
                    <div>{o.order_number}</div>
                    <div className="text-[11px] font-normal text-[#6E6A63]">{o.transaction_reference}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{o.customer_first_name} {o.customer_last_name}</div>
                    <div className="text-xs text-[#6E6A63]">{o.customer_email}</div>
                  </td>
                  <td className="tabular-nums px-4 py-3">
                    {formatMoney(o.total_minor, o.currency)}
                  </td>
                  <td className="px-4 py-3 text-xs uppercase">{o.payment_status}</td>
                  <td className="px-4 py-3 text-xs">{statusBadgeLabel(o.status)}</td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Update status for ${o.order_number}`}
                      value={o.status}
                      onChange={(e) => void updateOrderStatus(o.id, e.target.value)}
                      className="min-h-[36px] border border-[#E4E1DA] bg-[#F8F7F4] px-2 text-xs"
                    >
                      <option value="pending_payment">Awaiting Payment</option>
                      <option value="paid">Paid</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#6E6A63]">
                    No orders recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "new" && (
        <form onSubmit={createPiece} className="mt-8 grid max-w-2xl gap-4 border border-[#E4E1DA] bg-white p-6 sm:grid-cols-2 sm:p-8">
          <label className="block">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#6E6A63]">Name *</span>
            <input required value={newForm.name} onChange={(e) => setNewForm({ ...newForm, name: e.target.value })} className="mt-1 min-h-[42px] w-full border border-[#E4E1DA] px-3 text-sm" />
          </label>
          <label className="block">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#6E6A63]">Slug *</span>
            <input required placeholder="lumiere-drop-ring" value={newForm.slug} onChange={(e) => setNewForm({ ...newForm, slug: e.target.value })} className="mt-1 min-h-[42px] w-full border border-[#E4E1DA] px-3 text-sm" />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#6E6A63]">Subtitle</span>
            <input value={newForm.subtitle} onChange={(e) => setNewForm({ ...newForm, subtitle: e.target.value })} className="mt-1 min-h-[42px] w-full border border-[#E4E1DA] px-3 text-sm" />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#6E6A63]">Description</span>
            <textarea rows={3} value={newForm.description} onChange={(e) => setNewForm({ ...newForm, description: e.target.value })} className="mt-1 w-full border border-[#E4E1DA] p-3 text-sm" />
          </label>
          <label className="block">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#6E6A63]">Price NGN *</span>
            <input required type="number" min="1" value={newForm.ngn_major} onChange={(e) => setNewForm({ ...newForm, ngn_major: e.target.value })} className="mt-1 min-h-[42px] w-full border border-[#E4E1DA] px-3 text-sm" />
          </label>
          <label className="block">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#6E6A63]">Price USD *</span>
            <input required type="number" min="1" value={newForm.usd_major} onChange={(e) => setNewForm({ ...newForm, usd_major: e.target.value })} className="mt-1 min-h-[42px] w-full border border-[#E4E1DA] px-3 text-sm" />
          </label>
          <label className="block">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#6E6A63]">Category</span>
            <select value={newForm.category_slug} onChange={(e) => setNewForm({ ...newForm, category_slug: e.target.value })} className="mt-1 min-h-[42px] w-full border border-[#E4E1DA] px-3 text-sm">
              <option value="earrings">Earrings</option>
              <option value="rings">Rings</option>
              <option value="necklaces">Necklaces</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#6E6A63]">Initial Stock</span>
            <input required type="number" min="0" value={newForm.initial_stock} onChange={(e) => setNewForm({ ...newForm, initial_stock: e.target.value })} className="mt-1 min-h-[42px] w-full border border-[#E4E1DA] px-3 text-sm" />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className="min-h-[48px] w-full bg-[#141414] text-[11px] font-medium tracking-[0.18em] text-[#F8F7F4] uppercase">
              Create Piece
            </button>
          </div>
        </form>
      )}
    </main>
  );
}

function VariantStockRow({
  variant,
  onSave,
}: {
  variant: NonNullable<Product["variants"]>[number];
  onSave: (variantId: string, stock: number) => Promise<void>;
}) {
  const [stock, setStock] = useState(String(variant.stock_quantity));
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
      <div>
        <span className="font-medium text-[#141414]">{variant.sku}</span>{" "}
        <span className="text-[#6E6A63]">— {variant.label} (reserved: {variant.reserved_quantity})</span>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={variant.reserved_quantity}
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          aria-label={`Stock for ${variant.sku}`}
          className="tabular-nums min-h-[36px] w-20 border border-[#E4E1DA] px-2"
        />
        <button
          type="button"
          onClick={() => void onSave(variant.id, Number(stock))}
          className="min-h-[36px] border border-[#141414] px-3 text-[10px] font-medium tracking-[0.14em] uppercase hover:bg-[#141414] hover:text-[#F8F7F4]"
        >
          Save
        </button>
      </div>
    </div>
  );
}
