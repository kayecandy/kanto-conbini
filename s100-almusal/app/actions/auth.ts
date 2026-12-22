'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getSupabaseEnv } from '@/lib/supabase/env';
import {
  normalizeUsername,
  usernameToAuthEmail,
  validateUsername,
} from '@/lib/auth-helpers';
import { CustomerProfile, OrderRecord, SunshineTower } from '@/lib/types';

async function loadCustomerBundle() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { profile: null, orders: [] as OrderRecord[] };

  const [{ data: profile }, { data: dbOrders }] = await Promise.all([
    supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('orders')
      .select('*, order_items(id, product_id, product_name, unit_price, quantity, options)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  return {
    profile: (profile as CustomerProfile | null) ?? null,
    orders: (dbOrders || []).map((o) => ({
      ...o,
      total_amount: Number(o.total_amount),
    })) as OrderRecord[],
  };
}

async function extractFunctionError(
  error: unknown,
  fallback: string
): Promise<string> {
  if (error && typeof error === 'object' && 'context' in error) {
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const body = (await ctx.json()) as { error?: string };
        if (body?.error) return String(body.error);
      } catch {
        // Ignore parse failures
      }
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export async function loginCustomerAction(username: string, password: string) {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { success: false, error: 'Supabase is not configured.' };
  }

  if (!username.trim() || !password) {
    return { success: false, error: 'Please enter your username and password.' };
  }

  const supabase = await createClient();
  const email = usernameToAuthEmail(username);
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { success: false, error: 'Invalid username or password.' };
  }

  const bundle = await loadCustomerBundle();
  revalidatePath('/');
  revalidatePath('/account');
  return {
    success: true,
    profile: bundle.profile,
    orders: bundle.orders,
  };
}

export async function signUpCustomerAction(input: {
  username: string;
  password: string;
  full_name: string;
  tower?: SunshineTower;
  unit_number?: string;
  contact_number: string;
}) {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { success: false, error: 'Supabase is not configured.' };
  }

  const usernameError = validateUsername(input.username);
  if (usernameError) return { success: false, error: usernameError };

  if (input.password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters.' };
  }

  if (!input.full_name.trim() || !input.contact_number.trim()) {
    return {
      success: false,
      error: 'Please complete your name and mobile number.',
    };
  }

  const cleanUsername = normalizeUsername(input.username);
  const email = usernameToAuthEmail(cleanUsername);
  const supabase = await createClient();

  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email,
    password: input.password,
  });

  if (signUpError) {
    if (signUpError.message.toLowerCase().includes('already registered')) {
      return {
        success: false,
        error: 'That username is already taken. Try logging in instead.',
      };
    }
    return { success: false, error: signUpError.message };
  }

  if (!signUpData.user || !signUpData.session) {
    return {
      success: false,
      error:
        'Account created, but email confirmation is enabled in Supabase Auth. Please disable "Confirm email" in Auth → Providers → Email.',
    };
  }

  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      user_id: signUpData.user.id,
      username: cleanUsername,
      full_name: input.full_name.trim(),
      tower: input.tower || 'Tower 1',
      unit_number: (input.unit_number || '').trim(),
      contact_number: input.contact_number.trim(),
    },
    { onConflict: 'user_id' }
  );

  if (profileError) {
    return { success: false, error: profileError.message };
  }

  // Trigger Telegram notification with the 6-digit OTP for manual texting
  await supabase.functions.invoke('notify-telegram', {
    body: { action: 'signup_otp', is_resend: false },
  });

  const bundle = await loadCustomerBundle();
  revalidatePath('/');
  revalidatePath('/account');
  return {
    success: true,
    profile: bundle.profile,
    orders: bundle.orders,
  };
}

export async function logoutCustomerAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/');
  revalidatePath('/account');
  return { success: true };
}

export async function updateCustomerProfileAction(input: {
  full_name: string;
  tower: SunshineTower;
  unit_number: string;
  contact_number: string;
}) {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { success: false, error: 'Supabase is not configured.' };
  }

  const fullName = input.full_name.trim();
  const unitNumber = input.unit_number.trim();
  const contactNumber = input.contact_number.trim();

  if (!fullName || !contactNumber) {
    return {
      success: false,
      error: 'Please enter your name and mobile number.',
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Please log in to update your profile.' };
  }

  const { data: updated, error } = await supabase
    .from('profiles')
    .update({
      full_name: fullName,
      tower: input.tower,
      unit_number: unitNumber,
      contact_number: contactNumber,
    })
    .eq('user_id', user.id)
    .select('*')
    .maybeSingle();

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/');
  revalidatePath('/account');
  return {
    success: true,
    profile: (updated as CustomerProfile | null) ?? null,
  };
}

export async function verifyCustomerOtpAction(code: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke('notify-telegram', {
    body: { action: 'verify_otp', code: code.trim() },
  });

  if (error) {
    return {
      success: false,
      error: await extractFunctionError(error, 'Could not verify OTP.'),
    };
  }

  if (data?.error) {
    return { success: false, error: String(data.error) };
  }

  revalidatePath('/');
  revalidatePath('/account');
  return { success: true };
}

export async function resendCustomerOtpAction() {
  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke('notify-telegram', {
    body: { action: 'signup_otp', is_resend: true },
  });

  if (error) {
    return {
      success: false,
      error: await extractFunctionError(error, 'Could not resend OTP.'),
    };
  }

  if (data?.error) {
    return { success: false, error: String(data.error) };
  }

  return { success: true };
}

export async function requestMobileLoginOtpAction(
  phone: string,
  isResend = false
) {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { success: false, error: 'Supabase is not configured.' };
  }

  const trimmed = phone.trim();
  if (!trimmed) {
    return { success: false, error: 'Please enter your mobile number.' };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke('notify-telegram', {
    body: {
      action: 'login_otp_request',
      phone: trimmed,
      is_resend: isResend,
    },
  });

  if (error) {
    return {
      success: false,
      error: await extractFunctionError(error, 'Could not send login OTP.'),
    };
  }

  if (data?.error) {
    return { success: false, error: String(data.error) };
  }

  return { success: true };
}

export async function verifyMobileLoginOtpAction(phone: string, code: string) {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { success: false, error: 'Supabase is not configured.' };
  }

  const trimmedPhone = phone.trim();
  const trimmedCode = code.trim();
  if (!trimmedPhone || !/^\d{6}$/.test(trimmedCode)) {
    return { success: false, error: 'Please enter your 6-digit login OTP.' };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke('notify-telegram', {
    body: {
      action: 'login_otp_verify',
      phone: trimmedPhone,
      code: trimmedCode,
    },
  });

  if (error) {
    return {
      success: false,
      error: await extractFunctionError(error, 'Could not verify login OTP.'),
    };
  }

  if (data?.error || !data?.token_hash) {
    return {
      success: false,
      error: String(data?.error || 'Could not complete mobile login.'),
    };
  }

  const { error: sessionError } = await supabase.auth.verifyOtp({
    token_hash: String(data.token_hash),
    type: 'magiclink',
  });

  if (sessionError) {
    return {
      success: false,
      error: sessionError.message || 'Could not start session.',
    };
  }

  const bundle = await loadCustomerBundle();
  revalidatePath('/');
  revalidatePath('/account');
  return {
    success: true,
    profile: bundle.profile,
    orders: bundle.orders,
  };
}
