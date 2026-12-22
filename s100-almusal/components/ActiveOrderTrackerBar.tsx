'use client';

import React, { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Bike,
  Building2,
  Check,
  ChefHat,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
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

function MobileOrderIllustration({
  status,
}: {
  status: OrderRecord['status'];
}) {
  if (status === 'out_for_delivery') {
    return (
      <div className="relative w-16 h-14 flex items-center justify-center shrink-0">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(253,224,71,0.34)_0%,rgba(253,224,71,0)_72%)]"
        />
        <div className="relative w-12 h-12 rounded-2xl bg-[#5A2109]/55 border border-[#F9C74F]/35 flex items-center justify-center shadow-md">
          <Bike className="w-6 h-6 text-[#FDE08D]" />
        </div>
      </div>
    );
  }

  if (status === 'to_pay') {
    return (
      <div className="relative w-16 h-14 flex items-center justify-center shrink-0">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(253,224,71,0.34)_0%,rgba(253,224,71,0)_72%)]"
        />
        <div className="relative w-12 h-12 rounded-2xl bg-[#5A2109]/55 border border-[#F9C74F]/35 flex items-center justify-center shadow-md">
          <CreditCard className="w-6 h-6 text-[#FDE08D]" />
        </div>
      </div>
    );
  }

  // Sizzling breakfast skillet with sunny-side-up egg & rising steam (pending / preparing)
  return (
    <div className="relative w-[72px] h-14 flex items-center justify-center shrink-0">
      <div
        aria-hidden="true"
        className="absolute -inset-1 rounded-full bg-[radial-gradient(circle,rgba(253,224,71,0.34)_0%,rgba(253,224,71,0)_72%)]"
      />
      <svg
        viewBox="0 0 88 68"
        fill="none"
        aria-hidden="true"
        className="relative w-[70px] h-[54px] drop-shadow-[0_6px_10px_rgba(64,18,4,0.45)]"
      >
        {/* Steam wisps */}
        <path
          d="M31 20C29 15 33 11 31 6"
          stroke="#FFF7E2"
          strokeOpacity="0.6"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M42 18C40 12 45 9 43 3"
          stroke="#FFF7E2"
          strokeOpacity="0.75"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M52 21C51 16 55 12 53 8"
          stroke="#FFF7E2"
          strokeOpacity="0.55"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Skillet handle */}
        <path
          d="M62 32L81 20"
          stroke="#3B251B"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d="M63 31.5L80 20.5"
          stroke="#6A4A3A"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Pan body shadow & rim */}
        <ellipse cx="38" cy="46" rx="28" ry="15" fill="#23140D" />
        <ellipse
          cx="38"
          cy="41.5"
          rx="27.5"
          ry="14.5"
          fill="#3E281E"
          stroke="#684A3B"
          strokeWidth="1.8"
        />
        <ellipse cx="38" cy="42" rx="23.5" ry="11.5" fill="#2A1912" />
        {/* Savory tapa bites on right side */}
        <ellipse cx="48" cy="40" rx="5.5" ry="3.2" fill="#6F3014" />
        <ellipse cx="52" cy="44" rx="4.5" ry="2.8" fill="#5A240E" />
        <ellipse cx="45" cy="45.5" rx="5" ry="2.6" fill="#7D3818" />
        <circle cx="50" cy="39.5" r="1.2" fill="#D97706" fillOpacity="0.7" />
        <circle cx="46" cy="44.5" r="1.1" fill="#F59E0B" fillOpacity="0.65" />
        {/* Sunny-side-up egg */}
        <path
          d="M20 42.5C20 37.5 25.5 34.5 31.5 35C36.8 35.4 41.5 38 41 42.5C40.5 47.2 35.5 49.2 29.8 49C24 48.8 20 46.5 20 42.5Z"
          fill="#FFFDF7"
        />
        <ellipse cx="30.5" cy="41.5" rx="6" ry="4.4" fill="#F59E0B" />
        <ellipse cx="30" cy="40.8" rx="4.4" ry="3.1" fill="#FBBF24" />
        <ellipse
          cx="28.3"
          cy="39.6"
          rx="1.6"
          ry="0.95"
          fill="#FEF3C7"
          fillOpacity="0.9"
        />
        {/* Herb garnish */}
        <circle cx="38.5" cy="37.8" r="1.1" fill="#4ADE80" />
        <circle cx="42" cy="47.2" r="1" fill="#4ADE80" />
      </svg>
    </div>
  );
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
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  // Tinder-style card deck swipe state (mobile & button order switching) + pull-up to view details
  type SwipePhase = 'idle' | 'dragging' | 'exiting-left' | 'exiting-right' | 'entering';
  const touchStartRef = useRef<{
    x: number;
    y: number;
    time: number;
    locked: 'none' | 'horizontal' | 'vertical' | 'vertical-up';
  } | null>(null);
  const suppressNextClickRef = useRef(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [dragX, setDragX] = useState(0);
  const [pullUpY, setPullUpY] = useState(0);
  const [swipePhase, setSwipePhase] = useState<SwipePhase>('idle');
  const [peekDirection, setPeekDirection] = useState<'left' | 'right'>('left');

  // Mobile details modal slide-up / swipe-down + carousel horizontal swipe state
  const [detailsDragY, setDetailsDragY] = useState(0);
  const [detailsDragX, setDetailsDragX] = useState(0);
  const [detailsSwipePhase, setDetailsSwipePhase] = useState<
    | 'entering'
    | 'idle'
    | 'idle-instant'
    | 'dragging-y'
    | 'dragging-x'
    | 'exiting'
    | 'sliding-left'
    | 'sliding-right'
  >('idle');
  const detailsTouchRef = useRef<{
    x: number;
    y: number;
    time: number;
    locked: 'none' | 'vertical' | 'horizontal' | 'scroll';
    canPullDown: boolean;
  } | null>(null);
  const detailsCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const detailsHorizontalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const detailsScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const checkMobile = () => setIsMobileViewport(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => {
      window.removeEventListener('resize', checkMobile);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      if (detailsCloseTimerRef.current) clearTimeout(detailsCloseTimerRef.current);
      if (detailsHorizontalTimerRef.current) {
        clearTimeout(detailsHorizontalTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isDetailsOpen || !isMobileViewport) {
      setDetailsDragY(0);
      setDetailsDragX(0);
      setDetailsSwipePhase('idle');
      return;
    }
    let raf2: number | null = null;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setDetailsSwipePhase('idle');
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2 !== null) cancelAnimationFrame(raf2);
    };
  }, [isDetailsOpen, isMobileViewport]);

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

  useLockBodyScroll(
    (isDetailsOpen && isMobileViewport) || Boolean(paymentModalOrder)
  );

  // Keep selectedIndex in bounds when activeOrders changes
  useEffect(() => {
    if (selectedIndex >= activeOrders.length && activeOrders.length > 0) {
      setSelectedIndex(0);
    }
  }, [activeOrders.length, selectedIndex]);

  // Focus newest active order if a brand new one arrives
  const latestOrderId = activeOrders[0]?.id ?? null;
  const [lastSeenOrderId, setLastSeenOrderId] = useState<string | null>(
    latestOrderId
  );
  useEffect(() => {
    if (latestOrderId && latestOrderId !== lastSeenOrderId) {
      setLastSeenOrderId(latestOrderId);
      setSelectedIndex(0);
    }
  }, [latestOrderId, lastSeenOrderId]);

  const activeOrder = activeOrders[selectedIndex] ?? activeOrders[0] ?? null;

  const effectivelyMinimized = isMinimized && !isMobileViewport;
  const visibilityState: 'expanded' | 'minimized' | 'hidden' = !activeOrder
    ? 'hidden'
    : effectivelyMinimized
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

  if (!activeOrder) {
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
          setSwipePhase((prev) => (prev === 'entering' ? 'idle' : prev));
        });
      });
    }, 260);
  }

  function openDetailsModalAnimated() {
    if (!isMobileViewport) {
      setIsDetailsOpen(true);
      return;
    }
    if (detailsCloseTimerRef.current) clearTimeout(detailsCloseTimerRef.current);
    if (detailsHorizontalTimerRef.current) {
      clearTimeout(detailsHorizontalTimerRef.current);
    }
    setDetailsDragY(0);
    setDetailsDragX(0);
    setDetailsSwipePhase('entering');
    setIsDetailsOpen(true);
  }

  function closeDetailsModalAnimated() {
    if (!isMobileViewport) {
      setIsDetailsOpen(false);
      return;
    }
    if (detailsSwipePhase === 'exiting') return;
    if (detailsHorizontalTimerRef.current) {
      clearTimeout(detailsHorizontalTimerRef.current);
    }
    setDetailsDragX(0);
    setDetailsSwipePhase('exiting');
    if (detailsCloseTimerRef.current) clearTimeout(detailsCloseTimerRef.current);
    detailsCloseTimerRef.current = setTimeout(() => {
      setIsDetailsOpen(false);
      setDetailsDragY(0);
      setDetailsDragX(0);
      setDetailsSwipePhase('idle');
    }, 220);
  }

  function commitDetailsHorizontalSwipe(direction: 'left' | 'right') {
    if (
      activeOrders.length <= 1 ||
      detailsSwipePhase === 'exiting' ||
      detailsSwipePhase === 'sliding-left' ||
      detailsSwipePhase === 'sliding-right'
    ) {
      return;
    }

    const nextIdx =
      direction === 'left'
        ? (selectedIndex + 1) % activeOrders.length
        : (selectedIndex - 1 + activeOrders.length) % activeOrders.length;

    setDetailsSwipePhase(direction === 'left' ? 'sliding-left' : 'sliding-right');

    if (detailsHorizontalTimerRef.current) {
      clearTimeout(detailsHorizontalTimerRef.current);
    }
    detailsHorizontalTimerRef.current = setTimeout(() => {
      setSelectedIndex(nextIdx);
      setDetailsDragX(0);
      if (detailsScrollRef.current) {
        detailsScrollRef.current.scrollTop = 0;
      }
      setDetailsSwipePhase('idle-instant');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setDetailsSwipePhase((prev) =>
            prev === 'idle-instant' ? 'idle' : prev
          );
        });
      });
    }, 260);
  }

  function toggleDetailsView() {
    if (isDetailsOpen) {
      closeDetailsModalAnimated();
    } else {
      openDetailsModalAnimated();
    }
  }

  function handleDetailsTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    if (
      e.touches.length !== 1 ||
      detailsSwipePhase === 'exiting' ||
      detailsSwipePhase === 'sliding-left' ||
      detailsSwipePhase === 'sliding-right'
    ) {
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target && target.closest('input, textarea, select')) return;
    const isHeaderOrHandle = Boolean(
      target?.closest('[data-tracker-drag-handle], [data-tracker-header]')
    );
    const bodyAtTop =
      !detailsScrollRef.current || detailsScrollRef.current.scrollTop <= 2;
    const touch = e.touches[0];
    detailsTouchRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      locked: 'none',
      canPullDown: isHeaderOrHandle || bodyAtTop,
    };
  }

  function handleDetailsTouchMove(e: React.TouchEvent<HTMLDivElement>) {
    const start = detailsTouchRef.current;
    if (!start || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (start.locked === 'none') {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) > Math.abs(dy) && activeOrders.length > 1) {
        start.locked = 'horizontal';
        setDetailsSwipePhase('dragging-x');
      } else if (dy > 0 && Math.abs(dy) >= Math.abs(dx) && start.canPullDown) {
        start.locked = 'vertical';
        setDetailsSwipePhase('dragging-y');
      } else {
        start.locked = 'scroll';
        return;
      }
    }

    if (start.locked === 'horizontal') {
      const maxDrag = typeof window !== 'undefined' ? window.innerWidth : 400;
      setDetailsDragX(Math.max(-maxDrag, Math.min(maxDrag, dx)));
    } else if (start.locked === 'vertical') {
      setDetailsDragY(Math.max(0, Math.min(300, dy)));
    }
  }

  function handleDetailsTouchEnd() {
    const start = detailsTouchRef.current;
    if (!start) return;

    if (start.locked === 'horizontal') {
      const elapsed = Math.max(1, Date.now() - start.time);
      const velocity = Math.abs(detailsDragX) / elapsed;
      const shouldCommit =
        Math.abs(detailsDragX) >= 58 ||
        (Math.abs(detailsDragX) >= 26 && velocity >= 0.45);
      detailsTouchRef.current = null;
      if (shouldCommit) {
        commitDetailsHorizontalSwipe(detailsDragX < 0 ? 'left' : 'right');
      } else {
        setDetailsDragX(0);
        setDetailsSwipePhase('idle');
      }
      return;
    }

    if (start.locked === 'vertical') {
      const elapsed = Math.max(1, Date.now() - start.time);
      const velocity = detailsDragY / elapsed;
      if (detailsDragY >= 64 || (detailsDragY >= 30 && velocity >= 0.42)) {
        closeDetailsModalAnimated();
        detailsTouchRef.current = null;
        return;
      }
    }

    detailsTouchRef.current = null;
    setDetailsDragY(0);
    setDetailsDragX(0);
    setDetailsSwipePhase('idle');
  }

  function handleDetailsTouchCancel() {
    detailsTouchRef.current = null;
    setDetailsDragY(0);
    setDetailsDragX(0);
    setDetailsSwipePhase('idle');
  }

  const detailsSheetStyle: React.CSSProperties = (() => {
    if (detailsSwipePhase === 'entering') {
      return {
        transform: 'translate3d(0, 100%, 0)',
        transition: 'none',
        willChange: 'transform',
      };
    }

    if (detailsSwipePhase === 'dragging-y') {
      return {
        transform: `translate3d(0, ${detailsDragY * 0.85}px, 0)`,
        transition: 'none',
        willChange: 'transform',
      };
    }

    if (detailsSwipePhase === 'exiting') {
      return {
        transform: 'translate3d(0, 110%, 0)',
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform',
      };
    }

    return {
      transform: 'translate3d(0, 0, 0)',
      transition: 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
    };
  })();

  const detailsCarouselStyle: React.CSSProperties = (() => {
    if (detailsSwipePhase === 'dragging-x') {
      return {
        transform: `translate3d(calc(-100% + ${detailsDragX}px), 0, 0)`,
        transition: 'none',
        willChange: 'transform',
      };
    }

    if (detailsSwipePhase === 'sliding-left') {
      return {
        transform: 'translate3d(-200%, 0, 0)',
        transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform',
      };
    }

    if (detailsSwipePhase === 'sliding-right') {
      return {
        transform: 'translate3d(0%, 0, 0)',
        transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform',
      };
    }

    if (detailsSwipePhase === 'idle-instant') {
      return {
        transform: 'translate3d(-100%, 0, 0)',
        transition: 'none',
      };
    }

    return {
      transform: 'translate3d(-100%, 0, 0)',
      transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
    };
  })();

  function handleTouchStart(e: React.TouchEvent) {
    if (
      (activeOrders.length <= 1 && !isMobileViewport) ||
      e.touches.length !== 1 ||
      swipePhase === 'exiting-left' ||
      swipePhase === 'exiting-right'
    ) {
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target && target.closest('input, textarea, select')) return;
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
    if (!start || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (start.locked === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) && activeOrders.length > 1) {
        start.locked = 'horizontal';
        setSwipePhase('dragging');
      } else if (dy < 0 && Math.abs(dy) >= Math.abs(dx) && isMobileViewport) {
        start.locked = 'vertical-up';
      } else {
        start.locked = 'vertical';
        return;
      }
    }

    if (start.locked === 'horizontal') {
      const maxDrag = typeof window !== 'undefined' ? window.innerWidth : 400;
      const clamped = Math.max(-maxDrag, Math.min(maxDrag, dx));
      setDragX(clamped);
      setPeekDirection(clamped < 0 ? 'left' : 'right');
    } else if (start.locked === 'vertical-up') {
      setPullUpY(Math.max(-44, Math.min(0, dy * 0.45)));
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
    } else if (start.locked === 'vertical-up') {
      suppressNextClickRef.current = true;
      setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 260);

      const elapsed = Math.max(1, Date.now() - start.time);
      const velocity = Math.abs(pullUpY) / elapsed;
      const shouldOpen = Math.abs(pullUpY) >= 16 || velocity >= 0.25;
      setPullUpY(0);
      if (shouldOpen) {
        openDetailsModalAnimated();
      }
    }

    touchStartRef.current = null;
  }

  function handleTouchCancel() {
    touchStartRef.current = null;
    setDragX(0);
    setPullUpY(0);
    setSwipePhase('idle');
  }

  const swipeProgress =
    swipePhase === 'exiting-left' || swipePhase === 'exiting-right'
      ? 1
      : swipePhase === 'dragging'
      ? Math.min(1, Math.abs(dragX) / 140)
      : 0;

  const frontCardStyle: React.CSSProperties | undefined = (() => {
    if (pullUpY < 0) {
      return {
        transform: `translate3d(0, ${pullUpY}px, 0)`,
        transition: 'none',
        willChange: 'transform',
      };
    }

    if (activeOrders.length <= 1) {
      return {
        transform: 'translate3d(0, 0, 0)',
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
      };
    }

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

  // Desktop-only minimized floating pill view (mobile uses compressed + slide-up details modal)
  if (effectivelyMinimized) {
    return (
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        style={frontCardStyle}
        className={`pointer-events-auto inline-flex items-center gap-2 bg-gradient-to-b from-[#FFFDF7] to-[#FFF5E0] border border-[#E5C799] rounded-full px-3.5 py-2 shadow-[0_10px_28px_rgba(45,24,10,0.16)] ${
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
        {/* Desktop Inline Expandable Order Details Drawer */}
        {isDetailsOpen && !isMobileViewport && (
          <div className="border-b border-[#EED9B7] bg-[#FFFDF9] px-4 sm:px-5 py-3.5 space-y-3">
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

        {/* Mobile Pull-Up Indicator Strip */}
        <div
          aria-hidden="true"
          className="flex lg:hidden justify-center pt-2 -mb-1.5"
        >
          <span className="w-10 h-1 rounded-full bg-amber-200/35" />
        </div>

        {/* Main Horizontal Tracker Bar (entire area clickable / swipe-up on mobile to view details) */}
        <div
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-expanded={interactive ? isDetailsOpen : undefined}
          onClick={
            interactive
              ? () => {
                  if (suppressNextClickRef.current) return;
                  toggleDetailsView();
                }
              : undefined
          }
          onKeyDown={
            interactive
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleDetailsView();
                  }
                }
              : undefined
          }
          className={`px-4 sm:px-5 py-3 lg:py-3.5 flex flex-col lg:flex-row lg:items-center gap-2.5 lg:gap-4 ${
            interactive
              ? 'cursor-pointer lg:hover:bg-[#FFF2D8]/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C84B11]'
              : ''
          }`}
        >
          {/* Left: Order Identity, Status Badges & Compact Summary */}
          <div className="min-w-0 lg:w-[270px] xl:w-[290px] shrink-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <p className="text-[13px] font-black tracking-tight text-[#FFF8EC] lg:text-[#2D180A] uppercase truncate">
                  {t.trackerActiveOrder} • #{order.order_code}
                </p>
                {activeOrders.length > 1 && (
                  <div
                    onClick={interactive ? (e) => e.stopPropagation() : undefined}
                    className="inline-flex items-center gap-0.5 bg-white/10 border border-amber-200/25 lg:bg-amber-100/90 lg:border-amber-300/80 rounded-lg px-1 py-0.5 shrink-0"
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
                      className="p-0.5 text-amber-200 hover:text-white lg:text-[#5C3A21] lg:hover:text-[#2D180A] cursor-pointer"
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                    <span className="text-[10px] font-black text-[#FFF8EC] lg:text-[#5C3A21] px-0.5">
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
                      className="p-0.5 text-amber-200 hover:text-white lg:text-[#5C3A21] lg:hover:text-[#2D180A] cursor-pointer"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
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

              <span className="inline-flex items-center text-[10.5px] font-extrabold px-2 py-0.5 rounded-full bg-white/12 text-amber-200 border border-amber-200/20 lg:bg-[#F7E8D0] lg:text-[#6B3F1D] lg:border-[#E5CFA9]">
                {orderIsToPay
                  ? t.trackerToPayPill(order.total_amount)
                  : order.payment_method === 'cod'
                  ? t.trackerCodPill(order.total_amount)
                  : t.trackerPaidPill(order.total_amount)}
              </span>
            </div>

            {/* Compact Single-line Order Summary (desktop only; shown in mobile details modal) */}
            <p className="hidden lg:block text-[11px] text-[#6B4E37] truncate">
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
                          connectorFilled
                            ? 'bg-[#22C55E] lg:bg-[#22A055]'
                            : 'bg-amber-200/20 lg:bg-[#E4D3B9]'
                        }`}
                      />
                    )}

                    {/* Step Node */}
                    <div className="relative z-10 w-6 h-6 flex items-center justify-center">
                      {step.state === 'completed' ? (
                        <span className="w-5 h-5 rounded-full bg-[#22C55E] lg:bg-[#22A055] text-white flex items-center justify-center shadow-[0_1px_4px_rgba(34,160,85,0.3)]">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      ) : step.state === 'current' ? (
                        <span className="w-6 h-6 rounded-full bg-[#F59E0B]/25 lg:bg-[#E85D25]/18 flex items-center justify-center">
                          <span className="w-4 h-4 rounded-full border-2 border-amber-400 bg-[#3B1F0E] lg:border-[#D9531E] lg:bg-[#FFF8EA] flex items-center justify-center">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 lg:bg-[#D9531E] animate-pulse" />
                          </span>
                        </span>
                      ) : (
                        <span className="w-[18px] h-[18px] rounded-full border-[1.5px] border-amber-200/35 bg-[#3B1F0E] lg:border-[#D6C3A8] lg:bg-[#FFF8EA]" />
                      )}
                    </div>

                    {/* Step Label */}
                    <span
                      className={`mt-1 text-[10px] sm:text-[10.5px] text-center leading-tight px-0.5 ${
                        step.state === 'completed'
                          ? 'font-bold text-emerald-300 lg:text-[#1E7E34]'
                          : step.state === 'current'
                          ? 'font-extrabold text-amber-300 lg:text-[#C84B11]'
                          : 'font-medium text-amber-100/50 lg:text-[#9A8168]'
                      }`}
                    >
                      {step.label}
                    </span>

                    {step.sublabel && (
                      <span className="text-[9.5px] font-semibold text-amber-300/90 lg:text-[#A16207] text-center leading-tight mt-0.5">
                        {step.sublabel}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="mt-2 text-[11px] text-amber-100/85 lg:text-[#6B4E37] text-center font-medium truncate">
              {orderCaptionText}
            </p>
          </div>

          {/* Right: Action Buttons + Desktop Minimize Control */}
          <div className="shrink-0 flex items-center gap-2.5">
            <div className="flex-1 lg:flex-initial flex flex-col items-stretch gap-1.5 lg:min-w-[152px]">
              <div
                className={`${
                  orderIsToPay ? 'flex' : 'hidden lg:flex'
                } lg:flex-col gap-1.5`}
              >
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
                  className="hidden lg:inline-flex flex-1 lg:flex-initial bg-white hover:bg-amber-50 border border-[#E5D1B3] text-[#2D180A] text-xs font-extrabold px-3.5 py-2 rounded-xl items-center justify-center gap-1.5 cursor-pointer transition"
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
                        toggleDetailsView();
                      }
                    : undefined
                }
                className="text-[11px] font-bold text-amber-300 hover:text-amber-200 lg:text-[#9A4E1A] lg:hover:text-[#C84B11] inline-flex items-center justify-center gap-1 pt-0.5 cursor-pointer"
              >
                <span>
                  {isDetailsOpen && !isMobileViewport
                    ? t.trackerHideDetails
                    : t.trackerViewDetails}
                </span>
                {isDetailsOpen && !isMobileViewport ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Desktop-only Minimize Control (not closable) */}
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
                    ? 'w-5 bg-amber-400'
                    : 'w-1.5 bg-amber-200/30 hover:bg-amber-200/50'
                }`}
              />
            ))}
          </div>
        )}
      </>
    );
  }

  function renderMobileStepIcon(stepKey: string, state: StepState) {
    if (state === 'completed' || stepKey === 'placed') {
      return <Check className="w-3.5 h-3.5 stroke-[3]" />;
    }
    if (stepKey === 'payment') {
      return <CreditCard className="w-3.5 h-3.5" />;
    }
    if (stepKey === 'preparing') {
      return <ChefHat className="w-3.5 h-3.5" />;
    }
    if (stepKey === 'on_the_way') {
      return <Bike className="w-3.5 h-3.5" />;
    }
    return <Building2 className="w-3.5 h-3.5" />;
  }

  function renderMobileOrangeHeader(
    order: OrderRecord,
    orderIdx: number,
    interactive: boolean,
    mode: 'compressed' | 'details'
  ) {
    const orderIsToPay = order.status === 'to_pay';
    const orderLocationShort = formatLocationShort(order);
    const orderCaptionText =
      order.status === 'to_pay'
        ? t.trackerCaptionToPay
        : order.status === 'pending'
        ? t.trackerCaptionPending
        : order.status === 'preparing'
        ? t.trackerCaptionPreparing
        : t.trackerCaptionOnTheWay(orderLocationShort);
    const [etaHeadline, ...etaRest] = orderCaptionText.split(' • ');
    const etaSubtext =
      order.status === 'pending' && language === 'en'
        ? `${etaRest.join(' • ')} • Preparing soon`
        : etaRest.join(' • ');
    const orderSteps = buildSteps(order, language);
    const amountPillText = orderIsToPay
      ? t.trackerToPayPill(order.total_amount)
      : order.payment_method === 'cod'
      ? t.trackerCodPill(order.total_amount)
      : t.trackerPaidPill(order.total_amount);

    return (
      <div
        className={
          mode === 'details'
            ? 'px-4 pt-6 pb-4 space-y-3.5'
            : 'px-4 pt-1 pb-2.5 space-y-3'
        }
      >
        {/* Row 1: #OrderCode + Golden Payment Pill (left) & < 1/N > Switcher (right) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[13.5px] font-black tracking-tight text-white/95 uppercase truncate">
              #{order.order_code}
            </span>
            <span className="inline-flex items-center text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#FBE29D] text-[#5C2B08] shadow-2xs shrink-0">
              {amountPillText}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeOrders.length > 1 && (
              <div
                onClick={interactive ? (e) => e.stopPropagation() : undefined}
                className="inline-flex items-center gap-1 bg-white/15 border border-white/15 rounded-full px-2 py-0.5 shrink-0"
              >
                <button
                  type="button"
                  tabIndex={interactive ? 0 : -1}
                  onClick={
                    interactive
                      ? (e) => {
                          e.stopPropagation();
                          if (mode === 'details') {
                            commitDetailsHorizontalSwipe('right');
                          } else {
                            commitSwipe('right');
                          }
                        }
                      : undefined
                  }
                  aria-label="Previous active order"
                  className="p-0.5 text-white/80 hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="w-3 h-3" />
                </button>
                <span className="text-[11px] font-bold text-white/95 tabular-nums">
                  {orderIdx + 1}/{activeOrders.length}
                </span>
                <button
                  type="button"
                  tabIndex={interactive ? 0 : -1}
                  onClick={
                    interactive
                      ? (e) => {
                          e.stopPropagation();
                          if (mode === 'details') {
                            commitDetailsHorizontalSwipe('left');
                          } else {
                            commitSwipe('left');
                          }
                        }
                      : undefined
                  }
                  aria-label="Next active order"
                  className="p-0.5 text-white/80 hover:text-white cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            )}

            {mode === 'details' && (
              <button
                type="button"
                tabIndex={interactive ? 0 : -1}
                onClick={interactive ? closeDetailsModalAnimated : undefined}
                aria-label={t.trackerHideDetails}
                className="p-1 rounded-full text-white/85 hover:bg-white/15 cursor-pointer shrink-0"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Row 2: ETA Headline + Status Subtitle (left) & Sizzling Illustration (right) */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#FCD34D] shrink-0" />
              <p className="text-[15px] font-extrabold text-white leading-snug truncate">
                {etaHeadline}
              </p>
            </div>
            {etaSubtext && (
              <p className="text-[12px] text-white/80 leading-snug mt-0.5 line-clamp-2">
                {etaSubtext}
              </p>
            )}
            {orderIsToPay && mode === 'compressed' && (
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
                className="mt-2 inline-flex items-center gap-1.5 bg-[#FBE29D] hover:bg-[#FDE68A] text-[#5C2B08] text-[11px] font-extrabold px-3 py-1.5 rounded-xl shadow-xs cursor-pointer transition"
              >
                <Upload className="w-3 h-3 shrink-0" />
                <span>{t.trackerAttachPaymentBtn}</span>
              </button>
            )}
          </div>

          <MobileOrderIllustration status={order.status} />
        </div>

        {/* Row 3: Icon Progress Stepper */}
        <div className="flex items-start pt-0.5">
          {orderSteps.map((step, idx) => {
            const isLast = idx === orderSteps.length - 1;
            const nextStep = !isLast ? orderSteps[idx + 1] : null;
            const isCompleted = step.state === 'completed';
            const isCurrent = step.state === 'current';
            const connectorSolid =
              isCompleted && nextStep && nextStep.state !== 'upcoming';
            const connectorHalf =
              isCurrent || (isCompleted && nextStep?.state === 'upcoming');

            return (
              <div
                key={step.key}
                className="flex-1 relative flex flex-col items-center min-w-0"
              >
                {!isLast && (
                  <div
                    aria-hidden="true"
                    className="absolute top-[13px] left-[calc(50%+17px)] right-[calc(-50%+17px)] flex items-center"
                  >
                    {connectorSolid ? (
                      <span className="w-full h-[3px] rounded-full bg-[#F9C74F]" />
                    ) : connectorHalf ? (
                      <span className="w-full h-[3px] rounded-full bg-white/20 overflow-hidden flex">
                        <span className="w-1/2 h-full rounded-full bg-[#F9C74F]" />
                      </span>
                    ) : (
                      <span className="w-full border-t-[1.5px] border-dashed border-white/25" />
                    )}
                  </div>
                )}

                <div className="relative z-10 w-7 h-7 flex items-center justify-center">
                  {isCurrent ? (
                    <span className="w-7 h-7 rounded-full bg-[#F9C74F] text-[#6E2A08] ring-4 ring-[#F9C74F]/30 shadow-[0_2px_12px_rgba(249,199,79,0.5)] flex items-center justify-center">
                      {renderMobileStepIcon(step.key, step.state)}
                    </span>
                  ) : isCompleted ? (
                    <span className="w-7 h-7 rounded-full bg-[#F9C74F] text-[#6E2A08] shadow-[0_2px_10px_rgba(249,199,79,0.4)] flex items-center justify-center">
                      {renderMobileStepIcon(step.key, step.state)}
                    </span>
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-white/15 text-white/75 flex items-center justify-center">
                      {renderMobileStepIcon(step.key, step.state)}
                    </span>
                  )}
                </div>

                <span
                  className={`mt-1.5 text-[10.5px] text-center leading-tight px-0.5 ${
                    isCurrent
                      ? 'font-bold text-[#FDE08D]'
                      : isCompleted
                      ? 'font-semibold text-white/95'
                      : 'font-medium text-white/60'
                  }`}
                >
                  {step.label}
                </span>

                {step.sublabel && (
                  <span className="text-[9px] font-semibold text-[#FDE08D]/90 text-center leading-tight mt-0.5">
                    {step.sublabel}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  function renderMobileDetailsSlide(
    order: OrderRecord,
    orderIdx: number,
    isActiveSlide: boolean
  ) {
    const orderIsToPay = order.status === 'to_pay';
    const orderLocationShort = formatLocationShort(order);
    const orderDropoffShort =
      order.dropoff_preference === 'lobby'
        ? t.trackerLobbyPickup
        : t.trackerDeliverToDoor;
    const orderItems = order.order_items || [];

    return (
      <>
        {/* Burnt-Orange Header + Stepper (matching compressed bar) */}
        <div
          data-tracker-header
          className="bg-[linear-gradient(155deg,#DC6224_0%,#CD4E16_52%,#BC3F0C_100%)] text-white shrink-0"
        >
          {renderMobileOrangeHeader(order, orderIdx, isActiveSlide, 'details')}
        </div>

        {/* Scrollable Order Details Body */}
        <div
          ref={isActiveSlide ? detailsScrollRef : undefined}
          className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-[#FFFDF9]"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-black text-[#2D180A] uppercase tracking-wide">
              #{order.order_code} • {t.statusLabels[order.status]}
            </p>
            {isActiveSlide ? (
              <Link
                href={`/orders?order=${encodeURIComponent(order.order_code)}`}
                onClick={closeDetailsModalAnimated}
                className="text-xs font-extrabold text-[#C84B11] hover:text-[#9A3412] underline underline-offset-2 shrink-0"
              >
                {t.trackerOpenOrdersPage} →
              </Link>
            ) : (
              <span className="text-xs font-extrabold text-[#C84B11] underline underline-offset-2 shrink-0">
                {t.trackerOpenOrdersPage} →
              </span>
            )}
          </div>

          {orderItems.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-[11px] font-black uppercase tracking-wider text-[#9A6B49]">
                {t.trackerOrderItemsLabel}
              </p>
              <div className="space-y-2.5">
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
                      className="flex items-center justify-between gap-3 text-sm bg-white border border-amber-200/70 rounded-2xl p-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-amber-50/90 border border-amber-200/80 overflow-hidden shrink-0 flex items-center justify-center">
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
                            <p className="text-xs text-[#78533A] leading-snug">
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

          <div className="pt-3 border-t border-amber-200/80 grid grid-cols-1 gap-3 text-xs">
            <div className="space-y-0.5 min-w-0">
              <p className="text-[10.5px] font-black uppercase tracking-wider text-[#9A6B49]">
                {order.dropoff_preference === 'lobby'
                  ? t.pickUpAtLabel
                  : t.deliverToLabel}
              </p>
              <p className="text-sm font-semibold text-[#4A2B16]">
                📍 {orderLocationShort} ({orderDropoffShort})
              </p>
            </div>

            <div className="space-y-0.5 min-w-0">
              <p className="text-[10.5px] font-black uppercase tracking-wider text-[#9A6B49]">
                {t.trackerPaymentLabel}
              </p>
              <p className="text-sm font-semibold text-[#4A2B16]">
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
              <div className="space-y-0.5 min-w-0">
                <p className="text-[10.5px] font-black uppercase tracking-wider text-[#9A6B49]">
                  {t.trackerNotesLabel}
                </p>
                <p className="text-sm text-[#6B4E37]">📝 {order.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Bottom Action Footer */}
        <div className="px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-white border-t border-amber-200 shrink-0 space-y-2">
          <div className="flex gap-2">
            {orderIsToPay && (
              <button
                type="button"
                tabIndex={isActiveSlide ? 0 : -1}
                onClick={isActiveSlide ? () => openPaymentModal(order) : undefined}
                className="flex-1 bg-gradient-to-b from-[#E75E26] to-[#CF4614] hover:from-[#D85422] hover:to-[#B83B0F] text-white text-xs font-extrabold px-3.5 py-2.5 rounded-xl shadow-[0_3px_10px_rgba(207,70,20,0.28)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>{t.trackerAttachPaymentBtn}</span>
              </button>
            )}

            <button
              type="button"
              tabIndex={isActiveSlide ? 0 : -1}
              onClick={
                isActiveSlide
                  ? () => {
                      closeDetailsModalAnimated();
                      onMessageKitchen(order.order_code);
                    }
                  : undefined
              }
              className="flex-1 bg-white hover:bg-amber-50 border border-[#E5D1B3] text-[#2D180A] text-xs font-extrabold px-3.5 py-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#5C3A21] shrink-0" />
              <span>{t.trackerMessageKitchenBtn}</span>
            </button>
          </div>

          <button
            type="button"
            tabIndex={isActiveSlide ? 0 : -1}
            onClick={isActiveSlide ? closeDetailsModalAnimated : undefined}
            className="w-full text-xs font-bold text-[#9A4E1A] hover:text-[#C84B11] inline-flex items-center justify-center gap-1 py-1 cursor-pointer"
          >
            <span>{t.trackerHideDetails}</span>
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </>
    );
  }

  function renderMobileDetailsModal(order: OrderRecord, orderIdx: number) {
    const hasMultiple = activeOrders.length > 1;
    const prevSlideIdx = hasMultiple
      ? (orderIdx - 1 + activeOrders.length) % activeOrders.length
      : orderIdx;
    const nextSlideIdx = hasMultiple
      ? (orderIdx + 1) % activeOrders.length
      : orderIdx;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${t.trackerActiveOrder} #${order.order_code}`}
        onClick={closeDetailsModalAnimated}
        className={`fixed inset-0 z-50 overflow-hidden bg-black/55 transition-opacity duration-200 ${
          detailsSwipePhase === 'entering' || detailsSwipePhase === 'exiting'
            ? 'opacity-0'
            : 'opacity-100'
        }`}
      >
        {/* Full-width / full-height transparent wrapper */}
        <div className="w-full h-full flex items-end justify-center p-0 bg-transparent">
          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleDetailsTouchStart}
            onTouchMove={handleDetailsTouchMove}
            onTouchEnd={handleDetailsTouchEnd}
            onTouchCancel={handleDetailsTouchCancel}
            style={detailsSheetStyle}
            className={`relative bg-[#FFFDF9] w-full rounded-t-3xl ${
              hasMultiple ? 'h-[82dvh]' : ''
            } max-h-[88dvh] flex flex-col overflow-hidden shadow-[0_-10px_28px_rgba(45,24,10,0.08)]`}
          >
            {/* Stationary Top Swipe-Down Drag Handle */}
            <div
              aria-hidden="true"
              data-tracker-drag-handle
              className="absolute top-0 inset-x-0 z-20 flex justify-center pt-2.5 pb-1 pointer-events-none"
            >
              <span className="w-10 h-1 rounded-full bg-white/35" />
            </div>

            {hasMultiple ? (
              <div
                style={detailsCarouselStyle}
                className="flex w-full h-full items-stretch"
              >
                <div
                  key={`prev-${prevSlideIdx}`}
                  aria-hidden="true"
                  className="w-full shrink-0 h-full flex flex-col min-h-0"
                >
                  {renderMobileDetailsSlide(
                    activeOrders[prevSlideIdx],
                    prevSlideIdx,
                    false
                  )}
                </div>
                <div
                  key={`curr-${orderIdx}`}
                  className="w-full shrink-0 h-full flex flex-col min-h-0"
                >
                  {renderMobileDetailsSlide(order, orderIdx, true)}
                </div>
                <div
                  key={`next-${nextSlideIdx}`}
                  aria-hidden="true"
                  className="w-full shrink-0 h-full flex flex-col min-h-0"
                >
                  {renderMobileDetailsSlide(
                    activeOrders[nextSlideIdx],
                    nextSlideIdx,
                    false
                  )}
                </div>
              </div>
            ) : (
              <div className="w-full flex flex-col min-h-0 max-h-[88dvh]">
                {renderMobileDetailsSlide(order, orderIdx, true)}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const mobileHasMultiple = activeOrders.length > 1;
  const mobilePrevIdx = mobileHasMultiple
    ? (selectedIndex - 1 + activeOrders.length) % activeOrders.length
    : selectedIndex;
  const mobileNextIdx = mobileHasMultiple
    ? (selectedIndex + 1) % activeOrders.length
    : selectedIndex;

  const mobileCompressedCarouselStyle: React.CSSProperties = (() => {
    if (swipePhase === 'dragging') {
      return {
        transform: `translate3d(calc(-100% + ${dragX}px), 0, 0)`,
        transition: 'none',
        willChange: 'transform',
      };
    }

    if (swipePhase === 'exiting-left') {
      return {
        transform: 'translate3d(-200%, 0, 0)',
        transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform',
      };
    }

    if (swipePhase === 'exiting-right') {
      return {
        transform: 'translate3d(0%, 0, 0)',
        transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform',
      };
    }

    if (swipePhase === 'entering') {
      return {
        transform: 'translate3d(-100%, 0, 0)',
        transition: 'none',
      };
    }

    return {
      transform: 'translate3d(-100%, 0, 0)',
      transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
    };
  })();

  const mobileCompressedSheetStyle: React.CSSProperties =
    pullUpY < 0
      ? {
          transform: `translate3d(0, ${pullUpY}px, 0)`,
          transition: 'none',
          willChange: 'transform',
        }
      : {
          transform: 'translate3d(0, 0, 0)',
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        };

  return (
    <>
      {/* Mobile Compressed Burnt-Orange Full-Bleed Bottom Sheet */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isDetailsOpen}
        onClick={() => {
          if (suppressNextClickRef.current) return;
          toggleDetailsView();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleDetailsView();
          }
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        style={mobileCompressedSheetStyle}
        className="block lg:hidden pointer-events-auto w-full bg-[linear-gradient(155deg,#DC6224_0%,#CD4E16_52%,#BC3F0C_100%)] rounded-t-[26px] shadow-[0_-10px_28px_rgba(45,24,10,0.16)] overflow-hidden touch-none cursor-pointer focus:outline-none"
      >
        {/* Stationary Top Drag Handle */}
        <div
          aria-hidden="true"
          className="flex justify-center pt-2.5 pb-1.5"
        >
          <span className="w-10 h-1 rounded-full bg-white/35" />
        </div>

        {/* Horizontal Carousel Order Content */}
        {mobileHasMultiple ? (
          <div
            style={mobileCompressedCarouselStyle}
            className="flex w-full items-start"
          >
            <div
              key={`m-prev-${mobilePrevIdx}`}
              aria-hidden="true"
              className="w-full shrink-0"
            >
              {renderMobileOrangeHeader(
                activeOrders[mobilePrevIdx],
                mobilePrevIdx,
                false,
                'compressed'
              )}
            </div>
            <div key={`m-curr-${selectedIndex}`} className="w-full shrink-0">
              {renderMobileOrangeHeader(
                activeOrder,
                selectedIndex,
                true,
                'compressed'
              )}
            </div>
            <div
              key={`m-next-${mobileNextIdx}`}
              aria-hidden="true"
              className="w-full shrink-0"
            >
              {renderMobileOrangeHeader(
                activeOrders[mobileNextIdx],
                mobileNextIdx,
                false,
                'compressed'
              )}
            </div>
          </div>
        ) : (
          renderMobileOrangeHeader(activeOrder, selectedIndex, true, 'compressed')
        )}

        {/* Stationary View Details + Stationary Pagination Dots */}
        <div className="px-4 pt-0.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex flex-col items-center gap-2">
          <span className="text-[12px] font-bold text-white/90 inline-flex items-center gap-1">
            <span>{t.trackerViewDetails}</span>
            <ChevronUp className="w-3.5 h-3.5" />
          </span>

          {mobileHasMultiple && (
            <div
              aria-hidden="true"
              className="flex items-center justify-center gap-1.5"
            >
              {activeOrders.map((dotOrder, idx) => (
                <span
                  key={dotOrder.id}
                  className={`h-1.5 rounded-full transition-all duration-200 ${
                    idx === selectedIndex
                      ? 'w-5 bg-[#F9C74F]'
                      : 'w-1.5 bg-white/30'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Desktop Horizontal Tracker Bar */}
      <div className="hidden lg:block relative w-full">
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
          className="relative z-10 pointer-events-auto w-full bg-gradient-to-b from-[#FFFDF7] to-[#FFF6E3] border border-[#E5C799] rounded-[20px] shadow-[0_14px_38px_rgba(45,24,10,0.16)] overflow-hidden"
        >
          {renderOrderCardContent(activeOrder, selectedIndex, true)}
        </div>
      </div>

      {/* Mobile Slide-Up Active Order Details Modal */}
      {isDetailsOpen &&
        isMobileViewport &&
        typeof document !== 'undefined' &&
        createPortal(
          renderMobileDetailsModal(activeOrder, selectedIndex),
          document.body
        )}

      {/* Quick Attach Payment Reference Modal */}
      {paymentModalOrder &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setPaymentModalOrder(null)}
            className="fixed inset-0 bg-black/55 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-auto"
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
        </div>,
          document.body
        )}
    </>
  );
}
