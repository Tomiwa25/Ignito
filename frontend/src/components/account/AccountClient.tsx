"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { api } from "@/lib/api";
import { formatMoney, statusBadgeLabel } from "@/lib/format";
import type { Order } from "@/lib/types";

export function AccountClient() {
  const { user, accessToken, authReady, login, register, logout } = useStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (!accessToken) {
      setOrders([]);
      return;
    }
    api
      .myOrders(accessToken)
      .then((res) => setOrders(res.orders))
      .catch(() => setOrders([]));
  }, [accessToken]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register(fullName.trim(), email.trim(), password);
      }
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  if (!authReady) {
    return (
      <main className="mx-auto max-w-md px-5 py-24 text-center text-sm text-[#6E6A63]">
        Loading account...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-md px-5 py-16 lg:py-24">
        <p className="text-[11px] font-medium tracking-[0.22em] text-[#8B7553] uppercase">
          Client Account
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-light text-[#141414]">
          {mode === "login" ? "Sign In" : "Create Account"}
        </h1>
        <p className="mt-2 text-sm text-[#6E6A63]">
          Track your orders, keep your bag synchronized, and save studio receipts.
        </p>

        <div className="mt-8 grid grid-cols-2 border border-[#E4E1DA] bg-white p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`min-h-[40px] text-xs font-medium tracking-[0.14em] uppercase ${
              mode === "login" ? "bg-[#141414] text-[#F8F7F4]" : "text-[#6E6A63]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`min-h-[40px] text-xs font-medium tracking-[0.14em] uppercase ${
              mode === "register" ? "bg-[#141414] text-[#F8F7F4]" : "text-[#6E6A63]"
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          {mode === "register" && (
            <label className="block">
              <span className="text-[11px] font-medium tracking-[0.14em] text-[#6E6A63] uppercase">
                Full Name
              </span>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full border border-[#E4E1DA] bg-white px-3 text-sm focus:border-[#8B7553] focus:outline-none"
              />
            </label>
          )}
          <label className="block">
            <span className="text-[11px] font-medium tracking-[0.14em] text-[#6E6A63] uppercase">
              Email Address
            </span>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full border border-[#E4E1DA] bg-white px-3 text-sm focus:border-[#8B7553] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-medium tracking-[0.14em] text-[#6E6A63] uppercase">
              Password
            </span>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full border border-[#E4E1DA] bg-white px-3 text-sm focus:border-[#8B7553] focus:outline-none"
            />
          </label>

          {error && (
            <p className="text-xs text-[#8B2C2C]" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="min-h-[48px] w-full bg-[#141414] text-[11px] font-medium tracking-[0.18em] text-[#F8F7F4] uppercase hover:bg-[#2a2a2a] disabled:opacity-50"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1100px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E1DA] pb-8">
        <div>
          <p className="text-[11px] font-medium tracking-[0.22em] text-[#8B7553] uppercase">
            Collector Profile
          </p>
          <h1 className="section-title mt-2 text-[#141414]">{user.full_name}</h1>
          <p className="mt-1 text-sm text-[#6E6A63]">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex min-h-[44px] items-center border border-[#8B7553] px-5 text-[11px] font-medium tracking-[0.16em] text-[#8B7553] uppercase hover:bg-[#8B7553] hover:text-white"
            >
              Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex min-h-[44px] items-center gap-2 border border-[#E4E1DA] bg-white px-5 text-[11px] font-medium tracking-[0.16em] text-[#141414] uppercase hover:border-[#141414]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="font-editorial text-3xl font-light text-[#141414]">Order History</h2>
        {orders.length === 0 ? (
          <div className="mt-6 border border-[#E4E1DA] bg-white px-6 py-14 text-center">
            <p className="text-sm text-[#6E6A63]">You have not placed any orders yet.</p>
            <Link
              href="/category/all"
              className="mt-5 inline-flex min-h-[44px] items-center bg-[#141414] px-7 text-[11px] font-medium tracking-[0.16em] text-[#F8F7F4] uppercase"
            >
              Shop Collection
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="border border-[#E4E1DA] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E1DA] pb-4">
                  <div>
                    <p className="tabular-nums text-sm font-medium text-[#141414]">
                      {order.order_number}
                    </p>
                    <p className="text-xs text-[#6E6A63]">
                      {new Date(order.created_at).toLocaleDateString()} · Ref {order.transaction_reference}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block border border-[#E4E1DA] bg-[#F8F7F4] px-3 py-1 text-[10px] font-medium tracking-[0.14em] uppercase">
                      {statusBadgeLabel(order.status)}
                    </span>
                    <p className="tabular-nums mt-1 text-sm font-medium text-[#141414]">
                      {formatMoney(order.total_minor, order.currency)}
                    </p>
                  </div>
                </div>
                <ul className="mt-4 space-y-1.5 text-sm text-[#6E6A63]">
                  {order.items?.map((item) => (
                    <li key={item.id} className="flex justify-between">
                      <span>
                        {item.product_title} — {item.variant_label} × {item.quantity}
                      </span>
                      <span className="tabular-nums text-[#141414]">
                        {formatMoney(item.line_total_minor, item.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
