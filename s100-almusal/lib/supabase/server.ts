import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabaseEnv } from './env';

export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = getSupabaseEnv();

  return createServerClient(url, key, {
    global: {
      fetch: (input: RequestInfo | URL, init?: RequestInit) => {
        const reqUrl =
          typeof input === 'string'
            ? input
            : input instanceof URL
            ? input.toString()
            : input.url;
        const method = (init?.method || 'GET').toUpperCase();
        // Keep fast 2s timeout on GET reads (for instant network error bar),
        // but allow 15s for Edge Functions (Telegram API + cold start) and 10s for mutations.
        const timeoutMs = reqUrl.includes('/functions/v1/')
          ? 15000
          : method !== 'GET'
          ? 10000
          : 2000;
        const timeoutSignal = AbortSignal.timeout(timeoutMs);
        const signal = init?.signal
          ? AbortSignal.any([init.signal, timeoutSignal])
          : timeoutSignal;
        return fetch(input, { ...init, signal });
      },
    },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Session refresh handled by proxy.ts
        }
      },
    },
  });
}
