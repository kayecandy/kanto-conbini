import { createClient } from '@/lib/supabase/server';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { isAdminUser } from '@/lib/auth-helpers';
import { FALLBACK_PRODUCTS, FALLBACK_WISHLIST } from '@/lib/seed-data';
import {
  CustomerProfile,
  OrderRecord,
  Product,
  ProductRatingSummary,
  WishlistItem,
} from '@/lib/types';
import StorefrontClient from '@/components/StorefrontClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { isConfigured } = getSupabaseEnv();
  let products: Product[] = FALLBACK_PRODUCTS;
  let wishlist: WishlistItem[] = FALLBACK_WISHLIST;
  let initialProfile: CustomerProfile | null = null;
  let initialOrders: OrderRecord[] = [];
  let reviewSummaries: Record<string, ProductRatingSummary> = {};
  let isLoggedIn = false;
  let isAdmin = false;
  let userId: string | null = null;
  let hasNetworkError = false;
  let isStoreOffline = false;

  if (isConfigured) {
    try {
      const supabase = await createClient();

      const [productsRes, wishlistRes, reviewsRes, authRes, settingsRes] =
        await Promise.all([
          supabase
            .from('products')
            .select('*')
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: true }),
          supabase
            .from('wishlist_items')
            .select('*')
            .order('votes', { ascending: false })
            .limit(15),
          supabase.from('product_reviews').select('product_id, rating'),
          supabase.auth.getUser(),
          supabase
            .from('store_settings')
            .select('is_offline')
            .eq('id', 1)
            .maybeSingle(),
        ]);

      if (!settingsRes.error && settingsRes.data) {
        isStoreOffline = Boolean(settingsRes.data.is_offline);
      }

      const dbProducts = productsRes.data;
      const dbWishlist = wishlistRes.data;
      const dbReviews = reviewsRes.data;

      if (dbReviews && dbReviews.length > 0) {
        const totals: Record<string, { sum: number; count: number }> = {};
        for (const r of dbReviews) {
          const pid = String(r.product_id);
          if (!totals[pid]) totals[pid] = { sum: 0, count: 0 };
          totals[pid].sum += Number(r.rating) || 0;
          totals[pid].count += 1;
        }
        reviewSummaries = Object.fromEntries(
          Object.entries(totals).map(([pid, v]) => [
            pid,
            { average: Number((v.sum / v.count).toFixed(1)), count: v.count },
          ])
        );
      }

      if (
        productsRes.error ||
        wishlistRes.error ||
        (authRes.error && authRes.error.name === 'AuthRetryableFetchError')
      ) {
        hasNetworkError = true;
      }

      if (dbProducts && dbProducts.length > 0) {
        products = dbProducts.map((p) => ({
          ...p,
          price: Number(p.price),
        })) as Product[];
      }

      if (dbWishlist) {
        wishlist = dbWishlist as WishlistItem[];
      }

      const user = authRes?.data?.user ?? null;
      if (user) {
        isLoggedIn = true;
        isAdmin = isAdminUser(user);
        userId = user.id;

        const [{ data: dbProfile }, { data: dbOrders }] = await Promise.all([
          supabase
            .from('profiles')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle(),
          supabase
            .from('orders')
            .select('*, order_items(id, product_id, product_name, unit_price, quantity, options)')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(30),
        ]);

        initialProfile = (dbProfile as CustomerProfile | null) ?? null;
        initialOrders = (dbOrders || []).map((o) => ({
          ...o,
          total_amount: Number(o.total_amount),
        })) as OrderRecord[];
      }
    } catch {
      hasNetworkError = true;
    }
  }

  const paymentConfig = {
    gcashNumber: process.env.NEXT_PUBLIC_STORE_GCASH_NUMBER || '0917-555-0199',
    gcashName: process.env.NEXT_PUBLIC_STORE_GCASH_NAME || 'Sinag S100 Almusal',
    bankDetails:
      process.env.NEXT_PUBLIC_STORE_BANK_DETAILS ||
      'BPI Savings • 1234-5678-90 • Juan Dela Cruz',
    viberNumber: process.env.NEXT_PUBLIC_STORE_VIBER_NUMBER || '0917-555-0199',
  };

  return (
    <StorefrontClient
      initialProducts={products}
      initialWishlist={wishlist}
      initialReviewSummaries={reviewSummaries}
      initialProfile={initialProfile}
      initialOrders={initialOrders}
      initialIsLoggedIn={isLoggedIn}
      initialIsAdmin={isAdmin}
      initialUserId={userId}
      isSupabaseConnected={isConfigured}
      hasNetworkError={hasNetworkError}
      initialIsOffline={isStoreOffline}
      paymentConfig={paymentConfig}
    />
  );
}
