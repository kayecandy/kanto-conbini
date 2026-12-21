'use client';

import React, { useState, useMemo, useTransition } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Clock,
  ShoppingBag,
  Plus,
  Minus,
  Check,
  Copy,
  Sparkles,
  Search,
  Building2,
  Wallet,
  DoorOpen,
  ThumbsUp,
  X,
  ArrowRight,
  Sun,
  Flame,
} from 'lucide-react';
import {
  CartItem,
  DropoffPreference,
  PaymentMethod,
  Product,
  ProductCategory,
  SunshineTower,
  WishlistItem,
} from '@/lib/types';
import {
  placeOrderAction,
  submitWishlistItemAction,
  upvoteWishlistItemAction,
} from '@/app/actions/store';

interface StorefrontClientProps {
  initialProducts: Product[];
  initialWishlist: WishlistItem[];
  isSupabaseConnected: boolean;
  paymentConfig: {
    gcashNumber: string;
    gcashName: string;
    bankDetails: string;
    viberNumber: string;
  };
}

const CATEGORIES: { id: 'all' | ProductCategory; label: string; emoji: string }[] = [
  { id: 'all', label: 'Lahat ng Menu', emoji: '☀️' },
  { id: 'silog', label: 'Silog Meals', emoji: '🍳' },
  { id: 'panaderya', label: 'Pandesal & Lugaw', emoji: '🥖' },
  { id: 'inumin', label: 'Barako & Taho', emoji: '☕' },
  { id: 'sari_sari', label: 'Sari-Sari Tindahan', emoji: '🏪' },
];

const QUICK_SILOG_REQUESTS = [
  'Malasado (runny) egg',
  'Well-done egg',
  'Extra spiced suka',
  'Extra garlic bits',
  'Chili oil on side',
];

export default function StorefrontClient({
  initialProducts,
  initialWishlist,
  isSupabaseConnected,
  paymentConfig,
}: StorefrontClientProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);

  // Checkout Form State (Sunshine 100 Pioneer St.)
  const [customerName, setCustomerName] = useState('');
  const [tower, setTower] = useState<SunshineTower>('Tower 1');
  const [unitNumber, setUnitNumber] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [dropoff, setDropoff] = useState<DropoffPreference>('hand_to_me');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [codChangeFor, setCodChangeFor] = useState<string>('');
  const [paymentReference, setPaymentReference] = useState('');
  const [notes, setNotes] = useState('');

  // Order Confirmation State
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderCode: string;
    totalAmount: number;
    summaryText: string;
  } | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Wishlist State
  const [wishlist, setWishlist] = useState<WishlistItem[]>(initialWishlist);
  const [newWishItem, setNewWishItem] = useState('');
  const [wishTower, setWishTower] = useState<SunshineTower>('Tower 1');
  const [upvotedIds, setUpvotedIds] = useState<Record<string, boolean>>({});

  const [isPending, startTransition] = useTransition();

  const filteredProducts = useMemo(() => {
    return initialProducts.filter((product) => {
      const matchesCategory =
        activeCategory === 'all' || product.category === activeCategory;
      const matchesSearch =
        !searchQuery.trim() ||
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [initialProducts, activeCategory, searchQuery]);

  const cartCount = useMemo(
    () => cart.reduce((total, item) => total + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () =>
      cart.reduce(
        (total, item) => total + item.product.price * item.quantity,
        0
      ),
    [cart]
  );

  function addToCart(product: Product) {
    if (!product.in_stock || product.is_coming_soon) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function updateQuantity(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function getItemQty(productId: string): number {
    return cart.find((i) => i.product.id === productId)?.quantity || 0;
  }

  function toggleQuickNote(chip: string) {
    if (notes.includes(chip)) {
      setNotes(
        notes
          .split(',')
          .map((s) => s.trim())
          .filter((s) => s && s !== chip)
          .join(', ')
      );
    } else {
      setNotes(notes.trim() ? `${notes.trim()}, ${chip}` : chip);
    }
  }

  async function copyText(label: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  }

  function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setOrderError(null);

    startTransition(async () => {
      const res = await placeOrderAction({
        customer_name: customerName,
        tower,
        unit_number: unitNumber,
        contact_number: contactNumber,
        dropoff_preference: dropoff,
        payment_method: paymentMethod,
        cod_change_for: codChangeFor ? Number(codChangeFor) : null,
        payment_reference: paymentReference || null,
        notes: notes || null,
        items: cart.map((c) => ({
          product_id: c.product.id,
          product_name: c.product.name,
          unit_price: c.product.price,
          quantity: c.quantity,
        })),
      });

      if (!res.success || !res.orderCode) {
        setOrderError(res.error || 'Something went wrong placing your order.');
        return;
      }

      const itemLines = cart
        .map((c) => `• ${c.quantity}x ${c.product.name} (₱${c.product.price * c.quantity})`)
        .join('\n');

      const paymentLine =
        paymentMethod === 'cod'
          ? `COD${codChangeFor ? ` (Sukli para sa ₱${codChangeFor})` : ' (Exact cash)'}`
          : paymentMethod === 'gcash'
          ? `GCash (Ref: ${paymentReference || 'Sending screenshot'})`
          : `Bank Transfer (Ref: ${paymentReference || 'Sending screenshot'})`;

      const summaryText = [
        `☀️ SINAG S100 ALMUSAL ORDER #${res.orderCode}`,
        `📍 Sunshine 100 • ${tower} - Unit ${unitNumber}`,
        `👤 ${customerName} (${contactNumber})`,
        `🚪 Hatid: ${dropoff === 'hand_to_me' ? 'Katok / Hand to me' : 'Iwan lang sa pinto'}`,
        `------------------`,
        itemLines,
        notes ? `📝 Request: ${notes}` : null,
        `------------------`,
        `🛵 Condo Unit Delivery: LIBRE (FREE)`,
        `💰 KABUUAN: ₱${res.totalAmount}`,
        `💳 Bayad: ${paymentLine}`,
      ]
        .filter(Boolean)
        .join('\n');

      setConfirmedOrder({
        orderCode: res.orderCode,
        totalAmount: res.totalAmount || cartSubtotal,
        summaryText,
      });
      setCart([]);
    });
  }

  function handleAddWishlist(e: React.FormEvent) {
    e.preventDefault();
    if (!newWishItem.trim()) return;
    const optimisticItem: WishlistItem = {
      id: `w-${Date.now()}`,
      item_name: newWishItem.trim(),
      requested_by_tower: wishTower,
      votes: 1,
    };
    setWishlist((prev) => [optimisticItem, ...prev]);
    const submittedText = newWishItem;
    setNewWishItem('');

    startTransition(async () => {
      await submitWishlistItemAction(submittedText, wishTower);
    });
  }

  function handleUpvote(id: string) {
    if (upvotedIds[id]) return;
    setUpvotedIds((prev) => ({ ...prev, [id]: true }));
    setWishlist((prev) =>
      prev.map((w) => (w.id === id ? { ...w, votes: w.votes + 1 } : w))
    );
    startTransition(async () => {
      await upvoteWishlistItemAction(id);
    });
  }

  return (
    <div className="min-h-screen pb-28">
      {/* Demo Mode Banner (before .env.local is configured) */}
      {!isSupabaseConnected && (
        <div className="bg-[#3B1F0E] text-amber-100 text-xs px-4 py-2 text-center border-b border-amber-900/50">
          Preview Mode: Connect your Supabase URL &amp; Publishable Key in{' '}
          <code className="bg-amber-900/70 px-1.5 py-0.5 rounded">.env.local</code>{' '}
          and run <code className="bg-amber-900/70 px-1.5 py-0.5 rounded">supabase/schema.sql</code>{' '}
          to save live orders.
        </div>
      )}

      {/* Sari-Sari Awning Stripe + Header */}
      <header className="bg-[#FFFDF8]/95 backdrop-blur border-b border-amber-200/80 sticky top-0 z-30">
        <div className="h-2 w-full bg-[repeating-linear-gradient(90deg,#C84B11_0px,#C84B11_24px,#F59E0B_24px,#F59E0B_48px,#1E5631_48px,#1E5631_72px)]" />
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-white flex items-center justify-center shadow-sm ring-2 ring-amber-200">
              <Sun className="w-6 h-6 fill-amber-100 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-black text-lg tracking-tight text-[#2D180A]">
                  Sinag S100
                </h1>
                <span className="text-[11px] font-bold text-orange-800 bg-orange-100 px-2 py-0.5 rounded-md">
                  Almusal &amp; Tindahan
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#E9F5EC] text-[#1E5631] border border-[#B7DFC2] px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1E5631] animate-pulse" />
                  Bukas Na
                </span>
              </div>
              <p className="text-xs text-[#78533A] flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#C84B11] shrink-0" />
                Sunshine 100 City Plaza, Pioneer St.
              </p>
            </div>
          </div>

          <Link
            href="/admin"
            className="text-xs font-semibold text-[#5C3A21] hover:text-[#2D180A] bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5"
          >
            Kusina Admin
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-5 space-y-6">
        {/* Filipino Morning Hero Banner (Built for Google Maps visitors) */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#3B1F0E] via-[#5A2D12] to-[#2D180A] text-[#FFF8EC] rounded-3xl p-5 sm:p-6 shadow-md border border-amber-900/40 banig-pattern">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="bg-[#F59E0B] text-[#2D180A] text-xs font-black px-3 py-1 rounded-full uppercase tracking-wide shadow-xs">
              🛵 Libre Hatid Hanggang Pinto ng Unit
            </span>
            <span className="bg-white/10 text-amber-100 text-xs px-2.5 py-1 rounded-full flex items-center gap-1 border border-white/10">
              <Clock className="w-3.5 h-3.5 text-amber-300" /> 15–20 mins • Towers 1, 2 &amp; 3
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black leading-snug tracking-tight">
            Magandang umaga, Kapitbahay! Mainit na Silog, Pandesal at Kapeng Barako.
          </h2>
          <p className="text-amber-100/85 text-sm mt-1.5 max-w-xl">
            Bagong luto sa loob mismo ng Sunshine 100 — hindi na kailangang bumaba sa lobby. Free door-to-door condo delivery, walang minimum order.
          </p>

          <div className="mt-4 pt-3.5 border-t border-amber-200/15 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-amber-300/90 font-semibold mr-1">Bayad:</span>
              <span className="bg-[#1E5631]/80 border border-emerald-400/30 text-emerald-50 px-2.5 py-1 rounded-lg font-semibold">
                💵 COD Accepted
              </span>
              <span className="bg-sky-600/40 border border-sky-300/30 text-sky-50 px-2.5 py-1 rounded-lg font-semibold">
                📱 GCash
              </span>
              <span className="bg-white/10 border border-white/15 px-2.5 py-1 rounded-lg font-semibold">
                🏦 Bank Transfer
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsWishlistOpen(true)}
              className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-bold underline underline-offset-4 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Request sa Sari-Sari Store
            </button>
          </div>
        </section>

        {/* Search & Pinoy Category Tabs */}
        <section className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9C7254] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Hanapin: tapsilog, longsilog, pandesal, champorado, barako, taho..."
              className="w-full bg-white border border-amber-200 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-[#2D180A] placeholder:text-[#A68267] focus:outline-none focus:ring-2 focus:ring-[#C84B11]"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-[#C84B11] text-white shadow-sm'
                      : 'bg-white text-[#5C3A21] border border-amber-200 hover:bg-amber-50'
                  }`}
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Sari-Sari Tindahan Expansion Banner */}
        {(activeCategory === 'sari_sari' || activeCategory === 'all') && (
          <div className="bg-gradient-to-r from-amber-100/90 via-orange-50 to-amber-100/70 border border-amber-300/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-[#9A3412] flex items-center gap-1">
                🏪 Parating na ang Sari-Sari Tindahan sa Condo!
              </p>
              <p className="text-sm text-[#4A2B16] mt-0.5">
                Anong tingi essentials, lutong-bahay sangkap, o inumin ang gusto mong laging available sa Sunshine 100?
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsWishlistOpen(true)}
              className="shrink-0 bg-[#3B1F0E] hover:bg-[#2D180A] text-amber-100 text-xs font-bold px-3.5 py-2.5 rounded-xl inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              Mag-suggest sa Tindahan <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
            </button>
          </div>
        )}

        {/* Menu Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filteredProducts.map((product) => {
            const qty = getItemQty(product.id);
            const disabled = !product.in_stock || product.is_coming_soon;

            return (
              <div
                key={product.id}
                className={`bg-white border rounded-2xl p-4 flex gap-3.5 justify-between transition ${
                  disabled
                    ? 'border-amber-200/60 opacity-85 bg-[#FFFDF9]'
                    : 'border-amber-200/90 hover:border-[#C84B11] shadow-xs'
                }`}
              >
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      {product.badge && (
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            product.is_coming_soon
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-orange-100 text-[#9A3412]'
                          }`}
                        >
                          {!product.is_coming_soon && (
                            <Flame className="w-2.5 h-2.5 fill-[#C84B11] text-[#C84B11]" />
                          )}
                          {product.badge}
                        </span>
                      )}
                      {!product.in_stock && !product.is_coming_soon && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-200 text-stone-600">
                          Ubos Na Today
                        </span>
                      )}
                    </div>

                    <h3 className="font-extrabold text-[#2D180A] text-sm sm:text-base">
                      {product.name}
                    </h3>
                    <p className="text-xs text-[#78533A] mt-1 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between">
                    <span className="font-black text-base text-[#2D180A]">
                      ₱{product.price}
                    </span>

                    {product.is_coming_soon ? (
                      <button
                        type="button"
                        onClick={() => setIsWishlistOpen(true)}
                        className="text-xs font-bold text-[#9A3412] bg-amber-50 border border-amber-300 px-2.5 py-1 rounded-xl hover:bg-amber-100 cursor-pointer"
                      >
                        Iboto / Notify
                      </button>
                    ) : !product.in_stock ? (
                      <span className="text-xs text-stone-400 font-semibold">
                        Bukas Ulit
                      </span>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="inline-flex items-center gap-1 bg-[#C84B11] hover:bg-[#A93D0B] text-white text-xs font-extrabold px-3.5 py-1.5 rounded-xl shadow-xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Order
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-2 bg-[#3B1F0E] text-amber-50 rounded-xl px-2.5 py-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, -1)}
                          className="p-0.5 hover:text-amber-300 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-black min-w-4 text-center">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, 1)}
                          className="p-0.5 hover:text-amber-300 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-100/80 border border-amber-200/70 flex items-center justify-center text-3xl shrink-0">
                  {product.emoji}
                </div>
              </div>
            );
          })}
        </section>
      </main>

      {/* Sticky Bottom Bayong / Basket Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 inset-x-0 px-4 z-30">
          <div className="max-w-3xl mx-auto">
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                setIsCheckoutOpen(true);
              }}
              className="w-full bg-[#3B1F0E] hover:bg-[#2D180A] text-[#FFF8EC] rounded-2xl px-5 py-3.5 shadow-xl border border-amber-700/40 flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="bg-[#F59E0B] text-[#2D180A] text-xs font-black px-2.5 py-1 rounded-xl flex items-center gap-1">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {cartCount}
                </div>
                <div className="text-left">
                  <p className="text-sm font-extrabold">
                    Bayong Mo • Libre Hatid sa Unit
                  </p>
                  <p className="text-[11px] text-amber-200/85">
                    Sunshine 100 Towers 1, 2 &amp; 3 • COD / GCash / Bank
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 font-black text-base text-amber-300">
                <span>₱{cartSubtotal}</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Sunshine 100 Condo Checkout Modal */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-[#FFFDF9] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto p-5 space-y-4 border border-amber-200">
            <div className="flex items-center justify-between border-b border-amber-200/70 pb-3">
              <div>
                <h2 className="font-black text-lg text-[#2D180A]">
                  {confirmedOrder
                    ? 'Salamat, Kapitbahay! Nakapila na sa Kusina'
                    : 'Hatid sa Unit • Sunshine 100'}
                </h2>
                <p className="text-xs text-[#1E5631] font-bold">
                  🛵 Free Door-to-Door Condo Delivery • Pioneer St.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] hover:bg-amber-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {confirmedOrder ? (
              <div className="space-y-4 py-2">
                <div className="bg-[#E9F5EC] border border-[#B7DFC2] rounded-2xl p-4 text-center space-y-1">
                  <div className="w-10 h-10 rounded-full bg-[#1E5631] text-white mx-auto flex items-center justify-center">
                    <Check className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-[#1E5631] uppercase">
                    Almusal Order Code
                  </p>
                  <p className="text-2xl font-black text-[#2D180A]">
                    {confirmedOrder.orderCode}
                  </p>
                  <p className="text-xs text-[#4A2B16]">
                    Mainit pang ihahatid sa pinto ng unit mo in{' '}
                    <strong>15–20 mins</strong>!
                  </p>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-[#5C3A21]">
                      Resibo / Order Slip (Optional i-send sa Viber)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText('slip', confirmedOrder.summaryText)
                      }
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-[#C84B11] hover:text-[#9A3412] cursor-pointer"
                    >
                      {copiedField === 'slip' ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Nakopya!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Copy Slip
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="text-xs text-[#2D180A] whitespace-pre-wrap font-mono bg-white p-3 rounded-xl border border-amber-200">
                    {confirmedOrder.summaryText}
                  </pre>
                  <p className="text-[11px] text-[#78533A] mt-2">
                    Sinag S100 Viber / SMS:{' '}
                    <strong>{paymentConfig.viberNumber}</strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    setIsCheckoutOpen(false);
                  }}
                  className="w-full bg-[#3B1F0E] text-amber-50 font-extrabold py-3 rounded-2xl text-sm cursor-pointer"
                >
                  Balik sa Almusal Menu
                </button>
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder} className="space-y-4">
                {/* Bayong Summary */}
                <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-3.5 space-y-2">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span>{item.product.emoji}</span>
                        <span className="font-semibold text-[#2D180A]">
                          {item.quantity}x {item.product.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-[#2D180A]">
                          ₱{item.product.price * item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, -1)}
                          className="text-xs text-[#9C7254] hover:text-red-600 px-1 font-bold"
                        >
                          −
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="border-t border-amber-200 pt-2 flex items-center justify-between text-xs text-[#1E5631] font-bold">
                    <span>Sunshine 100 Unit-to-Unit Hatid</span>
                    <span>LIBRE (₱0)</span>
                  </div>
                  <div className="flex items-center justify-between text-base font-black text-[#2D180A]">
                    <span>Kabuuan (Total)</span>
                    <span>₱{cartSubtotal}</span>
                  </div>
                </div>

                {/* Tower & Unit Selector */}
                <div className="space-y-2.5">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-[#78533A] flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" /> Sunshine 100 Tower &amp; Unit
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Tower 1', 'Tower 2', 'Tower 3'] as SunshineTower[]).map(
                      (t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTower(t)}
                          className={`py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                            tower === t
                              ? 'bg-[#C84B11] text-white border-[#C84B11]'
                              : 'bg-white text-[#5C3A21] border-amber-200'
                          }`}
                        >
                          {t}
                        </button>
                      )
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={unitNumber}
                      onChange={(e) => setUnitNumber(e.target.value)}
                      placeholder="Unit # (hal. 1812)"
                      className="bg-white border border-amber-200 rounded-xl px-3 py-2.5 text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Pangalan / Nickname"
                      className="bg-white border border-amber-200 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>

                  <input
                    type="tel"
                    required
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="Mobile / Viber # (0917...)"
                    className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2.5 text-sm"
                  />
                </div>

                {/* Door Drop-off Preference */}
                <div className="space-y-2">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-[#78533A] flex items-center gap-1">
                    <DoorOpen className="w-3.5 h-3.5" /> Paano Ihahatid sa Pinto?
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDropoff('hand_to_me')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border text-left cursor-pointer ${
                        dropoff === 'hand_to_me'
                          ? 'bg-[#3B1F0E] text-amber-50 border-[#3B1F0E]'
                          : 'bg-white text-[#5C3A21] border-amber-200'
                      }`}
                    >
                      👋 Kumatok / Iabot sa akin
                    </button>
                    <button
                      type="button"
                      onClick={() => setDropoff('leave_at_door')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border text-left cursor-pointer ${
                        dropoff === 'leave_at_door'
                          ? 'bg-[#3B1F0E] text-amber-50 border-[#3B1F0E]'
                          : 'bg-white text-[#5C3A21] border-amber-200'
                      }`}
                    >
                      🤫 Iwan lang sa pinto
                    </button>
                  </div>
                </div>

                {/* Quick Silog / Kusina Preferences */}
                <div className="space-y-2">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-[#78533A]">
                    🍳 Kusina Request (One-tap)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SILOG_REQUESTS.map((chip) => {
                      const active = notes.includes(chip);
                      return (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => toggleQuickNote(chip)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition cursor-pointer ${
                            active
                              ? 'bg-amber-200 text-[#2D180A] border-amber-400'
                              : 'bg-white text-[#78533A] border-amber-200 hover:bg-amber-50'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {chip}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Iba pang bilin (hal. bawas tamis sa barako, dagdag suka)"
                    className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                {/* Payment Channel Selector */}
                <div className="space-y-2.5">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-[#78533A] flex items-center gap-1">
                    <Wallet className="w-3.5 h-3.5" /> Paraan ng Bayad
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'cod', label: '💵 COD' },
                      { id: 'gcash', label: '📱 GCash' },
                      { id: 'bank_transfer', label: '🏦 Bank' },
                    ].map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id as PaymentMethod)}
                        className={`py-2.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                          paymentMethod === pm.id
                            ? 'bg-[#1E5631] text-white border-[#1E5631]'
                            : 'bg-white text-[#5C3A21] border-amber-200'
                        }`}
                      >
                        {pm.label}
                      </button>
                    ))}
                  </div>

                  {paymentMethod === 'cod' && (
                    <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 space-y-2">
                      <p className="text-xs text-[#5C3A21] font-semibold">
                        Magkano ang perang ibabayad para may handang panukli?
                      </p>
                      <div className="flex items-center gap-2 flex-wrap">
                        {['', '500', '1000'].map((bill) => (
                          <button
                            key={bill || 'exact'}
                            type="button"
                            onClick={() => setCodChangeFor(bill)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                              codChangeFor === bill
                                ? 'bg-[#3B1F0E] text-amber-50 border-[#3B1F0E]'
                                : 'bg-white text-[#5C3A21] border-amber-200'
                            }`}
                          >
                            {bill ? `May ₱${bill} bill` : 'Sakto / Exact Cash'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'gcash' && (
                    <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-extrabold text-sky-950">
                            GCash: {paymentConfig.gcashNumber}
                          </p>
                          <p className="text-sky-800">{paymentConfig.gcashName}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            copyText('gcash', paymentConfig.gcashNumber)
                          }
                          className="bg-white border border-sky-200 px-2.5 py-1 rounded-lg font-bold text-sky-900 inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedField === 'gcash' ? (
                            <>
                              <Check className="w-3 h-3" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copy #
                            </>
                          )}
                        </button>
                      </div>
                      <input
                        type="text"
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        placeholder="Last 4 digits ng GCash Ref # (o send sa Viber)"
                        className="w-full bg-white border border-sky-200 rounded-lg px-3 py-2 text-xs"
                      />
                    </div>
                  )}

                  {paymentMethod === 'bank_transfer' && (
                    <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-extrabold text-indigo-950">
                          {paymentConfig.bankDetails}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            copyText('bank', paymentConfig.bankDetails)
                          }
                          className="shrink-0 bg-white border border-indigo-200 px-2.5 py-1 rounded-lg font-bold text-indigo-900 inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedField === 'bank' ? (
                            <>
                              <Check className="w-3 h-3" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                      <input
                        type="text"
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        placeholder="InstaPay Ref # (o send screenshot sa Viber)"
                        className="w-full bg-white border border-indigo-200 rounded-lg px-3 py-2 text-xs"
                      />
                    </div>
                  )}
                </div>

                {orderError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                    {orderError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isPending || cart.length === 0}
                  className="w-full bg-[#C84B11] hover:bg-[#A93D0B] disabled:opacity-60 text-white font-black py-3.5 rounded-2xl text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isPending
                    ? 'Pinapadala na sa Kusina...'
                    : `I-order na ang Almusal • ₱${cartSubtotal}`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Sari-Sari Tindahan Neighbor Wishlist Modal */}
      {isWishlistOpen && (
        <div className="fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-[#FFFDF9] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl max-h-[88vh] overflow-y-auto p-5 space-y-4 border border-amber-200">
            <div className="flex items-center justify-between border-b border-amber-200/70 pb-3">
              <div>
                <h2 className="font-black text-lg text-[#2D180A]">
                  🏪 Tindahan Wishlist ng Kapitbahay
                </h2>
                <p className="text-xs text-[#78533A]">
                  Iboto o i-request ang sari-sari items na gusto mong ma-stock sa Sunshine 100
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsWishlistOpen(false)}
                className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddWishlist} className="space-y-2.5">
              <div className="flex gap-2">
                <select
                  value={wishTower}
                  onChange={(e) => setWishTower(e.target.value as SunshineTower)}
                  className="border border-amber-200 rounded-xl px-2.5 py-2 text-xs font-bold bg-amber-50 text-[#2D180A]"
                >
                  <option value="Tower 1">Tower 1</option>
                  <option value="Tower 2">Tower 2</option>
                  <option value="Tower 3">Tower 3</option>
                </select>
                <input
                  type="text"
                  value={newWishItem}
                  onChange={(e) => setNewWishItem(e.target.value)}
                  placeholder="Hal. Toyo/suka, SkyFlakes, Yakult, mantika..."
                  className="flex-1 bg-white border border-amber-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#3B1F0E] hover:bg-[#2D180A] text-amber-100 font-extrabold py-2.5 rounded-xl text-xs cursor-pointer"
              >
                + Idagdag sa Listahan ng Tindahan
              </button>
            </form>

            <div className="space-y-2">
              {wishlist.map((item) => {
                const voted = Boolean(upvotedIds[item.id]);
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-amber-200 rounded-xl p-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#2D180A]">
                        {item.item_name}
                      </p>
                      <p className="text-[11px] text-[#78533A]">
                        Request mula sa {item.requested_by_tower}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUpvote(item.id)}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                        voted
                          ? 'bg-[#E9F5EC] text-[#1E5631] border-[#B7DFC2]'
                          : 'bg-amber-50 text-[#5C3A21] border-amber-200 hover:bg-amber-100'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      {item.votes}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
