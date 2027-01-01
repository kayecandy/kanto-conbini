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
  SariSariSubcategoryValue,
} from '@/lib/types';
import {
  addProductAction,
  toggleProductFieldAction,
  updateOrderStatusAction,
  updateProductImageAction,
  updateProductModalImageAction,
  updateProductSubcategoryAction,
  updateStoreOfflineModeAction,
} from '@/app/actions/store';
import { SARI_SARI_SUBCATEGORY_OPTIONS } from '@/lib/sariSari';
import { formatOrderItemOptions } from '@/lib/options';
import { FloatingInput } from '@/components/FloatingField';

interface AdminDashboardClientProps {
  initialOrders: OrderRecord[];
  initialProducts: Product[];
  isSupabaseConnected: boolean;
  initialIsOffline?: boolean;
}

const STATUS_FLOW: { id: OrderStatus; label: string; color: string }[] = [
  { id: 'to_pay', label: 'To Pay', color: 'bg-rose-100 text-rose-950' },
  { id: 'pending', label: 'Bagong Order', color: 'bg-amber-100 text-amber-950' },
  { id: 'preparing', label: 'Niluluto', color: 'bg-orange-100 text-orange-950' },
  { id: 'out_for_delivery', label: 'Paakyat sa Unit', color: 'bg-sky-100 text-sky-950' },
  { id: 'delivered', label: 'Nahatid Na', color: 'bg-emerald-100 text-emerald-950' },
  { id: 'complete', label: 'Complete', color: 'bg-teal-100 text-teal-950' },
  { id: 'cancelled', label: 'Cancelled', color: 'bg-stone-200 text-stone-600' },
];

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  silog: 'Silog Meals',
  inumin: 'Barako & Taho',
  sari_sari: 'Sari-Sari Tindahan',
};

export default function AdminDashboardClient({
  initialOrders,
  initialProducts,
  isSupabaseConnected,
  initialIsOffline = false,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<'orders' | 'inventory'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [isOffline, setIsOffline] = useState(initialIsOffline);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [savingOffline, setSavingOffline] = useState(false);
  const [isPending, startTransition] = useTransition();

  // New Product Form
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<ProductCategory>('sari_sari');
  const [subcategory, setSubcategory] =
    useState<SariSariSubcategoryValue>('pantry');
  const [emoji, setEmoji] = useState('🍳');
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [newModalImageFile, setNewModalImageFile] = useState<File | null>(null);
  const [uploadingProductId, setUploadingProductId] = useState<string | null>(null);
  const [uploadingModalProductId, setUploadingModalProductId] = useState<string | null>(null);
  const [savingSubcategoryId, setSavingSubcategoryId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isComingSoon, setIsComingSoon] = useState(false);

  useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  useEffect(() => {
    setIsOffline(initialIsOffline);
  }, [initialIsOffline]);

  async function handleToggleOfflineMode() {
    const next = !isOffline;
    setOfflineError(null);
    setSavingOffline(true);
    setIsOffline(next);
    try {
      const res = await updateStoreOfflineModeAction(next);
      if (!res.success) {
        setIsOffline(!next);
        setOfflineError(res.error || 'Could not update store status.');
      } else {
        router.refresh();
      }
    } catch (err) {
      setIsOffline(!next);
      setOfflineError(
        err instanceof Error ? err.message : 'Could not update store status.'
      );
    } finally {
      setSavingOffline(false);
    }
  }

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

  async function handleSubcategoryChange(
    product: Product,
    nextSubcategory: SariSariSubcategoryValue
  ) {
    const previous = product.subcategory ?? null;
    if (previous === nextSubcategory) return;
    setUploadError(null);
    setSavingSubcategoryId(product.id);
    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id ? { ...p, subcategory: nextSubcategory } : p
      )
    );
    try {
      const res = await updateProductSubcategoryAction(
        product.id,
        nextSubcategory
      );
      if (!res.success) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === product.id ? { ...p, subcategory: previous } : p
          )
        );
        setUploadError(res.error || 'Could not update subcategory.');
      } else {
        router.refresh();
      }
    } catch (err) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, subcategory: previous } : p
        )
      );
      setUploadError(
        err instanceof Error ? err.message : 'Could not update subcategory.'
      );
    } finally {
      setSavingSubcategoryId(null);
    }
  }

  async function uploadImageToStorage(file: File, slugHint: string): Promise<string> {
    const supabase = createClient();
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const safeSlug = slugHint
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'item';
    const path = `${safeSlug}-${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from('product-images')
      .upload(path, file, { upsert: true, contentType: file.type });

    if (error) throw new Error(error.message);

    const { data } = supabase.storage.from('product-images').getPublicUrl(path);
    return data.publicUrl;
  }

  async function handleExistingProductPhotoUpload(
    product: Product,
    file: File | undefined
  ) {
    if (!file) return;
    setUploadError(null);
    setUploadingProductId(product.id);
    try {
      const publicUrl = await uploadImageToStorage(file, product.name);
      const res = await updateProductImageAction(product.id, publicUrl);
      if (!res.success) {
        setUploadError(res.error || 'Could not save image URL.');
      } else {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === product.id ? { ...p, image_url: publicUrl } : p
          )
        );
        router.refresh();
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingProductId(null);
    }
  }

  async function handleExistingProductModalPhotoUpload(
    product: Product,
    file: File | undefined
  ) {
    if (!file) return;
    setUploadError(null);
    setUploadingModalProductId(product.id);
    try {
      const publicUrl = await uploadImageToStorage(file, `${product.name}-modal`);
      const res = await updateProductModalImageAction(product.id, publicUrl);
      if (!res.success) {
        setUploadError(res.error || 'Could not save modal image URL.');
      } else {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === product.id ? { ...p, modal_image_url: publicUrl } : p
          )
        );
        router.refresh();
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingModalProductId(null);
    }
  }

  function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !price) return;
    setUploadError(null);
    startTransition(async () => {
      let imageUrl: string | null = null;
      let modalImageUrl: string | null = null;
      try {
        if (newImageFile) {
          imageUrl = await uploadImageToStorage(newImageFile, name);
        }
        if (newModalImageFile) {
          modalImageUrl = await uploadImageToStorage(
            newModalImageFile,
            `${name}-modal`
          );
        }
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Image upload failed.');
        return;
      }

      const res = await addProductAction({
        name,
        description,
        price: Number(price),
        category,
        subcategory: category === 'sari_sari' ? subcategory : null,
        emoji,
        image_url: imageUrl,
        modal_image_url: modalImageUrl,
        is_coming_soon: isComingSoon,
      });
      if (res.success) {
        setName('');
        setDescription('');
        setPrice('');
        setSubcategory('pantry');
        setNewImageFile(null);
        setNewModalImageFile(null);
        router.refresh();
      } else {
        setUploadError(res.error || 'Could not save product.');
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
        <section
          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
            isOffline
              ? 'bg-stone-900 text-amber-50 border-stone-700'
              : 'bg-white text-[#2D180A] border-amber-200 shadow-xs'
          }`}
        >
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isOffline ? 'bg-amber-400' : 'bg-[#1E5631] animate-pulse'
                }`}
              />
              <h2 className="text-sm font-black tracking-tight">
                {isOffline ? 'Store Is Offline (Closed)' : 'Store Is Open'}
              </h2>
            </div>
            <p
              className={`text-xs ${
                isOffline ? 'text-stone-300' : 'text-[#78533A]'
              }`}
            >
              {isOffline
                ? 'Visitors see an offline popup on every load and cannot place orders, while still browsing the menu.'
                : 'Turn on offline mode when closed to pause orders and show a friendly popup on every load.'}
            </p>
            {offlineError && (
              <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5 mt-2">
                {offlineError}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={savingOffline}
            onClick={handleToggleOfflineMode}
            className={`shrink-0 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer disabled:opacity-60 ${
              isOffline
                ? 'bg-[#1E5631] hover:bg-[#174326] text-white'
                : 'bg-[#3B1F0E] hover:bg-[#2D180A] text-amber-50'
            }`}
          >
            {savingOffline
              ? 'Saving...'
              : isOffline
              ? 'Reopen Store'
              : 'Switch to Offline Mode'}
          </button>
        </section>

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
                        {order.dropoff_preference === 'lobby'
                          ? '🏢 Drop off at Lobby'
                          : order.dropoff_preference === 'unit_door'
                          ? '🚪 Deliver to Unit Door'
                          : order.dropoff_preference === 'leave_at_door'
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
                      {order.order_items.map((item) => {
                        const optionText = formatOrderItemOptions(item.options, 'tl');
                        return (
                          <div key={item.id} className="flex justify-between gap-2">
                            <div>
                              <span className="font-bold text-[#2D180A]">
                                {item.quantity}x {item.product_name}
                              </span>
                              {optionText && (
                                <p className="text-[11px] text-[#78533A]">
                                  {optionText}
                                </p>
                              )}
                            </div>
                            <span className="font-semibold shrink-0">
                              ₱{item.unit_price * item.quantity}
                            </span>
                          </div>
                        );
                      })}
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
                <FloatingInput
                  type="text"
                  required
                  containerClassName="sm:col-span-2"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  label="Pangalan (hal. Daing na Bangus, SkyFlakes)"
                />
                <FloatingInput
                  type="number"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  label="Presyo (₱)"
                />
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ProductCategory)
                  }
                  className="border border-amber-200 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="silog">Silog Meals</option>
                  <option value="inumin">Barako &amp; Taho</option>
                  <option value="sari_sari">Sari-Sari Tindahan</option>
                </select>
                {category === 'sari_sari' && (
                  <select
                    value={subcategory}
                    aria-label="Sari-Sari subcategory"
                    onChange={(e) =>
                      setSubcategory(e.target.value as SariSariSubcategoryValue)
                    }
                    className="sm:col-span-2 border border-amber-200 rounded-xl px-3 py-2 text-sm bg-white"
                  >
                    {SARI_SARI_SUBCATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.emoji} {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-center">
                <FloatingInput
                  type="text"
                  containerClassName="sm:col-span-2"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  label="Maikling paglalarawan"
                />
                <FloatingInput
                  type="text"
                  value={emoji}
                  onChange={(e) => setEmoji(e.target.value)}
                  label="Emoji (hal. 🍳)"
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
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#5C3A21] bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 cursor-pointer hover:bg-amber-100">
                    <span>📷 {newImageFile ? newImageFile.name : 'Card Photo (optional)'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setNewImageFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#5C3A21] bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 cursor-pointer hover:bg-amber-100">
                    <span>🖼️ {newModalImageFile ? newModalImageFile.name : 'Modal Photo (optional)'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setNewModalImageFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isPending || !isSupabaseConnected}
                  className="bg-[#3B1F0E] hover:bg-[#2D180A] disabled:opacity-50 text-amber-50 text-xs font-extrabold px-4 py-2.5 rounded-xl cursor-pointer"
                >
                  I-save sa Menu
                </button>
              </div>
              {uploadError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                  {uploadError}
                </p>
              )}
            </form>

            {/* Product List with 1-Click Photo Upload & Sari-Sari Activation */}
            <div className="bg-white border border-amber-200 rounded-2xl divide-y divide-amber-100">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 shrink-0">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          title="Card Photo"
                          className="w-12 h-12 rounded-xl object-contain bg-amber-50/50 border border-amber-200 shrink-0"
                        />
                      ) : (
                        <span className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-2xl shrink-0">
                          {product.emoji}
                        </span>
                      )}
                      {product.modal_image_url && (
                        <img
                          src={product.modal_image_url}
                          alt={`${product.name} modal`}
                          title="Modal Banner Photo"
                          className="w-12 h-12 rounded-xl object-cover border border-orange-300 shrink-0"
                        />
                      )}
                    </div>
                    <div>
                      <p className="font-extrabold text-sm text-[#2D180A]">
                        {product.name}{' '}
                        <span className="text-[#78533A] font-semibold">
                          • ₱{product.price}
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <p className="text-xs text-[#9C7254] font-semibold">
                          {CATEGORY_LABELS[product.category]}
                        </p>
                        {product.category === 'sari_sari' && (
                          <select
                            aria-label={`Subcategory for ${product.name}`}
                            value={product.subcategory || 'pantry'}
                            disabled={
                              !isSupabaseConnected ||
                              savingSubcategoryId === product.id
                            }
                            onChange={(e) =>
                              void handleSubcategoryChange(
                                product,
                                e.target.value as SariSariSubcategoryValue
                              )
                            }
                            className="text-xs font-bold text-[#5C3A21] bg-amber-50 border border-amber-200 rounded-lg px-2 py-0.5 cursor-pointer disabled:opacity-60"
                          >
                            {SARI_SARI_SUBCATEGORY_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.emoji} {opt.label}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                        uploadingProductId === product.id
                          ? 'bg-amber-100 text-amber-900 border-amber-300 opacity-70'
                          : 'bg-white text-[#5C3A21] border-amber-200 hover:bg-amber-50'
                      }`}
                    >
                      {uploadingProductId === product.id
                        ? 'Uploading...'
                        : product.image_url
                        ? '📷 Card Photo'
                        : '📷 Add Card Photo'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={
                          !isSupabaseConnected ||
                          uploadingProductId === product.id
                        }
                        onChange={(e) => {
                          void handleExistingProductPhotoUpload(
                            product,
                            e.target.files?.[0]
                          );
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>

                    <label
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                        uploadingModalProductId === product.id
                          ? 'bg-orange-100 text-orange-900 border-orange-300 opacity-70'
                          : product.modal_image_url
                          ? 'bg-orange-50 text-[#9A3412] border-orange-200 hover:bg-orange-100'
                          : 'bg-white text-[#5C3A21] border-amber-200 hover:bg-amber-50'
                      }`}
                    >
                      {uploadingModalProductId === product.id
                        ? 'Uploading...'
                        : product.modal_image_url
                        ? '🖼️ Modal Photo'
                        : '🖼️ Add Modal Photo'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={
                          !isSupabaseConnected ||
                          uploadingModalProductId === product.id
                        }
                        onChange={(e) => {
                          void handleExistingProductModalPhotoUpload(
                            product,
                            e.target.files?.[0]
                          );
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>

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
