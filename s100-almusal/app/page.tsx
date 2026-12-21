import { createClient } from '@/lib/supabase/server';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { FALLBACK_PRODUCTS, FALLBACK_WISHLIST } from '@/lib/seed-data';
import { Product, WishlistItem } from '@/lib/types';
import StorefrontClient from '@/components/StorefrontClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { isConfigured } = getSupabaseEnv();
  let products: Product[] = FALLBACK_PRODUCTS;
  let wishlist: WishlistItem[] = FALLBACK_WISHLIST;

  if (isConfigured) {
    const supabase = await createClient();

    const [{ data: dbProducts }, { data: dbWishlist }] = await Promise.all([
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
    ]);

    if (dbProducts && dbProducts.length > 0) {
      products = dbProducts.map((p) => ({
        ...p,
        price: Number(p.price),
      })) as Product[];
    }

    if (dbWishlist) {
      wishlist = dbWishlist as WishlistItem[];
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
      isSupabaseConnected={isConfigured}
      paymentConfig={paymentConfig}
    />
  );
}
