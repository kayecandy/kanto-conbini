'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Sun } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getSupabaseEnv } from '@/lib/supabase/env';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { isConfigured } = getSupabaseEnv();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isConfigured) {
      router.push('/admin');
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    router.push('/admin');
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#FFF8EC]">
      <div className="bg-white border border-amber-200 rounded-3xl p-6 w-full max-w-sm shadow-sm space-y-5">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-white mx-auto flex items-center justify-center shadow-xs">
            <Sun className="w-6 h-6 fill-amber-100" />
          </div>
          <h1 className="font-black text-xl text-[#2D180A]">
            Sinag S100 • Kusina Admin
          </h1>
          <p className="text-xs text-[#78533A]">
            Sign in using your Supabase account to manage almusal unit deliveries &amp; sari-sari inventory.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          <input
            type="email"
            required={isConfigured}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Owner Email"
            className="w-full border border-amber-200 rounded-xl px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required={isConfigured}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full border border-amber-200 rounded-xl px-3.5 py-2.5 text-sm"
          />
          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#C84B11] hover:bg-[#A93D0B] text-white font-extrabold py-3 rounded-xl text-sm cursor-pointer"
          >
            {loading ? 'Binubuksan...' : 'Buksan ang Kusina & Tindahan'}
          </button>
        </form>

        <div className="text-center">
          <Link
            href="/"
            className="text-xs text-[#78533A] hover:text-[#2D180A] underline"
          >
            ← Balik sa Almusal Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
