'use client';

import React, { useState, useMemo, useTransition, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  ArrowLeft,
  Heart,
  Star,
  Sun,
  Flame,
  Languages,
  User,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  CartItem,
  CustomerProfile,
  DropoffPreference,
  EggChoice,
  ExtraEggChoice,
  OrderItemOptions,
  OrderRecord,
  PaymentMethod,
  Product,
  ProductCategory,
  ProductRatingSummary,
  ProductReview,
  RiceChoice,
  SunshineTower,
  WishlistItem,
} from '@/lib/types';
import {
  Language,
  LANGUAGE_STORAGE_KEY,
  STOREFRONT_COPY,
} from '@/lib/i18n';
import {
  ATCHARA_EXTRA_PRICE,
  buildCartKey,
  EGG_OPTIONS,
  EXTRA_EGG_OPTIONS,
  EXTRA_RICE_OPTIONS,
  formatOrderItemOptions,
  getSilogExtraPrice,
  RICE_OPTIONS,
} from '@/lib/options';
import {
  getProductReviewsAction,
  placeOrderAction,
  submitProductReviewAction,
  submitWishlistItemAction,
  upvoteWishlistItemAction,
} from '@/app/actions/store';
import { signUpCustomerAction } from '@/app/actions/auth';
import {
  CustomerLoginForm,
  CustomerLoginModal,
  OtpVerifyBox,
} from '@/components/CustomerModals';
import { FloatingInput, FloatingTextarea } from '@/components/FloatingField';
import ActiveOrderTrackerBar from '@/components/ActiveOrderTrackerBar';
import OrderReviewModal from '@/components/OrderReviewModal';
import ReviewImageUploader, {
  ReviewPhotoStrip,
} from '@/components/ReviewImageUploader';
import LiveChatWidget, { LiveChatTrigger } from '@/components/LiveChatWidget';
import BreakfastCard from '@/components/BreakfastCard';
import SariSariCard from '@/components/SariSariCard';
import StoreClosedIcon from '@/components/StoreClosedIcon';
import { createClient } from '@/lib/supabase/client';
import { useLockBodyScroll } from '@/lib/useLockBodyScroll';
import {
  getSariSariSubcategory,
  SARI_SARI_SUBCATEGORIES,
  SariSariSubcategory,
} from '@/lib/sariSari';

interface StorefrontClientProps {
  initialProducts: Product[];
  initialWishlist: WishlistItem[];
  initialReviewSummaries?: Record<string, ProductRatingSummary>;
  initialProfile: CustomerProfile | null;
  initialOrders: OrderRecord[];
  initialIsLoggedIn: boolean;
  initialIsAdmin: boolean;
  initialUserId?: string | null;
  isSupabaseConnected: boolean;
  hasNetworkError?: boolean;
  initialIsOffline?: boolean;
  paymentConfig: {
    gcashNumber: string;
    gcashName: string;
    bankDetails: string;
    viberNumber: string;
  };
}

const MENU_SECTION_ORDER: { id: ProductCategory; emoji: string }[] = [
  { id: 'silog', emoji: '🍳' },
  { id: 'inumin', emoji: '☕' },
  { id: 'sari_sari', emoji: '🏪' },
];

export default function StorefrontClient({
  initialProducts,
  initialWishlist,
  initialReviewSummaries = {},
  initialProfile,
  initialOrders,
  initialIsLoggedIn,
  initialIsAdmin,
  initialUserId = null,
  isSupabaseConnected,
  hasNetworkError = false,
  initialIsOffline = false,
  paymentConfig,
}: StorefrontClientProps) {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>('tl');
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [isStoreOffline, setIsStoreOffline] = useState(initialIsOffline);
  const [showOfflineModal, setShowOfflineModal] = useState(initialIsOffline);

  // Customer Account & Orders State
  const [isLoggedIn, setIsLoggedIn] = useState(initialIsLoggedIn);
  const [isAdmin] = useState(initialIsAdmin);
  const [profile, setProfile] = useState<CustomerProfile | null>(initialProfile);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>(initialOrders);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [chatTrigger, setChatTrigger] = useState<LiveChatTrigger | null>(null);
  const [trackerVisibility, setTrackerVisibility] = useState<
    'expanded' | 'minimized' | 'hidden'
  >('expanded');

  // Separated Checkout Flow State
  const [checkoutStep, setCheckoutStep] = useState<
    null | 'cart' | 'auth' | 'address' | 'payment' | 'confirmed'
  >(null);
  const [authStepTab, setAuthStepTab] = useState<'login' | 'signup'>('login');
  const [signupName, setSignupName] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [authStepError, setAuthStepError] = useState<string | null>(null);
  const [addressStepError, setAddressStepError] = useState<string | null>(null);

  const [activeSariSariSubcategory, setActiveSariSariSubcategory] =
    useState<SariSariSubcategory>('drinks');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const silogScrollRef = useRef<HTMLDivElement | null>(null);
  const sariSariSectionRef = useRef<HTMLElement | null>(null);
  const baseHeaderRef = useRef<HTMLDivElement | null>(null);
  const stickySearchBarRef = useRef<HTMLDivElement | null>(null);
  const inPageSearchRef = useRef<HTMLDivElement | null>(null);
  const inPageSubcatsRef = useRef<HTMLDivElement | null>(null);
  const [showStickySearch, setShowStickySearch] = useState(false);
  const [showStickySubcats, setShowStickySubcats] = useState(false);
  const [silogCanScroll, setSilogCanScroll] = useState({ left: false, right: true });

  // Product Detail / Options & Reviews Modal State
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null);
  const [modalView, setModalView] = useState<'details' | 'reviews'>('details');
  type ProductSwipePhase =
    | 'entering'
    | 'idle'
    | 'dragging-x'
    | 'dragging-y'
    | 'exiting-right'
    | 'exiting-down';
  const productTouchRef = useRef<{
    x: number;
    y: number;
    time: number;
    locked: 'none' | 'horizontal' | 'vertical' | 'scroll';
    scrollTop: number;
  } | null>(null);
  const productTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [productDragX, setProductDragX] = useState(0);
  const [productDragY, setProductDragY] = useState(0);
  const [productSwipePhase, setProductSwipePhase] =
    useState<ProductSwipePhase>('idle');

  useEffect(() => {
    return () => {
      if (productTimerRef.current) clearTimeout(productTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setProductDragX(0);
    setProductDragY(0);
    productTouchRef.current = null;
    if (!customizingProduct) {
      setProductSwipePhase('idle');
      return;
    }
    let raf2: number | null = null;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setProductSwipePhase('idle');
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2 !== null) cancelAnimationFrame(raf2);
    };
  }, [customizingProduct]);
  const [selectedEgg, setSelectedEgg] = useState<EggChoice | null>(null);
  const [selectedRice, setSelectedRice] = useState<RiceChoice | null>(null);
  const [selectedExtraEgg, setSelectedExtraEgg] = useState<ExtraEggChoice | null>(null);
  const [selectedExtraRice, setSelectedExtraRice] = useState<RiceChoice | null>(null);
  const [addAtchara, setAddAtchara] = useState(false);
  const [customQty, setCustomQty] = useState(1);

  // Reviews State
  const [reviewSummaries, setReviewSummaries] = useState<
    Record<string, ProductRatingSummary>
  >(initialReviewSummaries);
  const [productReviews, setProductReviews] = useState<ProductReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewImageUrls, setReviewImageUrls] = useState<string[]>([]);
  const [uploadingReviewPhotos, setUploadingReviewPhotos] = useState(false);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSavedNotice, setReviewSavedNotice] = useState(false);
  const [orderToReview, setOrderToReview] = useState<{
    order: OrderRecord;
    justCompleted: boolean;
  } | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<Record<string, boolean>>({});

  // Checkout Form State (Sunshine 100 Pioneer St.)
  const [customerName, setCustomerName] = useState(initialProfile?.full_name || '');
  const [tower, setTower] = useState<SunshineTower>(initialProfile?.tower || 'Tower 1');
  const [unitNumber, setUnitNumber] = useState(initialProfile?.unit_number || '');
  const [contactNumber, setContactNumber] = useState(initialProfile?.contact_number || '');
  const [dropoff, setDropoff] = useState<DropoffPreference>('unit_door');
  const [isResident, setIsResident] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [payLater, setPayLater] = useState(false);
  const [codChangeFor, setCodChangeFor] = useState<string>('');
  const [paymentReference, setPaymentReference] = useState('');
  const [notes, setNotes] = useState('');

  // Order Confirmation State
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderCode: string;
    totalAmount: number;
    isToPay: boolean;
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

  const isAnyModalOpen =
    showLanguageModal ||
    (showOfflineModal && !showLanguageModal) ||
    Boolean(customizingProduct) ||
    checkoutStep !== null ||
    isWishlistOpen ||
    isLoginOpen;
  useLockBodyScroll(isAnyModalOpen);

  const t = STOREFRONT_COPY[language];

  const activeOrders = useMemo(
    () =>
      myOrders.filter(
        (o) => o.status !== 'complete' && o.status !== 'cancelled'
      ),
    [myOrders]
  );

  useEffect(() => {
    setMyOrders(initialOrders);
  }, [initialOrders]);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  useEffect(() => {
    setIsStoreOffline(initialIsOffline);
    if (initialIsOffline) {
      setShowOfflineModal(true);
    } else {
      setShowOfflineModal(false);
    }
  }, [initialIsOffline]);

  // Live Realtime updates when store offline status is toggled
  useEffect(() => {
    if (!isSupabaseConnected) return;
    const supabase = createClient();
    const channel = supabase
      .channel('storefront-store-settings')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'store_settings',
          filter: 'id=eq.1',
        },
        (payload) => {
          const nextOffline = Boolean(
            (payload.new as { is_offline?: boolean } | null)?.is_offline
          );
          setIsStoreOffline(nextOffline);
          setShowOfflineModal(nextOffline);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isSupabaseConnected]);

  // Live Realtime status updates for the customer's active orders
  useEffect(() => {
    const activeUserId = profile?.user_id || initialUserId;
    if (!isSupabaseConnected || !isLoggedIn || !activeUserId) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`storefront-orders-${activeUserId}`)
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
  }, [isSupabaseConnected, isLoggedIn, profile?.user_id, initialUserId, router]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'en' || saved === 'tl') {
        setLanguage(saved);
      } else {
        setShowLanguageModal(true);
      }
      const savedFavs = window.localStorage.getItem('sinag_s100_favorites');
      if (savedFavs) {
        setFavoriteIds(JSON.parse(savedFavs) as Record<string, boolean>);
      }
    } catch {
      setShowLanguageModal(true);
    }
  }, []);

  function toggleFavorite(productId: string) {
    setFavoriteIds((prev) => {
      const next = { ...prev, [productId]: !prev[productId] };
      try {
        window.localStorage.setItem('sinag_s100_favorites', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  function selectLanguage(nextLang: Language) {
    setLanguage(nextLang);
    setShowLanguageModal(false);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return initialProducts.filter((product) => {
      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        (product.description_tl || '').toLowerCase().includes(query)
      );
    });
  }, [initialProducts, searchQuery]);

  const groupedSections = useMemo(() => {
    return MENU_SECTION_ORDER.map((sec) => ({
      ...sec,
      items: filteredProducts.filter((p) => p.category === sec.id),
    })).filter((sec) => sec.items.length > 0);
  }, [filteredProducts]);

  function updateSilogScrollState() {
    const el = silogScrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setSilogCanScroll({
      left: el.scrollLeft > 4,
      right: maxScroll - el.scrollLeft > 4,
    });
  }

  function scrollSilogBy(direction: -1 | 1) {
    const el = silogScrollRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  }

  function handleSelectSariSariSubcategory(
    subId: SariSariSubcategory,
    scrollToSection = true
  ) {
    setActiveSariSariSubcategory(subId);
    if (searchQuery.trim()) {
      setSearchQuery('');
    }
    if (scrollToSection) {
      requestAnimationFrame(() => {
        sariSariSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      });
    }
  }

  useEffect(() => {
    let rafId: number | null = null;
    const updateStickyBars = () => {
      rafId = null;
      const baseHeaderH = baseHeaderRef.current?.offsetHeight ?? 68;
      const searchEl = inPageSearchRef.current;
      const subcatsEl = inPageSubcatsRef.current;
      const searchPassed = searchEl
        ? searchEl.getBoundingClientRect().bottom <= baseHeaderH
        : false;
      const stickySearchH = stickySearchBarRef.current?.offsetHeight ?? 52;
      const subcatsThreshold = baseHeaderH + (searchPassed ? stickySearchH : 0);
      const subcatsPassed = subcatsEl
        ? subcatsEl.getBoundingClientRect().bottom <= subcatsThreshold
        : false;

      setShowStickySearch((prev) => (prev === searchPassed ? prev : searchPassed));
      setShowStickySubcats((prev) => (prev === subcatsPassed ? prev : subcatsPassed));
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(updateStickyBars);
    };

    updateStickyBars();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [groupedSections.length, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(updateSilogScrollState, 60);
    window.addEventListener('resize', updateSilogScrollState);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateSilogScrollState);
    };
  }, [searchQuery, groupedSections.length]);

  const cartCount = useMemo(
    () => cart.reduce((total, item) => total + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () =>
      cart.reduce((total, item) => total + item.unitPrice * item.quantity, 0),
    [cart]
  );

  function addItemToCart(
    product: Product,
    quantity = 1,
    options?: OrderItemOptions
  ) {
    if (!product.in_stock || product.is_coming_soon) return;
    const key = buildCartKey(product.id, options);
    const unitPrice = product.price + getSilogExtraPrice(options);

    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [...prev, { key, product, unitPrice, quantity, options }];
    });
  }

  function closeProductModalAnimated(direction: 'right' | 'down' = 'down') {
    if (
      productSwipePhase === 'exiting-right' ||
      productSwipePhase === 'exiting-down'
    ) {
      return;
    }
    setProductSwipePhase(
      direction === 'right' ? 'exiting-right' : 'exiting-down'
    );
    if (productTimerRef.current) clearTimeout(productTimerRef.current);
    productTimerRef.current = setTimeout(() => {
      setCustomizingProduct(null);
      setProductDragX(0);
      setProductDragY(0);
      setProductSwipePhase('idle');
    }, 220);
  }

  function handleProductTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    if (
      e.touches.length !== 1 ||
      productSwipePhase === 'exiting-right' ||
      productSwipePhase === 'exiting-down'
    ) {
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target && target.closest('input, textarea, select')) return;
    const isDragHandle = Boolean(target?.closest('[data-product-drag-handle]'));
    const scrollEl = e.currentTarget.querySelector(
      '[data-product-scroll]'
    ) as HTMLElement | null;
    const touch = e.touches[0];
    productTouchRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      locked: 'none',
      scrollTop: isDragHandle ? 0 : scrollEl ? scrollEl.scrollTop : 0,
    };
  }

  function handleProductTouchMove(e: React.TouchEvent<HTMLDivElement>) {
    const start = productTouchRef.current;
    if (!start || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (start.locked === 'none') {
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
      if (dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        start.locked = 'horizontal';
        setProductSwipePhase('dragging-x');
      } else if (
        dy > 0 &&
        Math.abs(dy) >= Math.abs(dx) &&
        start.scrollTop <= 2
      ) {
        start.locked = 'vertical';
        setProductSwipePhase('dragging-y');
      } else {
        start.locked = 'scroll';
        return;
      }
    }

    if (start.locked === 'horizontal') {
      setProductDragX(Math.max(0, Math.min(240, dx)));
    } else if (start.locked === 'vertical') {
      setProductDragY(Math.max(0, Math.min(280, dy)));
    }
  }

  function handleProductTouchEnd() {
    const start = productTouchRef.current;
    if (!start) return;

    const elapsed = Math.max(1, Date.now() - start.time);

    if (start.locked === 'vertical') {
      const velocity = productDragY / elapsed;
      if (productDragY >= 70 || (productDragY >= 32 && velocity >= 0.45)) {
        closeProductModalAnimated('down');
        productTouchRef.current = null;
        return;
      }
    } else if (start.locked === 'horizontal') {
      const velocity = productDragX / elapsed;
      if (productDragX >= 58 || (productDragX >= 28 && velocity >= 0.45)) {
        closeProductModalAnimated('right');
        productTouchRef.current = null;
        return;
      }
    }

    productTouchRef.current = null;
    setProductDragX(0);
    setProductDragY(0);
    setProductSwipePhase('idle');
  }

  function handleProductTouchCancel() {
    productTouchRef.current = null;
    setProductDragX(0);
    setProductDragY(0);
    setProductSwipePhase('idle');
  }

  const productModalStyle: React.CSSProperties = (() => {
    if (productSwipePhase === 'entering') {
      return {
        transform: 'translate3d(0, 100%, 0)',
        transition: 'none',
        willChange: 'transform',
      };
    }

    if (productSwipePhase === 'dragging-x') {
      const progress = Math.min(1, productDragX / 140);
      const rotateDeg = Math.min(14, productDragX * 0.05);
      const liftY = -Math.min(10, productDragX * 0.04);
      return {
        transform: `translate3d(${productDragX}px, ${liftY}px, 0) rotate(${rotateDeg}deg)`,
        opacity: Math.max(0.72, 1 - progress * 0.25),
        transformOrigin: '50% 85%',
        transition: 'none',
        willChange: 'transform, opacity',
      };
    }

    if (productSwipePhase === 'dragging-y') {
      return {
        transform: `translate3d(0, ${productDragY * 0.85}px, 0)`,
        transition: 'none',
        willChange: 'transform',
      };
    }

    if (productSwipePhase === 'exiting-right') {
      return {
        transform: 'translate3d(115%, -16px, 0) rotate(14deg)',
        opacity: 0,
        transformOrigin: '50% 85%',
        transition:
          'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out',
        willChange: 'transform, opacity',
      };
    }

    if (productSwipePhase === 'exiting-down') {
      return {
        transform: 'translate3d(0, 105%, 0)',
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform',
      };
    }

    return {
      transition:
        'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out',
    };
  })();

  function openProductModal(product: Product) {
    setProductSwipePhase('entering');
    setCustomizingProduct(product);
    setModalView('details');
    setSelectedEgg(null);
    setSelectedRice(null);
    setSelectedExtraEgg(null);
    setSelectedExtraRice(null);
    setAddAtchara(false);
    setCustomQty(1);
    setProductReviews([]);
    setReviewsError(null);
    setReviewSavedNotice(false);
    setReviewRating(5);
    setReviewComment('');
  }

  async function openReviewsView(product: Product) {
    setModalView('reviews');
    setLoadingReviews(true);
    setReviewsError(null);
    setReviewSavedNotice(false);
    try {
      const res = await getProductReviewsAction(product.id);
      if (!res.success) {
        setReviewsError(res.error || 'Could not load reviews.');
      } else {
        setProductReviews(res.reviews);
        setReviewSummaries((prev) => ({
          ...prev,
          [product.id]: res.summary,
        }));
        if (profile?.user_id) {
          const mine = res.reviews.find((r) => r.user_id === profile.user_id);
          if (mine) {
            setReviewRating(mine.rating);
            setReviewComment(mine.comment);
            setReviewImageUrls(mine.image_urls ? [...mine.image_urls] : []);
          } else {
            setReviewRating(5);
            setReviewComment('');
            setReviewImageUrls([]);
          }
        }
      }
    } finally {
      setLoadingReviews(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!customizingProduct || uploadingReviewPhotos) return;
    setSubmittingReview(true);
    setReviewsError(null);
    setReviewSavedNotice(false);
    try {
      const res = await submitProductReviewAction({
        productId: customizingProduct.id,
        rating: reviewRating,
        comment: reviewComment,
        imageUrls: reviewImageUrls,
      });
      if (!res.success) {
        setReviewsError(res.error || 'Could not save review.');
      } else {
        if (res.reviews) setProductReviews(res.reviews);
        if (res.summary) {
          setReviewSummaries((prev) => ({
            ...prev,
            [customizingProduct.id]: res.summary!,
          }));
        }
        setReviewSavedNotice(true);
      }
    } finally {
      setSubmittingReview(false);
    }
  }

  function handleProductOrderClick(product: Product) {
    if (!product.in_stock || product.is_coming_soon) return;
    if (product.category === 'silog') {
      openProductModal(product);
      return;
    }
    addItemToCart(product, 1);
  }

  function handleConfirmProductModal(e: React.FormEvent) {
    e.preventDefault();
    if (!customizingProduct) return;
    if (customizingProduct.category === 'silog') {
      if (!selectedEgg || !selectedRice) return;
      addItemToCart(customizingProduct, customQty, {
        egg: selectedEgg,
        rice: selectedRice,
        ...(selectedExtraEgg ? { extraEgg: selectedExtraEgg } : {}),
        ...(selectedExtraRice ? { extraRice: selectedExtraRice } : {}),
        ...(addAtchara ? { addAtchara: true } : {}),
      });
    } else {
      addItemToCart(customizingProduct, customQty);
    }
    setCustomizingProduct(null);
  }

  function updateQuantityByKey(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function getItemQty(productId: string): number {
    return cart
      .filter((i) => i.product.id === productId)
      .reduce((sum, i) => sum + i.quantity, 0);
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

  function syncProfileFields(nextProfile: CustomerProfile | null) {
    if (!nextProfile) return;
    setCustomerName((prev) => nextProfile.full_name || prev);
    setTower(nextProfile.tower || 'Tower 1');
    setUnitNumber((prev) => nextProfile.unit_number || prev);
    setContactNumber((prev) => nextProfile.contact_number || prev);
  }

  function handleProceedFromCart() {
    if (cart.length === 0 || isStoreOffline) return;
    setOrderError(null);
    setAuthStepError(null);
    setAddressStepError(null);

    if (!isSupabaseConnected) {
      setCheckoutStep('address');
      return;
    }

    if (!isLoggedIn || (profile && !profile.phone_verified)) {
      setCheckoutStep('auth');
      return;
    }

    setCheckoutStep('address');
  }

  function handleCheckoutSignup(e: React.FormEvent) {
    e.preventDefault();
    setAuthStepError(null);
    startTransition(async () => {
      const res = await signUpCustomerAction({
        username: signupUsername,
        password: signupPassword,
        full_name: signupName,
        contact_number: signupPhone,
      });
      if (!res.success) {
        setAuthStepError(res.error || 'Could not create account.');
        return;
      }
      setIsLoggedIn(true);
      setProfile(res.profile ?? null);
      setMyOrders(res.orders ?? []);
      setCustomerName(signupName.trim());
      setContactNumber(signupPhone.trim());
      setSignupPassword('');
      // Stay on 'auth' step so user completes Mobile OTP verification before Address
      if (res.profile?.phone_verified) {
        setCheckoutStep('address');
      }
    });
  }

  function handleConfirmAddress(e: React.FormEvent) {
    e.preventDefault();
    setAddressStepError(null);
    if (!customerName.trim() || !contactNumber.trim()) {
      setAddressStepError('Please enter your name and mobile number.');
      return;
    }
    if (dropoff === 'unit_door' && !unitNumber.trim()) {
      setAddressStepError('Please enter your unit number for door delivery.');
      return;
    }
    if (dropoff === 'lobby' && !isResident) {
      setTower('Tower 3');
    }
    setCheckoutStep('payment');
  }

  function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (isStoreOffline) {
      setOrderError(t.offlineCheckoutNote);
      return;
    }
    setOrderError(null);

    const isToPayOrder = paymentMethod !== 'cod' && payLater;
    const effectiveTower: SunshineTower =
      dropoff === 'lobby' && !isResident ? 'Tower 3' : tower;
    const effectiveUnitNumber =
      dropoff === 'lobby'
        ? isResident
          ? unitNumber.trim() || 'Lobby Pickup'
          : 'Non-Resident (Tower 3 Lobby)'
        : unitNumber.trim();

    startTransition(async () => {
      const res = await placeOrderAction({
        customer_name: customerName,
        tower: effectiveTower,
        unit_number: effectiveUnitNumber,
        contact_number: contactNumber,
        dropoff_preference: dropoff,
        payment_method: paymentMethod,
        pay_later: isToPayOrder,
        cod_change_for: codChangeFor ? Number(codChangeFor) : null,
        payment_reference: isToPayOrder ? null : paymentReference || null,
        notes: notes || null,
        items: cart.map((c) => ({
          product_id: c.product.id,
          product_name: c.product.name,
          unit_price: c.unitPrice,
          quantity: c.quantity,
          options: c.options ?? null,
        })),
      });

      if (!res.success || !res.orderCode) {
        setOrderError(res.error || t.orderErrorFallback);
        return;
      }

      const itemLines = cart
        .map((c) => {
          const optText = formatOrderItemOptions(c.options, language);
          return optText
            ? `• ${c.quantity}x ${c.product.name} [${optText}] (₱${c.unitPrice * c.quantity})`
            : `• ${c.quantity}x ${c.product.name} (₱${c.unitPrice * c.quantity})`;
        })
        .join('\n');

      const paymentLine =
        paymentMethod === 'cod'
          ? `COD${codChangeFor ? t.slipCodChange(codChangeFor) : t.slipCodExact}`
          : paymentMethod === 'gcash'
          ? `GCash (${isToPayOrder ? t.slipPayLater : `Ref: ${paymentReference || t.slipSendingScreenshot}`})`
          : `Bank Transfer (${isToPayOrder ? t.slipPayLater : `Ref: ${paymentReference || t.slipSendingScreenshot}`})`;

      const slipLocation =
        dropoff === 'lobby'
          ? `📍 Sunshine 100 • ${effectiveTower} Lobby${
              !isResident
                ? ' (Non-Resident)'
                : unitNumber.trim()
                ? ` (Unit ${unitNumber.trim()})`
                : ''
            }`
          : `📍 Sunshine 100 • ${effectiveTower} - Unit ${effectiveUnitNumber}`;

      const summaryText = [
        t.slipHeader(res.orderCode),
        isToPayOrder ? t.slipStatusToPay : null,
        slipLocation,
        `👤 ${customerName} (${contactNumber})`,
        `${t.slipDropoffLabel} ${dropoff === 'lobby' ? t.slipDropoffLobby : t.slipDropoffUnit}`,
        `------------------`,
        itemLines,
        notes ? `${t.slipNotesLabel} ${notes}` : null,
        `------------------`,
        t.slipDeliveryLine,
        `${t.slipTotalLabel} ₱${res.totalAmount}`,
        `${t.slipPaymentLabel} ${paymentLine}`,
      ]
        .filter(Boolean)
        .join('\n');

      setCart([]);
      setPayLater(false);
      if (!res.demoMode) {
        setIsLoggedIn(true);
        if (res.profile) setProfile(res.profile);
        if (res.orders) setMyOrders(res.orders);
        setCheckoutStep(null);
        router.push(`/account?order=${encodeURIComponent(res.orderCode)}`);
        return;
      }

      setConfirmedOrder({
        orderCode: res.orderCode,
        totalAmount: res.totalAmount || cartSubtotal,
        isToPay: isToPayOrder,
        summaryText,
      });
      setCheckoutStep('confirmed');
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

  const effectiveTrackerVisibility =
    activeOrders.length > 0 ? trackerVisibility : 'hidden';

  return (
    <div
      className={`min-h-screen ${
        effectiveTrackerVisibility === 'expanded' && cartCount > 0
          ? 'pb-72 lg:pb-48'
          : effectiveTrackerVisibility === 'expanded'
          ? 'pb-60 lg:pb-36'
          : 'pb-28'
      }`}
    >
      {/* Network Error Bar (shown if Supabase timed out > 2s or failed) */}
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

      {/* Demo Mode Banner (before .env.local is configured) */}
      {!isSupabaseConnected && (
        <div className="bg-[#3B1F0E] text-amber-100 text-xs px-4 py-2 text-center border-b border-amber-900/50">
          Preview Mode: Connect your Supabase URL &amp; Publishable Key in{' '}
          <code className="bg-amber-900/70 px-1.5 py-0.5 rounded">.env.local</code>{' '}
          to save live orders.
        </div>
      )}

      {/* Sari-Sari Awning Stripe + Header */}
      <header className="bg-[#FFFDF8]/95 backdrop-blur border-b border-amber-200/80 sticky top-0 z-30">
        <div ref={baseHeaderRef}>
          <div className="h-2 w-full bg-[repeating-linear-gradient(90deg,#C84B11_0px,#C84B11_24px,#F59E0B_24px,#F59E0B_48px,#1E5631_48px,#1E5631_72px)]" />
          <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 sm:py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-white flex items-center justify-center shadow-sm ring-2 ring-amber-200 shrink-0">
                <Sun className="w-5 h-5 sm:w-5.5 sm:h-5.5 fill-amber-100 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <h1 className="font-black text-base sm:text-lg tracking-tight text-[#2D180A] whitespace-nowrap">
                    Sinag S100
                  </h1>
                  <span className="hidden sm:inline-block text-[11px] font-bold text-orange-800 bg-orange-100 px-2 py-0.5 rounded-md">
                    {t.storeTag}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full whitespace-nowrap border ${
                      isStoreOffline
                        ? 'bg-stone-100 text-stone-700 border-stone-300'
                        : 'bg-[#E9F5EC] text-[#1E5631] border-[#B7DFC2]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isStoreOffline
                          ? 'bg-stone-500'
                          : 'bg-[#1E5631] animate-pulse'
                      }`}
                    />
                    {isStoreOffline ? t.closedNow : t.openNow}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#78533A] flex items-center gap-1 mt-0.5 truncate">
                  <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#C84B11] shrink-0" />
                  <span className="truncate">Sunshine 100 City Plaza, Pioneer St.</span>
                </p>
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

              {isLoggedIn ? (
                <Link
                  href="/account"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2D180A] bg-amber-100/80 hover:bg-amber-200/80 border border-amber-300 rounded-xl px-2.5 py-1.5"
                >
                  <User className="w-3.5 h-3.5 text-[#C84B11]" />
                  <span>
                    {t.myAccountBtn}
                    {activeOrders.length > 0 && (
                      <span className="ml-1 text-[#9A3412]">
                        ({t.activeOrdersCount(activeOrders.length)})
                      </span>
                    )}
                  </span>
                  {activeOrders.length > 0 && (
                    <span
                      className={`w-2 h-2 rounded-full ${
                        activeOrders.some((o) => o.status === 'to_pay')
                          ? 'bg-rose-600'
                          : 'bg-[#D9531E] animate-pulse'
                      }`}
                    />
                  )}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsLoginOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#5C3A21] hover:text-[#2D180A] bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5 cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-[#C84B11]" />
                  <span>{t.loginBtn}</span>
                </button>
              )}

              {isAdmin && (
                <Link
                  href="/admin"
                  className="text-xs font-semibold text-[#5C3A21] hover:text-[#2D180A] bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5"
                >
                  {t.adminLink}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Always-mounted docked doubles overlaid below the header (zero layout shift, smooth fade-in) */}
        <div className="absolute top-full left-0 right-0 pointer-events-none">
          <div
            ref={stickySearchBarRef}
            aria-hidden={!showStickySearch}
            className={`border-b border-amber-200/80 bg-[#FFFDF8]/95 backdrop-blur shadow-xs transition-[opacity,transform] duration-200 ease-out ${
              showStickySearch
                ? 'opacity-100 translate-y-0 pointer-events-auto'
                : 'opacity-0 -translate-y-1.5 pointer-events-none'
            }`}
          >
            <div className="max-w-6xl mx-auto px-3 sm:px-4 py-1.5">
              <FloatingInput
                compact
                type="text"
                tabIndex={showStickySearch ? undefined : -1}
                leadingIcon={<Search className="w-3.5 h-3.5" />}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                label={t.searchPlaceholder}
                className="rounded-xl"
              />
            </div>
          </div>

          <div
            aria-hidden={!showStickySubcats}
            className={`border-b border-amber-200/80 bg-[#FFFDF8]/95 backdrop-blur shadow-xs transition-[opacity,transform] duration-200 ease-out ${
              showStickySubcats
                ? 'opacity-100 translate-y-0 pointer-events-auto'
                : 'opacity-0 -translate-y-1.5 pointer-events-none'
            }`}
          >
            <div className="max-w-6xl mx-auto px-3 sm:px-4 py-1.5">
              <div
                role="tablist"
                aria-label="Sari-Sari subcategories"
                className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5 no-scrollbar"
              >
                {SARI_SARI_SUBCATEGORIES.map((sub) => {
                  const effectiveSub = searchQuery.trim()
                    ? 'all'
                    : activeSariSariSubcategory;
                  const isActive = effectiveSub === sub.id;
                  return (
                    <button
                      key={sub.id}
                      role="tab"
                      aria-selected={isActive}
                      tabIndex={showStickySubcats ? undefined : -1}
                      type="button"
                      onClick={() => handleSelectSariSariSubcategory(sub.id, true)}
                      className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                        isActive
                          ? 'bg-[#C84B11] text-white shadow-sm'
                          : 'bg-white text-[#5C3A21] border border-amber-200 hover:bg-amber-50'
                      }`}
                    >
                      <span>{sub.emoji}</span>
                      <span>{t.sariSariSubcategories[sub.id]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-5 space-y-6">
        {/* Filipino Morning Hero Banner (Built for Google Maps visitors) */}
        <section className="relative overflow-hidden bg-[#3B1F0E] bg-gradient-to-br from-[#3B1F0E] via-[#5A2D12] to-[#2D180A] text-[#FFF8EC] rounded-3xl p-5 sm:p-6 shadow-md border border-amber-900/40 banig-pattern">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="bg-[#F59E0B] text-[#2D180A] text-xs font-black px-3 py-1 rounded-full uppercase tracking-wide shadow-xs">
              {t.heroFreeDelivery}
            </span>
            <span className="bg-white/10 text-amber-100 text-xs px-2.5 py-1 rounded-full flex items-center gap-1 border border-white/10">
              <Clock className="w-3.5 h-3.5 text-amber-300" /> {t.heroEta}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black leading-snug tracking-tight">
            {t.heroTitle}
          </h2>
          <p className="text-amber-100/85 text-sm mt-1.5 max-w-xl">
            {t.heroSubtitle}
          </p>

          <div className="mt-4 pt-3.5 border-t border-amber-200/15 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-amber-300/90 font-semibold mr-1">{t.paymentLabel}</span>
              <span className="bg-[#1E5631]/80 border border-emerald-400/30 text-emerald-50 px-2.5 py-1 rounded-lg font-semibold">
                {t.codAccepted}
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
              {t.requestSariSari}
            </button>
          </div>
        </section>

        {/* In-page Search Box (docks to top bar only after scrolling past) */}
        <div ref={inPageSearchRef}>
          <FloatingInput
            type="text"
            leadingIcon={<Search className="w-4 h-4" />}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            label={t.searchPlaceholder}
            className="rounded-2xl shadow-xs"
          />
        </div>

        {/* Menu Sections (grouped by category in Full Menu view) */}
        <div className="space-y-12">
          {groupedSections.map((section) =>
            section.id === 'silog' ? (
              <section
                key={section.id}
                className="bg-[#F5E8D0] border border-[#E4CFA8] rounded-[24px] sm:rounded-[28px] px-3.5 py-3 sm:px-5 sm:py-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg sm:text-xl font-black text-[#2D180A] flex items-center gap-2 tracking-tight">
                    <span>{section.emoji}</span>
                    <span>{t.categories[section.id]}</span>
                    <span className="text-[11px] font-bold text-[#7A4E2D] bg-white/75 border border-[#E4CFA8] px-2 py-0.5 rounded-full tabular-nums">
                      {section.items.length}
                    </span>
                  </h2>

                  <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => scrollSilogBy(-1)}
                      disabled={!silogCanScroll.left}
                      aria-label="Scroll silog items left"
                      className="w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-[#DEC191] text-[#3B1F0E] inline-flex items-center justify-center shadow-xs transition cursor-pointer disabled:opacity-35 disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C84B11]"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollSilogBy(1)}
                      disabled={!silogCanScroll.right}
                      aria-label="Scroll silog items right"
                      className="w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-[#DEC191] text-[#3B1F0E] inline-flex items-center justify-center shadow-xs transition cursor-pointer disabled:opacity-35 disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C84B11]"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div
                  ref={silogScrollRef}
                  onScroll={updateSilogScrollState}
                  className="-mx-3.5 px-3.5 sm:-mx-5 sm:px-5 pt-7 sm:pt-9 pb-1 flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar scroll-pl-3.5 sm:scroll-pl-5"
                >
                  {section.items.map((product) => {
                    const qty = getItemQty(product.id);
                    const disabled = !product.in_stock || product.is_coming_soon;
                    const isCutout = Boolean(
                      product.image_url &&
                        /\.(png|webp)(\?|$)/i.test(product.image_url)
                    );
                    const desc =
                      language === 'tl' && product.description_tl
                        ? product.description_tl
                        : product.description;

                    return (
                      <div
                        key={product.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => openProductModal(product)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openProductModal(product);
                          }
                        }}
                        className={`group relative w-[56vw] max-w-[196px] sm:w-[228px] shrink-0 snap-start bg-white border rounded-[18px] sm:rounded-[22px] overflow-visible flex flex-col transition duration-200 cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C84B11] ${
                          disabled
                            ? 'border-[#EFE8DC] opacity-85 bg-[#FFFDF9]'
                            : 'border-[#E8D8BE] hover:border-amber-300/90 shadow-[0_6px_16px_rgba(45,24,10,0.08)] hover:shadow-[0_10px_24px_rgba(45,24,10,0.12)]'
                        }`}
                      >
                        {product.image_url ? (
                          <div className="relative -mt-6 sm:-mt-7 px-2 pt-0.5 h-[92px] sm:h-[108px] w-full flex items-center justify-center shrink-0 overflow-visible">
                            <img
                              src={product.image_url}
                              alt={product.name}
                              loading="lazy"
                              className={
                                isCutout
                                  ? 'h-[92px] sm:h-[108px] w-auto max-w-full object-contain product-card-img drop-shadow-[0_8px_10px_rgba(45,24,10,0.2)]'
                                  : 'h-[84px] sm:h-[98px] w-full object-cover rounded-[12px] product-card-img shadow-[0_6px_12px_rgba(45,24,10,0.14)]'
                              }
                            />
                            {!product.in_stock && !product.is_coming_soon && (
                              <span className="absolute top-7 sm:top-8 right-2 text-[9px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-stone-900/80 text-white">
                                {t.soldOutToday}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="relative h-[76px] sm:h-[88px] w-full rounded-t-[17px] sm:rounded-t-[21px] bg-white flex items-center justify-center text-3xl sm:text-4xl select-none shrink-0">
                            <span>{product.emoji}</span>
                          </div>
                        )}

                        <div className="px-2.5 pb-2.5 pt-1.5 sm:px-3.5 sm:pb-3.5 sm:pt-2 flex-1 flex flex-col justify-between gap-2">
                          <div className="space-y-1">
                            <h3 className="font-black text-[#2D180A] text-[13px] sm:text-[15px] leading-snug tracking-tight line-clamp-1">
                              {product.name}
                            </h3>
                            <p className="text-[11px] sm:text-xs text-[#5C493C] line-clamp-1 leading-snug">
                              {desc}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-black text-sm sm:text-base text-[#2D180A] shrink-0 tabular-nums">
                              ₱{product.price}
                            </span>

                            {product.is_coming_soon ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setIsWishlistOpen(true);
                                }}
                                className="text-[10px] sm:text-[11px] font-bold text-[#9A3412] bg-amber-50 border border-amber-300 px-2 py-1 rounded-lg hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                              >
                                {t.voteNotify}
                              </button>
                            ) : !product.in_stock ? (
                              <span className="text-[10px] text-stone-400 font-semibold text-right">
                                {t.backTomorrow}
                              </span>
                            ) : qty === 0 ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleProductOrderClick(product);
                                }}
                                className="inline-flex items-center gap-1 bg-gradient-to-b from-[#E75E26] to-[#CF4614] hover:from-[#D85422] hover:to-[#B83B0F] text-white text-[11px] font-extrabold px-2.5 py-1.5 sm:px-3 rounded-lg shadow-[0_3px_10px_rgba(207,70,20,0.28)] cursor-pointer transition whitespace-nowrap"
                              >
                                <Plus className="w-3 h-3 shrink-0" />
                                {t.orderBtn}
                              </button>
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                <span className="text-[10px] font-extrabold text-[#1E5631] bg-[#E9F5EC] border border-[#B7DFC2] px-1.5 py-1 rounded-lg tabular-nums">
                                  {qty}x
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleProductOrderClick(product);
                                  }}
                                  className="inline-flex items-center gap-0.5 bg-[#3B1F0E] hover:bg-[#2D180A] text-amber-50 text-[11px] font-extrabold px-2 py-1 rounded-lg cursor-pointer whitespace-nowrap"
                                >
                                  <Plus className="w-3 h-3 shrink-0" />
                                  {t.addMoreBtn}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : (() => {
              const isSariSari = section.id === 'sari_sari';
              const effectiveSub = searchQuery.trim()
                ? 'all'
                : activeSariSariSubcategory;
              const displayItems = isSariSari
                ? effectiveSub === 'all'
                  ? section.items
                  : section.items.filter(
                      (item) => getSariSariSubcategory(item) === effectiveSub
                    )
                : section.items;

              return (
                <section
                  key={section.id}
                  id={isSariSari ? 'sari-sari-section' : undefined}
                  ref={isSariSari ? sariSariSectionRef : undefined}
                  className={`space-y-5 ${isSariSari ? 'scroll-mt-44 sm:scroll-mt-44' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl sm:text-2xl font-black text-[#2D180A] flex items-center gap-2.5 tracking-tight">
                      <span>{section.emoji}</span>
                      <span>{t.categories[section.id]}</span>
                      <span className="text-xs font-bold text-[#9C7254] bg-amber-100/80 px-2 py-0.5 rounded-full tabular-nums">
                        {displayItems.length}
                      </span>
                    </h2>
                  </div>

                  {isSariSari && (
                    <div
                      ref={inPageSubcatsRef}
                      role="tablist"
                      aria-label="Sari-Sari subcategories"
                      className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5 no-scrollbar"
                    >
                      {SARI_SARI_SUBCATEGORIES.map((sub) => {
                        const isActive = effectiveSub === sub.id;
                        return (
                          <button
                            key={sub.id}
                            role="tab"
                            aria-selected={isActive}
                            type="button"
                            onClick={() =>
                              handleSelectSariSariSubcategory(sub.id, false)
                            }
                            className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                              isActive
                                ? 'bg-[#C84B11] text-white shadow-sm'
                                : 'bg-white text-[#5C3A21] border border-amber-200 hover:bg-amber-50'
                            }`}
                          >
                            <span>{sub.emoji}</span>
                            <span>{t.sariSariSubcategories[sub.id]}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {isSariSari && (
                    <div className="bg-gradient-to-r from-amber-100/90 via-orange-50 to-amber-100/70 border border-amber-300/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-black uppercase tracking-wider text-[#9A3412] flex items-center gap-1">
                          {t.sariSariBannerTitle}
                        </p>
                        <p className="text-sm text-[#4A2B16] mt-0.5">
                          {t.sariSariBannerBody}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsWishlistOpen(true)}
                        className="shrink-0 bg-[#3B1F0E] hover:bg-[#2D180A] text-amber-100 text-xs font-bold px-3.5 py-2.5 rounded-xl inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                      >
                        {t.sariSariBannerCta}{' '}
                        <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                      </button>
                    </div>
                  )}

                  {displayItems.length === 0 ? (
                    <div className="bg-white/80 border border-amber-200/80 rounded-2xl px-4 py-8 text-center space-y-2">
                      <p className="text-sm font-semibold text-[#5C3A21]">
                        {language === 'tl'
                          ? 'Walang item sa subcategory na ito.'
                          : 'No items match this subcategory.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveSariSariSubcategory('all')}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#C84B11] hover:underline cursor-pointer"
                      >
                        {language === 'tl'
                          ? 'Ipakita lahat ng Sari-Sari items'
                          : 'Show all Sari-Sari items'}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-12 pt-6 sm:pt-8">
                      {displayItems.map((product) => {
                        const qty = getItemQty(product.id);
                        const CardComponent =
                          product.category === 'sari_sari'
                            ? SariSariCard
                            : BreakfastCard;

                        return (
                          <CardComponent
                            key={product.id}
                            product={product}
                            qty={qty}
                            language={language}
                            t={t}
                            onOpenModal={openProductModal}
                            onOrderClick={handleProductOrderClick}
                            onVoteNotify={() => setIsWishlistOpen(true)}
                            onUpdateQuantity={updateQuantityByKey}
                          />
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })()
          )}
        </div>
      </main>

      {/* Single Unified Fixed Bottom Dock: Cart Bar + Active Order Tracker + Chat Button */}
      <div
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: activeOrders.length > 0 ? 0 : 12,
          zIndex: 40,
          transform: 'translate3d(0, 0, 0)',
          WebkitTransform: 'translate3d(0, 0, 0)',
        }}
        className={`pointer-events-none ${
          activeOrders.length > 0
            ? 'px-0 lg:px-4'
            : 'sm:bottom-4 px-3 sm:px-4'
        }`}
      >
        <div className="max-w-[1120px] mx-auto flex flex-col gap-2.5">
          {cartCount > 0 && (
            <div
              className={`w-full max-w-[980px] mx-auto ${
                activeOrders.length > 0 ? 'px-3 lg:px-0' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  setCheckoutStep('cart');
                }}
                className="pointer-events-auto w-full bg-[#3B1F0E] hover:bg-[#2D180A] text-[#FFF8EC] rounded-2xl px-5 py-3.5 shadow-xl border border-amber-700/40 flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-[#F59E0B] text-[#2D180A] text-xs font-black px-2.5 py-1 rounded-xl flex items-center gap-1">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    {cartCount}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-extrabold">
                      {t.basketTitle}
                    </p>
                    <p className="text-[11px] text-amber-200/85">
                      {t.basketSub}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 font-black text-base text-amber-300">
                  <span>₱{cartSubtotal}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            </div>
          )}

          <div className="w-full flex flex-col-reverse lg:flex-row lg:items-end justify-end gap-2.5 lg:gap-3">
            {activeOrders.length > 0 && (
              <div
                className={`min-w-0 ${
                  effectiveTrackerVisibility === 'expanded'
                    ? 'w-full lg:flex-1'
                    : 'self-center lg:self-end'
                }`}
              >
                <ActiveOrderTrackerBar
                  activeOrders={activeOrders}
                  products={initialProducts}
                  language={language}
                  paymentConfig={paymentConfig}
                  onMessageKitchen={(orderCode) =>
                    setChatTrigger({ orderCode, nonce: Date.now() })
                  }
                  onOrdersUpdated={(orders) => setMyOrders(orders)}
                  onOrderCompleted={(completedOrder) =>
                    setOrderToReview({
                      order: completedOrder,
                      justCompleted: true,
                    })
                  }
                  onVisibilityChange={setTrackerVisibility}
                />
              </div>
            )}

            <div
              className={`self-end shrink-0 ${
                activeOrders.length > 0 ? 'px-3 lg:px-0 lg:mb-4' : ''
              }`}
            >
              <LiveChatWidget
                language={language}
                inlineToggle
                openTrigger={chatTrigger}
              />
            </div>
          </div>
        </div>
      </div>

      {/* First-Time Visit Language Prompt Modal (English / Tagalog) */}
      {showLanguageModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lang-modal-title"
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-[#FFFDF9] w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl border border-amber-200">
            <div className="h-2 w-full bg-[repeating-linear-gradient(90deg,#C84B11_0px,#C84B11_24px,#F59E0B_24px,#F59E0B_48px,#1E5631_48px,#1E5631_72px)]" />
            <div className="p-6 text-center space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-white mx-auto flex items-center justify-center shadow-sm ring-4 ring-amber-100">
                <Languages className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h2
                  id="lang-modal-title"
                  className="font-black text-xl text-[#2D180A] tracking-tight"
                >
                  Welcome! / Magandang Araw!
                </h2>
                <p className="text-xs text-[#78533A]">
                  Choose your preferred language • Piliin ang wika
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => selectLanguage('en')}
                  className="w-full bg-white hover:bg-amber-50 border-2 border-amber-200 hover:border-[#C84B11] rounded-2xl px-4 py-3.5 text-left flex items-center justify-between transition cursor-pointer"
                >
                  <div>
                    <p className="font-black text-sm text-[#2D180A]">English</p>
                    <p className="text-xs text-[#78533A]">
                      Browse menu &amp; order in English
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#C84B11] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => selectLanguage('tl')}
                  className="w-full bg-[#3B1F0E] hover:bg-[#2D180A] border-2 border-[#3B1F0E] rounded-2xl px-4 py-3.5 text-left flex items-center justify-between transition cursor-pointer"
                >
                  <div>
                    <p className="font-black text-sm text-[#FFF8EC]">Tagalog</p>
                    <p className="text-xs text-amber-200/85">
                      Tingnan ang menu at umorder sa Tagalog
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" />
                </button>
              </div>

              <p className="text-[11px] text-[#9C7254]">
                You can switch anytime using the <strong>EN / TL</strong> toggle in the header.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Product Detail, Options & Reviews Modal */}
      {customizingProduct && (() => {
        const heroImageUrl =
          customizingProduct.modal_image_url || customizingProduct.image_url;
        const isCutoutFallback = Boolean(
          !customizingProduct.modal_image_url &&
            customizingProduct.image_url &&
            /\.(png|webp)(\?|$)/i.test(customizingProduct.image_url)
        );
        const isFavorited = Boolean(favoriteIds[customizingProduct.id]);
        const modalReviewSummary = reviewSummaries[customizingProduct.id];
        const modalIsSilog = customizingProduct.category === 'silog';
        const modalCanOrder =
          customizingProduct.in_stock && !customizingProduct.is_coming_soon;
        const modalUnitPrice =
          customizingProduct.price +
          (modalIsSilog
            ? getSilogExtraPrice({
                egg: selectedEgg ?? undefined,
                rice: selectedRice ?? undefined,
                extraEgg: selectedExtraEgg,
                extraRice: selectedExtraRice,
                addAtchara,
              })
            : 0);
        const myExistingReview = profile?.user_id
          ? productReviews.find((r) => r.user_id === profile.user_id)
          : null;

        return (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => closeProductModalAnimated('down')}
            className={`fixed inset-0 bg-black/55 z-50 transition-opacity duration-200 ${
              productSwipePhase === 'entering' ||
              productSwipePhase === 'exiting-down' ||
              productSwipePhase === 'exiting-right'
                ? 'opacity-0'
                : 'opacity-100'
            }`}
          >
            {/* Full-width / full-height transparent wrapper */}
            <div className="w-full h-full flex items-end sm:items-center justify-center p-0 sm:p-4 bg-transparent">
              <div
                onClick={(e) => e.stopPropagation()}
                onTouchStart={handleProductTouchStart}
                onTouchMove={handleProductTouchMove}
                onTouchEnd={handleProductTouchEnd}
                onTouchCancel={handleProductTouchCancel}
                style={productModalStyle}
                className="relative bg-white w-full sm:max-w-[460px] rounded-t-[28px] sm:rounded-[28px] max-h-[90dvh] sm:max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
              >
              {/* Mobile Swipe-Down Drag Handle */}
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-0 z-20 flex sm:hidden justify-center pointer-events-none"
              >
                <div
                  data-product-drag-handle
                  className="pointer-events-auto px-10 pt-2.5 pb-1.5"
                >
                  <span className="block w-10 h-1 rounded-full bg-black/25 ring-1 ring-white/40 backdrop-blur-xs" />
                </div>
              </div>
              {modalView === 'details' ? (
                <>
                  {/* Scrollable Hero + Content */}
                  <div
                    data-product-scroll
                    className="overflow-y-auto flex-1"
                  >
                    {/* Full-Bleed Hero Image Banner */}
                    <div className="relative w-full h-56 sm:h-64 bg-[#FAF8F5] flex items-center justify-center overflow-hidden">
                      {heroImageUrl ? (
                        isCutoutFallback ? (
                          <img
                            src={heroImageUrl}
                            alt={customizingProduct.name}
                            className="w-full h-full object-contain p-5 drop-shadow-[0_18px_20px_rgba(45,24,10,0.22)]"
                          />
                        ) : (
                          <img
                            src={heroImageUrl}
                            alt={customizingProduct.name}
                            className="w-full h-full object-cover"
                          />
                        )
                      ) : (
                        <span className="text-7xl select-none drop-shadow-[0_12px_12px_rgba(45,24,10,0.14)]">
                          {customizingProduct.emoji}
                        </span>
                      )}

                      {/* Top-Right Floating Glass Buttons (Close + Favorite) */}
                      <div className="absolute top-3.5 right-3.5 flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => closeProductModalAnimated('down')}
                          aria-label="Close"
                          className="w-9 h-9 rounded-full bg-white/85 hover:bg-white backdrop-blur-sm text-[#3B2A20] shadow-md flex items-center justify-center cursor-pointer transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(customizingProduct.id)}
                          aria-label="Favorite"
                          className="w-9 h-9 rounded-full bg-white/85 hover:bg-white backdrop-blur-sm text-[#3B2A20] shadow-md flex items-center justify-center cursor-pointer transition"
                        >
                          <Heart
                            className={`w-4 h-4 transition ${
                              isFavorited
                                ? 'fill-[#E05E14] text-[#E05E14]'
                                : 'text-[#5C493C]'
                            }`}
                          />
                        </button>
                      </div>

                      {!customizingProduct.in_stock &&
                        !customizingProduct.is_coming_soon && (
                          <span className="absolute bottom-3 left-4 text-[11px] font-extrabold uppercase tracking-wide px-2.5 py-1 rounded-lg bg-stone-900/85 text-white">
                            {t.soldOutToday}
                          </span>
                        )}
                    </div>

                    {/* White Body: Badge -> Title & Price -> Description -> Reviews Link -> Options */}
                    <div className="px-5 pt-4 pb-5 space-y-5 bg-white">
                      <div className="space-y-2">
                        {customizingProduct.badge && (
                          <div>
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                                customizingProduct.is_coming_soon
                                  ? 'bg-amber-100/90 text-amber-900'
                                  : 'bg-[#FDEBD7] text-[#C4551A]'
                              }`}
                            >
                              {!customizingProduct.is_coming_soon && (
                                <Flame className="w-3 h-3 fill-[#D85422] text-[#D85422]" />
                              )}
                              {customizingProduct.badge}
                            </span>
                          </div>
                        )}

                        <div className="flex items-baseline justify-between gap-3">
                          <h2 className="font-black text-[22px] text-[#1E140E] leading-tight tracking-tight">
                            {customizingProduct.name}
                          </h2>
                          <span className="font-black text-[20px] text-[#D4621A] shrink-0">
                            ₱{customizingProduct.price}
                          </span>
                        </div>

                        {/* Full Description */}
                        <p className="text-[13px] text-[#6B5B50] leading-relaxed">
                          {language === 'tl' && customizingProduct.description_tl
                            ? customizingProduct.description_tl
                            : customizingProduct.description}
                        </p>

                        {/* Clean Inline Link to Reviews */}
                        <button
                          type="button"
                          onClick={() => void openReviewsView(customizingProduct)}
                          className="w-full pt-1 flex items-center justify-between gap-2 text-left group/rev cursor-pointer"
                        >
                          <span className="flex items-center gap-1.5 text-xs text-[#6B5B50]">
                            <Star className="w-4 h-4 fill-[#F5B700] text-[#F5B700] shrink-0" />
                            {modalReviewSummary && modalReviewSummary.count > 0 ? (
                              <span>
                                <strong className="text-[#1E140E]">
                                  {modalReviewSummary.average.toFixed(1)}
                                </strong>{' '}
                                • {t.reviewsCountLink(modalReviewSummary.count)}
                              </span>
                            ) : (
                              <span>{t.reviewsEmptyLink}</span>
                            )}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B85214] group-hover/rev:underline shrink-0">
                            {t.reviewsViewLink}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      </div>

                      {/* Options Form (only for orderable Silog items; non-silog submits via footer form attr) */}
                      {modalCanOrder && (
                        <form
                          id="product-modal-form"
                          onSubmit={handleConfirmProductModal}
                          className="space-y-5"
                        >
                          {modalIsSilog && (
                            <>
                              {/* Choice of Egg */}
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2D180A]">
                                    {t.eggChoiceLabel}
                                  </span>
                                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F7F5F2] border border-[#EBE6DF] text-[#7A6B60]">
                                    {t.requiredBadge}
                                  </span>
                                </div>
                                <div className="space-y-2">
                                  {EGG_OPTIONS.map((opt) => {
                                    const active = selectedEgg === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setSelectedEgg(opt.id)}
                                        className={`w-full px-3.5 py-3 rounded-xl border text-left flex items-center justify-between text-[13px] transition cursor-pointer ${
                                          active
                                            ? 'bg-[#FFF7ED] border-[#E09B5A] text-[#1E140E] font-bold'
                                            : 'bg-white border-[#ECE7E1] hover:border-[#D9CFC4] text-[#2D180A] font-medium'
                                        }`}
                                      >
                                        <span className="flex items-center gap-2.5">
                                          <span
                                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                              active
                                                ? 'border-[#D96A1B]'
                                                : 'border-[#CFC8C0]'
                                            }`}
                                          >
                                            {active && (
                                              <span className="w-2 h-2 rounded-full bg-[#D96A1B]" />
                                            )}
                                          </span>
                                          <span>{opt.label[language]}</span>
                                        </span>
                                        {opt.extraPrice > 0 && (
                                          <span className="text-xs font-bold text-[#C85A17]">
                                            +₱{opt.extraPrice}
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Choice of Rice */}
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2D180A]">
                                    {t.riceChoiceLabel}
                                  </span>
                                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F7F5F2] border border-[#EBE6DF] text-[#7A6B60]">
                                    {t.requiredBadge}
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2.5">
                                  {RICE_OPTIONS.map((opt) => {
                                    const active = selectedRice === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setSelectedRice(opt.id)}
                                        className={`px-3 py-3 rounded-xl border text-[13px] flex items-center justify-between gap-1.5 transition cursor-pointer ${
                                          active
                                            ? 'bg-[#FFF7ED] border-[#E09B5A] text-[#1E140E] font-bold'
                                            : 'bg-white border-[#ECE7E1] hover:border-[#D9CFC4] text-[#2D180A] font-medium'
                                        }`}
                                      >
                                        <span className="flex items-center gap-2 min-w-0">
                                          <span
                                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                              active
                                                ? 'border-[#D96A1B]'
                                                : 'border-[#CFC8C0]'
                                            }`}
                                          >
                                            {active && (
                                              <span className="w-2 h-2 rounded-full bg-[#D96A1B]" />
                                            )}
                                          </span>
                                          <span className="truncate">
                                            {opt.label[language]}
                                          </span>
                                        </span>
                                        {active && (
                                          <Check className="w-3.5 h-3.5 text-[#C88A4B] shrink-0" />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Optional Extra Egg (+₱25, excludes Tamagoyaki) */}
                              <div className="space-y-2.5 pt-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2D180A]">
                                    {t.extraEggLabel}
                                  </span>
                                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F7F5F2] border border-[#EBE6DF] text-[#7A6B60]">
                                    {t.optionalBadge}
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  {EXTRA_EGG_OPTIONS.map((opt) => {
                                    const active = selectedExtraEgg === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() =>
                                          setSelectedExtraEgg(
                                            active ? null : opt.id
                                          )
                                        }
                                        className={`px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-1 text-xs transition cursor-pointer ${
                                          active
                                            ? 'bg-[#FFF7ED] border-[#E09B5A] text-[#1E140E] font-bold'
                                            : 'bg-white border-[#ECE7E1] hover:border-[#D9CFC4] text-[#2D180A] font-medium'
                                        }`}
                                      >
                                        <span className="truncate">
                                          {opt.label[language]}
                                        </span>
                                        <span className="shrink-0 font-bold text-[#C85A17]">
                                          +₱{opt.extraPrice}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Optional Extra Rice (Plain +₱35 / Garlic +₱45) */}
                              <div className="space-y-2.5 pt-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2D180A]">
                                    {t.extraRiceLabel}
                                  </span>
                                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F7F5F2] border border-[#EBE6DF] text-[#7A6B60]">
                                    {t.optionalBadge}
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  {EXTRA_RICE_OPTIONS.map((opt) => {
                                    const active = selectedExtraRice === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() =>
                                          setSelectedExtraRice(
                                            active ? null : opt.id
                                          )
                                        }
                                        className={`px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-1 text-xs transition cursor-pointer ${
                                          active
                                            ? 'bg-[#FFF7ED] border-[#E09B5A] text-[#1E140E] font-bold'
                                            : 'bg-white border-[#ECE7E1] hover:border-[#D9CFC4] text-[#2D180A] font-medium'
                                        }`}
                                      >
                                        <span className="truncate">
                                          {opt.label[language]}
                                        </span>
                                        <span className="shrink-0 font-bold text-[#C85A17]">
                                          +₱{opt.extraPrice}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Optional Add Atchara (+₱25) */}
                              <div className="space-y-2.5 pt-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2D180A]">
                                    {t.extraSidesLabel}
                                  </span>
                                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F7F5F2] border border-[#EBE6DF] text-[#7A6B60]">
                                    {t.optionalBadge}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setAddAtchara((prev) => !prev)}
                                  className={`w-full px-3.5 py-3 rounded-xl border text-left flex items-center justify-between text-[13px] transition cursor-pointer ${
                                    addAtchara
                                      ? 'bg-[#FFF7ED] border-[#E09B5A] text-[#1E140E] font-bold'
                                      : 'bg-white border-[#ECE7E1] hover:border-[#D9CFC4] text-[#2D180A] font-medium'
                                  }`}
                                >
                                  <span className="flex items-center gap-2.5">
                                    <span
                                      className={`w-4 h-4 rounded-md border-2 flex items-center justify-center shrink-0 ${
                                        addAtchara
                                          ? 'border-[#D96A1B] bg-[#D96A1B] text-white'
                                          : 'border-[#CFC8C0] bg-white'
                                      }`}
                                    >
                                      {addAtchara && <Check className="w-3 h-3" />}
                                    </span>
                                    <span>{t.addAtcharaLabel}</span>
                                  </span>
                                  <span className="text-xs font-bold text-[#C85A17]">
                                    +₱{ATCHARA_EXTRA_PRICE}
                                  </span>
                                </button>
                              </div>
                            </>
                          )}
                        </form>
                      )}
                    </div>
                  </div>

                  {/* Sticky Bottom Action Bar */}
                  <div className="shrink-0 bg-white border-t border-[#F0EAE2] px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:py-3.5">
                    {customizingProduct.is_coming_soon ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomizingProduct(null);
                          setIsWishlistOpen(true);
                        }}
                        className="w-full bg-amber-50 hover:bg-amber-100 text-[#9A3412] border border-amber-300 font-black py-3 px-4 rounded-xl text-sm cursor-pointer"
                      >
                        {t.voteNotify}
                      </button>
                    ) : !modalCanOrder ? (
                      <div className="w-full bg-stone-100 text-stone-500 font-bold py-3 px-4 rounded-xl text-sm text-center">
                        {t.soldOutToday} • {t.backTomorrow}
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div className="inline-flex items-center gap-2.5 bg-[#FAF8F5] border border-[#ECE7E1] rounded-xl px-2.5 py-2">
                          <button
                            type="button"
                            onClick={() =>
                              setCustomQty((q) => Math.max(1, q - 1))
                            }
                            aria-label="Decrease quantity"
                            className="w-6 h-6 rounded-full bg-white border border-[#ECE7E1] flex items-center justify-center text-[#5C493C] hover:text-[#1E140E] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-sm font-black min-w-5 text-center text-[#1E140E]">
                            {customQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => setCustomQty((q) => q + 1)}
                            aria-label="Increase quantity"
                            className="w-6 h-6 rounded-full bg-white border border-[#ECE7E1] flex items-center justify-center text-[#5C493C] hover:text-[#1E140E] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="submit"
                          form="product-modal-form"
                          disabled={
                            modalIsSilog && (!selectedEgg || !selectedRice)
                          }
                          className="flex-1 bg-gradient-to-r from-[#F08823] to-[#E05E14] hover:from-[#E57B17] hover:to-[#CF500C] disabled:opacity-45 disabled:cursor-not-allowed text-white font-extrabold py-3 px-4 rounded-xl text-sm shadow-[0_6px_16px_rgba(224,94,20,0.3)] cursor-pointer transition"
                        >
                          {modalIsSilog && (!selectedEgg || !selectedRice)
                            ? t.selectOptionsHint
                            : t.addToBasket(modalUnitPrice * customQty)}
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* Built-In Neighbor Reviews View */
                <div
                  data-product-scroll
                  className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-5 space-y-4 overflow-y-auto flex-1"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[#F0EAE2] pb-3">
                    <button
                      type="button"
                      onClick={() => setModalView('details')}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#5C3A21] hover:text-[#2D180A] px-2.5 py-1.5 rounded-xl bg-[#FAF8F5] hover:bg-amber-50 border border-[#ECE7E1] cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      {t.backToItemBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => closeProductModalAnimated('down')}
                      aria-label="Close"
                      className="w-8 h-8 rounded-full bg-[#FAF8F5] hover:bg-stone-100 border border-[#ECE7E1] text-[#5C3A21] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-black text-lg text-[#1E140E]">
                        {customizingProduct.name}
                      </h2>
                      <p className="text-xs text-[#6B5B50]">
                        {t.reviewsSectionTitle}
                      </p>
                    </div>
                    {modalReviewSummary && modalReviewSummary.count > 0 && (
                      <div className="text-right">
                        <div className="inline-flex items-center gap-1 font-black text-lg text-[#1E140E]">
                          <Star className="w-4 h-4 fill-[#F5B700] text-[#F5B700]" />
                          {modalReviewSummary.average.toFixed(1)}
                        </div>
                        <p className="text-[11px] text-[#6B5B50]">
                          {t.reviewsCountLink(modalReviewSummary.count)}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Write / Edit Review Form */}
                  {isLoggedIn ? (
                    <form
                      onSubmit={handleSubmitReview}
                      className="bg-[#FFF7ED] border border-[#F2D5B3] rounded-2xl p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#2D180A]">
                          {myExistingReview
                            ? t.editReviewTitle
                            : t.writeReviewTitle}
                        </span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setReviewRating(star)}
                              aria-label={`Rate ${star} stars`}
                              className="p-0.5 cursor-pointer"
                            >
                              <Star
                                className={`w-5 h-5 transition ${
                                  star <= reviewRating
                                    ? 'fill-[#F5B700] text-[#F5B700]'
                                    : 'text-[#E3D5C5]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <FloatingTextarea
                        rows={2}
                        maxLength={1000}
                        borderTone="stone"
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        label={t.reviewCommentPlaceholder}
                      />

                      <ReviewImageUploader
                        productId={customizingProduct.id}
                        imageUrls={reviewImageUrls}
                        onChange={setReviewImageUrls}
                        onUploadingChange={setUploadingReviewPhotos}
                        language={language}
                        compact
                      />

                      {reviewsError && (
                        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                          {reviewsError}
                        </p>
                      )}

                      {reviewSavedNotice && (
                        <p className="text-xs text-[#1E5631] bg-[#E9F5EC] border border-[#B7DFC2] rounded-xl px-3 py-2 font-bold">
                          ✓ {t.reviewSavedMsg}
                        </p>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={submittingReview || uploadingReviewPhotos}
                          className="bg-gradient-to-r from-[#F08823] to-[#E05E14] hover:from-[#E57B17] hover:to-[#CF500C] disabled:opacity-50 text-white text-xs font-extrabold px-4 py-2 rounded-xl cursor-pointer"
                        >
                          {uploadingReviewPhotos
                            ? t.uploadingPhotosBtn
                            : submittingReview
                            ? t.submittingReviewBtn
                            : myExistingReview
                            ? t.updateReviewBtn
                            : t.submitReviewBtn}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="bg-[#FAF8F5] border border-[#ECE7E1] rounded-2xl p-3.5 flex items-center justify-between gap-3">
                      <p className="text-xs text-[#5C493C] font-medium">
                        {t.loginToReviewHint}
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsLoginOpen(true)}
                        className="shrink-0 bg-[#2D180A] hover:bg-[#1E140E] text-white text-xs font-extrabold px-3.5 py-2 rounded-xl cursor-pointer"
                      >
                        {t.loginBtn}
                      </button>
                    </div>
                  )}

                  {/* Reviews List */}
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
                    {loadingReviews ? (
                      <p className="text-xs text-[#6B5B50] text-center py-6">
                        {t.loadingReviews}
                      </p>
                    ) : productReviews.length === 0 ? (
                      <div className="bg-[#FAF8F5] border border-[#ECE7E1] rounded-2xl p-5 text-center text-xs text-[#6B5B50]">
                        {t.noReviewsYetBody}
                      </div>
                    ) : (
                      productReviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="bg-white border border-[#ECE7E1] rounded-2xl p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-extrabold text-xs text-[#1E140E] truncate">
                                {rev.reviewer_name}
                              </span>
                              {rev.tower && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FDEBD7] text-[#B85214] shrink-0">
                                  {rev.tower}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-0.5 shrink-0">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3.5 h-3.5 ${
                                    s <= rev.rating
                                      ? 'fill-[#F5B700] text-[#F5B700]'
                                      : 'text-[#E3D5C5]'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                          {rev.comment && (
                            <p className="text-xs text-[#5C493C] leading-relaxed">
                              {rev.comment}
                            </p>
                          )}
                          {rev.image_urls && rev.image_urls.length > 0 && (
                            <ReviewPhotoStrip
                              imageUrls={rev.image_urls}
                              size="sm"
                              onSelectPhoto={(url) => setLightboxImageUrl(url)}
                            />
                          )}
                          <p className="text-[10px] text-[#9A8A7E]">
                            {new Date(rev.created_at).toLocaleDateString(
                              language === 'tl' ? 'en-PH' : 'en-US',
                              { month: 'short', day: 'numeric', year: 'numeric' }
                            )}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Step 1: Cart Summary Modal (items only + Checkout CTA) */}
      {checkoutStep === 'cart' && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setCheckoutStep(null)}
          className="fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col overflow-hidden border border-amber-200 shadow-2xl"
          >
            <div className="px-5 py-4 flex items-center justify-between border-b border-amber-200/70 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#F59E0B]/20 text-[#9A3412] flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-black text-base text-[#2D180A]">
                    {t.cartModalTitle}
                  </h2>
                  <p className="text-[11px] text-[#78533A]">
                    {cartCount} {cartCount === 1 ? 'item' : 'items'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutStep(null)}
                aria-label="Close"
                className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] hover:bg-amber-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              {cart.length === 0 ? (
                <p className="text-sm text-[#78533A] text-center py-8">
                  Your cart is empty.
                </p>
              ) : (
                <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl divide-y divide-amber-200/60">
                  {cart.map((item) => {
                    const optionSummary = formatOrderItemOptions(
                      item.options,
                      language
                    );
                    return (
                      <div
                        key={item.key}
                        className="p-3.5 flex items-start justify-between gap-3 text-sm"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          {item.product.image_url ? (
                            <img
                              src={item.product.image_url}
                              alt={item.product.name}
                              className="w-10 h-10 rounded-xl object-contain bg-white border border-amber-200/80 shrink-0 p-0.5"
                            />
                          ) : (
                            <span className="w-10 h-10 rounded-xl bg-white border border-amber-200/80 flex items-center justify-center text-lg shrink-0">
                              {item.product.emoji}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-[#2D180A] leading-snug">
                              {item.product.name}
                            </p>
                            {optionSummary && (
                              <p className="text-[11px] text-[#78533A] mt-0.5 leading-snug">
                                {optionSummary}
                              </p>
                            )}
                            <p className="text-xs font-extrabold text-[#C84B11] mt-1">
                              ₱{item.unitPrice * item.quantity}
                            </p>
                          </div>
                        </div>

                        <div className="inline-flex items-center gap-2 bg-white border border-amber-200 rounded-xl px-2 py-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateQuantityByKey(item.key, -1)}
                            aria-label="Decrease quantity"
                            className="p-0.5 text-[#78533A] hover:text-red-600 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-black min-w-4 text-center text-[#2D180A]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantityByKey(item.key, 1)}
                            aria-label="Increase quantity"
                            className="p-0.5 text-[#78533A] hover:text-[#1E5631] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="px-5 py-4 border-t border-amber-200/70 bg-white space-y-3 shrink-0">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#1E5631] font-bold">
                    <span>{t.unitDeliveryLabel}</span>
                    <span>{t.freeLabel}</span>
                  </div>
                  <div className="flex items-center justify-between text-base font-black text-[#2D180A]">
                    <span>{t.totalLabel}</span>
                    <span>₱{cartSubtotal}</span>
                  </div>
                </div>

                {isStoreOffline && (
                  <p className="text-xs font-semibold text-stone-700 bg-stone-100 border border-stone-200 rounded-xl px-3 py-2 text-center">
                    {t.offlineCheckoutNote}
                  </p>
                )}

                <button
                  type="button"
                  disabled={isStoreOffline}
                  onClick={handleProceedFromCart}
                  className="w-full bg-[#C84B11] hover:bg-[#A93D0B] disabled:opacity-50 disabled:cursor-not-allowed text-white font-black py-3.5 rounded-2xl text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>
                    {isStoreOffline
                      ? t.closedNow
                      : t.cartCheckoutBtn(cartSubtotal)}
                  </span>
                  {!isStoreOffline && <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 2: Account Login / Sign Up + Mobile OTP Verification Modal */}
      {checkoutStep === 'auth' && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setCheckoutStep(null)}
          className="fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto p-5 space-y-4 border border-amber-200 shadow-2xl"
          >
            {/* Header + Step Indicator */}
            <div className="space-y-3 border-b border-amber-200/70 pb-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('cart')}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#5C3A21] hover:text-[#2D180A] px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> {t.backBtn}
                </button>
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-[#9C7254]">
                  <span className="px-2 py-0.5 rounded-full bg-[#C84B11] text-white">
                    1. {t.stepAccountLabel}
                  </span>
                  <span>→</span>
                  <span>2. {t.stepAddressLabel}</span>
                  <span>→</span>
                  <span>3. {t.stepPaymentLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutStep(null)}
                  aria-label="Close"
                  className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] hover:bg-amber-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <h2 className="font-black text-lg text-[#2D180A]">
                  {t.authStepTitle}
                </h2>
                <p className="text-xs text-[#78533A]">{t.authStepSubtitle}</p>
              </div>
            </div>

            {isLoggedIn && profile && !profile.phone_verified ? (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#5C3A21]">
                  {t.verifyToContinueHint(profile.contact_number || 'your number')}
                </p>
                <OtpVerifyBox
                  language={language}
                  onVerified={() => {
                    setProfile((prev) =>
                      prev ? { ...prev, phone_verified: true } : prev
                    );
                    setCheckoutStep('address');
                  }}
                />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-1.5 bg-amber-100/70 border border-amber-200 rounded-2xl p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthStepTab('login');
                      setAuthStepError(null);
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      authStepTab === 'login'
                        ? 'bg-white text-[#2D180A] shadow-xs'
                        : 'text-[#5C3A21] hover:text-[#2D180A]'
                    }`}
                  >
                    {t.authLoginTab}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthStepTab('signup');
                      setAuthStepError(null);
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      authStepTab === 'signup'
                        ? 'bg-white text-[#2D180A] shadow-xs'
                        : 'text-[#5C3A21] hover:text-[#2D180A]'
                    }`}
                  >
                    {t.authSignupTab}
                  </button>
                </div>

                {authStepTab === 'login' ? (
                  <CustomerLoginForm
                    language={language}
                    onLoggedIn={(nextProfile, nextOrders) => {
                      setIsLoggedIn(true);
                      setProfile(nextProfile);
                      setMyOrders(nextOrders);
                      syncProfileFields(nextProfile);
                      if (!nextProfile || nextProfile.phone_verified) {
                        setCheckoutStep('address');
                      }
                    }}
                  />
                ) : (
                  <form onSubmit={handleCheckoutSignup} className="space-y-3">
                    <p className="text-xs text-[#78533A] leading-relaxed">
                      {t.accountSignupHint}
                    </p>
                    <FloatingInput
                      type="text"
                      required
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      label={t.namePlaceholder}
                    />
                    <div className="space-y-1">
                      <FloatingInput
                        type="tel"
                        required
                        value={signupPhone}
                        onChange={(e) => setSignupPhone(e.target.value)}
                        label={t.contactPlaceholder}
                      />
                      <p className="text-[11px] text-[#78533A] px-1">
                        {t.contactCallNote}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <FloatingInput
                        type="text"
                        required
                        value={signupUsername}
                        onChange={(e) => setSignupUsername(e.target.value)}
                        label={t.usernamePlaceholder}
                      />
                      <FloatingInput
                        type="password"
                        required
                        minLength={6}
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        label={t.passwordPlaceholder}
                      />
                    </div>

                    {authStepError && (
                      <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                        {authStepError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isPending}
                      className="w-full bg-[#C84B11] hover:bg-[#A93D0B] disabled:opacity-60 text-white font-black py-3 rounded-2xl text-sm cursor-pointer"
                    >
                      {isPending
                        ? t.creatingAccountBtn
                        : t.createAccountSendOtpBtn}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 3: Address Confirmation Modal (Deliver to Door vs Pick Up at Lobby) */}
      {checkoutStep === 'address' && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setCheckoutStep(null)}
          className="fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto p-5 space-y-4 border border-amber-200 shadow-2xl"
          >
            {/* Header + Step Indicator */}
            <div className="space-y-3 border-b border-amber-200/70 pb-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('cart')}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#5C3A21] hover:text-[#2D180A] px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> {t.backBtn}
                </button>
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-[#9C7254]">
                  <span className="text-[#1E5631]">
                    ✓ {t.stepAccountLabel}
                  </span>
                  <span>→</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#C84B11] text-white">
                    2. {t.stepAddressLabel}
                  </span>
                  <span>→</span>
                  <span>3. {t.stepPaymentLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutStep(null)}
                  aria-label="Close"
                  className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] hover:bg-amber-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <h2 className="font-black text-lg text-[#2D180A]">
                  {t.addressStepTitle}
                </h2>
                <p className="text-xs text-[#78533A]">
                  {t.addressStepSubtitle}
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmAddress} className="space-y-4">
              {/* 2 Delivery/Pickup Option Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setDropoff('unit_door');
                    setAddressStepError(null);
                  }}
                  className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer space-y-1 ${
                    dropoff === 'unit_door'
                      ? 'bg-[#FFF7ED] border-[#C84B11] shadow-xs'
                      : 'bg-white border-amber-200 hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-[#2D180A]">
                      {t.dropoffUnit}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        dropoff === 'unit_door'
                          ? 'border-[#C84B11]'
                          : 'border-amber-300'
                      }`}
                    >
                      {dropoff === 'unit_door' && (
                        <span className="w-2 h-2 rounded-full bg-[#C84B11]" />
                      )}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#78533A] leading-snug">
                    {t.dropoffUnitDesc}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDropoff('lobby');
                    setAddressStepError(null);
                  }}
                  className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer space-y-1 ${
                    dropoff === 'lobby'
                      ? 'bg-[#FFF7ED] border-[#C84B11] shadow-xs'
                      : 'bg-white border-amber-200 hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-[#2D180A]">
                      {t.dropoffLobby}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        dropoff === 'lobby'
                          ? 'border-[#C84B11]'
                          : 'border-amber-300'
                      }`}
                    >
                      {dropoff === 'lobby' && (
                        <span className="w-2 h-2 rounded-full bg-[#C84B11]" />
                      )}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#78533A] leading-snug">
                    {t.dropoffLobbyDesc}
                  </p>
                </button>
              </div>

              {/* Conditional Location Details */}
              {dropoff === 'unit_door' ? (
                <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-4 space-y-3">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-[#78533A] flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" /> {t.towerUnitLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Tower 1', 'Tower 2', 'Tower 3'] as SunshineTower[]).map(
                      (towerOption) => (
                        <button
                          key={towerOption}
                          type="button"
                          onClick={() => setTower(towerOption)}
                          className={`py-2.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                            tower === towerOption
                              ? 'bg-[#C84B11] text-white border-[#C84B11]'
                              : 'bg-white text-[#5C3A21] border-amber-200 hover:bg-amber-50'
                          }`}
                        >
                          {towerOption}
                        </button>
                      )
                    )}
                  </div>
                  <FloatingInput
                    type="text"
                    required
                    value={unitNumber}
                    onChange={(e) => setUnitNumber(e.target.value)}
                    label={t.unitPlaceholder}
                  />
                </div>
              ) : (
                <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-4 space-y-3">
                  <div className="space-y-2">
                    <label className="text-xs font-extrabold uppercase tracking-wider text-[#78533A] block">
                      {t.lobbyWhoLabel}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setIsResident(true)}
                        className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                          isResident
                            ? 'bg-[#3B1F0E] text-amber-50 border-[#3B1F0E]'
                            : 'bg-white text-[#5C3A21] border-amber-200 hover:bg-amber-50'
                        }`}
                      >
                        {t.lobbyResidentTab}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsResident(false);
                          setTower('Tower 3');
                        }}
                        className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                          !isResident
                            ? 'bg-[#3B1F0E] text-amber-50 border-[#3B1F0E]'
                            : 'bg-white text-[#5C3A21] border-amber-200 hover:bg-amber-50'
                        }`}
                      >
                        {t.lobbyNonResidentTab}
                      </button>
                    </div>
                  </div>

                  {isResident ? (
                    <div className="space-y-2.5 pt-1">
                      <label className="text-xs font-bold text-[#5C3A21] flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" />{' '}
                        {t.lobbyTowerSelectLabel}
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          ['Tower 1', 'Tower 2', 'Tower 3'] as SunshineTower[]
                        ).map((towerOption) => (
                          <button
                            key={towerOption}
                            type="button"
                            onClick={() => setTower(towerOption)}
                            className={`py-2.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                              tower === towerOption
                                ? 'bg-[#C84B11] text-white border-[#C84B11]'
                                : 'bg-white text-[#5C3A21] border-amber-200 hover:bg-amber-50'
                            }`}
                          >
                            {towerOption}
                          </button>
                        ))}
                      </div>
                      <FloatingInput
                        type="text"
                        value={unitNumber}
                        onChange={(e) => setUnitNumber(e.target.value)}
                        label={t.lobbyUnitOptionalPlaceholder}
                      />
                    </div>
                  ) : (
                    <div className="bg-[#E9F5EC] border border-[#B7DFC2] rounded-2xl p-3.5 space-y-2">
                      <p className="text-xs font-black text-[#1E5631]">
                        👋 {t.nonResidentWelcomeTitle}
                      </p>
                      <p className="text-xs text-[#2D4F38] leading-relaxed">
                        {t.nonResidentWelcomeBody}
                      </p>
                      <div className="inline-flex items-center gap-1.5 bg-white border border-[#B7DFC2] text-[#1E5631] text-[11px] font-extrabold px-3 py-1.5 rounded-xl">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.nonResidentLockedLocation}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Contact Info */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <FloatingInput
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    label={t.namePlaceholder}
                  />
                  <FloatingInput
                    type="tel"
                    required
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    label={t.contactPlaceholder}
                  />
                </div>
                <p className="text-[11px] text-[#78533A] px-1">
                  {t.contactCallNote}
                </p>
              </div>

              {addressStepError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                  {addressStepError}
                </p>
              )}

              <button
                type="submit"
                className="w-full bg-[#C84B11] hover:bg-[#A93D0B] text-white font-black py-3.5 rounded-2xl text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{t.continueToPaymentBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Step 4: Payment Modal (kept as-is) */}
      {checkoutStep === 'payment' && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setCheckoutStep(null)}
          className="fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto p-5 space-y-4 border border-amber-200 shadow-2xl"
          >
            {/* Header + Step Indicator */}
            <div className="space-y-3 border-b border-amber-200/70 pb-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('address')}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#5C3A21] hover:text-[#2D180A] px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> {t.backBtn}
                </button>
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-[#9C7254]">
                  <span className="text-[#1E5631]">
                    ✓ {t.stepAccountLabel}
                  </span>
                  <span>→</span>
                  <span className="text-[#1E5631]">
                    ✓ {t.stepAddressLabel}
                  </span>
                  <span>→</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#C84B11] text-white">
                    3. {t.stepPaymentLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutStep(null)}
                  aria-label="Close"
                  className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] hover:bg-amber-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <h2 className="font-black text-lg text-[#2D180A]">
                  {t.paymentStepTitle}
                </h2>
                <p className="text-xs text-[#1E5631] font-bold">
                  {t.paymentStepSubtitle}
                </p>
              </div>
            </div>

            {/* Compact Confirmed Address + Total Strip */}
            <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0 space-y-0.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9C7254]">
                  {dropoff === 'lobby' ? t.pickUpAtLabel : t.deliverToLabel}
                </p>
                <p className="font-extrabold text-[#2D180A] truncate">
                  {dropoff === 'lobby'
                    ? `🏢 ${!isResident ? 'Tower 3' : tower} Lobby${
                        !isResident
                          ? ' (Non-Resident)'
                          : unitNumber.trim()
                          ? ` • Unit ${unitNumber.trim()}`
                          : ''
                      }`
                    : `🚪 ${tower} • Unit ${unitNumber.trim()}`}
                </p>
                <p className="text-[11px] text-[#78533A] truncate">
                  {customerName} • {contactNumber} •{' '}
                  <strong className="text-[#2D180A]">₱{cartSubtotal}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutStep('address')}
                className="shrink-0 text-xs font-extrabold text-[#C84B11] hover:underline cursor-pointer"
              >
                {t.editAddressBtn}
              </button>
            </div>

            <form onSubmit={handlePlaceOrder} className="space-y-4">
              {/* Quick Silog / Kusina Preferences */}
              <div className="space-y-2">
                <label className="text-xs font-extrabold uppercase tracking-wider text-[#78533A]">
                  {t.kitchenRequestLabel}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {t.quickRequests.map((chip) => {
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
                <FloatingInput
                  type="text"
                  compact
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  label={t.notesPlaceholder}
                />
              </div>

              {/* Payment Channel Selector (kept as-is) */}
              <div className="space-y-2.5">
                <label className="text-xs font-extrabold uppercase tracking-wider text-[#78533A] flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5" /> {t.paymentMethodLabel}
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
                      {t.codPrompt}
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
                          {bill ? t.codBill(bill) : t.codExact}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-[#78533A]">
                      {t.codTransferNote}
                    </p>
                  </div>
                )}

                {paymentMethod === 'gcash' && (
                  <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 space-y-2.5 text-xs">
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
                            <Check className="w-3 h-3" /> {t.copied}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> {t.copyNumber}
                          </>
                        )}
                      </button>
                    </div>
                    {!payLater && (
                      <FloatingInput
                        type="text"
                        required
                        compact
                        borderTone="sky"
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        label={t.gcashRefPlaceholder}
                        className="rounded-lg"
                      />
                    )}
                    <label className="flex items-start gap-2 cursor-pointer pt-0.5">
                      <input
                        type="checkbox"
                        checked={payLater}
                        onChange={(e) => setPayLater(e.target.checked)}
                        className="mt-0.5 rounded border-sky-300 accent-[#C84B11]"
                      />
                      <div>
                        <span className="font-bold text-sky-950 block">
                          {t.payLaterLabel}
                        </span>
                        <span className="text-[11px] text-sky-800/90">
                          {t.payLaterHint}
                        </span>
                      </div>
                    </label>
                  </div>
                )}

                {paymentMethod === 'bank_transfer' && (
                  <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 space-y-2.5 text-xs">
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
                            <Check className="w-3 h-3" /> {t.copied}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> {t.copy}
                          </>
                        )}
                      </button>
                    </div>
                    {!payLater && (
                      <FloatingInput
                        type="text"
                        required
                        compact
                        borderTone="indigo"
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        label={t.bankRefPlaceholder}
                        className="rounded-lg"
                      />
                    )}
                    <label className="flex items-start gap-2 cursor-pointer pt-0.5">
                      <input
                        type="checkbox"
                        checked={payLater}
                        onChange={(e) => setPayLater(e.target.checked)}
                        className="mt-0.5 rounded border-indigo-300 accent-[#C84B11]"
                      />
                      <div>
                        <span className="font-bold text-indigo-950 block">
                          {t.payLaterLabel}
                        </span>
                        <span className="text-[11px] text-indigo-800/90">
                          {t.payLaterHint}
                        </span>
                      </div>
                    </label>
                  </div>
                )}
              </div>

              {orderError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                  {orderError}
                </p>
              )}

              {isStoreOffline && (
                <p className="text-xs font-semibold text-stone-700 bg-stone-100 border border-stone-200 rounded-xl p-2.5">
                  {t.offlineCheckoutNote}
                </p>
              )}

              <button
                type="submit"
                disabled={isPending || cart.length === 0 || isStoreOffline}
                className="w-full bg-[#C84B11] hover:bg-[#A93D0B] disabled:opacity-60 disabled:cursor-not-allowed text-white font-black py-3.5 rounded-2xl text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                {isStoreOffline
                  ? t.closedNow
                  : isPending
                  ? t.submittingOrder
                  : t.submitOrder(cartSubtotal)}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Step 5: Order Confirmation Modal */}
      {checkoutStep === 'confirmed' && confirmedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-[#FFFDF9] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto p-5 space-y-4 border border-amber-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-200/70 pb-3">
              <div>
                <h2 className="font-black text-lg text-[#2D180A]">
                  {confirmedOrder.isToPay
                    ? t.checkoutToPayTitle
                    : t.checkoutConfirmedTitle}
                </h2>
                <p className="text-xs text-[#1E5631] font-bold">
                  {t.checkoutSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  setCheckoutStep(null);
                }}
                className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] hover:bg-amber-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 py-2">
              {confirmedOrder.isToPay ? (
                <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-amber-500 text-white mx-auto flex items-center justify-center">
                    <Clock className="w-5 h-5" />
                  </div>
                  <span className="inline-block text-[11px] font-black uppercase tracking-wide bg-amber-200 text-[#3B1F0E] px-2.5 py-0.5 rounded-full">
                    {t.orderToPayBadge}
                  </span>
                  <p className="text-2xl font-black text-[#2D180A]">
                    {confirmedOrder.orderCode}
                  </p>
                  <p className="text-xs text-[#4A2B16] leading-relaxed font-medium">
                    {t.orderToPayReminder}
                  </p>
                </div>
              ) : (
                <div className="bg-[#E9F5EC] border border-[#B7DFC2] rounded-2xl p-4 text-center space-y-1">
                  <div className="w-10 h-10 rounded-full bg-[#1E5631] text-white mx-auto flex items-center justify-center">
                    <Check className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-[#1E5631] uppercase">
                    {t.orderCodeLabel}
                  </p>
                  <p className="text-2xl font-black text-[#2D180A]">
                    {confirmedOrder.orderCode}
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
                  onVerified={() =>
                    setProfile((prev) =>
                      prev ? { ...prev, phone_verified: true } : prev
                    )
                  }
                />
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/account"
                  onClick={() => {
                    setConfirmedOrder(null);
                    setCheckoutStep(null);
                  }}
                  className="w-full bg-[#C84B11] hover:bg-[#A93D0B] text-white font-extrabold py-3 rounded-2xl text-sm text-center"
                >
                  {t.viewMyOrdersBtn}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    setCheckoutStep(null);
                  }}
                  className="w-full bg-[#3B1F0E] text-amber-50 font-extrabold py-3 rounded-2xl text-sm cursor-pointer"
                >
                  {t.backToMenu}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Store Offline Mode Popup (shown every time the site loads while closed) */}
      {showOfflineModal && !showLanguageModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="offline-modal-title"
          onClick={() => setShowOfflineModal(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl border border-amber-200 relative"
          >
            <div className="h-2 w-full bg-[repeating-linear-gradient(90deg,#3B1F0E_0px,#3B1F0E_24px,#78533A_24px,#78533A_48px,#D97706_48px,#D97706_72px)]" />
            <button
              type="button"
              onClick={() => setShowOfflineModal(false)}
              aria-label="Close"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-amber-100/70 hover:bg-amber-200/80 text-[#5C3A21] flex items-center justify-center cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="px-6 pt-5 pb-6 text-center space-y-4">
              <div className="mx-auto flex items-center justify-center">
                <StoreClosedIcon size={148} ariaLabel={t.offlinePopupTitle} />
              </div>

              <div className="space-y-1.5">
                <h2
                  id="offline-modal-title"
                  className="font-black text-xl text-[#2D180A] tracking-tight"
                >
                  {t.offlinePopupTitle}
                </h2>
                <p className="text-sm text-[#5C3A21] leading-relaxed">
                  {t.offlinePopupBody}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowOfflineModal(false)}
                className="w-full bg-[#C84B11] hover:bg-[#A93D0B] text-white font-black py-3 rounded-2xl text-sm shadow-md transition cursor-pointer"
              >
                {t.offlinePopupCta}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Login Modal */}
      {isLoginOpen && (
        <CustomerLoginModal
          language={language}
          onClose={() => setIsLoginOpen(false)}
          onLoggedIn={(nextProfile, nextOrders) => {
            setIsLoggedIn(true);
            setProfile(nextProfile);
            setMyOrders(nextOrders);
            if (nextProfile) {
              setCustomerName(nextProfile.full_name || '');
              setTower(nextProfile.tower || 'Tower 1');
              setUnitNumber(nextProfile.unit_number || '');
              setContactNumber(nextProfile.contact_number || '');
            }
          }}
        />
      )}

      {/* Sari-Sari Tindahan Neighbor Wishlist Modal */}
      {isWishlistOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setIsWishlistOpen(false)}
          className="fixed inset-0 bg-black/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl max-h-[88vh] overflow-y-auto p-5 space-y-4 border border-amber-200"
          >
            <div className="flex items-center justify-between border-b border-amber-200/70 pb-3">
              <div>
                <h2 className="font-black text-lg text-[#2D180A]">
                  {t.wishlistTitle}
                </h2>
                <p className="text-xs text-[#78533A]">
                  {t.wishlistSubtitle}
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
                <FloatingInput
                  type="text"
                  containerClassName="flex-1"
                  value={newWishItem}
                  onChange={(e) => setNewWishItem(e.target.value)}
                  label={t.wishlistPlaceholder}
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#3B1F0E] hover:bg-[#2D180A] text-amber-100 font-extrabold py-2.5 rounded-xl text-xs cursor-pointer"
              >
                {t.wishlistSubmit}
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
                        {t.wishlistRequestedFrom(item.requested_by_tower)}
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

      {/* Post-Completion Order Review Modal */}
      {orderToReview && (
        <OrderReviewModal
          order={orderToReview.order}
          products={initialProducts}
          justCompleted={orderToReview.justCompleted}
          language={language}
          onClose={() => setOrderToReview(null)}
          onReviewsSaved={(saved) => {
            setReviewSummaries((prev) => {
              const next = { ...prev };
              for (const item of saved) {
                if (item.summary) {
                  next[item.productId] = item.summary;
                }
              }
              return next;
            });
            router.refresh();
          }}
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
    </div>
  );
}
