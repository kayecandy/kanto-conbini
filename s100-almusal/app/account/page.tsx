import { createClient } from '@/lib/supabase/server';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { isAdminUser } from '@/lib/auth-helpers';
import {
  CustomerProfile,
  CustomerReviewWithProduct,
  OrderRecord,
} from '@/lib/types';
import AccountPageClient from '@/components/AccountPageClient';
import { ReviewableProductMeta } from '@/components/OrderReviewModal';

export const dynamic = 'force-dynamic';

interface RawReviewRow {
  id: string;
  product_id: string;
  user_id: string;
  reviewer_name: string;
  tower: CustomerReviewWithProduct['tower'];
  rating: number;
  comment: string;
  image_urls?: string[] | null;
  created_at: string;
  updated_at?: string;
  products:
    | {
        id: string;
        name: string;
        image_url?: string | null;
        modal_image_url?: string | null;
        emoji: string;
        price: number;
      }
    | {
        id: string;
        name: string;
        image_url?: string | null;
        modal_image_url?: string | null;
        emoji: string;
        price: number;
      }[]
    | null;
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const params = await searchParams;
  const initialSelectedOrderCode =
    typeof params?.order === 'string' && params.order.trim()
      ? params.order.trim()
      : null;

  const { isConfigured } = getSupabaseEnv();
  let initialProfile: CustomerProfile | null = null;
  let initialOrders: OrderRecord[] = [];
  let initialReviews: CustomerReviewWithProduct[] = [];
  let initialProducts: ReviewableProductMeta[] = [];
  let isLoggedIn = false;
  let isAdmin = false;
  let userId: string | null = null;
  let hasNetworkError = false;

  if (isConfigured) {
    try {
      const supabase = await createClient();
      const authRes = await supabase.auth.getUser();

      if (
        authRes.error &&
        authRes.error.name === 'AuthRetryableFetchError'
      ) {
        hasNetworkError = true;
      }

      const user = authRes.data?.user ?? null;
      if (user) {
        isLoggedIn = true;
        userId = user.id;
        isAdmin = isAdminUser(user);

        const [profileRes, ordersRes, reviewsRes, productsRes] =
          await Promise.all([
            supabase
              .from('profiles')
              .select('*')
              .eq('user_id', user.id)
              .maybeSingle(),
            supabase
              .from('orders')
              .select(
                '*, order_items(id, product_id, product_name, unit_price, quantity, options)'
              )
              .eq('user_id', user.id)
              .order('created_at', { ascending: false })
              .limit(50),
            supabase
              .from('product_reviews')
              .select(
                'id, product_id, user_id, reviewer_name, tower, rating, comment, image_urls, created_at, updated_at, products(id, name, image_url, modal_image_url, emoji, price)'
              )
              .eq('user_id', user.id)
              .order('created_at', { ascending: false })
              .limit(30),
            supabase
              .from('products')
              .select('id, name, image_url, modal_image_url, emoji, price'),
          ]);

        if (profileRes.error || ordersRes.error) {
          hasNetworkError = true;
        }

        if (productsRes.data) {
          initialProducts = productsRes.data.map((p) => ({
            id: String(p.id),
            name: String(p.name),
            image_url: p.image_url ?? null,
            modal_image_url: p.modal_image_url ?? null,
            emoji: p.emoji || '🍳',
            price: Number(p.price),
          }));
        }

        initialProfile = (profileRes.data as CustomerProfile | null) ?? null;
        initialOrders = (ordersRes.data || []).map((o) => ({
          ...o,
          total_amount: Number(o.total_amount),
        })) as OrderRecord[];

        if (reviewsRes.data) {
          initialReviews = (reviewsRes.data as unknown as RawReviewRow[]).map(
            (r) => {
              const rawProd = Array.isArray(r.products)
                ? r.products[0] ?? null
                : r.products ?? null;
              return {
                id: r.id,
                product_id: r.product_id,
                user_id: r.user_id,
                reviewer_name: r.reviewer_name,
                tower: r.tower,
                rating: Number(r.rating),
                comment: r.comment || '',
                image_urls: Array.isArray(r.image_urls)
                  ? r.image_urls.filter(
                      (u): u is string => typeof u === 'string' && u.length > 0
                    )
                  : [],
                created_at: r.created_at,
                updated_at: r.updated_at,
                product: rawProd
                  ? {
                      id: rawProd.id,
                      name: rawProd.name,
                      image_url: rawProd.image_url ?? null,
                      modal_image_url: rawProd.modal_image_url ?? null,
                      emoji: rawProd.emoji || '🍳',
                      price: Number(rawProd.price),
                    }
                  : null,
              };
            }
          );
        }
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
    <AccountPageClient
      initialProfile={initialProfile}
      initialOrders={initialOrders}
      initialReviews={initialReviews}
      initialProducts={initialProducts}
      initialIsLoggedIn={isLoggedIn}
      initialIsAdmin={isAdmin}
      initialUserId={userId}
      initialSelectedOrderCode={initialSelectedOrderCode}
      hasNetworkError={hasNetworkError}
      paymentConfig={paymentConfig}
    />
  );
}
