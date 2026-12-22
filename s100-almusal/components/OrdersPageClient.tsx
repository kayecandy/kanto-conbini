'use client';

import React, { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  LogOut,
  MessageCircle,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { CustomerProfile, OrderRecord, OrderStatus } from '@/lib/types';
import {
  Language,
  LANGUAGE_STORAGE_KEY,
  STOREFRONT_COPY,
} from '@/lib/i18n';
import { formatOrderItemOptions } from '@/lib/options';
import { logoutCustomerAction } from '@/app/actions/auth';
import {
  completeMyOrderAction,
  updateMyOrderPaymentAction,
} from '@/app/actions/store';
import { CustomerLoginForm, OtpVerifyBox } from '@/components/CustomerModals';
import { FloatingInput } from '@/components/FloatingField';
import LiveChatWidget, { LiveChatTrigger } from '@/components/LiveChatWidget';
import { useLockBodyScroll } from '@/lib/useLockBodyScroll';

interface OrdersPageClientProps {
  initialProfile: CustomerProfile | null;
  initialOrders: OrderRecord[];
  initialIsLoggedIn: boolean;
  initialIsAdmin: boolean;
  initialUserId: string | null;
  initialSelectedOrderCode?: string | null;
  hasNetworkError: boolean;
  paymentConfig: {
    gcashNumber: string;
    gcashName: string;
    bankDetails: string;
    viberNumber: string;
  };
}

const STATUS_BADGE_STYLES: Record<OrderStatus, string> = {
  to_pay: 'bg-rose-100 text-rose-900 border-rose-200',
  pending: 'bg-amber-100 text-amber-950 border-amber-200',
  preparing: 'bg-orange-100 text-orange-950 border-orange-200',
  out_for_delivery: 'bg-sky-100 text-sky-950 border-sky-200',
  delivered: 'bg-emerald-100 text-emerald-950 border-emerald-200',
  complete: 'bg-teal-100 text-teal-950 border-teal-200',
  cancelled: 'bg-stone-200 text-stone-600 border-stone-300',
};

export default function OrdersPageClient({
  initialProfile,
  initialOrders,
  initialIsLoggedIn,
  initialIsAdmin,
  initialUserId,
  initialSelectedOrderCode = null,
  hasNetworkError,
  paymentConfig,
}: OrdersPageClientProps) {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>('tl');
  const [isLoggedIn, setIsLoggedIn] = useState(initialIsLoggedIn);
  const [profile, setProfile] = useState<CustomerProfile | null>(initialProfile);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(() => {
    if (!initialSelectedOrderCode) return null;
    const match = initialOrders.find(
      (o) =>
        o.order_code.toLowerCase() === initialSelectedOrderCode.toLowerCase()
    );
    return match?.id ?? null;
  });

  // Payment update state per order
  const [refInputs, setRefInputs] = useState<Record<string, string>>({});
  const [methodInputs, setMethodInputs] = useState<
    Record<string, 'gcash' | 'bank_transfer'>
  >({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [chatTrigger, setChatTrigger] = useState<LiveChatTrigger | null>(null);
  const [isPending, startTransition] = useTransition();

  const t = STOREFRONT_COPY[language];
  const selectedOrder =
    orders.find((o) => o.id === selectedOrderId) ?? null;

  useLockBodyScroll(Boolean(selectedOrder));

  function closeOrderModal() {
    setSelectedOrderId(null);
    if (typeof window !== 'undefined' && window.location.search.includes('order=')) {
      router.replace('/orders', { scroll: false });
    }
  }

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'en' || saved === 'tl') setLanguage(saved);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  // Live Realtime status updates for the customer's own orders
  useEffect(() => {
    const activeUserId = profile?.user_id || initialUserId;
    if (!isLoggedIn || !activeUserId) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`customer-orders-${activeUserId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${activeUserId}`,
        },
        () => {
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isLoggedIn, profile?.user_id, initialUserId, router]);

  function selectLanguage(nextLang: Language) {
    setLanguage(nextLang);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage errors
    }
  }

  async function handleCopy(key: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1800);
  }

  function handleLogout() {
    startTransition(async () => {
      await logoutCustomerAction();
      setIsLoggedIn(false);
      setProfile(null);
      setOrders([]);
      router.refresh();
    });
  }

  function handleAttachReference(order: OrderRecord) {
    const ref = (refInputs[order.id] || '').trim();
    if (!ref) return;
    const method =
      methodInputs[order.id] ||
      (order.payment_method === 'gcash' ? 'gcash' : 'bank_transfer');
    setActionError(null);

    startTransition(async () => {
      const res = await updateMyOrderPaymentAction({
        orderId: order.id,
        mode: 'reference',
        paymentMethod: method,
        paymentReference: ref,
      });
      if (!res.success) {
        setActionError(res.error || 'Failed to update payment.');
        return;
      }
      if (res.orders) setOrders(res.orders);
      router.refresh();
    });
  }

  function handleSwitchToCod(order: OrderRecord) {
    setActionError(null);
    startTransition(async () => {
      const res = await updateMyOrderPaymentAction({
        orderId: order.id,
        mode: 'cod',
        codChangeFor: null,
      });
      if (!res.success) {
        setActionError(res.error || 'Failed to switch to COD.');
        return;
      }
      if (res.orders) setOrders(res.orders);
      router.refresh();
    });
  }

  return (
    <div className="min-h-screen pb-16">
      {hasNetworkError && (
        <div
          role="alert"
          className="bg-red-700 text-white text-xs px-4 py-2.5 flex items-center justify-center gap-3 border-b border-red-800"
        >
          <span className="font-semibold">⚠️ {t.networkErrorBanner}</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="shrink-0 bg-white text-red-800 hover:bg-red-50 font-extrabold px-2.5 py-1 rounded-lg text-[11px] cursor-pointer"
          >
            {t.retryBtn}
          </button>
        </div>
      )}

      {/* Header */}
      <header className="bg-[#FFFDF8]/95 backdrop-blur border-b border-amber-200/80 sticky top-0 z-30">
        <div className="h-2 w-full bg-[repeating-linear-gradient(90deg,#C84B11_0px,#C84B11_24px,#F59E0B_24px,#F59E0B_48px,#1E5631_48px,#1E5631_72px)]" />
        <div className="max-w-3xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link
              href="/"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-white flex items-center justify-center shadow-sm ring-2 ring-amber-200 shrink-0"
            >
              <Sun className="w-5 h-5 fill-amber-100 text-white" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-black text-base sm:text-lg tracking-tight text-[#2D180A] truncate">
                {t.myOrdersTitle}
              </h1>
              <Link
                href="/"
                className="text-xs font-bold text-[#C84B11] hover:underline inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3 h-3" /> {t.backToStorefront}
              </Link>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 shrink-0 ml-auto">
            <div
              role="group"
              aria-label="Language selector"
              className="inline-flex items-center bg-amber-50 border border-amber-200 rounded-xl p-0.5 text-[11px] font-extrabold"
            >
              <button
                type="button"
                onClick={() => selectLanguage('en')}
                className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                  language === 'en'
                    ? 'bg-[#C84B11] text-white'
                    : 'text-[#5C3A21] hover:text-[#2D180A]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => selectLanguage('tl')}
                className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                  language === 'tl'
                    ? 'bg-[#C84B11] text-white'
                    : 'text-[#5C3A21] hover:text-[#2D180A]'
                }`}
              >
                TL
              </button>
            </div>

            {initialIsAdmin && (
              <Link
                href="/admin"
                className="text-xs font-semibold text-[#5C3A21] hover:text-[#2D180A] bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5"
              >
                {t.adminLink}
              </Link>
            )}

            {isLoggedIn && (
              <button
                type="button"
                onClick={handleLogout}
                disabled={isPending}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#78533A] hover:text-[#2D180A] bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-xl cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> {t.logoutBtn}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-6 space-y-5">
        {!isLoggedIn ? (
          <div className="bg-white border border-amber-200 rounded-3xl p-6 max-w-sm mx-auto shadow-xs space-y-4">
            <div>
              <h2 className="font-black text-lg text-[#2D180A]">
                {t.loginModalTitle}
              </h2>
              <p className="text-xs text-[#78533A] mt-0.5">
                {t.loginModalSubtitle}
              </p>
            </div>

            <CustomerLoginForm
              language={language}
              onLoggedIn={(prof, loadedOrders) => {
                setIsLoggedIn(true);
                setProfile(prof);
                setOrders(loadedOrders);
                router.refresh();
              }}
            />
          </div>
        ) : (
          <>
            {/* Customer Summary Bar */}
            <div className="bg-white border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-black text-base text-[#2D180A]">
                    {profile ? `@${profile.username}` : t.myOrdersTitle}
                  </p>
                  {profile?.phone_verified && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#E9F5EC] text-[#1E5631] border border-[#B7DFC2] px-2 py-0.5 rounded-full">
                      <ShieldCheck className="w-3 h-3" /> {t.otpVerifiedBadge}
                    </span>
                  )}
                </div>
                {profile && (
                  <p className="text-xs text-[#78533A] mt-0.5">
                    {profile.full_name} • {profile.tower}, Unit {profile.unit_number} •{' '}
                    {profile.contact_number}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => router.refresh()}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C3A21] bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-xl cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> {t.refreshOrdersBtn}
              </button>
            </div>

            {/* OTP Verification Banner if not verified */}
            {profile && !profile.phone_verified && (
              <OtpVerifyBox
                language={language}
                onVerified={() =>
                  setProfile((prev) =>
                    prev ? { ...prev, phone_verified: true } : prev
                  )
                }
              />
            )}

            {actionError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                {actionError}
              </p>
            )}

            {orders.length === 0 ? (
              <div className="bg-white border border-amber-200 rounded-2xl p-8 text-center space-y-3">
                <p className="text-sm text-[#78533A]">{t.myOrdersEmpty}</p>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 bg-[#C84B11] hover:bg-[#A93D0B] text-white text-xs font-extrabold px-4 py-2.5 rounded-xl"
                >
                  {t.backToStorefront}
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const selectedMethod =
                    methodInputs[order.id] ||
                    (order.payment_method === 'gcash'
                      ? 'gcash'
                      : 'bank_transfer');
                  return (
                    <div
                      key={order.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedOrderId(order.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedOrderId(order.id);
                        }
                      }}
                      className="bg-white border border-amber-200 hover:border-amber-400 hover:shadow-md rounded-2xl p-5 space-y-3 shadow-xs transition cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C84B11]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-black text-base text-[#2D180A]">
                              #{order.order_code}
                            </span>
                            <span
                              className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                                STATUS_BADGE_STYLES[order.status]
                              }`}
                            >
                              {t.statusLabels[order.status]}
                            </span>
                          </div>
                          <p className="text-xs text-[#78533A] mt-1">
                            {order.dropoff_preference === 'lobby'
                              ? `${order.tower} Lobby${
                                  order.unit_number &&
                                  order.unit_number !== 'Lobby Pickup'
                                    ? ` • ${order.unit_number}`
                                    : ''
                                }`
                              : `${order.tower} • Unit ${order.unit_number}`}{' '}
                            •{' '}
                            {order.dropoff_preference === 'lobby'
                              ? t.slipDropoffLobby
                              : t.slipDropoffUnit}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-black text-lg text-[#2D180A]">
                            ₱{order.total_amount}
                          </p>
                          <p className="text-[11px] font-bold text-[#78533A] uppercase">
                            {order.payment_method === 'cod'
                              ? 'COD'
                              : order.payment_method === 'gcash'
                              ? `GCash${order.payment_reference ? ` • ${order.payment_reference}` : ''}`
                              : `Bank${order.payment_reference ? ` • ${order.payment_reference}` : ''}`}
                          </p>
                        </div>
                      </div>

                      {order.order_items && order.order_items.length > 0 && (
                        <div className="bg-amber-50/70 border border-amber-200/70 rounded-xl p-3 space-y-1.5 text-xs">
                          {order.order_items.map((item) => {
                            const opt = formatOrderItemOptions(
                              item.options,
                              language
                            );
                            return (
                              <div
                                key={item.id}
                                className="flex justify-between gap-2"
                              >
                                <div>
                                  <span className="font-bold text-[#2D180A]">
                                    {item.quantity}x {item.product_name}
                                  </span>
                                  {opt && (
                                    <p className="text-[11px] text-[#78533A]">
                                      {opt}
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
                            <p className="pt-1 border-t border-amber-200/70 text-[#C84B11] font-semibold">
                              📝 {order.notes}
                            </p>
                          )}
                        </div>
                      )}

                      {order.status === 'to_pay' && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="bg-rose-50/70 border border-rose-200 rounded-xl p-3.5 space-y-2.5 text-xs cursor-default"
                        >
                          <div className="flex items-center gap-1.5 font-extrabold text-rose-950">
                            <Clock className="w-3.5 h-3.5" /> {t.attachRefTitle}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setMethodInputs((prev) => ({
                                  ...prev,
                                  [order.id]: 'gcash',
                                }))
                              }
                              className={`py-2 rounded-lg font-bold border cursor-pointer ${
                                selectedMethod === 'gcash'
                                  ? 'bg-sky-700 text-white border-sky-700'
                                  : 'bg-white text-[#5C3A21] border-amber-200'
                              }`}
                            >
                              📱 GCash
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setMethodInputs((prev) => ({
                                  ...prev,
                                  [order.id]: 'bank_transfer',
                                }))
                              }
                              className={`py-2 rounded-lg font-bold border cursor-pointer ${
                                selectedMethod === 'bank_transfer'
                                  ? 'bg-indigo-700 text-white border-indigo-700'
                                  : 'bg-white text-[#5C3A21] border-amber-200'
                              }`}
                            >
                              🏦 Bank
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-2 bg-white border border-amber-200/80 rounded-lg px-3 py-2 text-[11px]">
                            <span className="font-semibold text-[#2D180A] truncate">
                              {selectedMethod === 'gcash'
                                ? `${paymentConfig.gcashNumber} (${paymentConfig.gcashName})`
                                : paymentConfig.bankDetails}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(
                                  `${order.id}-${selectedMethod}`,
                                  selectedMethod === 'gcash'
                                    ? paymentConfig.gcashNumber
                                    : paymentConfig.bankDetails
                                )
                              }
                              className="shrink-0 inline-flex items-center gap-1 font-bold text-[#C84B11] cursor-pointer"
                            >
                              {copiedId === `${order.id}-${selectedMethod}` ? (
                                <>
                                  <Check className="w-3 h-3" /> {t.copied}
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" /> {t.copy}
                                </>
                              )}
                            </button>
                          </div>

                          <div className="flex gap-2">
                            <FloatingInput
                              type="text"
                              compact
                              containerClassName="flex-1"
                              value={refInputs[order.id] || ''}
                              onChange={(e) =>
                                setRefInputs((prev) => ({
                                  ...prev,
                                  [order.id]: e.target.value,
                                }))
                              }
                              label={
                                selectedMethod === 'gcash'
                                  ? t.gcashRefPlaceholder
                                  : t.bankRefPlaceholder
                              }
                              className="rounded-lg"
                            />
                            <button
                              type="button"
                              disabled={
                                isPending ||
                                !(refInputs[order.id] || '').trim()
                              }
                              onClick={() => handleAttachReference(order)}
                              className="bg-[#1E5631] hover:bg-[#164225] disabled:opacity-50 text-white font-extrabold px-4 py-2 rounded-lg cursor-pointer"
                            >
                              {isPending
                                ? t.updatingPayment
                                : t.attachRefSubmit}
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleSwitchToCod(order)}
                            className="text-[11px] font-bold text-[#78533A] hover:text-[#2D180A] underline cursor-pointer"
                          >
                            {t.switchToCodBtn}
                          </button>
                        </div>
                      )}

                      <div className="pt-1 border-t border-amber-100 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#78533A]">
                          <ReceiptText className="w-3.5 h-3.5" />
                          <span>
                            {language === 'tl'
                              ? 'Tingnan ang Detalye'
                              : 'View Details'}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setChatTrigger({
                              orderCode: order.order_code,
                              nonce: Date.now(),
                            });
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#C84B11] hover:text-[#9A3412] cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{t.messageKitchenLink}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      {/* Order Confirmation / Detail Modal (shown after checkout redirect & when clicking any order) */}
      {selectedOrder && (() => {
        const isToPay = selectedOrder.status === 'to_pay';
        return (
          <div
            role="dialog"
            aria-modal="true"
            onClick={closeOrderModal}
            className="fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FFFDF9] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto p-5 space-y-4 border border-amber-200 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-amber-200/70 pb-3">
                <div>
                  <h2 className="font-black text-lg text-[#2D180A]">
                    {isToPay ? t.checkoutToPayTitle : t.checkoutConfirmedTitle}
                  </h2>
                  <p className="text-xs text-[#1E5631] font-bold">
                    {t.checkoutSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeOrderModal}
                  aria-label="Close"
                  className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] hover:bg-amber-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 py-1">
                {isToPay ? (
                  <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 text-center space-y-2">
                    <div className="w-10 h-10 rounded-full bg-amber-500 text-white mx-auto flex items-center justify-center">
                      <Clock className="w-5 h-5" />
                    </div>
                    <span className="inline-block text-[11px] font-black uppercase tracking-wide bg-amber-200 text-[#3B1F0E] px-2.5 py-0.5 rounded-full">
                      {t.orderToPayBadge}
                    </span>
                    <p className="text-2xl font-black text-[#2D180A]">
                      {selectedOrder.order_code}
                    </p>
                    <p className="text-xs text-[#4A2B16] leading-relaxed font-medium">
                      {t.orderToPayReminder}
                    </p>
                  </div>
                ) : (
                  <div className="bg-[#E9F5EC] border border-[#B7DFC2] rounded-2xl p-4 text-center space-y-1.5">
                    <div className="w-10 h-10 rounded-full bg-[#1E5631] text-white mx-auto flex items-center justify-center">
                      <Check className="w-5 h-5" />
                    </div>
                    <span
                      className={`inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                        STATUS_BADGE_STYLES[selectedOrder.status]
                      }`}
                    >
                      {t.statusLabels[selectedOrder.status]}
                    </span>
                    <p className="text-2xl font-black text-[#2D180A]">
                      {selectedOrder.order_code}
                    </p>
                    <p className="text-xs text-[#4A2B16]">
                      {t.orderEtaPrefix} <strong>{t.orderEtaTime}</strong>
                      {t.orderEtaSuffix}
                    </p>
                  </div>
                )}

                {profile && !profile.phone_verified && (
                  <OtpVerifyBox
                    language={language}
                    onVerified={() => {
                      setProfile((prev) =>
                        prev ? { ...prev, phone_verified: true } : prev
                      );
                      router.refresh();
                    }}
                  />
                )}

                {selectedOrder.status === 'delivered' && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      setActionError(null);
                      startTransition(async () => {
                        const res = await completeMyOrderAction(selectedOrder.id);
                        if (!res.success) {
                          setActionError(res.error || 'Could not complete order.');
                          return;
                        }
                        if (res.orders) setOrders(res.orders);
                        router.refresh();
                      });
                    }}
                    className="w-full bg-[#1E5631] hover:bg-[#164225] disabled:opacity-60 text-white font-extrabold py-3 rounded-2xl text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>
                      {isPending
                        ? t.trackerCompletingOrder
                        : t.trackerCompleteOrderBtn}
                    </span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const code = selectedOrder.order_code;
                      closeOrderModal();
                      setChatTrigger({ orderCode: code, nonce: Date.now() });
                    }}
                    className="w-full bg-[#C84B11] hover:bg-[#A93D0B] text-white font-extrabold py-3 rounded-2xl text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{t.messageKitchenLink}</span>
                  </button>
                  <Link
                    href="/"
                    onClick={closeOrderModal}
                    className="w-full bg-[#3B1F0E] hover:bg-[#2D180A] text-amber-50 font-extrabold py-3 rounded-2xl text-sm text-center"
                  >
                    {t.backToMenu}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <LiveChatWidget language={language} openTrigger={chatTrigger} />
    </div>
  );
}
