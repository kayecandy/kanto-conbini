import { createClient } from '@/lib/supabase/server';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { isAdminUser } from '@/lib/auth-helpers';
import { CustomerProfile, OrderRecord } from '@/lib/types';
import OrdersPageClient from '@/components/OrdersPageClient';

export const dynamic = 'force-dynamic';

export default async function OrdersPage({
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

        const [profileRes, ordersRes] = await Promise.all([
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

        if (profileRes.error || ordersRes.error) {
          hasNetworkError = true;
        }

        initialProfile = (profileRes.data as CustomerProfile | null) ?? null;
        initialOrders = (ordersRes.data || []).map((o) => ({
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
    <OrdersPageClient
      initialProfile={initialProfile}
      initialOrders={initialOrders}
      initialIsLoggedIn={isLoggedIn}
      initialIsAdmin={isAdmin}
      initialUserId={userId}
      initialSelectedOrderCode={initialSelectedOrderCode}
      hasNetworkError={hasNetworkError}
      paymentConfig={paymentConfig}
    />
  );
}
