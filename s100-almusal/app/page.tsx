import { createClient } from '@/lib/supabase/server';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { isAdminUser } from '@/lib/auth-helpers';
import { FALLBACK_PRODUCTS, FALLBACK_WISHLIST } from '@/lib/seed-data';
import {
  CustomerProfile,
  OrderRecord,
  Product,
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
  let isLoggedIn = false;
  let isAdmin = false;
  let hasNetworkError = false;

  if (isConfigured) {
    try {
      const supabase = await createClient();

      const [productsRes, wishlistRes, authRes] = await Promise.all([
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
        supabase.auth.getUser(),
      ]);

      const dbProducts = productsRes.data;
      const dbWishlist = wishlistRes.data;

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

        const [{ data: dbProfile }, { data: dbOrders }] = await Promise.all([
          supabase
            .from('profiles')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle(),
          supabase
            .from('orders')
            .select('*, order_items(id, product_name, unit_price, quantity, options)')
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
      initialProfile={initialProfile}
      initialOrders={initialOrders}
      initialIsLoggedIn={isLoggedIn}
      initialIsAdmin={isAdmin}
      isSupabaseConnected={isConfigured}
      hasNetworkError={hasNetworkError}
      paymentConfig={paymentConfig}
    />
  );
}
