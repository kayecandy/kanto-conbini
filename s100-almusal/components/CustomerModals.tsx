'use client';

import React, { useState, useTransition } from 'react';
import { KeyRound, X } from 'lucide-react';
import { CustomerProfile, OrderRecord } from '@/lib/types';
import { Language, STOREFRONT_COPY } from '@/lib/i18n';
import {
  loginCustomerAction,
  resendCustomerOtpAction,
  verifyCustomerOtpAction,
} from '@/app/actions/auth';

export function OtpVerifyBox({
  language,
  onVerified,
}: {
  language: Language;
  onVerified: () => void;
}) {
  const t = STOREFRONT_COPY[language];
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await verifyCustomerOtpAction(code);
      if (!res.success) {
        setError(res.error || 'Invalid OTP');
        return;
      }
      onVerified();
    });
  }

  function handleResend() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await resendCustomerOtpAction();
      if (!res.success) {
        setError(res.error || 'Could not resend OTP');
        return;
      }
      setNotice(t.otpResentNotice);
    });
  }

  return (
    <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 space-y-2.5 text-left">
      <div className="flex items-start gap-2">
        <KeyRound className="w-4 h-4 text-[#C84B11] shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-extrabold text-[#2D180A]">
            {t.otpBannerTitle}
          </p>
          <p className="text-[11px] text-[#78533A] leading-relaxed">
            {t.otpBannerSubtitle}
          </p>
        </div>
      </div>

      <form onSubmit={handleVerify} className="flex gap-2">
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          placeholder={t.otpPlaceholder}
          className="flex-1 bg-white border border-amber-200 rounded-xl px-3 py-2 text-sm font-mono tracking-widest text-center"
        />
        <button
          type="submit"
          disabled={isPending || code.length !== 6}
          className="bg-[#C84B11] hover:bg-[#A93D0B] disabled:opacity-50 text-white text-xs font-extrabold px-4 py-2 rounded-xl cursor-pointer"
        >
          {isPending ? t.otpVerifying : t.otpVerifyBtn}
        </button>
      </form>

      <div className="flex items-center justify-between text-[11px]">
        <button
          type="button"
          disabled={isPending}
          onClick={handleResend}
          className="font-bold text-[#9A3412] hover:underline cursor-pointer"
        >
          {t.otpResendBtn}
        </button>
        {notice && <span className="text-[#1E5631] font-semibold">{notice}</span>}
      </div>

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
          {error}
        </p>
      )}
    </div>
  );
}

export function CustomerLoginModal({
  language,
  onClose,
  onLoggedIn,
}: {
  language: Language;
  onClose: () => void;
  onLoggedIn: (profile: CustomerProfile | null, orders: OrderRecord[]) => void;
}) {
  const t = STOREFRONT_COPY[language];
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await loginCustomerAction(username, password);
      if (!res.success) {
        setError(res.error || 'Login failed');
        return;
      }
      onLoggedIn(res.profile ?? null, res.orders ?? []);
      onClose();
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4"
    >
      <div className="bg-[#FFFDF9] w-full max-w-sm rounded-3xl p-5 space-y-4 border border-amber-200 shadow-xl">
        <div className="flex items-center justify-between border-b border-amber-200/70 pb-3">
          <div>
            <h2 className="font-black text-base text-[#2D180A]">
              {t.loginModalTitle}
            </h2>
            <p className="text-xs text-[#78533A]">{t.loginModalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={t.usernamePlaceholder}
            className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.passwordPlaceholder}
            className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2.5 text-sm"
          />

          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full bg-[#C84B11] hover:bg-[#A93D0B] disabled:opacity-60 text-white font-black py-3 rounded-2xl text-sm cursor-pointer"
          >
            {isPending ? t.loggingIn : t.loginSubmit}
          </button>
        </form>
      </div>
    </div>
  );
}
