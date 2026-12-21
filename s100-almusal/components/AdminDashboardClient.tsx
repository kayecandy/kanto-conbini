'use client';

import React, { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  OrderRecord,
  OrderStatus,
  Product,
  ProductCategory,
} from '@/lib/types';
import {
  addProductAction,
  toggleProductFieldAction,
  updateOrderStatusAction,
} from '@/app/actions/store';

interface AdminDashboardClientProps {
  initialOrders: OrderRecord[];
  initialProducts: Product[];
  isSupabaseConnected: boolean;
}

const STATUS_FLOW: { id: OrderStatus; label: string; color: string }[] = [
  { id: 'pending', label: 'Bagong Order', color: 'bg-amber-100 text-amber-950' },
  { id: 'preparing', label: 'Niluluto', color: 'bg-orange-100 text-orange-950' },
  { id: 'out_for_delivery', label: 'Paakyat sa Unit', color: 'bg-sky-100 text-sky-950' },
  { id: 'delivered', label: 'Nahatid Na', color: 'bg-emerald-100 text-emerald-950' },
  { id: 'cancelled', label: 'Cancelled', color: 'bg-stone-200 text-stone-600' },
];

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  silog: 'Silog Meals',
  panaderya: 'Pandesal & Lugaw',
  inumin: 'Barako & Taho',
  sari_sari: 'Sari-Sari Tindahan',
};

export default function AdminDashboardClient({
  initialOrders,
  initialProducts,
  isSupabaseConnected,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<'orders' | 'inventory'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [isPending, startTransition] = useTransition();

  // New Product Form
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<ProductCategory>('sari_sari');
  const [emoji, setEmoji] = useState('🍳');
  const [isComingSoon, setIsComingSoon] = useState(false);

  useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  // Subscribe to live incoming condo orders via Supabase Realtime
  useEffect(() => {
    if (!isSupabaseConnected) return;
    const supabase = createClient();

    const channel = supabase
      .channel('sinag-s100-live-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isSupabaseConnected, router]);

  function handleStatusChange(orderId: string, status: OrderStatus) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    startTransition(async () => {
      await updateOrderStatusAction(orderId, status);
    });
  }

  function handleToggleProduct(
    productId: string,
    field: 'in_stock' | 'is_coming_soon',
    value: boolean
  ) {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, [field]: value } : p))
    );
    startTransition(async () => {
      await toggleProductFieldAction(productId, field, value);
    });
  }

  function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !price) return;
    startTransition(async () => {
      const res = await addProductAction({
        name,
        description,
        price: Number(price),
        category,
        emoji,
        is_coming_soon: isComingSoon,
      });
      if (res.success) {
        setName('');
        setDescription('');
        setPrice('');
        router.refresh();
      }
    });
  }

  return (
    <div className="min-h-screen bg-[#FFF8EC] pb-16">
      <header className="bg-[#3B1F0E] text-amber-50 px-4 py-4 border-b border-amber-900">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-black text-lg">
              ☀️ Sinag S100 — Kusina Runner &amp; Tindahan Inventory
            </h1>
            <p className="text-xs text-amber-200/80">
              {isSupabaseConnected
                ? '🟢 Live Supabase Realtime Connected'
                : '🟠 Preview Mode (Add .env.local keys to receive live orders)'}
            </p>
          </div>
          <Link
            href="/"
            className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-xl font-bold"
          >
            Buksan ang Tindahan ↗
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-5 space-y-5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              tab === 'orders'
                ? 'bg-[#C84B11] text-white'
                : 'bg-white text-[#5C3A21] border border-amber-200'
            }`}
          >
            Live Unit Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('inventory')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              tab === 'inventory'
                ? 'bg-[#C84B11] text-white'
                : 'bg-white text-[#5C3A21] border border-amber-200'
            }`}
          >
            Almusal &amp; Sari-Sari Menu ({products.length})
          </button>
        </div>

        {tab === 'orders' ? (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="bg-white border border-amber-200 rounded-2xl p-8 text-center text-sm text-[#78533A]">
                Wala pang order ngayong umaga. Mag-test order sa storefront para makita ito nang live dito!
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-amber-200 rounded-2xl p-4 space-y-3 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-base text-[#2D180A]">
                          {order.tower} • Unit {order.unit_number}
                        </span>
                        <span className="text-xs font-mono bg-amber-100 px-2 py-0.5 rounded text-[#5C3A21] font-bold">
                          {order.order_code}
                        </span>
                      </div>
                      <p className="text-xs text-[#78533A] mt-0.5">
                        {order.customer_name} • {order.contact_number} •{' '}
                        {order.dropoff_preference === 'leave_at_door'
                          ? '🤫 Iwan sa pinto'
                          : '👋 Kumatok / Iabot'}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-black text-base text-[#2D180A]">
                        ₱{order.total_amount}
                      </p>
                      <p className="text-xs font-bold text-[#1E5631] uppercase">
                        {order.payment_method === 'cod'
                          ? `COD${
                              order.cod_change_for
                                ? ` (Sukli sa ₱${order.cod_change_for})`
                                : ''
                            }`
                          : `${order.payment_method} (${
                              order.payment_reference || 'Walang ref'
                            })`}
                      </p>
                    </div>
                  </div>

                  {order.order_items && order.order_items.length > 0 && (
                    <div className="bg-amber-50/70 border border-amber-200/60 rounded-xl p-3 text-xs space-y-1">
                      {order.order_items.map((item) => (
                        <div key={item.id} className="flex justify-between">
                          <span className="font-bold text-[#2D180A]">
                            {item.quantity}x {item.product_name}
                          </span>
                          <span className="font-semibold">
                            ₱{item.unit_price * item.quantity}
                          </span>
                        </div>
                      ))}
                      {order.notes && (
                        <p className="pt-1 text-[#C84B11] font-bold">
                          📝 Request: {order.notes}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {STATUS_FLOW.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        disabled={isPending}
                        onClick={() => handleStatusChange(order.id, st.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                          order.status === st.id
                            ? `${st.color} ring-2 ring-[#3B1F0E]`
                            : 'bg-amber-50 text-[#78533A] hover:bg-amber-100'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Add New Almusal or Sari-Sari Item */}
            <form
              onSubmit={handleAddProduct}
              className="bg-white border border-amber-200 rounded-2xl p-4 space-y-3"
            >
              <h2 className="font-extrabold text-sm text-[#2D180A]">
                + Magdagdag ng Almusal o Sari-Sari Paninda
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Pangalan (hal. Daing na Bangus, SkyFlakes)"
                  className="sm:col-span-2 border border-amber-200 rounded-xl px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Presyo (₱)"
                  className="border border-amber-200 rounded-xl px-3 py-2 text-sm"
                />
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ProductCategory)
                  }
                  className="border border-amber-200 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="silog">Silog Meals</option>
                  <option value="panaderya">Pandesal &amp; Lugaw</option>
                  <option value="inumin">Barako &amp; Taho</option>
                  <option value="sari_sari">Sari-Sari Tindahan</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-center">
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Maikling paglalarawan"
                  className="sm:col-span-2 border border-amber-200 rounded-xl px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={emoji}
                  onChange={(e) => setEmoji(e.target.value)}
                  placeholder="Emoji (hal. 🍳)"
                  className="border border-amber-200 rounded-xl px-3 py-2 text-sm"
                />
                <label className="flex items-center gap-2 text-xs font-bold text-[#5C3A21]">
                  <input
                    type="checkbox"
                    checked={isComingSoon}
                    onChange={(e) => setIsComingSoon(e.target.checked)}
                  />
                  Mark &ldquo;Tindahan Soon&rdquo;
                </label>
              </div>
              <button
                type="submit"
                disabled={isPending || !isSupabaseConnected}
                className="bg-[#3B1F0E] hover:bg-[#2D180A] disabled:opacity-50 text-amber-50 text-xs font-extrabold px-4 py-2.5 rounded-xl cursor-pointer"
              >
                I-save sa Menu
              </button>
            </form>

            {/* Product List with 1-Click Sari-Sari Activation */}
            <div className="bg-white border border-amber-200 rounded-2xl divide-y divide-amber-100">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{product.emoji}</span>
                    <div>
                      <p className="font-extrabold text-sm text-[#2D180A]">
                        {product.name}{' '}
                        <span className="text-[#78533A] font-semibold">
                          • ₱{product.price}
                        </span>
                      </p>
                      <p className="text-xs text-[#9C7254] font-semibold">
                        {CATEGORY_LABELS[product.category]}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!isSupabaseConnected}
                      onClick={() =>
                        handleToggleProduct(
                          product.id,
                          'is_coming_soon',
                          !product.is_coming_soon
                        )
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                        product.is_coming_soon
                          ? 'bg-amber-50 text-amber-900 border-amber-300'
                          : 'bg-[#E9F5EC] text-[#1E5631] border-[#B7DFC2]'
                      }`}
                    >
                      {product.is_coming_soon
                        ? 'Preview Lang (Click to Sell Live)'
                        : 'Live sa Menu'}
                    </button>

                    <button
                      type="button"
                      disabled={!isSupabaseConnected}
                      onClick={() =>
                        handleToggleProduct(
                          product.id,
                          'in_stock',
                          !product.in_stock
                        )
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                        product.in_stock
                          ? 'bg-white text-[#2D180A] border-amber-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {product.in_stock ? 'May Stock' : 'Ubos Na'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
