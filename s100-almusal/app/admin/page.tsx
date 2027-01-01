import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { isAdminUser } from '@/lib/auth-helpers';
import { FALLBACK_PRODUCTS } from '@/lib/seed-data';
import { OrderRecord, Product } from '@/lib/types';
import AdminDashboardClient from '@/components/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const { isConfigured } = getSupabaseEnv();
  let orders: OrderRecord[] = [];
  let products: Product[] = FALLBACK_PRODUCTS;
  let isStoreOffline = false;

  if (isConfigured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      redirect('/login');
    }
    if (!isAdminUser(user)) {
      redirect('/');
    }

    const [{ data: dbOrders }, { data: dbProducts }, settingsRes] =
      await Promise.all([
        supabase
          .from('orders')
          .select('*, order_items(id, product_name, unit_price, quantity, options)')
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('products')
          .select('*')
          .order('sort_order', { ascending: true }),
        supabase
          .from('store_settings')
          .select('is_offline')
          .eq('id', 1)
          .maybeSingle(),
      ]);

    if (!settingsRes.error && settingsRes.data) {
      isStoreOffline = Boolean(settingsRes.data.is_offline);
    }

    if (dbOrders) {
      orders = dbOrders.map((o) => ({
        ...o,
        total_amount: Number(o.total_amount),
      })) as OrderRecord[];
    }

    if (dbProducts && dbProducts.length > 0) {
      products = dbProducts.map((p) => ({
        ...p,
        price: Number(p.price),
      })) as Product[];
    }
  }

  return (
    <AdminDashboardClient
      initialOrders={orders}
      initialProducts={products}
      isSupabaseConnected={isConfigured}
      initialIsOffline={isStoreOffline}
    />
  );
}
