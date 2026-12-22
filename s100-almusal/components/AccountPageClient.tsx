'use client';

import React, { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bike,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  LogOut,
  MapPin,
  Megaphone,
  MessageCircle,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Star,
  Sun,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  CustomerProfile,
  CustomerReviewWithProduct,
  OrderRecord,
  OrderStatus,
  SunshineTower,
} from '@/lib/types';
import {
  Language,
  LANGUAGE_STORAGE_KEY,
  STOREFRONT_COPY,
} from '@/lib/i18n';
import { formatOrderItemOptions } from '@/lib/options';
import {
  logoutCustomerAction,
  updateCustomerProfileAction,
} from '@/app/actions/auth';
import {
  completeMyOrderAction,
  submitProductReviewAction,
  updateMyOrderPaymentAction,
} from '@/app/actions/store';
import { CustomerLoginForm, OtpVerifyBox } from '@/components/CustomerModals';
import { FloatingInput } from '@/components/FloatingField';
import LiveChatWidget, { LiveChatTrigger } from '@/components/LiveChatWidget';
import OrderReviewModal, {
  ExistingProductReview,
  resolveOrderReviewableProducts,
  ReviewableProductMeta,
  SavedReviewResult,
} from '@/components/OrderReviewModal';
import ReviewImageUploader, {
  ReviewPhotoStrip,
} from '@/components/ReviewImageUploader';
import { useLockBodyScroll } from '@/lib/useLockBodyScroll';

interface AccountPageClientProps {
  initialProfile: CustomerProfile | null;
  initialOrders: OrderRecord[];
  initialReviews: CustomerReviewWithProduct[];
  initialProducts: ReviewableProductMeta[];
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

const TOWERS: SunshineTower[] = ['Tower 1', 'Tower 2', 'Tower 3'];

const ACTIVE_STATUSES = new Set<OrderStatus>([
  'to_pay',
  'pending',
  'preparing',
  'out_for_delivery',
]);

const STATUS_BADGE_STYLES: Record<OrderStatus, string> = {
  to_pay: 'bg-rose-100 text-rose-900 border-rose-200',
  pending: 'bg-amber-100 text-amber-950 border-amber-200',
  preparing: 'bg-orange-100 text-orange-950 border-orange-200',
  out_for_delivery: 'bg-sky-100 text-sky-950 border-sky-200',
  delivered: 'bg-emerald-100 text-emerald-950 border-emerald-200',
  complete: 'bg-teal-100 text-teal-950 border-teal-200',
  cancelled: 'bg-stone-200 text-stone-600 border-stone-300',
};

function formatDisplayDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function formatOrderDateTime(iso: string, language: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const timeStr = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);

  if (isToday) {
    return `${language === 'tl' ? 'Ngayon' : 'Today'}, ${timeStr}`;
  }
  const dateStr = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
  return `${dateStr}, ${timeStr}`;
}

function summarizeOrderItems(order: OrderRecord): string {
  if (!order.order_items || order.order_items.length === 0) {
    return '';
  }
  return order.order_items
    .map((item) => `${item.quantity}x ${item.product_name}`)
    .join(', ');
}

function getInitials(name?: string | null, username?: string | null): string {
  const source = (name || username || 'K').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function PromoBreakfastIllustration() {
  return (
    <svg
      viewBox="0 0 156 116"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="w-28 sm:w-36 h-auto shrink-0 select-none drop-shadow-[0_4px_10px_rgba(120,62,15,0.14)]"
    >
      {/* Subtle scooter silhouette in top-left */}
      <g opacity="0.45" stroke="#B66A24" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="14" cy="24" r="4" />
        <circle cx="29" cy="24" r="4" />
        <path d="M14 24h9l4-8h4M21 16h5M8 17h6v5H8z" />
        <path d="M4 19h2M3 22h3" />
      </g>

      {/* Tall iced/hot coffee takeaway cup */}
      <g>
        <path d="M88 30h24l-3 36H91l-3-36Z" fill="#FFFDF8" stroke="#6E3B16" strokeWidth="2" strokeLinejoin="round" />
        <path d="M89.5 41h21l-1.5 14h-18l-1.5-14Z" fill="#D58E49" stroke="#6E3B16" strokeWidth="1.6" />
        <rect x="85" y="25" width="30" height="5.5" rx="2.5" fill="#F8E7CA" stroke="#6E3B16" strokeWidth="2" />
        <path d="M89 25l2-4.5h18l2 4.5" fill="#FFFDF8" stroke="#6E3B16" strokeWidth="2" strokeLinejoin="round" />
      </g>

      {/* Warm mug of Barako */}
      <g>
        <path d="M114 48h23v14c0 6.5-5 11.5-11.5 11.5S114 68.5 114 62V48Z" fill="#FFFDF8" stroke="#6E3B16" strokeWidth="2" strokeLinejoin="round" />
        <path d="M137 52h4.5a4.5 4.5 0 0 1 0 9H137" stroke="#6E3B16" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="125.5" cy="48.5" rx="11.5" ry="3.6" fill="#5A2A10" stroke="#6E3B16" strokeWidth="1.8" />
        <ellipse cx="125.5" cy="75" rx="15" ry="3.8" fill="#F6D7A7" stroke="#6E3B16" strokeWidth="1.8" />
        <path d="M122 39c0-3 2-3 2-6M128 38c0-2.5 2-2.5 2-5" stroke="#B66A24" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
      </g>

      {/* Woven Pandesal Basket */}
      <g>
        <path d="M29 50c0-15 11-24 23-24s23 9 23 24" stroke="#8C4B1B" strokeWidth="3.2" strokeLinecap="round" />
        <ellipse cx="42" cy="49" rx="10" ry="7.5" fill="#E8A254" stroke="#6E3B16" strokeWidth="1.8" />
        <ellipse cx="56" cy="45" rx="10.5" ry="8" fill="#F0B569" stroke="#6E3B16" strokeWidth="1.8" />
        <ellipse cx="66" cy="51" rx="9.5" ry="7" fill="#DE9344" stroke="#6E3B16" strokeWidth="1.8" />
        <ellipse cx="49" cy="54" rx="10" ry="7" fill="#F2BC72" stroke="#6E3B16" strokeWidth="1.8" />
        <path d="M25 54h54l-5 24c-1 4-4.5 7-9 7H39c-4.5 0-8-3-9-7l-5-24Z" fill="#C97E3B" stroke="#6E3B16" strokeWidth="2" strokeLinejoin="round" />
        <path d="M28 63h48M31 72h42M41 54l2 31M53 54v31M65 54l-2 31" stroke="#8C4B1B" strokeWidth="1.4" opacity="0.75" />
      </g>

      {/* Silog Plate (Garlic rice + sunny-side egg + longganisa) */}
      <g>
        <ellipse cx="101" cy="91" rx="39" ry="17" fill="#FFFDF8" stroke="#6E3B16" strokeWidth="2" />
        <ellipse cx="101" cy="90" rx="31" ry="12.5" fill="#FDF5E6" stroke="#D9B78D" strokeWidth="1.3" />
        {/* Sinangag mound */}
        <path d="M74 91c0-9 8-15 17-15s16 6 16 15c0 4-6 7-16 7s-17-3-17-7Z" fill="#FFFDF5" stroke="#6E3B16" strokeWidth="1.7" />
        <circle cx="84" cy="88" r="1.1" fill="#C88B44" />
        <circle cx="91" cy="84" r="1.2" fill="#C88B44" />
        <circle cx="97" cy="89" r="1.1" fill="#C88B44" />
        <circle cx="88" cy="92" r="1.1" fill="#C88B44" />
        {/* Sunny-side egg */}
        <ellipse cx="97" cy="80" rx="13" ry="8.5" fill="#FFFFFF" stroke="#6E3B16" strokeWidth="1.8" />
        <circle cx="98" cy="79" r="5" fill="#F9A825" stroke="#B55B0A" strokeWidth="1.4" />
        <circle cx="96.5" cy="77.5" r="1.4" fill="#FFF3C4" />
        {/* Longganisa links */}
        <rect x="103" y="83" width="23" height="8.5" rx="4.2" transform="rotate(-14 103 83)" fill="#C84B11" stroke="#6E3B16" strokeWidth="1.8" />
        <rect x="106" y="90" width="22" height="8.5" rx="4.2" transform="rotate(-10 106 90)" fill="#B53C0C" stroke="#6E3B16" strokeWidth="1.8" />
        {/* Cucumber slices */}
        <circle cx="118" cy="79" r="4.2" fill="#6BBF59" stroke="#2D6A2E" strokeWidth="1.4" />
        <circle cx="123" cy="82" r="3.8" fill="#81CF6F" stroke="#2D6A2E" strokeWidth="1.4" />
      </g>

      {/* Croissant / pastry accent bottom-left */}
      <path d="M26 95c3-9 13-14 23-10 4 2 7 6 6 10-1 4-8 6-17 5-8-1-13-2-12-5Z" fill="#E69A45" stroke="#6E3B16" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M35 86c2 4 2 9 1 13M44 85c1 4 1 9 0 14" stroke="#8C4B1B" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default function AccountPageClient({
  initialProfile,
  initialOrders,
  initialReviews,
  initialProducts,
  initialIsLoggedIn,
  initialIsAdmin,
  initialUserId,
  initialSelectedOrderCode = null,
  hasNetworkError,
  paymentConfig,
}: AccountPageClientProps) {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>('tl');
  const [isLoggedIn, setIsLoggedIn] = useState(initialIsLoggedIn);
  const [profile, setProfile] = useState<CustomerProfile | null>(initialProfile);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [reviews, setReviews] =
    useState<CustomerReviewWithProduct[]>(initialReviews);

  const [promoIndex, setPromoIndex] = useState(0);
  const [mobileTab, setMobileTab] = useState<'orders' | 'reviews'>('orders');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(() => {
    if (!initialSelectedOrderCode) return null;
    const match = initialOrders.find(
      (o) =>
        o.order_code.toLowerCase() === initialSelectedOrderCode.toLowerCase()
    );
    return match?.id ?? null;
  });

  // Edit Profile modal state
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editFullName, setEditFullName] = useState(
    initialProfile?.full_name || ''
  );
  const [editTower, setEditTower] = useState<SunshineTower>(
    initialProfile?.tower || 'Tower 1'
  );
  const [editUnitNumber, setEditUnitNumber] = useState(
    initialProfile?.unit_number || ''
  );
  const [editContactNumber, setEditContactNumber] = useState(
    initialProfile?.contact_number || ''
  );
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Edit Review modal state (from Reviews Given cards)
  const [editingReview, setEditingReview] =
    useState<CustomerReviewWithProduct | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [reviewImageUrls, setReviewImageUrls] = useState<string[]>([]);
  const [uploadingReviewPhotos, setUploadingReviewPhotos] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);

  // Order Review modal state (triggered after Complete Order or from completed orders)
  const [orderToReview, setOrderToReview] = useState<{
    order: OrderRecord;
    justCompleted: boolean;
  } | null>(null);
  const [completingOrderId, setCompletingOrderId] = useState<string | null>(
    null
  );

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

  useLockBodyScroll(
    Boolean(
      selectedOrder || isEditProfileOpen || editingReview || lightboxImageUrl
    )
  );

  const activeOrders = useMemo(
    () => orders.filter((o) => ACTIVE_STATUSES.has(o.status)),
    [orders]
  );

  const pastOrders = useMemo(
    () => orders.filter((o) => !ACTIVE_STATUSES.has(o.status)),
    [orders]
  );

  const existingReviewsByProductId = useMemo(() => {
    const map: Record<string, ExistingProductReview> = {};
    for (const r of reviews) {
      map[r.product_id] = {
        rating: r.rating,
        comment: r.comment || '',
        imageUrls: r.image_urls || [],
      };
    }
    return map;
  }, [reviews]);

  function handleCompleteOrderAndPromptReview(order: OrderRecord) {
    if (completingOrderId) return;
    setActionError(null);
    setCompletingOrderId(order.id);

    startTransition(async () => {
      try {
        const res = await completeMyOrderAction(order.id);
        if (!res.success) {
          setActionError(res.error || 'Could not complete order.');
          return;
        }
        if (res.orders) setOrders(res.orders);
        closeOrderModal();
        setOrderToReview({
          order: { ...order, status: 'complete' },
          justCompleted: true,
        });
        router.refresh();
      } finally {
        setCompletingOrderId(null);
      }
    });
  }

  function handleOrderReviewsSaved(saved: SavedReviewResult[]) {
    const nowIso = new Date().toISOString();
    setReviews((prev) => {
      const next = [...prev];
      for (const item of saved) {
        const idx = next.findIndex((r) => r.product_id === item.productId);
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            rating: item.rating,
            comment: item.comment,
            image_urls: item.imageUrls,
            updated_at: nowIso,
          };
        } else {
          next.unshift({
            id: `local-${item.productId}-${Date.now()}`,
            product_id: item.productId,
            user_id: profile?.user_id || initialUserId || '',
            reviewer_name: profile?.full_name || profile?.username || 'Neighbor',
            tower: profile?.tower ?? null,
            rating: item.rating,
            comment: item.comment,
            image_urls: item.imageUrls,
            created_at: nowIso,
            updated_at: nowIso,
            product: item.product,
          });
        }
      }
      return next;
    });
    router.refresh();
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

  useEffect(() => {
    setReviews(initialReviews);
  }, [initialReviews]);

  // Gentle auto-rotation for promo banner carousel
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPromoIndex((prev) => (prev + 1) % 3);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  // Live Realtime status updates for the customer's own orders
  useEffect(() => {
    const activeUserId = profile?.user_id || initialUserId;
    if (!isLoggedIn || !activeUserId) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`customer-account-orders-${activeUserId}`)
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

  function closeOrderModal() {
    setSelectedOrderId(null);
    if (
      typeof window !== 'undefined' &&
      window.location.search.includes('order=')
    ) {
      router.replace('/account', { scroll: false });
    }
  }

  function openEditProfile() {
    setEditFullName(profile?.full_name || '');
    setEditTower(profile?.tower || 'Tower 1');
    setEditUnitNumber(profile?.unit_number || '');
    setEditContactNumber(profile?.contact_number || '');
    setProfileError(null);
    setProfileNotice(null);
    setIsEditProfileOpen(true);
  }

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setProfileNotice(null);

    startTransition(async () => {
      const res = await updateCustomerProfileAction({
        full_name: editFullName,
        tower: editTower,
        unit_number: editUnitNumber,
        contact_number: editContactNumber,
      });

      if (!res.success) {
        setProfileError(res.error || 'Could not update profile.');
        return;
      }

      if (res.profile) {
        setProfile(res.profile);
      }
      setProfileNotice(t.profileSavedMsg);
      setIsEditProfileOpen(false);
      router.refresh();
    });
  }

  function openEditReview(review: CustomerReviewWithProduct) {
    setEditingReview(review);
    setReviewRating(review.rating);
    setReviewComment(review.comment || '');
    setReviewImageUrls(review.image_urls ? [...review.image_urls] : []);
    setUploadingReviewPhotos(false);
    setReviewError(null);
  }

  function handleSaveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!editingReview || uploadingReviewPhotos) return;
    setReviewError(null);

    const targetReview = editingReview;
    const savedImageUrls = [...reviewImageUrls];
    startTransition(async () => {
      const res = await submitProductReviewAction({
        productId: targetReview.product_id,
        rating: reviewRating,
        comment: reviewComment,
        imageUrls: savedImageUrls,
      });

      if (!res.success) {
        setReviewError(res.error || 'Could not update review.');
        return;
      }

      setReviews((prev) =>
        prev.map((item) =>
          item.id === targetReview.id
            ? {
                ...item,
                rating: reviewRating,
                comment: reviewComment.trim(),
                image_urls: savedImageUrls,
                updated_at: new Date().toISOString(),
              }
            : item
        )
      );
      setEditingReview(null);
      router.refresh();
    });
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
      setReviews([]);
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

  function formatPaymentSummary(order: OrderRecord): string {
    if (order.payment_method === 'cod') return t.cashOnDeliveryShort;
    if (order.payment_method === 'gcash') {
      return order.status === 'to_pay'
        ? 'GCash (To Pay)'
        : t.paidViaGcash;
    }
    return order.status === 'to_pay'
      ? 'Bank Transfer (To Pay)'
      : t.paidViaBank;
  }

  function formatActiveFooter(order: OrderRecord): string {
    const destination =
      order.dropoff_preference === 'lobby'
        ? `${order.tower} Lobby`
        : `${order.tower}, Unit ${order.unit_number}`;
    if (order.status === 'out_for_delivery') {
      return t.riderHeadingTo(destination);
    }
    if (order.status === 'preparing') return t.kitchenPreparingNote;
    if (order.status === 'to_pay') return t.awaitingPaymentNote;
    return t.orderReceivedNote;
  }

  const activeSlide =
    t.promoBannerSlides[promoIndex] || t.promoBannerSlides[0];

  return (
    <div className="min-h-screen bg-[#FFFAF0] pb-20">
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

      {/* Top Sun-Orange Header Banner with Woven Banig Strip */}
      <header className="relative overflow-hidden bg-gradient-to-b from-[#FFA318] via-[#F78E11] to-[#E6770A] pb-18 sm:pb-22">
        {/* Authentic woven diamond banig trim at top */}
        <div
          aria-hidden="true"
          className="h-4 sm:h-5 w-full"
          style={{
            backgroundColor: '#D97B29',
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='20' viewBox='0 0 36 20'%3E%3Crect width='36' height='20' fill='%23E58E26'/%3E%3Cpath d='M0 10L9 0L18 10L9 20Z' fill='%238A3E12'/%3E%3Cpath d='M18 10L27 0L36 10L27 20Z' fill='%23C84B11'/%3E%3Cpath d='M4 10L9 5L14 10L9 15Z' fill='%23F6C25B'/%3E%3Cpath d='M22 10L27 5L32 10L27 15Z' fill='%23FDE3A2'/%3E%3Cpath d='M7 10L9 8L11 10L9 12Z' fill='%238A3E12'/%3E%3Cpath d='M25 10L27 8L29 10L27 12Z' fill='%23C84B11'/%3E%3C/svg%3E")`,
            backgroundRepeat: 'repeat-x',
            backgroundSize: '36px 20px',
          }}
        />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-5 flex items-center justify-between gap-3">
          {/* Left: Back arrow + Account Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              aria-label={t.backToStorefront}
              className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-[#2D180A] flex items-center justify-center transition shrink-0"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-black text-lg sm:text-2xl tracking-tight text-[#2D180A] leading-tight truncate">
                {t.accountPageTitle}
              </h1>
              <p className="text-xs font-semibold text-[#5C2D0C]/85 leading-tight truncate">
                {t.accountPageSubtitle}
              </p>
            </div>
          </div>

          {/* Right: Sinag S100 Lockup + EN/TL Switch */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div
              role="group"
              aria-label="Language selector"
              className="inline-flex items-center bg-[#2D180A]/12 backdrop-blur-xs border border-[#2D180A]/10 rounded-xl p-0.5 text-[10px] font-extrabold"
            >
              <button
                type="button"
                onClick={() => selectLanguage('en')}
                className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                  language === 'en'
                    ? 'bg-[#2D180A] text-[#FFF8EC]'
                    : 'text-[#3B1F0E] hover:text-[#2D180A]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => selectLanguage('tl')}
                className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                  language === 'tl'
                    ? 'bg-[#2D180A] text-[#FFF8EC]'
                    : 'text-[#3B1F0E] hover:text-[#2D180A]'
                }`}
              >
                TL
              </button>
            </div>

            <Link
              href="/"
              className="flex items-center gap-2 text-right group"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FFD15C] via-[#F99B1C] to-[#D9531E] text-white flex items-center justify-center shadow-sm ring-2 ring-white/35 shrink-0 group-hover:scale-105 transition">
                <Sun className="w-5 h-5 fill-amber-100 text-white" />
              </div>
              <div className="account-desktop-only-block leading-tight">
                <p className="font-black text-[13px] text-[#2D180A]">
                  Sinag S100
                </p>
                <p className="text-[10px] font-semibold text-[#5C2D0C]/85">
                  Towers 1, 2, 3
                </p>
              </div>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 -mt-12 sm:-mt-14 relative z-10 space-y-6">
        {!isLoggedIn ? (
          <div className="bg-white border border-[#EFE8DC] rounded-[26px] p-6 max-w-md mx-auto shadow-[0_12px_30px_rgba(45,24,10,0.1)] space-y-4">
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

            <div className="pt-2 border-t border-amber-100 text-center">
              <Link
                href="/"
                className="text-xs font-bold text-[#D9531E] hover:underline"
              >
                ← {t.backToStorefront}
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Overlapping White Profile Card */}
            <section className="bg-white border border-[#EFE8DC] rounded-[24px] px-4 py-4 sm:px-6 sm:py-5 shadow-[0_10px_28px_rgba(45,24,10,0.08)]">
              <div className="flex items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  {/* Warm circular avatar */}
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#FDE7C3] to-[#F6C88C] border-2 border-[#FFF8EC] shadow-inner flex items-center justify-center shrink-0 relative">
                    <span className="font-black text-lg sm:text-xl text-[#6E3410] tracking-tight">
                      {getInitials(profile?.full_name, profile?.username)}
                    </span>
                    {profile?.phone_verified && (
                      <span
                        title={t.otpVerifiedBadge}
                        className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#1E5631] text-white border-2 border-white flex items-center justify-center"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h2 className="font-black text-base sm:text-xl text-[#2D180A] leading-tight truncate">
                        {profile?.full_name ||
                          (profile?.username ? `@${profile.username}` : t.accountPageTitle)}
                      </h2>
                      {profile?.phone_verified && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#E9F5EC] text-[#1E5631] border border-[#B7DFC2] px-2 py-0.5 rounded-full">
                          <ShieldCheck className="w-2.5 h-2.5" />
                          {t.otpVerifiedBadge}
                        </span>
                      )}
                    </div>

                    {profile && (
                      <>
                        <p className="text-xs sm:text-[13px] text-[#6B4A32] truncate">
                          @{profile.username}
                          {profile.contact_number ? (
                            <> • {profile.contact_number}</>
                          ) : null}
                        </p>
                        <p className="text-xs sm:text-[13px] text-[#78533A] flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#D9531E] shrink-0" />
                          <span className="truncate">
                            {profile.tower}
                            {profile.unit_number
                              ? `, Unit ${profile.unit_number}`
                              : ''}
                          </span>
                        </p>
                      </>
                    )}
                  </div>
                </div>

                {/* Right actions: Edit Profile + Admin/Logout on desktop */}
                <div className="flex items-center gap-2 shrink-0">
                  {initialIsAdmin && (
                    <Link
                      href="/admin"
                      className="account-desktop-only-inline items-center text-xs font-bold text-[#5C3A21] hover:text-[#2D180A] bg-amber-50 border border-amber-200 rounded-full px-3.5 py-2 transition"
                    >
                      {t.adminLink}
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={openEditProfile}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2D180A] bg-white hover:bg-amber-50 border border-[#E2D6C7] hover:border-[#D9531E]/60 px-3.5 sm:px-4 py-2 rounded-full shadow-2xs transition cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#78533A]" />
                    <span>{t.editProfileBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isPending}
                    title={t.logoutBtn}
                    className="account-desktop-only-inline items-center gap-1 text-xs font-bold text-[#8A6245] hover:text-[#C84B11] px-2.5 py-2 rounded-full hover:bg-amber-50 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.logoutBtn}</span>
                  </button>
                </div>
              </div>

              {/* Mobile utility row (or saved notice on any viewport) */}
              <div
                className={`mt-3 pt-2.5 border-t border-[#F4ECE0] items-center justify-between gap-2 flex-wrap ${
                  profileNotice ? 'flex' : 'account-mobile-only-row'
                }`}
              >
                <div className="flex items-center gap-2">
                  {profileNotice && (
                    <span className="text-xs font-bold text-[#1E5631]">
                      ✓ {profileNotice}
                    </span>
                  )}
                  {initialIsAdmin && (
                    <Link
                      href="/admin"
                      className="account-mobile-only-row text-xs font-bold text-[#5C3A21] hover:text-[#2D180A] bg-amber-50 border border-amber-200 rounded-full px-3 py-1 transition"
                    >
                      {t.adminLink}
                    </Link>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isPending}
                  className="account-mobile-only-row items-center gap-1 text-xs font-bold text-[#8A6245] hover:text-[#C84B11] transition cursor-pointer ml-auto"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.logoutBtn}</span>
                </button>
              </div>
            </section>

            {/* OTP Verification Banner if not verified */}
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

            {/* Warm Neighborhood Promo Carousel Banner */}
            <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#FFF3D2] via-[#FCE1A6] to-[#F6C472] border border-[#F2C779] shadow-[0_8px_24px_rgba(180,100,20,0.09)] px-4 sm:px-7 pt-4 sm:pt-5 pb-3.5">
              {/* Subtle woven diamond motif corners */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-6 -right-6 w-28 h-28 opacity-20"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(45deg, #B85214 0 2px, transparent 2px 10px), repeating-linear-gradient(-45deg, #B85214 0 2px, transparent 2px 10px)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-8 -left-6 w-24 h-24 opacity-15"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(45deg, #B85214 0 2px, transparent 2px 10px), repeating-linear-gradient(-45deg, #B85214 0 2px, transparent 2px 10px)',
                }}
              />

              <div className="relative flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1.5 bg-[#C84B11] text-white text-[10px] sm:text-[11px] font-black uppercase tracking-wide px-2.5 py-1 rounded-md shadow-2xs">
                    <Megaphone className="w-3 h-3 shrink-0" />
                    <span className="truncate">{activeSlide.badge}</span>
                  </span>

                  <h3 className="font-black text-base sm:text-2xl text-[#2D180A] mt-2 leading-snug tracking-tight">
                    {activeSlide.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4E2E16] mt-1 leading-relaxed max-w-xl">
                    {activeSlide.body}
                  </p>
                  <p className="text-[11px] sm:text-xs font-semibold text-[#7A4B25] mt-2.5">
                    {activeSlide.footer}
                  </p>
                </div>

                <PromoBreakfastIllustration />
              </div>

              {/* Carousel indicator dots */}
              <div className="relative flex items-center justify-center gap-1.5 mt-3">
                {t.promoBannerSlides.map((slide, idx) => (
                  <button
                    key={slide.badge}
                    type="button"
                    aria-label={`Promo slide ${idx + 1}`}
                    onClick={() => setPromoIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === promoIndex
                        ? 'w-5 bg-[#D9531E]'
                        : 'w-2 bg-[#D9531E]/30 hover:bg-[#D9531E]/55'
                    }`}
                  />
                ))}
              </div>
            </section>

            {actionError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-2xl p-3">
                {actionError}
              </p>
            )}

            {/* Mobile Tab Bar: "My Orders" vs "Reviews" (hidden on desktop lg+) */}
            <div
              role="tablist"
              aria-label="Account sections"
              className="account-mobile-tabs gap-1.5 bg-white border border-[#EFE8DC] rounded-2xl p-1.5 shadow-[0_6px_18px_rgba(45,24,10,0.05)]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'orders'}
                onClick={() => setMobileTab('orders')}
                className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobileTab === 'orders'
                    ? 'bg-[#D9531E] text-white shadow-xs'
                    : 'text-[#5C3A21] hover:bg-amber-50'
                }`}
              >
                <span>{t.myOrdersTitle}</span>
                <span
                  className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                    mobileTab === 'orders'
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-100 text-[#78533A]'
                  }`}
                >
                  {orders.length}
                </span>
                {activeOrders.length > 0 && (
                  <span
                    className={`w-2 h-2 rounded-full animate-pulse ${
                      mobileTab === 'orders' ? 'bg-amber-200' : 'bg-[#D9531E]'
                    }`}
                  />
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'reviews'}
                onClick={() => setMobileTab('reviews')}
                className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobileTab === 'reviews'
                    ? 'bg-[#D9531E] text-white shadow-xs'
                    : 'text-[#5C3A21] hover:bg-amber-50'
                }`}
              >
                <span>{language === 'tl' ? 'Mga Review' : 'Reviews'}</span>
                <span
                  className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                    mobileTab === 'reviews'
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-100 text-[#78533A]'
                  }`}
                >
                  {reviews.length}
                </span>
              </button>
            </div>

            {/* Desktop 2-Column Layout (Orders Left, Reviews Right); Mobile Tabbed */}
            <div className="account-split-layout">
              {/* Left Column: Mga Order Ko / My Orders Section */}
              <section
                className={`space-y-3 ${
                  mobileTab === 'orders'
                    ? 'account-pane-active'
                    : 'account-pane-inactive'
                }`}
              >
                <div className="flex items-end justify-between gap-2 px-0.5">
                  <div>
                    <h2 className="font-black text-lg sm:text-xl text-[#2D180A] tracking-tight leading-tight">
                      {t.myOrdersTitle}
                    </h2>
                    <p className="text-xs text-[#78533A] mt-0.5">
                      {t.accountOrdersSubtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-[#78533A]">
                      {t.ordersCountLabel(orders.length)}
                    </span>
                    <button
                      type="button"
                      onClick={() => router.refresh()}
                      title={t.refreshOrdersBtn}
                      aria-label={t.refreshOrdersBtn}
                      className="w-7 h-7 rounded-full bg-white hover:bg-amber-50 border border-[#EFE8DC] text-[#78533A] hover:text-[#2D180A] flex items-center justify-center transition cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {orders.length === 0 ? (
                  <div className="bg-white border border-[#EFE8DC] rounded-[24px] p-8 text-center shadow-[0_8px_24px_rgba(45,24,10,0.06)] space-y-3">
                    <p className="text-sm text-[#78533A]">{t.myOrdersEmpty}</p>
                    <Link
                      href="/"
                      className="inline-flex items-center gap-1.5 bg-[#D9531E] hover:bg-[#BD4212] text-white text-xs font-extrabold px-5 py-2.5 rounded-full shadow-sm transition"
                    >
                      {t.browseMenuBtn}
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Active Order Cards (Warm Peach Tinted) */}
                    {activeOrders.map((order) => {
                      const isToPay = order.status === 'to_pay';
                      const itemsText = summarizeOrderItems(order);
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
                          className={`rounded-[22px] p-4 sm:p-5 border-[1.5px] transition cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D9531E] ${
                            isToPay
                              ? 'bg-[#FFF3F1] border-[#F4A698] hover:border-[#D9531E] shadow-[0_6px_18px_rgba(190,45,30,0.07)]'
                              : 'bg-[#FFF4EA] border-[#F3B284] hover:border-[#D9531E] shadow-[0_6px_18px_rgba(217,83,30,0.08)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1 space-y-1.5">
                              {/* Active Status Pill */}
                              <span
                                className={`inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-0.5 rounded-full ${
                                  isToPay
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-[#FDE1C8] text-[#C84B11]'
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full animate-pulse ${
                                    isToPay ? 'bg-rose-600' : 'bg-[#D9531E]'
                                  }`}
                                />
                                <span>
                                  {isToPay
                                    ? `${t.toPayBadgeLabel} • ${t.statusLabels[order.status]}`
                                    : `${t.activeBadgeLabel} • ${t.statusLabels[order.status]}${
                                        order.status === 'out_for_delivery'
                                          ? ' (10–15 mins)'
                                          : ''
                                      }`}
                                </span>
                              </span>

                              {/* Order Code + Time */}
                              <p className="font-black text-sm sm:text-[15px] text-[#2D180A] leading-snug">
                                Order #{order.order_code} —{' '}
                                {formatOrderDateTime(order.created_at, language)}
                              </p>

                              {/* Items summary */}
                              {itemsText && (
                                <p className="text-xs sm:text-[13px] text-[#4A2B16] line-clamp-2">
                                  {itemsText}
                                </p>
                              )}

                              {/* Total + Payment Method */}
                              <p className="text-xs sm:text-[13px] text-[#6B4A32]">
                                <span className="font-black text-[#2D180A]">
                                  Total: ₱{order.total_amount}
                                </span>{' '}
                                • {formatPaymentSummary(order)}
                              </p>

                              {/* Bottom Status / Rider line */}
                              <div className="pt-1 flex items-center flex-wrap gap-2 text-xs text-[#78533A]">
                                <span className="inline-flex items-center gap-1.5">
                                  {order.status === 'out_for_delivery' ? (
                                    <Bike className="w-3.5 h-3.5 text-[#D9531E] shrink-0" />
                                  ) : isToPay ? (
                                    <Clock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                  ) : (
                                    <UtensilsCrossed className="w-3.5 h-3.5 text-[#D9531E] shrink-0" />
                                  )}
                                  <span>{formatActiveFooter(order)}</span>
                                </span>

                                {isToPay && (
                                  <span className="inline-flex items-center text-[11px] font-extrabold text-white bg-[#D9531E] px-2.5 py-0.5 rounded-full">
                                    {t.trackerAttachPaymentBtn}
                                  </span>
                                )}
                              </div>
                            </div>

                            <ChevronRight className="w-5 h-5 text-[#9C7254] shrink-0" />
                          </div>
                        </div>
                      );
                    })}

                    {/* Past / Delivered / Completed Order History Cards */}
                    {pastOrders.map((order) => {
                      const itemsText = summarizeOrderItems(order);
                      const isCancelled = order.status === 'cancelled';
                      const reviewableItems =
                        order.status === 'complete'
                          ? resolveOrderReviewableProducts(
                              order,
                              initialProducts
                            )
                          : [];
                      const allReviewed =
                        reviewableItems.length > 0 &&
                        reviewableItems.every((p) =>
                          Boolean(existingReviewsByProductId[p.id])
                        );
                      const isThisCompleting = completingOrderId === order.id;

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
                          className="w-full bg-white border border-[#EFE8DC] hover:border-amber-300 rounded-[20px] px-4 py-3.5 shadow-[0_8px_22px_rgba(45,24,10,0.06)] hover:shadow-[0_10px_26px_rgba(45,24,10,0.09)] transition flex items-center justify-between gap-3 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D9531E]"
                        >
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2D180A]">
                                {isCancelled ? (
                                  <X className="w-3.5 h-3.5 text-stone-500 stroke-[2.5]" />
                                ) : (
                                  <Check className="w-3.5 h-3.5 text-[#1E5631] stroke-[2.75]" />
                                )}
                                <span>
                                  {t.statusLabels[order.status]} •{' '}
                                  {formatDisplayDate(order.created_at)}
                                </span>
                              </span>

                              {order.status === 'delivered' && (
                                <button
                                  type="button"
                                  disabled={isThisCompleting}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCompleteOrderAndPromptReview(order);
                                  }}
                                  className="inline-flex items-center gap-1 text-[10px] font-extrabold text-white bg-[#1E5631] hover:bg-[#164225] disabled:opacity-60 px-2.5 py-0.5 rounded-full cursor-pointer transition"
                                >
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  {isThisCompleting
                                    ? t.trackerCompletingOrder
                                    : t.trackerCompleteOrderBtn}
                                </button>
                              )}

                              {order.status === 'complete' &&
                                reviewableItems.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setOrderToReview({
                                        order,
                                        justCompleted: false,
                                      });
                                    }}
                                    className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border cursor-pointer transition ${
                                      allReviewed
                                        ? 'bg-amber-50 hover:bg-amber-100 text-[#9A3412] border-amber-200'
                                        : 'bg-[#FFF0E5] hover:bg-[#FDE1C8] text-[#C84B11] border-[#F3B284]'
                                    }`}
                                  >
                                    <Star className="w-2.5 h-2.5 fill-[#E86A17] text-[#E86A17]" />
                                    <span>
                                      {allReviewed
                                        ? t.editYourReviewBtn
                                        : t.addReviewBtn}
                                    </span>
                                  </button>
                                )}
                            </div>

                            <p className="text-xs sm:text-[13px] text-[#3B1F0E] leading-relaxed">
                              <span className="font-black text-[#2D180A]">
                                Order #{order.order_code}
                              </span>
                              {itemsText ? ` — ${itemsText}` : ''} •{' '}
                              <span className="font-black text-[#2D180A]">
                                Total: ₱{order.total_amount}
                              </span>
                            </p>
                          </div>

                          <ChevronRight className="w-4 h-4 text-[#9C7254] shrink-0" />
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Right Column: Mga Review na Binigay / Reviews Given Section */}
              <section
                className={`space-y-3 ${
                  mobileTab === 'reviews'
                    ? 'account-pane-active'
                    : 'account-pane-inactive'
                }`}
              >
                <div className="flex items-end justify-between gap-2 px-0.5">
                  <div>
                    <h2 className="font-black text-lg sm:text-xl text-[#2D180A] tracking-tight leading-tight">
                      {t.reviewsGivenTitle}
                    </h2>
                    <p className="text-xs text-[#78533A] mt-0.5">
                      {t.reviewsGivenSubtitle}
                    </p>
                  </div>

                  <span className="text-xs font-semibold text-[#78533A] shrink-0">
                    {t.reviewsCountBadge(reviews.length)}
                  </span>
                </div>

                {reviews.length === 0 ? (
                  <div className="bg-white border border-[#EFE8DC] rounded-[24px] p-6 text-center shadow-[0_8px_24px_rgba(45,24,10,0.06)] space-y-3">
                    <p className="text-xs sm:text-sm text-[#78533A]">
                      {t.reviewsGivenEmpty}
                    </p>
                    <Link
                      href="/"
                      className="inline-flex items-center gap-1.5 bg-[#D9531E] hover:bg-[#BD4212] text-white text-xs font-extrabold px-5 py-2.5 rounded-full shadow-sm transition"
                    >
                      {t.browseMenuBtn}
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    {reviews.map((review) => {
                      const photoUrl =
                        review.image_urls?.[0] ||
                        review.product?.modal_image_url ||
                        review.product?.image_url ||
                        null;
                      return (
                        <div
                          key={review.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => openEditReview(review)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openEditReview(review);
                            }
                          }}
                          className="group bg-white border border-[#EFE8DC] hover:border-amber-300 rounded-[22px] overflow-hidden shadow-[0_8px_24px_rgba(45,24,10,0.07)] hover:shadow-[0_14px_30px_rgba(45,24,10,0.11)] transition flex flex-col text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D9531E]"
                        >
                          <div className="aspect-[16/10] w-full bg-gradient-to-br from-[#FFF1D6] to-[#FBD8A2] relative overflow-hidden flex items-center justify-center">
                            {photoUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={photoUrl}
                                alt={review.product?.name || 'Reviewed item'}
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              />
                            ) : (
                              <span className="text-4xl select-none">
                                {review.product?.emoji || '🍳'}
                              </span>
                            )}
                            {review.image_urls && review.image_urls.length > 1 && (
                              <span className="absolute bottom-2 right-2 bg-black/65 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                                {review.image_urls.length} photos
                              </span>
                            )}
                          </div>

                          <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-1.5">
                            <div className="space-y-1">
                              <p className="font-black text-[13px] sm:text-sm text-[#2D180A] leading-snug line-clamp-2">
                                {review.product?.name || 'Sinag S100 Item'}
                              </p>

                              <div className="flex items-center gap-1 flex-wrap">
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`w-3.5 h-3.5 ${
                                        star <= review.rating
                                          ? 'fill-[#E86A17] text-[#E86A17]'
                                          : 'fill-amber-100 text-amber-200'
                                      }`}
                                    />
                                  ))}
                                </div>
                                <span className="text-[11px] font-bold text-[#78533A]">
                                  ({review.rating}/5)
                                </span>
                              </div>

                              {review.comment && (
                                <p className="text-[11px] text-[#6B4A32] line-clamp-2 leading-relaxed pt-0.5">
                                  “{review.comment}”
                                </p>
                              )}

                              {review.image_urls &&
                                review.image_urls.length > 0 && (
                                  <ReviewPhotoStrip
                                    imageUrls={review.image_urls}
                                    size="xs"
                                    onSelectPhoto={(url) =>
                                      setLightboxImageUrl(url)
                                    }
                                  />
                                )}
                            </div>

                            <p className="text-[11px] font-medium text-[#8C684C] pt-1">
                              {formatDisplayDate(
                                review.updated_at || review.created_at
                              )}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>

      {/* Edit Profile Modal */}
      {isEditProfileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setIsEditProfileOpen(false)}
          className="fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 border border-amber-200 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-amber-200/70 pb-3">
              <div>
                <h2 className="font-black text-lg text-[#2D180A]">
                  {t.editProfileTitle}
                </h2>
                <p className="text-xs text-[#78533A]">
                  {t.editProfileSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditProfileOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] hover:bg-amber-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <FloatingInput
                type="text"
                required
                value={editFullName}
                onChange={(e) => setEditFullName(e.target.value)}
                label={t.namePlaceholder}
              />

              <FloatingInput
                type="tel"
                required
                value={editContactNumber}
                onChange={(e) => setEditContactNumber(e.target.value)}
                label={t.contactPlaceholder}
              />

              <div className="space-y-1.5">
                <p className="text-xs font-extrabold text-[#5C3A21]">
                  {t.towerUnitLabel}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {TOWERS.map((tw) => (
                    <button
                      key={tw}
                      type="button"
                      onClick={() => setEditTower(tw)}
                      className={`py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                        editTower === tw
                          ? 'bg-[#D9531E] text-white border-[#D9531E]'
                          : 'bg-white text-[#5C3A21] border-amber-200 hover:bg-amber-50'
                      }`}
                    >
                      {tw}
                    </button>
                  ))}
                </div>
              </div>

              <FloatingInput
                type="text"
                value={editUnitNumber}
                onChange={(e) => setEditUnitNumber(e.target.value)}
                label={t.unitPlaceholder}
              />

              {profileError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                  {profileError}
                </p>
              )}

              <button
                type="submit"
                disabled={isPending}
                className="w-full bg-[#D9531E] hover:bg-[#BD4212] disabled:opacity-60 text-white font-black py-3 rounded-full text-sm cursor-pointer shadow-sm transition"
              >
                {isPending ? t.savingProfileBtn : t.saveProfileBtn}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Order Detail / Payment / Confirmation Modal */}
      {selectedOrder &&
        (() => {
          const isToPay = selectedOrder.status === 'to_pay';
          const selectedMethod =
            methodInputs[selectedOrder.id] ||
            (selectedOrder.payment_method === 'gcash'
              ? 'gcash'
              : 'bank_transfer');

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
                      {isToPay
                        ? t.checkoutToPayTitle
                        : `Order #${selectedOrder.order_code}`}
                    </h2>
                    <p className="text-xs text-[#78533A] font-medium">
                      {formatOrderDateTime(selectedOrder.created_at, language)} •{' '}
                      {selectedOrder.dropoff_preference === 'lobby'
                        ? `${selectedOrder.tower} Lobby`
                        : `${selectedOrder.tower}, Unit ${selectedOrder.unit_number}`}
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
                      {ACTIVE_STATUSES.has(selectedOrder.status) && (
                        <p className="text-xs text-[#4A2B16]">
                          {t.orderEtaPrefix}{' '}
                          <strong>{t.orderEtaTime}</strong>
                          {t.orderEtaSuffix}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Itemized breakdown */}
                  {selectedOrder.order_items &&
                    selectedOrder.order_items.length > 0 && (
                      <div className="bg-amber-50/75 border border-amber-200/80 rounded-2xl p-3.5 space-y-2 text-xs">
                        {selectedOrder.order_items.map((item) => {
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
                              <span className="font-bold text-[#2D180A] shrink-0">
                                ₱{item.unit_price * item.quantity}
                              </span>
                            </div>
                          );
                        })}

                        <div className="pt-2 border-t border-amber-200/80 flex items-center justify-between font-black text-sm text-[#2D180A]">
                          <span>{t.totalLabel}</span>
                          <span>₱{selectedOrder.total_amount}</span>
                        </div>

                        <p className="text-[11px] text-[#78533A]">
                          {t.trackerPaymentLabel}:{' '}
                          <strong className="text-[#2D180A]">
                            {selectedOrder.payment_method === 'cod'
                              ? 'COD'
                              : selectedOrder.payment_method === 'gcash'
                              ? `GCash${
                                  selectedOrder.payment_reference
                                    ? ` • ${selectedOrder.payment_reference}`
                                    : ''
                                }`
                              : `Bank${
                                  selectedOrder.payment_reference
                                    ? ` • ${selectedOrder.payment_reference}`
                                    : ''
                                }`}
                          </strong>
                        </p>

                        {selectedOrder.notes && (
                          <p className="pt-1 border-t border-amber-200/70 text-[#C84B11] font-semibold">
                            📝 {selectedOrder.notes}
                          </p>
                        )}
                      </div>
                    )}

                  {/* Inline Attach Payment Reference when order is to_pay */}
                  {isToPay && (
                    <div className="bg-rose-50/75 border border-rose-200 rounded-2xl p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center gap-1.5 font-extrabold text-rose-950">
                        <Clock className="w-3.5 h-3.5" /> {t.attachRefTitle}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setMethodInputs((prev) => ({
                              ...prev,
                              [selectedOrder.id]: 'gcash',
                            }))
                          }
                          className={`py-2 rounded-xl font-bold border cursor-pointer ${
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
                              [selectedOrder.id]: 'bank_transfer',
                            }))
                          }
                          className={`py-2 rounded-xl font-bold border cursor-pointer ${
                            selectedMethod === 'bank_transfer'
                              ? 'bg-indigo-700 text-white border-indigo-700'
                              : 'bg-white text-[#5C3A21] border-amber-200'
                          }`}
                        >
                          🏦 Bank
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 bg-white border border-amber-200/80 rounded-xl px-3 py-2 text-[11px]">
                        <span className="font-semibold text-[#2D180A] truncate">
                          {selectedMethod === 'gcash'
                            ? `${paymentConfig.gcashNumber} (${paymentConfig.gcashName})`
                            : paymentConfig.bankDetails}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              `${selectedOrder.id}-${selectedMethod}`,
                              selectedMethod === 'gcash'
                                ? paymentConfig.gcashNumber
                                : paymentConfig.bankDetails
                            )
                          }
                          className="shrink-0 inline-flex items-center gap-1 font-bold text-[#C84B11] cursor-pointer"
                        >
                          {copiedId ===
                          `${selectedOrder.id}-${selectedMethod}` ? (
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
                          value={refInputs[selectedOrder.id] || ''}
                          onChange={(e) =>
                            setRefInputs((prev) => ({
                              ...prev,
                              [selectedOrder.id]: e.target.value,
                            }))
                          }
                          label={
                            selectedMethod === 'gcash'
                              ? t.gcashRefPlaceholder
                              : t.bankRefPlaceholder
                          }
                          className="rounded-xl"
                        />
                        <button
                          type="button"
                          disabled={
                            isPending ||
                            !(refInputs[selectedOrder.id] || '').trim()
                          }
                          onClick={() => handleAttachReference(selectedOrder)}
                          className="bg-[#1E5631] hover:bg-[#164225] disabled:opacity-50 text-white font-extrabold px-4 py-2 rounded-xl cursor-pointer"
                        >
                          {isPending ? t.updatingPayment : t.attachRefSubmit}
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleSwitchToCod(selectedOrder)}
                        className="text-[11px] font-bold text-[#78533A] hover:text-[#2D180A] underline cursor-pointer"
                      >
                        {t.switchToCodBtn}
                      </button>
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
                      disabled={
                        isPending || completingOrderId === selectedOrder.id
                      }
                      onClick={() =>
                        handleCompleteOrderAndPromptReview(selectedOrder)
                      }
                      className="w-full bg-[#1E5631] hover:bg-[#164225] disabled:opacity-60 text-white font-extrabold py-3 rounded-2xl text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>
                        {completingOrderId === selectedOrder.id
                          ? t.trackerCompletingOrder
                          : t.trackerCompleteOrderBtn}
                      </span>
                    </button>
                  )}

                  {selectedOrder.status === 'complete' &&
                    resolveOrderReviewableProducts(
                      selectedOrder,
                      initialProducts
                    ).length > 0 && (() => {
                      const reviewables = resolveOrderReviewableProducts(
                        selectedOrder,
                        initialProducts
                      );
                      const allReviewed = reviewables.every((p) =>
                        Boolean(existingReviewsByProductId[p.id])
                      );
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            const target = selectedOrder;
                            closeOrderModal();
                            setOrderToReview({
                              order: target,
                              justCompleted: false,
                            });
                          }}
                          className="w-full bg-amber-50 hover:bg-amber-100 text-[#9A3412] border border-amber-300 font-extrabold py-3 rounded-2xl text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                        >
                          <Star className="w-4 h-4 fill-[#E86A17] text-[#E86A17]" />
                          <span>
                            {allReviewed
                              ? t.editYourReviewBtn
                              : t.addReviewBtn}
                          </span>
                        </button>
                      );
                    })()}

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const code = selectedOrder.order_code;
                        closeOrderModal();
                        setChatTrigger({ orderCode: code, nonce: Date.now() });
                      }}
                      className="w-full bg-[#D9531E] hover:bg-[#BD4212] text-white font-extrabold py-3 rounded-2xl text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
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

      {/* Edit Review Modal */}
      {editingReview && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingReview(null)}
          className="fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 border border-amber-200 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-amber-200/70 pb-3">
              <div className="min-w-0">
                <h2 className="font-black text-lg text-[#2D180A] truncate">
                  {editingReview.product?.name || t.editReviewTitle}
                </h2>
                <p className="text-xs text-[#78533A]">{t.editReviewTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                aria-label="Close"
                className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] hover:bg-amber-200 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReview} className="space-y-4">
              <div className="flex items-center justify-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`${star} stars`}
                    className="p-1 cursor-pointer transition hover:scale-110"
                  >
                    <Star
                      className={`w-8 h-8 ${
                        star <= reviewRating
                          ? 'fill-[#E86A17] text-[#E86A17]'
                          : 'fill-amber-100 text-amber-300'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                maxLength={1000}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={t.reviewCommentPlaceholder}
                className="w-full rounded-2xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm text-[#2D180A] placeholder:text-[#A4836B] focus:outline-none focus:ring-2 focus:ring-[#D9531E]/35 focus:border-[#D9531E]"
              />

              <ReviewImageUploader
                productId={editingReview.product_id}
                imageUrls={reviewImageUrls}
                onChange={setReviewImageUrls}
                onUploadingChange={setUploadingReviewPhotos}
                language={language}
              />

              {reviewError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                  {reviewError}
                </p>
              )}

              <button
                type="submit"
                disabled={isPending || uploadingReviewPhotos}
                className="w-full bg-[#D9531E] hover:bg-[#BD4212] disabled:opacity-60 text-white font-black py-3 rounded-full text-sm cursor-pointer shadow-sm transition"
              >
                {uploadingReviewPhotos
                  ? t.uploadingPhotosBtn
                  : isPending
                  ? t.submittingReviewBtn
                  : t.updateReviewBtn}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Order Review Modal (post-completion or from completed order history) */}
      {orderToReview && (
        <OrderReviewModal
          order={orderToReview.order}
          products={initialProducts}
          existingReviewsByProductId={existingReviewsByProductId}
          justCompleted={orderToReview.justCompleted}
          language={language}
          onClose={() => setOrderToReview(null)}
          onReviewsSaved={handleOrderReviewsSaved}
        />
      )}

      {/* Review Photo Lightbox */}
      {lightboxImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImageUrl(null)}
          className="fixed inset-0 bg-black/85 z-[70] flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxImageUrl(null)}
            aria-label="Close photo"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxImageUrl}
            alt="Review photo full size"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      <LiveChatWidget language={language} openTrigger={chatTrigger} />
    </div>
  );
}
