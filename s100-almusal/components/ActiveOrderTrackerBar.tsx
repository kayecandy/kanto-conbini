'use client';

import React, { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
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
  MapPin,
  MessageCircle,
  Upload,
  X,
} from 'lucide-react';
import { OrderRecord, Product } from '@/lib/types';
import { Language, STOREFRONT_COPY } from '@/lib/i18n';
import { formatOrderItemOptions } from '@/lib/options';
import {
  completeMyOrderAction,
  updateMyOrderPaymentAction,
} from '@/app/actions/store';
import { FloatingInput } from '@/components/FloatingField';
import DeliveredIcon from '@/components/DeliveredIcon';
import OnTheWayIcon from '@/components/OnTheWayIcon';
import OrderPlacedIcon from '@/components/OrderPlacedIcon';
import TapsilogPanIcon from '@/components/TapsilogPanIcon';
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
  onOrderCompleted?: (order: OrderRecord) => void;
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
    const isDelivered = order.status === 'delivered';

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
        state: isOut ? 'current' : isDelivered ? 'completed' : 'upcoming',
      },
      {
        key: 'delivered',
        label: t.trackerStepDelivered,
        state: isDelivered ? 'current' : 'upcoming',
      },
    ];
  }

  // COD orders skip the online payment step
  const isPending = order.status === 'pending';
  const isPreparing = order.status === 'preparing';
  const isOut = order.status === 'out_for_delivery';
  const isDelivered = order.status === 'delivered';

  return [
    {
      key: 'placed',
      label: t.trackerStepPlaced,
      state: isPending ? 'current' : 'completed',
    },
    {
      key: 'preparing',
      label: t.trackerStepPreparing,
      state: isPreparing ? 'current' : isOut || isDelivered ? 'completed' : 'upcoming',
    },
    {
      key: 'on_the_way',
      label: t.trackerStepOnTheWay,
      state: isOut ? 'current' : isDelivered ? 'completed' : 'upcoming',
    },
    {
      key: 'delivered',
      label: t.trackerStepDelivered,
      state: isDelivered ? 'current' : 'upcoming',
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
  size = 70,
}: {
  status: OrderRecord['status'];
  size?: number;
}) {
  const isHero = size >= 120;
  const isLarge = size >= 80 && !isHero;

  if (status === 'to_pay') {
    const wrapperSize = isHero
      ? 'w-36 h-36'
      : isLarge
      ? 'w-20 h-[72px]'
      : 'w-16 h-14';
    const boxSize = isHero
      ? 'w-24 h-24 rounded-3xl'
      : isLarge
      ? 'w-14 h-14 rounded-2xl'
      : 'w-12 h-12 rounded-2xl';
    const iconSize = isHero
      ? 'w-11 h-11'
      : isLarge
      ? 'w-7 h-7'
      : 'w-6 h-6';
    return (
      <div
        className={`relative ${wrapperSize} flex items-center justify-center shrink-0`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(253,224,71,0.34)_0%,rgba(253,224,71,0)_72%)]"
        />
        <div
          className={`relative ${boxSize} bg-[#5A2109]/55 border border-[#F9C74F]/35 flex items-center justify-center shadow-md`}
        >
          <CreditCard className={`${iconSize} text-[#FDE08D]`} />
        </div>
      </div>
    );
  }

  const wrapperSize = isHero
    ? 'w-[172px] h-[152px]'
    : isLarge
    ? 'w-[92px] h-[76px] -my-2'
    : 'w-[72px] h-16 -my-1';

  return (
    <div
      className={`relative ${wrapperSize} flex items-center justify-center shrink-0`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(253,224,71,0.32)_0%,rgba(253,224,71,0)_72%)]"
      />
      {status === 'pending' ? (
        <OrderPlacedIcon size={size - 2} className="relative" />
      ) : status === 'preparing' ? (
        <TapsilogPanIcon size={size} className="relative" />
      ) : status === 'out_for_delivery' ? (
        <OnTheWayIcon size={size} className="relative" />
      ) : (
        <DeliveredIcon size={size - 2} className="relative" />
      )}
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
  onOrderCompleted,
  onVisibilityChange,
}: ActiveOrderTrackerBarProps) {
  const router = useRouter();
  const t = STOREFRONT_COPY[language];

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  // Carousel swipe state (mobile & desktop order switching) + mobile pull-up to view details
  type SwipePhase =
    | 'idle'
    | 'dragging'
    | 'snapping-back'
    | 'pre-left'
    | 'pre-right'
    | 'exiting-left'
    | 'exiting-right';
  const touchStartRef = useRef<{
    x: number;
    y: number;
    time: number;
    locked: 'none' | 'horizontal' | 'vertical' | 'vertical-up';
  } | null>(null);
  const suppressNextClickRef = useRef(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const desktopBarRef = useRef<HTMLDivElement | null>(null);
  const wheelDragRef = useRef(0);
  const wheelIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelCooldownRef = useRef(false);
  const wheelCooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const [dragX, setDragX] = useState(0);
  const [pullUpY, setPullUpY] = useState(0);
  const [swipePhase, setSwipePhase] = useState<SwipePhase>('idle');
  const swipePhaseRef = useRef<SwipePhase>('idle');
  swipePhaseRef.current = swipePhase;
  const dragPaintedRef = useRef(false);
  const activeOrdersLengthRef = useRef(activeOrders.length);
  activeOrdersLengthRef.current = activeOrders.length;
  const commitSwipeRef = useRef<
    (direction: 'left' | 'right', targetIndex?: number) => void
  >(() => {});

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
    const mql = window.matchMedia('(max-width: 1023px)');
    const syncViewport = () => setIsMobileViewport(mql.matches);
    syncViewport();
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', syncViewport);
    } else if (typeof mql.addListener === 'function') {
      mql.addListener(syncViewport);
    }
    window.addEventListener('resize', syncViewport);
    return () => {
      if (typeof mql.removeEventListener === 'function') {
        mql.removeEventListener('change', syncViewport);
      } else if (typeof mql.removeListener === 'function') {
        mql.removeListener(syncViewport);
      }
      window.removeEventListener('resize', syncViewport);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      if (wheelIdleTimerRef.current) clearTimeout(wheelIdleTimerRef.current);
      if (wheelCooldownTimerRef.current) {
        clearTimeout(wheelCooldownTimerRef.current);
      }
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
  const [completingOrderId, setCompletingOrderId] = useState<string | null>(null);
  const [completeError, setCompleteError] = useState<string | null>(null);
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
  const hasActiveOrder = Boolean(activeOrder);

  // Desktop trackpad two-finger horizontal swipe (and Shift+Wheel) to switch active orders
  useEffect(() => {
    const el = desktopBarRef.current;
    if (!el || !hasActiveOrder) return;

    const scheduleCooldownRelease = () => {
      if (wheelCooldownTimerRef.current) {
        clearTimeout(wheelCooldownTimerRef.current);
      }
      wheelCooldownTimerRef.current = setTimeout(() => {
        wheelCooldownRef.current = false;
      }, 150);
    };

    const handleWheel = (e: WheelEvent) => {
      if (activeOrdersLengthRef.current <= 1) return;

      const isShiftWheel =
        e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX);
      const rawDx = isShiftWheel ? e.deltaY : e.deltaX;
      const rawDy = isShiftWheel ? 0 : e.deltaY;

      // Preserve vertical scrolling (Order Items list & storefront page)
      if (Math.abs(rawDx) <= Math.abs(rawDy) || Math.abs(rawDx) < 1.5) {
        return;
      }

      e.preventDefault();

      // Normalize line/page wheel deltas to pixels
      const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 120 : 1;
      const dx = rawDx * scale;

      const phase = swipePhaseRef.current;
      if (
        wheelCooldownRef.current ||
        phase === 'pre-left' ||
        phase === 'pre-right' ||
        phase === 'exiting-left' ||
        phase === 'exiting-right' ||
        phase === 'snapping-back'
      ) {
        if (wheelCooldownRef.current) {
          scheduleCooldownRelease();
        }
        return;
      }

      const maxDrag = Math.min(el.clientWidth || 600, 520);
      const nextDrag = Math.max(
        -maxDrag,
        Math.min(maxDrag, wheelDragRef.current - dx)
      );
      wheelDragRef.current = nextDrag;

      suppressNextClickRef.current = true;
      if (wheelIdleTimerRef.current) {
        clearTimeout(wheelIdleTimerRef.current);
      }

      const COMMIT_THRESHOLD = 90;
      if (Math.abs(nextDrag) >= COMMIT_THRESHOLD) {
        const direction: 'left' | 'right' = nextDrag < 0 ? 'left' : 'right';
        wheelDragRef.current = 0;
        wheelCooldownRef.current = true;
        scheduleCooldownRelease();
        commitSwipeRef.current(direction);
        setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 280);
        return;
      }

      if (swipePhaseRef.current !== 'dragging') {
        dragPaintedRef.current = false;
        swipePhaseRef.current = 'dragging';
        setSwipePhase('dragging');
        requestAnimationFrame(() => {
          if (swipePhaseRef.current === 'dragging') {
            dragPaintedRef.current = true;
          }
        });
      }
      setDragX(nextDrag);

      // Snap smoothly back to center if the trackpad gesture stops short of threshold
      wheelIdleTimerRef.current = setTimeout(() => {
        wheelDragRef.current = 0;
        if (swipePhaseRef.current === 'dragging') {
          swipePhaseRef.current = 'snapping-back';
          setSwipePhase('snapping-back');
          if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
          exitTimerRef.current = setTimeout(() => {
            setDragX(0);
            swipePhaseRef.current = 'idle';
            setSwipePhase('idle');
            suppressNextClickRef.current = false;
          }, 220);
        } else {
          suppressNextClickRef.current = false;
        }
      }, 130);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
    };
  }, [hasActiveOrder]);

  const visibilityState: 'expanded' | 'minimized' | 'hidden' = !activeOrder
    ? 'hidden'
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

  function handleCompleteOrder(order: OrderRecord) {
    if (completingOrderId) return;
    setCompleteError(null);
    setCompletingOrderId(order.id);

    startTransition(async () => {
      try {
        const res = await completeMyOrderAction(order.id);
        if (!res.success) {
          setCompleteError(res.error || 'Could not complete order.');
          return;
        }
        setIsDetailsOpen(false);
        if (res.orders) onOrdersUpdated(res.orders);
        onOrderCompleted?.(order);
        router.refresh();
      } finally {
        setCompletingOrderId(null);
      }
    });
  }

  function commitSwipe(direction: 'left' | 'right', targetIndex?: number) {
    const currentPhase = swipePhaseRef.current;
    if (
      activeOrders.length <= 1 ||
      currentPhase === 'pre-left' ||
      currentPhase === 'pre-right' ||
      currentPhase === 'exiting-left' ||
      currentPhase === 'exiting-right'
    ) {
      return;
    }

    const nextIdx =
      typeof targetIndex === 'number'
        ? targetIndex
        : direction === 'left'
        ? (selectedIndex + 1) % activeOrders.length
        : (selectedIndex - 1 + activeOrders.length) % activeOrders.length;

    const finishAfterSlide = () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      exitTimerRef.current = setTimeout(() => {
        setSelectedIndex(nextIdx);
        setDragX(0);
        dragPaintedRef.current = false;
        swipePhaseRef.current = 'idle';
        setSwipePhase('idle');
      }, 260);
    };

    if (currentPhase === 'dragging' && dragPaintedRef.current) {
      const exitPhase = direction === 'left' ? 'exiting-left' : 'exiting-right';
      swipePhaseRef.current = exitPhase;
      setSwipePhase(exitPhase);
      finishAfterSlide();
      return;
    }

    // Button-triggered or fast-flick swipe: mount 3-slide track at -100% first, then glide to -200% / 0%
    const prePhase = direction === 'left' ? 'pre-left' : 'pre-right';
    swipePhaseRef.current = prePhase;
    setSwipePhase(prePhase);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const exitPhase =
          direction === 'left' ? 'exiting-left' : 'exiting-right';
        swipePhaseRef.current = exitPhase;
        setSwipePhase(exitPhase);
        finishAfterSlide();
      });
    });
  }
  commitSwipeRef.current = commitSwipe;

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
        dragPaintedRef.current = false;
        swipePhaseRef.current = 'dragging';
        setSwipePhase('dragging');
        requestAnimationFrame(() => {
          if (swipePhaseRef.current === 'dragging') {
            dragPaintedRef.current = true;
          }
        });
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

  function renderDesktopOrangeSlide(
    order: OrderRecord,
    orderIdx: number,
    interactive: boolean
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
        : order.status === 'delivered'
        ? t.trackerCaptionDelivered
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
      <div className="px-6 pt-1 pb-2 flex items-center gap-6">
        {/* Left Column: #Code + Golden Pill + < 1/N > & ETA/Subtext */}
        <div className="w-[300px] xl:w-[320px] shrink-0 pr-5 border-r border-white/15 space-y-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[14px] font-black tracking-tight text-white/95 uppercase">
              #{order.order_code}
            </span>
            <span className="inline-flex items-center text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#FBE29D] text-[#5C2B08] shadow-2xs shrink-0">
              {amountPillText}
            </span>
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
                          commitSwipe('right');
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
                          commitSwipe('left');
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
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#FCD34D] shrink-0" />
              <p className="text-[14.5px] font-extrabold text-white leading-snug truncate">
                {etaHeadline}
              </p>
            </div>
            {etaSubtext && (
              <p className="text-[11.5px] text-white/80 leading-snug mt-0.5 truncate">
                {etaSubtext}
              </p>
            )}
            {orderIsToPay && !isDetailsOpen && (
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
                className="mt-2 inline-flex items-center gap-1.5 bg-[#FBE29D] hover:bg-[#FDE68A] text-[#5C2B08] text-[11px] font-extrabold px-3 py-1 rounded-xl shadow-xs cursor-pointer transition"
              >
                <Upload className="w-3 h-3 shrink-0" />
                <span>{t.trackerAttachPaymentBtn}</span>
              </button>
            )}
          </div>
        </div>

        {/* Center Column: Icon Progress Stepper */}
        <div className="flex-1 min-w-0 px-2">
          <div className="flex items-start">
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
                      className="absolute top-[15px] left-[calc(50%+20px)] right-[calc(-50%+20px)] flex items-center"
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

                  <div className="relative z-10 w-8 h-8 flex items-center justify-center">
                    {isCurrent ? (
                      <span className="w-8 h-8 rounded-full bg-[#F9C74F] text-[#6E2A08] ring-4 ring-[#F9C74F]/30 shadow-[0_2px_12px_rgba(249,199,79,0.5)] flex items-center justify-center">
                        {renderMobileStepIcon(step.key, step.state)}
                      </span>
                    ) : isCompleted ? (
                      <span className="w-8 h-8 rounded-full bg-[#F9C74F] text-[#6E2A08] shadow-[0_2px_10px_rgba(249,199,79,0.4)] flex items-center justify-center">
                        {renderMobileStepIcon(step.key, step.state)}
                      </span>
                    ) : (
                      <span className="w-8 h-8 rounded-full bg-white/15 text-white/75 flex items-center justify-center">
                        {renderMobileStepIcon(step.key, step.state)}
                      </span>
                    )}
                  </div>

                  <span
                    className={`mt-1.5 text-[11px] text-center leading-tight px-1 ${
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
                    <span className="text-[9.5px] font-semibold text-[#FDE08D]/90 text-center leading-tight mt-0.5">
                      {step.sublabel}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Animated Status Illustration */}
        <div className="shrink-0 pl-1 flex items-center justify-center">
          <MobileOrderIllustration status={order.status} size={86} />
        </div>
      </div>
    );
  }

  function renderDesktopExpandedSlide(
    order: OrderRecord,
    orderIdx: number,
    interactive: boolean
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
        : order.status === 'delivered'
        ? t.trackerCaptionDelivered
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
    const paymentMethodFull =
      order.payment_method === 'cod'
        ? t.trackerCashOnDeliveryFull
        : order.payment_method === 'gcash'
        ? 'GCash'
        : 'Bank Transfer';
    const orderItems = order.order_items || [];

    return (
      <div className="w-full">
        {/* Top Bar: #OrderCode + Golden Pill + < 1/N > (left) & Hide Details Pill (right) */}
        <div
          onClick={
            interactive
              ? () => {
                  if (suppressNextClickRef.current) return;
                  setIsDetailsOpen(false);
                }
              : undefined
          }
          className="px-6 pt-1 pb-3 border-b border-white/15 flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
            <span className="text-[15px] font-black tracking-tight text-white uppercase">
              #{order.order_code}
            </span>
            <span className="inline-flex items-center text-[11.5px] font-extrabold px-3 py-0.5 rounded-full bg-[#FBE29D] text-[#5C2B08] shadow-2xs shrink-0">
              {amountPillText}
            </span>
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
                          commitSwipe('right');
                        }
                      : undefined
                  }
                  aria-label="Previous active order"
                  className="p-0.5 text-white/80 hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11.5px] font-bold text-white/95 tabular-nums">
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
                  className="p-0.5 text-white/80 hover:text-white cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            tabIndex={interactive ? 0 : -1}
            onClick={
              interactive
                ? (e) => {
                    e.stopPropagation();
                    setIsDetailsOpen(false);
                  }
                : undefined
            }
            className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/20 rounded-full px-3.5 py-1 text-[12px] font-bold text-white/95 cursor-pointer transition shrink-0"
          >
            <span>{t.trackerHideDetails}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 3-Column Dashboard Body */}
        <div
          onClick={interactive ? (e) => e.stopPropagation() : undefined}
          className="px-6 py-5 grid grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)_minmax(0,1.02fr)] gap-4 items-stretch cursor-default"
        >
          {/* Left Column: Centered ETA + Large Animated Illustration + Stepper */}
          <div className="flex flex-col items-center justify-between text-center py-1 px-1 gap-4">
            <div className="space-y-1 max-w-full">
              <div className="flex items-center justify-center gap-1.5">
                <Clock className="w-4 h-4 text-[#FCD34D] shrink-0" />
                <p className="text-[17px] font-extrabold text-white leading-snug tracking-tight">
                  {etaHeadline}
                </p>
              </div>
              {etaSubtext && (
                <p className="text-[12px] text-white/80 leading-snug">
                  {etaSubtext}
                </p>
              )}
            </div>

            <div className="flex items-center justify-center my-auto">
              <MobileOrderIllustration status={order.status} size={142} />
            </div>

            <div className="w-full pt-1">
              <div className="flex items-start">
                {orderSteps.map((step, idx) => {
                  const isLast = idx === orderSteps.length - 1;
                  const nextStep = !isLast ? orderSteps[idx + 1] : null;
                  const isCompleted = step.state === 'completed';
                  const isCurrent = step.state === 'current';
                  const connectorSolid =
                    isCompleted && nextStep && nextStep.state !== 'upcoming';
                  const connectorHalf =
                    isCurrent ||
                    (isCompleted && nextStep?.state === 'upcoming');

                  return (
                    <div
                      key={step.key}
                      className="flex-1 relative flex flex-col items-center min-w-0"
                    >
                      {!isLast && (
                        <div
                          aria-hidden="true"
                          className="absolute top-[15px] left-[calc(50%+19px)] right-[calc(-50%+19px)] flex items-center"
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

                      <div className="relative z-10 w-8 h-8 flex items-center justify-center">
                        {isCurrent ? (
                          <span className="w-8 h-8 rounded-full bg-[#F9C74F] text-[#6E2A08] ring-4 ring-[#F9C74F]/30 shadow-[0_2px_12px_rgba(249,199,79,0.5)] flex items-center justify-center">
                            {renderMobileStepIcon(step.key, step.state)}
                          </span>
                        ) : isCompleted ? (
                          <span className="w-8 h-8 rounded-full bg-[#F9C74F] text-[#6E2A08] shadow-[0_2px_10px_rgba(249,199,79,0.4)] flex items-center justify-center">
                            {renderMobileStepIcon(step.key, step.state)}
                          </span>
                        ) : (
                          <span className="w-8 h-8 rounded-full bg-white/15 text-white/75 flex items-center justify-center">
                            {renderMobileStepIcon(step.key, step.state)}
                          </span>
                        )}
                      </div>

                      <span
                        className={`mt-1.5 text-[11px] text-center leading-tight px-0.5 ${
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
                        <span className="text-[9.5px] font-semibold text-[#FDE08D]/90 text-center leading-tight mt-0.5">
                          {step.sublabel}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Middle Column: White Order Items Card (full height matching right cards, alternating cutout images overflow left/right edges) */}
          <div className="relative z-10 min-w-0">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-white rounded-2xl shadow-[0_8px_24px_rgba(45,24,10,0.12)] pointer-events-none"
            />
            <div className="absolute inset-0 text-[#2D180A] flex flex-col pt-4 pb-3 overflow-visible">
              <h3 className="px-4 text-[14px] font-extrabold text-[#2D180A] shrink-0">
                {t.trackerOrderItemsCount(orderItems.length)}
              </h3>

              <div className="mt-1.5 flex-1 min-h-0 overflow-y-auto -mx-6 px-10 py-2 space-y-4">
                {orderItems.map((item, itemIdx) => {
                  const isImageRight = itemIdx % 2 === 1;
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
                      className={`flex items-center gap-4 ${
                        isImageRight ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <div
                        className={`w-[78px] h-[72px] flex items-center justify-center shrink-0 ${
                          isCutout
                            ? `${isImageRight ? '-mr-4' : '-ml-4'} overflow-visible`
                            : 'overflow-hidden rounded-xl'
                        }`}
                      >
                        {photoUrl ? (
                          <img
                            src={photoUrl}
                            alt={item.product_name}
                            className={`w-full h-full scale-150 ${
                              isCutout
                                ? 'object-contain drop-shadow-[0_10px_12px_rgba(45,24,10,0.2)]'
                                : 'object-cover rounded-xl'
                            }`}
                          />
                        ) : (
                          <span className="text-3xl leading-none">
                            {matchedProduct?.emoji || '🍳'}
                          </span>
                        )}
                      </div>
                      <div
                        className={`min-w-0 flex-1 ${
                          isImageRight ? 'text-right' : 'text-left'
                        }`}
                      >
                        <p className="text-[13px] font-bold text-[#2D180A] leading-snug">
                          {item.quantity}x {item.product_name}
                        </p>
                        {optLine && (
                          <p className="text-[11px] text-[#78533A] leading-snug mt-0.5 line-clamp-2">
                            {optLine}
                          </p>
                        )}
                        <p className="text-[12.5px] font-semibold text-[#5C3A21] mt-0.5 tabular-nums">
                          ₱{Number(item.unit_price) * item.quantity}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Stacked Payment Summary & Delivery Information Cards */}
          <div className="flex flex-col gap-3.5 min-w-0">
            {/* Top Card: Payment Summary */}
            <div className="bg-white text-[#2D180A] rounded-2xl p-4 shadow-[0_8px_24px_rgba(45,24,10,0.12)] space-y-2.5">
              <h3 className="text-[14px] font-extrabold text-[#2D180A]">
                {t.trackerPaymentSummaryTitle}
              </h3>

              <div className="space-y-1 text-[12.5px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6B4E37]">{t.trackerSubtotalLabel}</span>
                  <span className="font-semibold text-[#2D180A] tabular-nums">
                    ₱{order.total_amount}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6B4E37]">
                    {t.trackerDeliveryFeeLabel}
                  </span>
                  <span className="font-semibold text-[#2D180A] tabular-nums">
                    ₱0
                  </span>
                </div>
              </div>

              <div className="border-t border-amber-200/70 pt-2.5 flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-extrabold text-[#2D180A] shrink-0">
                  {t.totalLabel}:
                </span>
                <span className="text-[12.5px] font-extrabold text-[#C84B11] text-right leading-snug">
                  ₱{order.total_amount} ({paymentMethodFull})
                </span>
              </div>

              {order.payment_reference && (
                <p className="text-[11px] text-[#78533A]">
                  Ref: {order.payment_reference}
                </p>
              )}

              {orderIsToPay && (
                <button
                  type="button"
                  tabIndex={interactive ? 0 : -1}
                  onClick={
                    interactive ? () => openPaymentModal(order) : undefined
                  }
                  className="w-full bg-gradient-to-b from-[#E75E26] to-[#CF4614] hover:from-[#D85422] hover:to-[#B83B0F] text-white text-[12px] font-extrabold px-3.5 py-2 rounded-full shadow-[0_3px_10px_rgba(207,70,20,0.28)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.trackerAttachPaymentBtn}</span>
                </button>
              )}
            </div>

            {/* Bottom Card: Delivery Information */}
            <div className="bg-white text-[#2D180A] rounded-2xl p-4 shadow-[0_8px_24px_rgba(45,24,10,0.12)] flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <h3 className="text-[14px] font-extrabold text-[#2D180A]">
                  {t.trackerDeliveryInfoTitle}
                </h3>

                <div className="space-y-1 text-[12px]">
                  <p className="font-bold text-[#2D180A]">
                    {order.dropoff_preference === 'lobby'
                      ? t.trackerPickupAddressLabel
                      : t.trackerDeliveryAddressLabel}
                  </p>
                  <p className="text-[#5C3A21] leading-snug flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#78533A] shrink-0 mt-0.5" />
                    <span>Sunshine 100 • {orderLocationShort}</span>
                  </p>
                </div>

                {order.contact_number && (
                  <p className="text-[12px] text-[#5C3A21]">
                    <span className="font-bold text-[#2D180A]">
                      {t.trackerContactLabel}
                    </span>{' '}
                    {order.contact_number}
                  </p>
                )}

                {order.notes && (
                  <p className="text-[11.5px] text-[#6B4E37] leading-snug">
                    <span className="font-bold text-[#2D180A]">
                      {t.trackerNotesLabel}:
                    </span>{' '}
                    {order.notes}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                {completeError && interactive && (
                  <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-xl px-2.5 py-1.5">
                    {completeError}
                  </p>
                )}

                {order.status === 'delivered' && (
                  <button
                    type="button"
                    tabIndex={interactive ? 0 : -1}
                    disabled={isPending || completingOrderId === order.id}
                    onClick={
                      interactive ? () => handleCompleteOrder(order) : undefined
                    }
                    className="w-full bg-[#1E5631] hover:bg-[#164225] disabled:opacity-60 text-white text-[12px] font-extrabold px-3.5 py-2 rounded-full inline-flex items-center justify-center gap-1.5 cursor-pointer transition shadow-xs"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3] shrink-0" />
                    <span>
                      {completingOrderId === order.id
                        ? t.trackerCompletingOrder
                        : t.trackerCompleteOrderBtn}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  tabIndex={interactive ? 0 : -1}
                  onClick={
                    interactive
                      ? () => onMessageKitchen(order.order_code)
                      : undefined
                  }
                  className="w-full bg-[#3B1F0E] hover:bg-[#2D180A] text-white text-[12px] font-bold px-4 py-2 rounded-full inline-flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap shadow-xs"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.trackerChatWithStoreBtn}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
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
        : order.status === 'delivered'
        ? t.trackerCaptionDelivered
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
                href={`/account?order=${encodeURIComponent(order.order_code)}`}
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
              <div className="grid grid-cols-2 gap-2.5">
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
                      className="bg-white border border-amber-200/80 rounded-2xl px-3 pt-2 pb-3 flex flex-col gap-1.5 shadow-[0_4px_14px_rgba(45,24,10,0.05)]"
                    >
                      <div className="w-full h-28 flex items-center justify-center shrink-0">
                        {photoUrl ? (
                          <img
                            src={photoUrl}
                            alt={item.product_name}
                            className={`w-full h-full ${
                              isCutout
                                ? 'object-contain'
                                : 'object-cover rounded-xl'
                            }`}
                          />
                        ) : (
                          <span className="text-3xl leading-none">
                            {matchedProduct?.emoji || '🍳'}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-bold text-[13px] text-[#2D180A] leading-snug line-clamp-2">
                          {item.quantity}x {item.product_name}
                        </p>
                        {optLine && (
                          <p className="text-[11.5px] text-[#78533A] leading-snug line-clamp-2">
                            {optLine}
                          </p>
                        )}
                      </div>
                      <span className="mt-auto pt-1 font-extrabold text-[13px] text-[#5C3A21]">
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
          {completeError && isActiveSlide && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5">
              {completeError}
            </p>
          )}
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

            {order.status === 'delivered' && (
              <button
                type="button"
                tabIndex={isActiveSlide ? 0 : -1}
                disabled={isPending || completingOrderId === order.id}
                onClick={
                  isActiveSlide ? () => handleCompleteOrder(order) : undefined
                }
                className="flex-1 bg-[#1E5631] hover:bg-[#164225] disabled:opacity-60 text-white text-xs font-extrabold px-3.5 py-2.5 rounded-xl shadow-[0_3px_10px_rgba(30,86,49,0.28)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Check className="w-3.5 h-3.5 stroke-[3] shrink-0" />
                <span>
                  {completingOrderId === order.id
                    ? t.trackerCompletingOrder
                    : t.trackerCompleteOrderBtn}
                </span>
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
  const isCarouselActive = mobileHasMultiple && swipePhase !== 'idle';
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

    if (swipePhase === 'pre-left' || swipePhase === 'pre-right') {
      return {
        transform: 'translate3d(-100%, 0, 0)',
        transition: 'none',
      };
    }

    if (swipePhase === 'snapping-back') {
      return {
        transform: 'translate3d(-100%, 0, 0)',
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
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

    return {
      transform: 'translate3d(-100%, 0, 0)',
      transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
    };
  })();

  const mobileCompressedSheetStyle: React.CSSProperties | undefined =
    pullUpY < 0
      ? {
          transform: `translate3d(0, ${pullUpY}px, 0)`,
          transition: 'none',
          willChange: 'transform',
        }
      : undefined;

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
        style={{
          background:
            'linear-gradient(155deg, #DC6224 0%, #CD4E16 52%, #BC3F0C 100%)',
          ...mobileCompressedSheetStyle,
        }}
        className="tracker-mobile-only isolate pointer-events-auto relative w-full rounded-t-[26px] shadow-[0_-10px_28px_rgba(45,24,10,0.16)] overflow-hidden touch-none cursor-pointer focus:outline-none"
      >
        {/* Stationary Top Drag Handle */}
        <div
          aria-hidden="true"
          className="flex justify-center pt-2.5 pb-1.5"
        >
          <span className="w-10 h-1 rounded-full bg-white/35" />
        </div>

        {/* Order Content (mounts 3-slide carousel track only during active horizontal swipe) */}
        {isCarouselActive ? (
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

      {/* Desktop Burnt-Orange Horizontal Bottom Bar & Unified Expanded Dashboard */}
      <div
        ref={desktopBarRef}
        role={!isDetailsOpen ? 'button' : undefined}
        tabIndex={!isDetailsOpen ? 0 : undefined}
        aria-expanded={isDetailsOpen}
        onClick={
          !isDetailsOpen
            ? () => {
                if (suppressNextClickRef.current) return;
                toggleDetailsView();
              }
            : undefined
        }
        onKeyDown={
          !isDetailsOpen
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleDetailsView();
                }
              }
            : undefined
        }
        style={{
          background:
            'linear-gradient(155deg, #DC6224 0%, #CD4E16 52%, #BC3F0C 100%)',
        }}
        className={`tracker-desktop-only isolate pointer-events-auto relative w-full rounded-t-[26px] shadow-[0_-10px_28px_rgba(45,24,10,0.16)] overflow-hidden overscroll-x-contain focus:outline-none ${
          !isDetailsOpen ? 'cursor-pointer' : ''
        }`}
      >
        {/* Stationary Top Handle Strip */}
        <div
          aria-hidden="true"
          onClick={isDetailsOpen ? () => setIsDetailsOpen(false) : undefined}
          className={`flex justify-center pt-2.5 pb-1 ${
            isDetailsOpen ? 'cursor-pointer' : ''
          }`}
        >
          <span className="w-10 h-1 rounded-full bg-white/35" />
        </div>

        {isDetailsOpen ? (
          <>
            {isCarouselActive ? (
              <div
                style={mobileCompressedCarouselStyle}
                className="flex w-full items-stretch"
              >
                <div
                  key={`de-prev-${mobilePrevIdx}`}
                  aria-hidden="true"
                  className="w-full shrink-0"
                >
                  {renderDesktopExpandedSlide(
                    activeOrders[mobilePrevIdx],
                    mobilePrevIdx,
                    false
                  )}
                </div>
                <div key={`de-curr-${selectedIndex}`} className="w-full shrink-0">
                  {renderDesktopExpandedSlide(activeOrder, selectedIndex, true)}
                </div>
                <div
                  key={`de-next-${mobileNextIdx}`}
                  aria-hidden="true"
                  className="w-full shrink-0"
                >
                  {renderDesktopExpandedSlide(
                    activeOrders[mobileNextIdx],
                    mobileNextIdx,
                    false
                  )}
                </div>
              </div>
            ) : (
              renderDesktopExpandedSlide(activeOrder, selectedIndex, true)
            )}

            {mobileHasMultiple && (
              <div
                aria-hidden="true"
                className="pb-3 -mt-1 flex items-center justify-center gap-1.5"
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
          </>
        ) : (
          <>
            {/* Collapsed Desktop Order Content (3-slide carousel during active switch) */}
            {isCarouselActive ? (
              <div
                style={mobileCompressedCarouselStyle}
                className="flex w-full items-center"
              >
                <div
                  key={`d-prev-${mobilePrevIdx}`}
                  aria-hidden="true"
                  className="w-full shrink-0"
                >
                  {renderDesktopOrangeSlide(
                    activeOrders[mobilePrevIdx],
                    mobilePrevIdx,
                    false
                  )}
                </div>
                <div key={`d-curr-${selectedIndex}`} className="w-full shrink-0">
                  {renderDesktopOrangeSlide(activeOrder, selectedIndex, true)}
                </div>
                <div
                  key={`d-next-${mobileNextIdx}`}
                  aria-hidden="true"
                  className="w-full shrink-0"
                >
                  {renderDesktopOrangeSlide(
                    activeOrders[mobileNextIdx],
                    mobileNextIdx,
                    false
                  )}
                </div>
              </div>
            ) : (
              renderDesktopOrangeSlide(activeOrder, selectedIndex, true)
            )}

            {/* Stationary View Details + Stationary Pagination Dots */}
            <div className="px-6 pt-0.5 pb-3 flex flex-col items-center gap-1.5">
              <span className="text-[12px] font-bold text-white/90 hover:text-white inline-flex items-center gap-1">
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
          </>
        )}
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
