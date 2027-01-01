'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getSupabaseEnv } from '@/lib/supabase/env';
import {
  isAdminUser,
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
  ProductRatingSummary,
  ProductReview,
  SariSariSubcategoryValue,
} from '@/lib/types';
import { isSariSariSubcategoryValue } from '@/lib/sariSari';

function generateOrderCode(): string {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `SINAG-${randomDigits}`;
}

export async function placeOrderAction(input: CreateOrderInput) {
  if (!input.items || input.items.length === 0) {
    return { success: false, error: 'Walang laman ang bayong mo (your basket is empty).' };
  }
  const isLobbyPickup = input.dropoff_preference === 'lobby';
  const cleanedUnit = input.unit_number.trim();
  if (!input.customer_name.trim() || !input.contact_number.trim()) {
    return { success: false, error: 'Please complete your name and contact number.' };
  }
  if (!isLobbyPickup && !cleanedUnit) {
    return { success: false, error: 'Please enter your unit number for door delivery.' };
  }
  const orderUnitNumber = cleanedUnit || 'Lobby Pickup';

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

  // Respect store offline mode if store_settings exists
  const { data: settingsRow } = await supabase
    .from('store_settings')
    .select('is_offline')
    .eq('id', 1)
    .maybeSingle();
  if (settingsRow?.is_offline) {
    return {
      success: false,
      error: 'The store is currently offline. Ordering will reopen once we are back.',
    };
  }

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
          unit_number: isLobbyPickup ? '' : cleanedUnit,
          contact_number: input.contact_number.trim(),
        },
        { onConflict: 'user_id' }
      );

      if (profileErr) {
        return { success: false, error: profileErr.message };
      }
    }
  } else {
    // Keep profile delivery details fresh (preserve saved unit # if placing a lobby pickup)
    const profileUpdate: Record<string, string> = {
      full_name: input.customer_name.trim(),
      tower: input.tower,
      contact_number: input.contact_number.trim(),
    };
    if (!isLobbyPickup && cleanedUnit) {
      profileUpdate.unit_number = cleanedUnit;
    }
    await supabase
      .from('profiles')
      .update(profileUpdate)
      .eq('user_id', user.id);
  }

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      user_id: user.id,
      order_code: orderCode,
      customer_name: input.customer_name.trim(),
      tower: input.tower,
      unit_number: orderUnitNumber,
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
      .select('*, order_items(id, product_id, product_name, unit_price, quantity, options)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  revalidatePath('/');
  revalidatePath('/account');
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
      .select('*, order_items(id, product_id, product_name, unit_price, quantity, options)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30);
    orders = (dbOrders || []).map((o) => ({
      ...o,
      total_amount: Number(o.total_amount),
    })) as OrderRecord[];
  }

  revalidatePath('/');
  revalidatePath('/account');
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

export async function completeMyOrderAction(orderId: string) {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { success: false, error: 'Database is not connected.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Please log in to complete your order.' };
  }

  const { data: updated, error } = await supabase
    .from('orders')
    .update({ status: 'complete' })
    .eq('id', orderId)
    .eq('user_id', user.id)
    .eq('status', 'delivered')
    .select('id')
    .maybeSingle();

  if (error) {
    return { success: false, error: error.message };
  }
  if (!updated) {
    return {
      success: false,
      error: 'Only delivered orders can be marked as complete.',
    };
  }

  const { data: dbOrders } = await supabase
    .from('orders')
    .select('*, order_items(id, product_id, product_name, unit_price, quantity, options)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(30);

  const orders = (dbOrders || []).map((o) => ({
    ...o,
    total_amount: Number(o.total_amount),
  })) as OrderRecord[];

  revalidatePath('/');
  revalidatePath('/account');
  revalidatePath('/admin');
  return { success: true, orders };
}

export async function updateOrderStatusAction(orderId: string, status: OrderStatus) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId);

  if (error) return { success: false, error: error.message };
  revalidatePath('/');
  revalidatePath('/account');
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

export async function updateStoreOfflineModeAction(isOffline: boolean): Promise<{
  success: boolean;
  isOffline?: boolean;
  error?: string;
}> {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { success: false, error: 'Database is not connected.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminUser(user)) {
    return { success: false, error: 'Only admins can update store status.' };
  }

  const { error } = await supabase.from('store_settings').upsert(
    {
      id: 1,
      is_offline: isOffline,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );

  if (error) {
    const missingTable =
      error.code === '42P01' ||
      error.code === 'PGRST205' ||
      error.message.toLowerCase().includes('store_settings');
    return {
      success: false,
      error: missingTable
        ? 'Please run the store_settings SQL migration in Supabase SQL Editor first.'
        : error.message,
    };
  }

  revalidatePath('/');
  revalidatePath('/admin');
  return { success: true, isOffline };
}

export async function addProductAction(formData: {
  name: string;
  description: string;
  description_tl?: string;
  price: number;
  category: ProductCategory;
  subcategory?: SariSariSubcategoryValue | null;
  emoji: string;
  image_url?: string | null;
  modal_image_url?: string | null;
  is_coming_soon: boolean;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminUser(user)) {
    return { success: false, error: 'Only admins can add products.' };
  }

  let resolvedSubcategory: SariSariSubcategoryValue | null = null;
  if (formData.category === 'sari_sari') {
    if (formData.subcategory != null) {
      if (!isSariSariSubcategoryValue(formData.subcategory)) {
        return { success: false, error: 'Invalid subcategory.' };
      }
      resolvedSubcategory = formData.subcategory;
    } else {
      resolvedSubcategory = 'pantry';
    }
  }

  const { error } = await supabase.from('products').insert({
    name: formData.name.trim(),
    description: formData.description.trim(),
    description_tl: (formData.description_tl || formData.description).trim(),
    price: formData.price,
    category: formData.category,
    subcategory: resolvedSubcategory,
    emoji: formData.emoji || '🍳',
    image_url: formData.image_url || null,
    modal_image_url: formData.modal_image_url || null,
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

export async function updateProductSubcategoryAction(
  productId: string,
  subcategory: SariSariSubcategoryValue | null
): Promise<{ success: boolean; error?: string }> {
  if (subcategory !== null && !isSariSariSubcategoryValue(subcategory)) {
    return { success: false, error: 'Invalid subcategory.' };
  }

  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { success: false, error: 'Database is not connected.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminUser(user)) {
    return { success: false, error: 'Only admins can update subcategories.' };
  }

  const { error } = await supabase
    .from('products')
    .update({ subcategory })
    .eq('id', productId);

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

export async function updateProductModalImageAction(
  productId: string,
  modalImageUrl: string | null
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('products')
    .update({ modal_image_url: modalImageUrl })
    .eq('id', productId);

  if (error) return { success: false, error: error.message };
  revalidatePath('/');
  revalidatePath('/admin');
  return { success: true };
}

export async function getProductReviewsAction(productId: string): Promise<{
  success: boolean;
  reviews: ProductReview[];
  summary: ProductRatingSummary;
  error?: string;
}> {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { success: true, reviews: [], summary: { average: 0, count: 0 } };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('product_reviews')
    .select(
      'id, product_id, user_id, reviewer_name, tower, rating, comment, image_urls, created_at, updated_at'
    )
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    return {
      success: false,
      reviews: [],
      summary: { average: 0, count: 0 },
      error: error.message,
    };
  }

  const reviews = (data || []).map((r) => ({
    ...r,
    rating: Number(r.rating),
    image_urls: Array.isArray(r.image_urls)
      ? r.image_urls.filter((u): u is string => typeof u === 'string' && u.length > 0)
      : [],
  })) as ProductReview[];

  const count = reviews.length;
  const average =
    count > 0
      ? Number(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1)
        )
      : 0;

  return { success: true, reviews, summary: { average, count } };
}

export async function submitProductReviewAction(input: {
  productId: string;
  rating: number;
  comment: string;
  imageUrls?: string[];
}): Promise<{
  success: boolean;
  reviews?: ProductReview[];
  summary?: ProductRatingSummary;
  error?: string;
}> {
  const rating = Math.round(Number(input.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return { success: false, error: 'Please select a star rating from 1 to 5.' };
  }

  const comment = input.comment.trim().slice(0, 1000);
  const sanitizedImageUrls = Array.isArray(input.imageUrls)
    ? input.imageUrls
        .map((url) => (typeof url === 'string' ? url.trim() : ''))
        .filter((url) => /^https?:\/\//i.test(url))
        .slice(0, 3)
    : [];

  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { success: false, error: 'Database is not connected.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Please log in to submit a review.' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, username, tower')
    .eq('user_id', user.id)
    .maybeSingle();

  const reviewerName =
    profile?.full_name?.trim() ||
    profile?.username?.trim() ||
    user.email?.split('@')[0] ||
    'Neighbor';

  const { error } = await supabase.from('product_reviews').upsert(
    {
      product_id: input.productId,
      user_id: user.id,
      reviewer_name: reviewerName,
      tower: profile?.tower ?? null,
      rating,
      comment,
      image_urls: sanitizedImageUrls,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'product_id,user_id' }
  );

  if (error) {
    return { success: false, error: error.message };
  }

  const fresh = await getProductReviewsAction(input.productId);
  revalidatePath('/');
  revalidatePath('/account');
  return {
    success: true,
    reviews: fresh.reviews,
    summary: fresh.summary,
  };
}
