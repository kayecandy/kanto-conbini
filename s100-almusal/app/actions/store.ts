'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getSupabaseEnv } from '@/lib/supabase/env';
import {
  normalizeUsername,
  usernameToAuthEmail,
  validateUsername,
} from '@/lib/auth-helpers';
import {
  CreateOrderInput,
  CustomerProfile,
  OrderRecord,
  OrderStatus,
  ProductCategory,
} from '@/lib/types';

function generateOrderCode(): string {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `SINAG-${randomDigits}`;
}

export async function placeOrderAction(input: CreateOrderInput) {
  if (!input.items || input.items.length === 0) {
    return { success: false, error: 'Walang laman ang bayong mo (your basket is empty).' };
  }
  if (!input.unit_number.trim() || !input.customer_name.trim() || !input.contact_number.trim()) {
    return { success: false, error: 'Please complete your Tower, Unit Number, and contact number.' };
  }

  const totalAmount = input.items.reduce(
    (sum, item) => sum + item.unit_price * item.quantity,
    0
  );
  const orderCode = generateOrderCode();
  const { isConfigured } = getSupabaseEnv();

  const orderStatus: OrderStatus =
    input.payment_method !== 'cod' && input.pay_later ? 'to_pay' : 'pending';

  if (!isConfigured) {
    return {
      success: true,
      orderCode,
      totalAmount,
      status: orderStatus,
      demoMode: true,
    };
  }

  const supabase = await createClient();

  let {
    data: { user },
  } = await supabase.auth.getUser();

  let isNewSignup = false;

  // First-time checkout or returning customer inline auth
  if (!user) {
    if (!input.auth || !input.auth.username.trim() || !input.auth.password) {
      return {
        success: false,
        error: 'Please enter a username and password to track your order.',
      };
    }

    if (input.auth.mode === 'login') {
      const email = usernameToAuthEmail(input.auth.username);
      const { data: signInData, error: signInErr } =
        await supabase.auth.signInWithPassword({
          email,
          password: input.auth.password,
        });
      if (signInErr || !signInData.user) {
        return { success: false, error: 'Invalid username or password.' };
      }
      user = signInData.user;
    } else {
      const usernameErr = validateUsername(input.auth.username);
      if (usernameErr) return { success: false, error: usernameErr };
      if (input.auth.password.length < 6) {
        return {
          success: false,
          error: 'Password must be at least 6 characters.',
        };
      }

      const cleanUsername = normalizeUsername(input.auth.username);
      const email = usernameToAuthEmail(cleanUsername);
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email,
        password: input.auth.password,
      });

      if (signUpErr) {
        if (signUpErr.message.toLowerCase().includes('already registered')) {
          return {
            success: false,
            error:
              'That username is already taken. Switch to "Log In" or pick another username.',
          };
        }
        return { success: false, error: signUpErr.message };
      }

      if (!signUpData.user || !signUpData.session) {
        return {
          success: false,
          error:
            'Account created, but email confirmation is enabled in Supabase Auth. Please disable "Confirm email" in Auth → Providers → Email.',
        };
      }

      user = signUpData.user;
      isNewSignup = true;

      const { error: profileErr } = await supabase.from('profiles').upsert(
        {
          user_id: user.id,
          username: cleanUsername,
          full_name: input.customer_name.trim(),
          tower: input.tower,
          unit_number: input.unit_number.trim(),
          contact_number: input.contact_number.trim(),
        },
        { onConflict: 'user_id' }
      );

      if (profileErr) {
        return { success: false, error: profileErr.message };
      }
    }
  } else {
    // Keep profile delivery details fresh if profile exists
    await supabase
      .from('profiles')
      .update({
        full_name: input.customer_name.trim(),
        tower: input.tower,
        unit_number: input.unit_number.trim(),
        contact_number: input.contact_number.trim(),
      })
      .eq('user_id', user.id);
  }

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      user_id: user.id,
      order_code: orderCode,
      customer_name: input.customer_name.trim(),
      tower: input.tower,
      unit_number: input.unit_number.trim(),
      contact_number: input.contact_number.trim(),
      dropoff_preference: input.dropoff_preference,
      payment_method: input.payment_method,
      cod_change_for: input.payment_method === 'cod' ? input.cod_change_for ?? null : null,
      payment_reference:
        input.payment_method !== 'cod' && !input.pay_later
          ? input.payment_reference?.trim() || null
          : null,
      notes: input.notes?.trim() || null,
      total_amount: totalAmount,
      status: orderStatus,
    })
    .select('id, order_code, status')
    .single();

  if (orderError || !order) {
    return {
      success: false,
      error: orderError?.message || 'Could not save order to Supabase.',
    };
  }

  const orderItemsPayload = input.items.map((item) => ({
    order_id: order.id,
    product_id: item.product_id.startsWith('demo-') ? null : item.product_id,
    product_name: item.product_name,
    unit_price: item.unit_price,
    quantity: item.quantity,
    options: item.options ?? null,
  }));

  const { error: itemsError } = await supabase
    .from('order_items')
    .insert(orderItemsPayload);

  if (itemsError) {
    return {
      success: false,
      error: itemsError.message,
    };
  }

  // Send Telegram notifications via Edge Function (signup OTP if new signup + new order)
  if (isNewSignup) {
    await supabase.functions.invoke('notify-telegram', {
      body: { action: 'signup_otp', is_resend: false },
    });
  }

  await supabase.functions.invoke('notify-telegram', {
    body: { action: 'new_order', order_id: order.id },
  });

  const [{ data: profile }, { data: dbOrders }] = await Promise.all([
    supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('orders')
      .select('*, order_items(id, product_name, unit_price, quantity, options)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  revalidatePath('/');
  revalidatePath('/admin');
  return {
    success: true,
    orderCode: order.order_code,
    totalAmount,
    status: (order.status as OrderStatus) || orderStatus,
    isNewSignup,
    profile: (profile as CustomerProfile | null) ?? null,
    orders: (dbOrders || []).map((o) => ({
      ...o,
      total_amount: Number(o.total_amount),
    })) as OrderRecord[],
    demoMode: false,
  };
}

export async function updateMyOrderPaymentAction(input: {
  orderId: string;
  mode: 'reference' | 'cod';
  paymentMethod?: 'gcash' | 'bank_transfer';
  paymentReference?: string;
  codChangeFor?: number | null;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke('notify-telegram', {
    body: {
      action: 'update_order_payment',
      order_id: input.orderId,
      mode: input.mode,
      payment_method: input.paymentMethod,
      payment_reference: input.paymentReference,
      cod_change_for: input.codChangeFor ?? null,
    },
  });

  if (error) {
    return { success: false, error: error.message || 'Could not update payment.' };
  }
  if (data?.error) {
    return { success: false, error: String(data.error) };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let orders: OrderRecord[] = [];
  if (user) {
    const { data: dbOrders } = await supabase
      .from('orders')
      .select('*, order_items(id, product_name, unit_price, quantity, options)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30);
    orders = (dbOrders || []).map((o) => ({
      ...o,
      total_amount: Number(o.total_amount),
    })) as OrderRecord[];
  }

  revalidatePath('/');
  revalidatePath('/admin');
  return { success: true, orders };
}

export async function submitWishlistItemAction(itemName: string, tower: string) {
  const trimmed = itemName.trim();
  if (!trimmed) return { success: false, error: 'Please enter a sari-sari item.' };

  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { success: true, demoMode: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('wishlist_items').insert({
    item_name: trimmed,
    requested_by_tower: tower,
    votes: 1,
  });

  if (error) return { success: false, error: error.message };
  revalidatePath('/');
  return { success: true };
}

export async function upvoteWishlistItemAction(id: string) {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured || id.startsWith('w-')) {
    return { success: true, demoMode: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('increment_wishlist_vote', { row_id: id });
  if (error) return { success: false, error: error.message };
  revalidatePath('/');
  return { success: true };
}

export async function updateOrderStatusAction(orderId: string, status: OrderStatus) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId);

  if (error) return { success: false, error: error.message };
  revalidatePath('/admin');
  return { success: true };
}

export async function toggleProductFieldAction(
  productId: string,
  field: 'in_stock' | 'is_coming_soon',
  value: boolean
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('products')
    .update({ [field]: value })
    .eq('id', productId);

  if (error) return { success: false, error: error.message };
  revalidatePath('/');
  revalidatePath('/admin');
  return { success: true };
}

export async function addProductAction(formData: {
  name: string;
  description: string;
  description_tl?: string;
  price: number;
  category: ProductCategory;
  emoji: string;
  image_url?: string | null;
  is_coming_soon: boolean;
}) {
  const supabase = await createClient();
  const { error } = await supabase.from('products').insert({
    name: formData.name.trim(),
    description: formData.description.trim(),
    description_tl: (formData.description_tl || formData.description).trim(),
    price: formData.price,
    category: formData.category,
    emoji: formData.emoji || '🍳',
    image_url: formData.image_url || null,
    badge:
      formData.category === 'sari_sari' && !formData.is_coming_soon
        ? 'Bagong Stock'
        : null,
    in_stock: true,
    is_coming_soon: formData.is_coming_soon,
  });

  if (error) return { success: false, error: error.message };
  revalidatePath('/');
  revalidatePath('/admin');
  return { success: true };
}

export async function updateProductImageAction(
  productId: string,
  imageUrl: string | null
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('products')
    .update({ image_url: imageUrl })
    .eq('id', productId);

  if (error) return { success: false, error: error.message };
  revalidatePath('/');
  revalidatePath('/admin');
  return { success: true };
}
