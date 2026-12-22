'use client';

import React, { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Bike,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Flame,
  MessageCircle,
  PanelBottomClose,
  Upload,
  X,
} from 'lucide-react';
import { OrderRecord, Product } from '@/lib/types';
import { Language, STOREFRONT_COPY } from '@/lib/i18n';
import { formatOrderItemOptions } from '@/lib/options';
import { updateMyOrderPaymentAction } from '@/app/actions/store';
import { FloatingInput } from '@/components/FloatingField';
import { useLockBodyScroll } from '@/lib/useLockBodyScroll';

interface ActiveOrderTrackerBarProps {
  activeOrders: OrderRecord[];
  products?: Product[];
  language: Language;
  paymentConfig: {
    gcashNumber: string;
    gcashName: string;
    bankDetails: string;
    viberNumber: string;
  };
  onMessageKitchen: (orderCode: string) => void;
  onOrdersUpdated: (orders: OrderRecord[]) => void;
  onVisibilityChange?: (state: 'expanded' | 'minimized' | 'hidden') => void;
}

type StepState = 'completed' | 'current' | 'upcoming';

interface TrackerStep {
  key: string;
  label: string;
  sublabel?: string;
  state: StepState;
}

function buildSteps(order: OrderRecord, language: Language): TrackerStep[] {
  const t = STOREFRONT_COPY[language];
  const includePaymentStep =
    order.status === 'to_pay' || order.payment_method !== 'cod';

  if (includePaymentStep) {
    const isToPay = order.status === 'to_pay';
    const isPending = order.status === 'pending';
    const isPreparing = order.status === 'preparing';
    const isOut = order.status === 'out_for_delivery';

    return [
      {
        key: 'placed',
        label: t.trackerStepPlaced,
        state: 'completed',
      },
      {
        key: 'payment',
        label: isToPay ? t.trackerStepPaymentPending : t.trackerStepPaymentSent,
        sublabel: isToPay ? t.trackerStepPaymentSub : undefined,
        state: isToPay ? 'current' : 'completed',
      },
      {
        key: 'preparing',
        label: t.trackerStepPreparing,
        state: isToPay
          ? 'upcoming'
          : isPending
          ? 'current'
          : isPreparing
          ? 'current'
          : 'completed',
      },
      {
        key: 'on_the_way',
        label: t.trackerStepOnTheWay,
        state: isOut ? 'current' : 'upcoming',
      },
      {
        key: 'delivered',
        label: t.trackerStepDelivered,
        state: 'upcoming',
      },
    ];
  }

  // COD orders skip the online payment step
  const isPending = order.status === 'pending';
  const isPreparing = order.status === 'preparing';
  const isOut = order.status === 'out_for_delivery';

  return [
    {
      key: 'placed',
      label: t.trackerStepPlaced,
      state: isPending ? 'current' : 'completed',
    },
    {
      key: 'preparing',
      label: t.trackerStepPreparing,
      state: isPreparing ? 'current' : isOut ? 'completed' : 'upcoming',
    },
    {
      key: 'on_the_way',
      label: t.trackerStepOnTheWay,
      state: isOut ? 'current' : 'upcoming',
    },
    {
      key: 'delivered',
      label: t.trackerStepDelivered,
      state: 'upcoming',
    },
  ];
}

function formatLocationShort(order: OrderRecord): string {
  if (order.dropoff_preference === 'lobby') {
    const unitNote =
      order.unit_number && order.unit_number !== 'Lobby Pickup'
        ? `, ${order.unit_number}`
        : '';
    return `${order.tower} Lobby${unitNote}`;
  }
  return `${order.tower}, Unit ${order.unit_number}`;
}

export default function ActiveOrderTrackerBar({
  activeOrders,
  products = [],
  language,
  paymentConfig,
  onMessageKitchen,
  onOrdersUpdated,
  onVisibilityChange,
}: ActiveOrderTrackerBarProps) {
  const router = useRouter();
  const t = STOREFRONT_COPY[language];

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Tinder-style card deck swipe state (mobile & button order switching)
  type SwipePhase = 'idle' | 'dragging' | 'exiting-left' | 'exiting-right' | 'entering';
  const touchStartRef = useRef<{
    x: number;
    y: number;
    time: number;
    locked: 'none' | 'horizontal' | 'vertical';
  } | null>(null);
  const suppressNextClickRef = useRef(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [dragX, setDragX] = useState(0);
  const [swipePhase, setSwipePhase] = useState<SwipePhase>('idle');
  const [peekDirection, setPeekDirection] = useState<'left' | 'right'>('left');

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, []);

  // Quick Attach Payment Modal state
  const [paymentModalOrder, setPaymentModalOrder] =
    useState<OrderRecord | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'gcash' | 'bank_transfer'>(
    'gcash'
  );
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useLockBodyScroll(Boolean(paymentModalOrder));

  // Keep selectedIndex in bounds when activeOrders changes
  useEffect(() => {
    if (selectedIndex >= activeOrders.length && activeOrders.length > 0) {
      setSelectedIndex(0);
    }
  }, [activeOrders.length, selectedIndex]);

  // Re-open tracker if a brand new active order appears while dismissed
  const latestOrderId = activeOrders[0]?.id ?? null;
  const [lastSeenOrderId, setLastSeenOrderId] = useState<string | null>(
    latestOrderId
  );
  useEffect(() => {
    if (latestOrderId && latestOrderId !== lastSeenOrderId) {
      setLastSeenOrderId(latestOrderId);
      setIsDismissed(false);
      setSelectedIndex(0);
    }
  }, [latestOrderId, lastSeenOrderId]);

  const activeOrder = activeOrders[selectedIndex] ?? activeOrders[0] ?? null;

  const visibilityState: 'expanded' | 'minimized' | 'hidden' =
    !activeOrder || isDismissed
      ? 'hidden'
      : isMinimized
      ? 'minimized'
      : 'expanded';

  useEffect(() => {
    onVisibilityChange?.(visibilityState);
  }, [visibilityState, onVisibilityChange]);

  const productLookups = useMemo(() => {
    const byId = new Map<string, Product>();
    const byName = new Map<string, Product>();
    for (const p of products) {
      byId.set(p.id, p);
      byName.set(p.name.trim().toLowerCase(), p);
    }
    return { byId, byName };
  }, [products]);

  if (!activeOrder || isDismissed) {
    return null;
  }

  const isToPay = activeOrder.status === 'to_pay';

  function openPaymentModal(order: OrderRecord) {
    setPaymentModalOrder(order);
    setPaymentMethod(
      order.payment_method === 'bank_transfer' ? 'bank_transfer' : 'gcash'
    );
    setPaymentRef(order.payment_reference || '');
    setPaymentError(null);
  }

  async function handleCopy(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handleSubmitPaymentRef(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentModalOrder) return;
    const trimmed = paymentRef.trim();
    if (!trimmed) return;
    setPaymentError(null);

    startTransition(async () => {
      const res = await updateMyOrderPaymentAction({
        orderId: paymentModalOrder.id,
        mode: 'reference',
        paymentMethod,
        paymentReference: trimmed,
      });
      if (!res.success) {
        setPaymentError(res.error || 'Could not update payment reference.');
        return;
      }
      if (res.orders) onOrdersUpdated(res.orders);
      setPaymentModalOrder(null);
      setPaymentRef('');
      router.refresh();
    });
  }

  function handleSwitchToCod() {
    if (!paymentModalOrder) return;
    setPaymentError(null);

    startTransition(async () => {
      const res = await updateMyOrderPaymentAction({
        orderId: paymentModalOrder.id,
        mode: 'cod',
        codChangeFor: null,
      });
      if (!res.success) {
        setPaymentError(res.error || 'Could not switch to COD.');
        return;
      }
      if (res.orders) onOrdersUpdated(res.orders);
      setPaymentModalOrder(null);
      router.refresh();
    });
  }

  function commitSwipe(direction: 'left' | 'right', targetIndex?: number) {
    if (
      activeOrders.length <= 1 ||
      swipePhase === 'exiting-left' ||
      swipePhase === 'exiting-right'
    ) {
      return;
    }

    const nextIdx =
      typeof targetIndex === 'number'
        ? targetIndex
        : direction === 'left'
        ? (selectedIndex + 1) % activeOrders.length
        : (selectedIndex - 1 + activeOrders.length) % activeOrders.length;

    setPeekDirection(direction);
    setSwipePhase(direction === 'left' ? 'exiting-left' : 'exiting-right');

    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    exitTimerRef.current = setTimeout(() => {
      setSelectedIndex(nextIdx);
      setDragX(0);
      setSwipePhase('entering');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setSwipePhase('idle');
        });
      });
    }, 220);
  }

  function handleTouchStart(e: React.TouchEvent) {
    if (
      activeOrders.length <= 1 ||
      e.touches.length !== 1 ||
      swipePhase === 'exiting-left' ||
      swipePhase === 'exiting-right'
    ) {
      return;
    }
    const touch = e.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      locked: 'none',
    };
    suppressNextClickRef.current = false;
  }

  function handleTouchMove(e: React.TouchEvent) {
    const start = touchStartRef.current;
    if (!start || activeOrders.length <= 1 || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (start.locked === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        start.locked = 'horizontal';
        setSwipePhase('dragging');
      } else {
        start.locked = 'vertical';
        return;
      }
    }

    if (start.locked === 'horizontal') {
      const clamped = Math.max(-240, Math.min(240, dx));
      setDragX(clamped);
      setPeekDirection(clamped < 0 ? 'left' : 'right');
    }
  }

  function handleTouchEnd() {
    const start = touchStartRef.current;
    if (!start) return;

    if (start.locked === 'horizontal') {
      suppressNextClickRef.current = true;
      setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 260);

      const elapsed = Math.max(1, Date.now() - start.time);
      const velocity = Math.abs(dragX) / elapsed; // px per ms
      const shouldCommit =
        Math.abs(dragX) >= 58 || (Math.abs(dragX) >= 26 && velocity >= 0.45);

      if (shouldCommit) {
        commitSwipe(dragX < 0 ? 'left' : 'right');
      } else {
        setDragX(0);
        setSwipePhase('idle');
      }
    }

    touchStartRef.current = null;
  }

  function handleTouchCancel() {
    touchStartRef.current = null;
    setDragX(0);
    setSwipePhase('idle');
  }

  const swipeProgress =
    swipePhase === 'exiting-left' || swipePhase === 'exiting-right'
      ? 1
      : swipePhase === 'dragging'
      ? Math.min(1, Math.abs(dragX) / 140)
      : 0;

  const frontCardStyle: React.CSSProperties | undefined = (() => {
    if (activeOrders.length <= 1) return undefined;

    if (swipePhase === 'dragging') {
      const rotateDeg = Math.max(-14, Math.min(14, dragX * 0.055));
      const liftY = -Math.min(10, Math.abs(dragX) * 0.04);
      const opacity = Math.max(0.75, 1 - swipeProgress * 0.22);
      return {
        transform: `translate3d(${dragX}px, ${liftY}px, 0) rotate(${rotateDeg}deg)`,
        opacity,
        transformOrigin: '50% 85%',
        transition: 'none',
        willChange: 'transform, opacity',
      };
    }

    if (swipePhase === 'exiting-left' || swipePhase === 'exiting-right') {
      const dir = swipePhase === 'exiting-left' ? -1 : 1;
      return {
        transform: `translate3d(${dir * 115}%, -18px, 0) rotate(${dir * 15}deg)`,
        opacity: 0,
        transformOrigin: '50% 85%',
        transition:
          'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out',
        willChange: 'transform, opacity',
      };
    }

    if (swipePhase === 'entering') {
      return {
        transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1)',
        opacity: 1,
        transformOrigin: '50% 85%',
        transition: 'none',
      };
    }

    return {
      transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1)',
      opacity: 1,
      transformOrigin: '50% 85%',
      transition:
        'transform 280ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 220ms ease-out',
    };
  })();

  const peekOrderIndex =
    activeOrders.length > 1
      ? peekDirection === 'left'
        ? (selectedIndex + 1) % activeOrders.length
        : (selectedIndex - 1 + activeOrders.length) % activeOrders.length
      : null;
  const peekOrder =
    peekOrderIndex !== null ? activeOrders[peekOrderIndex] : null;

  const backCardScale = 0.96 + swipeProgress * 0.04;
  const backCardTranslateY = 8 - swipeProgress * 8;
  const backCardOpacity = 0.85 + swipeProgress * 0.15;
  const backCardStyle: React.CSSProperties = {
    transform: `translate3d(0, ${backCardTranslateY}px, 0) scale(${backCardScale})`,
    opacity: backCardOpacity,
    transition:
      swipePhase === 'dragging' || swipePhase === 'entering'
        ? 'none'
        : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out',
    willChange: 'transform, opacity',
  };

  // Minimized floating pill view
  if (isMinimized) {
    return (
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        style={frontCardStyle}
        className={`pointer-events-auto inline-flex items-center gap-2 bg-gradient-to-b from-[#FFFDF7] to-[#FFF5E0] border border-[#E5C799] rounded-full pl-3.5 pr-2 py-2 shadow-[0_10px_28px_rgba(45,24,10,0.16)] ${
          activeOrders.length > 1 ? 'touch-pan-y select-none' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => {
            if (suppressNextClickRef.current) return;
            setIsMinimized(false);
          }}
          aria-label={t.trackerExpandLabel}
          className="inline-flex items-center gap-2 text-left cursor-pointer"
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                isToPay ? 'bg-amber-500' : 'bg-[#22A055]'
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                isToPay ? 'bg-[#D9531E]' : 'bg-[#22A055]'
              }`}
            />
          </span>
          <span className="text-xs font-black text-[#2D180A]">
            #{activeOrder.order_code}
          </span>
          <span className="text-[11px] font-bold text-[#78533A]">
            •{' '}
            {isToPay
              ? t.trackerStepPaymentPending
              : t.statusLabels[activeOrder.status]}
          </span>
          {activeOrders.length > 1 && (
            <span className="text-[10px] font-extrabold bg-amber-200/80 text-[#5C3A21] px-1.5 py-0.5 rounded-full">
              +{activeOrders.length - 1}
            </span>
          )}
          <ChevronUp className="w-3.5 h-3.5 text-[#9A4E1A]" />
        </button>
        <button
          type="button"
          onClick={() => setIsDismissed(true)}
          aria-label={t.trackerDismissLabel}
          className="p-1 rounded-full text-[#8C684C] hover:text-[#2D180A] hover:bg-amber-200/50 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  function renderOrderCardContent(
    order: OrderRecord,
    orderIdx: number,
    interactive: boolean
  ) {
    const orderIsToPay = order.status === 'to_pay';
    const orderLocationShort = formatLocationShort(order);
    const orderDropoffShort =
      order.dropoff_preference === 'lobby'
        ? t.trackerLobbyPickup
        : t.trackerDeliverToDoor;
    const orderItems = order.order_items || [];
    const orderFirstItem = orderItems[0];
    const orderExtraCount = Math.max(0, orderItems.length - 1);
    const orderItemSummary = orderFirstItem
      ? `${orderFirstItem.quantity}x ${orderFirstItem.product_name}${
          orderExtraCount > 0 ? ` ${t.trackerMoreItems(orderExtraCount)}` : ''
        }`
      : '';
    const orderCaptionText =
      order.status === 'to_pay'
        ? t.trackerCaptionToPay
        : order.status === 'pending'
        ? t.trackerCaptionPending
        : order.status === 'preparing'
        ? t.trackerCaptionPreparing
        : t.trackerCaptionOnTheWay(orderLocationShort);
    const orderSteps = buildSteps(order, language);

    return (
      <>
        {/* Expandable Order Details Drawer */}
        {isDetailsOpen && (
          <div className="border-b border-[#EED9B7] bg-[#FFFDF9]/95 px-4 sm:px-5 py-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-black text-[#2D180A] uppercase tracking-wide">
                #{order.order_code} • {t.statusLabels[order.status]}
              </p>
              {interactive ? (
                <Link
                  href={`/orders?order=${encodeURIComponent(order.order_code)}`}
                  className="text-[11px] font-extrabold text-[#C84B11] hover:text-[#9A3412] underline underline-offset-2 shrink-0"
                >
                  {t.trackerOpenOrdersPage} →
                </Link>
              ) : (
                <span className="text-[11px] font-extrabold text-[#C84B11] underline underline-offset-2 shrink-0">
                  {t.trackerOpenOrdersPage} →
                </span>
              )}
            </div>

            {orderItems.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-[#9A6B49]">
                  {t.trackerOrderItemsLabel}
                </p>
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {orderItems.map((item) => {
                    const optLine = formatOrderItemOptions(item.options);
                    const matchedProduct =
                      (item.product_id
                        ? productLookups.byId.get(item.product_id)
                        : undefined) ||
                      productLookups.byName.get(
                        item.product_name.trim().toLowerCase()
                      );
                    const photoUrl =
                      matchedProduct?.image_url ||
                      matchedProduct?.modal_image_url ||
                      null;
                    const isCutout = Boolean(
                      photoUrl && /\.(png|webp)(\?|$)/i.test(photoUrl)
                    );

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-amber-50/90 border border-amber-200/80 overflow-hidden shrink-0 flex items-center justify-center">
                            {photoUrl ? (
                              <img
                                src={photoUrl}
                                alt={item.product_name}
                                className={`w-full h-full ${
                                  isCutout
                                    ? 'object-contain p-0.5'
                                    : 'object-cover'
                                }`}
                              />
                            ) : (
                              <span className="text-lg leading-none">
                                {matchedProduct?.emoji || '🍳'}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[#2D180A] truncate">
                              {item.quantity}x {item.product_name}
                            </p>
                            {optLine && (
                              <p className="text-[11px] text-[#78533A] leading-snug">
                                {optLine}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="font-extrabold text-[#5C3A21] shrink-0">
                          ₱{Number(item.unit_price) * item.quantity}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pt-2.5 border-t border-amber-200/70 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="space-y-0.5 min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-[#9A6B49]">
                  {order.dropoff_preference === 'lobby'
                    ? t.pickUpAtLabel
                    : t.deliverToLabel}
                </p>
                <p className="text-[11.5px] font-semibold text-[#4A2B16]">
                  📍 {orderLocationShort} ({orderDropoffShort})
                </p>
              </div>

              <div className="space-y-0.5 min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-[#9A6B49]">
                  {t.trackerPaymentLabel}
                </p>
                <p className="text-[11.5px] font-semibold text-[#4A2B16]">
                  💳{' '}
                  {order.payment_method === 'cod'
                    ? 'COD'
                    : order.payment_method === 'gcash'
                    ? 'GCash'
                    : 'Bank Transfer'}
                  {order.payment_reference
                    ? ` • Ref: ${order.payment_reference}`
                    : ''}
                </p>
              </div>

              {order.notes && (
                <div className="sm:col-span-2 space-y-0.5 min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-wider text-[#9A6B49]">
                    {t.trackerNotesLabel}
                  </p>
                  <p className="text-[11.5px] text-[#6B4E37]">
                    📝 {order.notes}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Main Horizontal Tracker Bar (entire area clickable to expand/collapse) */}
        <div
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-expanded={interactive ? isDetailsOpen : undefined}
          onClick={
            interactive
              ? () => {
                  if (suppressNextClickRef.current) return;
                  setIsDetailsOpen((prev) => !prev);
                }
              : undefined
          }
          onKeyDown={
            interactive
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsDetailsOpen((prev) => !prev);
                  }
                }
              : undefined
          }
          className={`px-4 sm:px-5 py-3.5 flex flex-col lg:flex-row lg:items-center gap-3.5 lg:gap-4 ${
            interactive
              ? 'cursor-pointer hover:bg-[#FFF2D8]/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C84B11]'
              : ''
          }`}
        >
          {/* Left: Order Identity, Status Badges & Compact Summary */}
          <div className="min-w-0 lg:w-[270px] xl:w-[290px] shrink-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <p className="text-[13px] font-black tracking-tight text-[#2D180A] uppercase truncate">
                  {t.trackerActiveOrder} • #{order.order_code}
                </p>
                {activeOrders.length > 1 && (
                  <div
                    onClick={interactive ? (e) => e.stopPropagation() : undefined}
                    className="inline-flex items-center gap-0.5 bg-amber-100/90 border border-amber-300/80 rounded-lg px-1 py-0.5 shrink-0"
                  >
                    <button
                      type="button"
                      tabIndex={interactive ? 0 : -1}
                      onClick={
                        interactive
                          ? (e) => {
                              e.stopPropagation();
                              commitSwipe('right');
                            }
                          : undefined
                      }
                      aria-label="Previous active order"
                      className="p-0.5 text-[#5C3A21] hover:text-[#2D180A] cursor-pointer"
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                    <span className="text-[10px] font-black text-[#5C3A21] px-0.5">
                      {orderIdx + 1}/{activeOrders.length}
                    </span>
                    <button
                      type="button"
                      tabIndex={interactive ? 0 : -1}
                      onClick={
                        interactive
                          ? (e) => {
                              e.stopPropagation();
                              commitSwipe('left');
                            }
                          : undefined
                      }
                      aria-label="Next active order"
                      className="p-0.5 text-[#5C3A21] hover:text-[#2D180A] cursor-pointer"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Mobile-only top-right utility controls */}
              <div className="flex lg:hidden items-center gap-1 shrink-0">
                <button
                  type="button"
                  tabIndex={interactive ? 0 : -1}
                  onClick={
                    interactive
                      ? (e) => {
                          e.stopPropagation();
                          setIsMinimized(true);
                        }
                      : undefined
                  }
                  title={t.trackerMinimizeLabel}
                  aria-label={t.trackerMinimizeLabel}
                  className="p-1 rounded-lg text-[#78533A] hover:text-[#2D180A] hover:bg-amber-200/50 cursor-pointer"
                >
                  <PanelBottomClose className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  tabIndex={interactive ? 0 : -1}
                  onClick={
                    interactive
                      ? (e) => {
                          e.stopPropagation();
                          setIsDismissed(true);
                        }
                      : undefined
                  }
                  title={t.trackerDismissLabel}
                  aria-label={t.trackerDismissLabel}
                  className="p-1 rounded-lg text-[#78533A] hover:text-[#2D180A] hover:bg-amber-200/50 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Status & Amount Pills */}
            <div className="flex items-center flex-wrap gap-1.5">
              {orderIsToPay ? (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold px-2 py-0.5 rounded-full bg-[#FCE7B2] text-[#854D0E] border border-[#EAC675]">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  {t.trackerAwaitingRefBadge}
                </span>
              ) : order.status === 'preparing' ? (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold px-2 py-0.5 rounded-full bg-[#FDEBD7] text-[#B84316] border border-[#F3C89C]">
                  <Flame className="w-3 h-3 shrink-0" />
                  {t.statusLabels.preparing}
                </span>
              ) : order.status === 'out_for_delivery' ? (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold px-2 py-0.5 rounded-full bg-[#E6F4FE] text-[#0B5584] border border-[#B2D9F7]">
                  <Bike className="w-3 h-3 shrink-0" />
                  {t.statusLabels.out_for_delivery}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold px-2 py-0.5 rounded-full bg-[#E7F5EC] text-[#1E5631] border border-[#B7DFC2]">
                  <Clock className="w-3 h-3 shrink-0" />
                  {t.statusLabels.pending}
                </span>
              )}

              <span className="inline-flex items-center text-[10.5px] font-extrabold px-2 py-0.5 rounded-full bg-[#F7E8D0] text-[#6B3F1D] border border-[#E5CFA9]">
                {orderIsToPay
                  ? t.trackerToPayPill(order.total_amount)
                  : order.payment_method === 'cod'
                  ? t.trackerCodPill(order.total_amount)
                  : t.trackerPaidPill(order.total_amount)}
              </span>
            </div>

            {/* Compact Single-line Order Summary */}
            <p className="text-[11px] text-[#6B4E37] truncate">
              {orderItemSummary ? `${orderItemSummary} • ` : ''}
              {orderLocationShort} • {orderDropoffShort} • ₱{order.total_amount}
            </p>
          </div>

          {/* Center: Horizontal Progress Stepper + ETA Caption */}
          <div className="flex-1 min-w-0 lg:px-2">
            <div className="flex items-start">
              {orderSteps.map((step, idx) => {
                const isLast = idx === orderSteps.length - 1;
                const connectorFilled = step.state === 'completed';

                return (
                  <div
                    key={step.key}
                    className="flex-1 relative flex flex-col items-center min-w-0"
                  >
                    {/* Connector line to next step */}
                    {!isLast && (
                      <div
                        aria-hidden="true"
                        className={`absolute top-[11px] left-1/2 w-full h-[2px] ${
                          connectorFilled ? 'bg-[#22A055]' : 'bg-[#E4D3B9]'
                        }`}
                      />
                    )}

                    {/* Step Node */}
                    <div className="relative z-10 w-6 h-6 flex items-center justify-center">
                      {step.state === 'completed' ? (
                        <span className="w-5 h-5 rounded-full bg-[#22A055] text-white flex items-center justify-center shadow-[0_1px_4px_rgba(34,160,85,0.3)]">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      ) : step.state === 'current' ? (
                        <span className="w-6 h-6 rounded-full bg-[#E85D25]/18 flex items-center justify-center">
                          <span className="w-4 h-4 rounded-full border-2 border-[#D9531E] bg-[#FFF8EA] flex items-center justify-center">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#D9531E] animate-pulse" />
                          </span>
                        </span>
                      ) : (
                        <span className="w-[18px] h-[18px] rounded-full border-[1.5px] border-[#D6C3A8] bg-[#FFF8EA]" />
                      )}
                    </div>

                    {/* Step Label */}
                    <span
                      className={`mt-1 text-[10px] sm:text-[10.5px] text-center leading-tight px-0.5 ${
                        step.state === 'completed'
                          ? 'font-bold text-[#1E7E34]'
                          : step.state === 'current'
                          ? 'font-extrabold text-[#C84B11]'
                          : 'font-medium text-[#9A8168]'
                      }`}
                    >
                      {step.label}
                    </span>

                    {step.sublabel && (
                      <span className="text-[9.5px] font-semibold text-[#A16207] text-center leading-tight mt-0.5">
                        {step.sublabel}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="mt-2 text-[11px] text-[#6B4E37] text-center font-medium truncate">
              {orderCaptionText}
            </p>
          </div>

          {/* Right: Action Buttons + Desktop Utility Controls */}
          <div className="shrink-0 flex items-center gap-2.5">
            <div className="flex-1 lg:flex-initial flex flex-col items-stretch gap-1.5 lg:min-w-[152px]">
              <div className="flex lg:flex-col gap-1.5">
                {orderIsToPay && (
                  <button
                    type="button"
                    tabIndex={interactive ? 0 : -1}
                    onClick={
                      interactive
                        ? (e) => {
                            e.stopPropagation();
                            openPaymentModal(order);
                          }
                        : undefined
                    }
                    className="flex-1 lg:flex-initial bg-gradient-to-b from-[#E75E26] to-[#CF4614] hover:from-[#D85422] hover:to-[#B83B0F] text-white text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-[0_3px_10px_rgba(207,70,20,0.28)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.trackerAttachPaymentBtn}</span>
                  </button>
                )}

                <button
                  type="button"
                  tabIndex={interactive ? 0 : -1}
                  onClick={
                    interactive
                      ? (e) => {
                          e.stopPropagation();
                          onMessageKitchen(order.order_code);
                        }
                      : undefined
                  }
                  className="flex-1 lg:flex-initial bg-white hover:bg-amber-50 border border-[#E5D1B3] text-[#2D180A] text-xs font-extrabold px-3.5 py-2 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#5C3A21] shrink-0" />
                  <span>{t.trackerMessageKitchenBtn}</span>
                </button>
              </div>

              <button
                type="button"
                tabIndex={interactive ? 0 : -1}
                onClick={
                  interactive
                    ? (e) => {
                        e.stopPropagation();
                        setIsDetailsOpen((prev) => !prev);
                      }
                    : undefined
                }
                className="text-[11px] font-bold text-[#9A4E1A] hover:text-[#C84B11] inline-flex items-center justify-center gap-1 pt-0.5 cursor-pointer"
              >
                <span>
                  {isDetailsOpen ? t.trackerHideDetails : t.trackerViewDetails}
                </span>
                {isDetailsOpen ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Desktop Minimize & Dismiss Controls */}
            <div className="hidden lg:flex items-center gap-1 self-center pl-0.5">
              <button
                type="button"
                tabIndex={interactive ? 0 : -1}
                onClick={
                  interactive
                    ? (e) => {
                        e.stopPropagation();
                        setIsMinimized(true);
                      }
                    : undefined
                }
                title={t.trackerMinimizeLabel}
                aria-label={t.trackerMinimizeLabel}
                className="p-1.5 rounded-lg text-[#78533A] hover:text-[#2D180A] hover:bg-amber-200/60 cursor-pointer transition"
              >
                <PanelBottomClose className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={interactive ? 0 : -1}
                onClick={
                  interactive
                    ? (e) => {
                        e.stopPropagation();
                        setIsDismissed(true);
                      }
                    : undefined
                }
                title={t.trackerDismissLabel}
                aria-label={t.trackerDismissLabel}
                className="p-1.5 rounded-lg text-[#78533A] hover:text-[#2D180A] hover:bg-amber-200/60 cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile swipe pagination dots when multiple active orders exist */}
        {activeOrders.length > 1 && (
          <div className="flex lg:hidden items-center justify-center gap-1.5 pb-2.5 -mt-1">
            {activeOrders.map((dotOrder, idx) => (
              <button
                key={dotOrder.id}
                type="button"
                tabIndex={interactive ? 0 : -1}
                onClick={
                  interactive
                    ? (e) => {
                        e.stopPropagation();
                        if (idx === selectedIndex) return;
                        commitSwipe(idx > selectedIndex ? 'left' : 'right', idx);
                      }
                    : undefined
                }
                aria-label={`View active order ${idx + 1} of ${activeOrders.length}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === orderIdx
                    ? 'w-5 bg-[#D9531E]'
                    : 'w-1.5 bg-[#DFC39B] hover:bg-[#C9A472]'
                }`}
              />
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <div className="relative w-full">
        {/* Stacked Peeking Card Behind (Full Real Next Order Preview) */}
        {peekOrder && peekOrderIndex !== null && (
          <div
            aria-hidden="true"
            style={backCardStyle}
            className="pointer-events-none absolute inset-0 rounded-[20px] bg-gradient-to-b from-[#FFFDF7] to-[#FFF6E3] border border-[#E5C799] shadow-[0_10px_26px_rgba(45,24,10,0.12)] overflow-hidden"
          >
            {renderOrderCardContent(peekOrder, peekOrderIndex, false)}
          </div>
        )}

        {/* Active Front Card */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchCancel}
          style={frontCardStyle}
          className={`relative z-10 pointer-events-auto w-full bg-gradient-to-b from-[#FFFDF7] to-[#FFF6E3] border border-[#E5C799] rounded-[20px] shadow-[0_14px_38px_rgba(45,24,10,0.16)] overflow-hidden ${
            activeOrders.length > 1 ? 'touch-pan-y' : ''
          }`}
        >
          {renderOrderCardContent(activeOrder, selectedIndex, true)}
        </div>
      </div>

      {/* Quick Attach Payment Reference Modal */}
      {paymentModalOrder && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPaymentModalOrder(null)}
          className="fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 border border-amber-200 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-amber-200/70 pb-3">
              <div>
                <h2 className="font-black text-base text-[#2D180A]">
                  {t.attachRefTitle}
                </h2>
                <p className="text-xs text-[#78533A]">
                  #{paymentModalOrder.order_code} • ₱
                  {paymentModalOrder.total_amount}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalOrder(null)}
                aria-label="Close"
                className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] hover:bg-amber-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('gcash')}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold border cursor-pointer transition ${
                  paymentMethod === 'gcash'
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-sky-900 border-sky-200 hover:bg-sky-50'
                }`}
              >
                GCash
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('bank_transfer')}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold border cursor-pointer transition ${
                  paymentMethod === 'bank_transfer'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-indigo-900 border-indigo-200 hover:bg-indigo-50'
                }`}
              >
                Bank Transfer
              </button>
            </div>

            <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-3 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                {paymentMethod === 'gcash' ? (
                  <>
                    <p className="font-extrabold text-[#2D180A]">
                      GCash: {paymentConfig.gcashNumber}
                    </p>
                    <p className="text-[11px] text-[#78533A]">
                      {paymentConfig.gcashName}
                    </p>
                  </>
                ) : (
                  <p className="font-bold text-[#2D180A] break-words">
                    {paymentConfig.bankDetails}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    paymentMethod,
                    paymentMethod === 'gcash'
                      ? paymentConfig.gcashNumber
                      : paymentConfig.bankDetails
                  )
                }
                className="shrink-0 inline-flex items-center gap-1 bg-white border border-amber-300 text-[#5C3A21] hover:bg-amber-100 font-bold px-2.5 py-1.5 rounded-lg text-[11px] cursor-pointer"
              >
                {copiedKey === paymentMethod ? (
                  <>
                    <Check className="w-3 h-3 text-[#1E5631]" /> {t.copied}
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" /> {t.copy}
                  </>
                )}
              </button>
            </div>

            <form onSubmit={handleSubmitPaymentRef} className="space-y-3">
              <FloatingInput
                type="text"
                required
                borderTone={paymentMethod === 'gcash' ? 'sky' : 'indigo'}
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                label={
                  paymentMethod === 'gcash'
                    ? t.gcashRefPlaceholder
                    : t.bankRefPlaceholder
                }
              />

              {paymentError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                  {paymentError}
                </p>
              )}

              <button
                type="submit"
                disabled={isPending || !paymentRef.trim()}
                className="w-full bg-[#C84B11] hover:bg-[#A93D0B] disabled:opacity-60 text-white font-extrabold py-3 rounded-2xl text-sm cursor-pointer transition"
              >
                {isPending ? t.updatingPayment : t.attachRefSubmit}
              </button>
            </form>

            <button
              type="button"
              disabled={isPending}
              onClick={handleSwitchToCod}
              className="w-full text-xs font-bold text-[#78533A] hover:text-[#2D180A] py-1.5 cursor-pointer"
            >
              {t.switchToCodBtn}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
