'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { CreateOrderInput, OrderStatus, ProductCategory } from '@/lib/types';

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

  if (!isConfigured) {
    return {
      success: true,
      orderCode,
      totalAmount,
      demoMode: true,
    };
  }

  const supabase = await createClient();

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      order_code: orderCode,
      customer_name: input.customer_name.trim(),
      tower: input.tower,
      unit_number: input.unit_number.trim(),
      contact_number: input.contact_number.trim(),
      dropoff_preference: input.dropoff_preference,
      payment_method: input.payment_method,
      cod_change_for: input.payment_method === 'cod' ? input.cod_change_for ?? null : null,
      payment_reference:
        input.payment_method !== 'cod' ? input.payment_reference?.trim() || null : null,
      notes: input.notes?.trim() || null,
      total_amount: totalAmount,
      status: 'pending',
    })
    .select('id, order_code')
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

  revalidatePath('/admin');
  return {
    success: true,
    orderCode: order.order_code,
    totalAmount,
    demoMode: false,
  };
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
  price: number;
  category: ProductCategory;
  emoji: string;
  is_coming_soon: boolean;
}) {
  const supabase = await createClient();
  const { error } = await supabase.from('products').insert({
    name: formData.name.trim(),
    description: formData.description.trim(),
    price: formData.price,
    category: formData.category,
    emoji: formData.emoji || '🍳',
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
