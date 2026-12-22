'use client';

import React, { useState, useTransition } from 'react';
import { KeyRound, Smartphone, X } from 'lucide-react';
import { CustomerProfile, OrderRecord } from '@/lib/types';
import { Language, STOREFRONT_COPY } from '@/lib/i18n';
import {
  loginCustomerAction,
  requestMobileLoginOtpAction,
  resendCustomerOtpAction,
  verifyCustomerOtpAction,
  verifyMobileLoginOtpAction,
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

export function CustomerLoginForm({
  language,
  onLoggedIn,
}: {
  language: Language;
  onLoggedIn: (profile: CustomerProfile | null, orders: OrderRecord[]) => void;
}) {
  const t = STOREFRONT_COPY[language];
  const [mode, setMode] = useState<'mobile' | 'password'>('mobile');

  // Password login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Mobile OTP login state
  const [phone, setPhone] = useState('');
  const [otpStep, setOtpStep] = useState<'phone' | 'code'>('phone');
  const [otpCode, setOtpCode] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await loginCustomerAction(username, password);
      if (!res.success) {
        setError(res.error || 'Login failed');
        return;
      }
      onLoggedIn(res.profile ?? null, res.orders ?? []);
    });
  }

  function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await requestMobileLoginOtpAction(phone, false);
      if (!res.success) {
        setError(res.error || 'Could not send OTP');
        return;
      }
      setOtpCode('');
      setOtpStep('code');
    });
  }

  function handleResendLoginOtp() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await requestMobileLoginOtpAction(phone, true);
      if (!res.success) {
        setError(res.error || 'Could not resend OTP');
        return;
      }
      setNotice(t.otpResentNotice);
    });
  }

  function handleVerifyLoginOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await verifyMobileLoginOtpAction(phone, otpCode);
      if (!res.success) {
        setError(res.error || 'Invalid OTP');
        return;
      }
      onLoggedIn(res.profile ?? null, res.orders ?? []);
    });
  }

  return (
    <div className="space-y-3.5">
      {/* Login Method Tabs */}
      <div className="grid grid-cols-2 gap-1.5 bg-amber-50/90 border border-amber-200 rounded-2xl p-1">
        <button
          type="button"
          onClick={() => {
            setMode('mobile');
            setError(null);
            setNotice(null);
          }}
          className={`py-2 px-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            mode === 'mobile'
              ? 'bg-[#3B1F0E] text-amber-50 shadow-xs'
              : 'text-[#5C3A21] hover:text-[#2D180A]'
          }`}
        >
          {t.loginTabMobile}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('password');
            setError(null);
            setNotice(null);
          }}
          className={`py-2 px-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            mode === 'password'
              ? 'bg-[#3B1F0E] text-amber-50 shadow-xs'
              : 'text-[#5C3A21] hover:text-[#2D180A]'
          }`}
        >
          {t.loginTabPassword}
        </button>
      </div>

      {mode === 'mobile' ? (
        otpStep === 'phone' ? (
          <form onSubmit={handleRequestOtp} className="space-y-3">
            <p className="text-xs text-[#78533A] leading-relaxed">
              {t.mobileLoginHint}
            </p>
            <div className="relative">
              <Smartphone className="w-4 h-4 text-[#9C7254] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t.contactPlaceholder}
                className="w-full bg-white border border-amber-200 rounded-xl pl-9 pr-3 py-2.5 text-sm"
              />
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isPending || !phone.trim()}
              className="w-full bg-[#C84B11] hover:bg-[#A93D0B] disabled:opacity-60 text-white font-black py-3 rounded-2xl text-sm cursor-pointer"
            >
              {isPending ? t.sendingLoginOtp : t.sendLoginOtpBtn}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyLoginOtp} className="space-y-3">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#2D180A]">
                  📱 {phone}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOtpStep('phone');
                    setOtpCode('');
                    setError(null);
                    setNotice(null);
                  }}
                  className="text-[11px] font-bold text-[#C84B11] hover:underline cursor-pointer"
                >
                  {t.changeNumberBtn}
                </button>
              </div>
              <p className="text-[11px] text-[#78533A] leading-relaxed">
                {t.enterLoginOtpHint(phone)}
              </p>
            </div>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              autoFocus
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              placeholder={t.otpPlaceholder}
              className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2.5 text-base font-mono tracking-[0.3em] text-center"
            />

            <div className="flex items-center justify-between text-[11px]">
              <button
                type="button"
                disabled={isPending}
                onClick={handleResendLoginOtp}
                className="font-bold text-[#9A3412] hover:underline cursor-pointer"
              >
                {t.otpResendBtn}
              </button>
              {notice && (
                <span className="text-[#1E5631] font-semibold">{notice}</span>
              )}
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isPending || otpCode.length !== 6}
              className="w-full bg-[#C84B11] hover:bg-[#A93D0B] disabled:opacity-60 text-white font-black py-3 rounded-2xl text-sm cursor-pointer"
            >
              {isPending ? t.otpVerifying : t.verifyLoginOtpBtn}
            </button>
          </form>
        )
      ) : (
        <form onSubmit={handlePasswordSubmit} className="space-y-3">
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFDF9] w-full max-w-sm rounded-3xl p-5 space-y-4 border border-amber-200 shadow-xl"
      >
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

        <CustomerLoginForm
          language={language}
          onLoggedIn={(prof, orders) => {
            onLoggedIn(prof, orders);
            onClose();
          }}
        />
      </div>
    </div>
  );
}
