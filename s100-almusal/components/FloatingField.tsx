'use client';

import React, { useId } from 'react';

type BorderTone = 'amber' | 'sky' | 'indigo' | 'stone';

const TONE_STYLES: Record<BorderTone, { border: string; focusLabel: string }> = {
  amber: {
    border:
      'border-amber-200 focus:border-[#C84B11] focus:ring-2 focus:ring-[#C84B11]/20',
    focusLabel: 'peer-focus:text-[#C84B11]',
  },
  sky: {
    border:
      'border-sky-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20',
    focusLabel: 'peer-focus:text-sky-700',
  },
  indigo: {
    border:
      'border-indigo-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20',
    focusLabel: 'peer-focus:text-indigo-700',
  },
  stone: {
    border:
      'border-[#ECE7E1] focus:border-[#E09B5A] focus:ring-2 focus:ring-[#E09B5A]/20',
    focusLabel: 'peer-focus:text-[#C85A17]',
  },
};

export interface FloatingInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'placeholder'> {
  label: string;
  leadingIcon?: React.ReactNode;
  containerClassName?: string;
  borderTone?: BorderTone;
  compact?: boolean;
}

export function FloatingInput({
  label,
  leadingIcon,
  containerClassName = '',
  className = '',
  borderTone = 'amber',
  compact = false,
  id,
  ...rest
}: FloatingInputProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const tone = TONE_STYLES[borderTone];

  const padLeft = leadingIcon ? 'pl-9' : compact ? 'pl-3' : 'pl-3.5';
  const labelLeft = leadingIcon ? 'left-9' : compact ? 'left-3' : 'left-3.5';
  const padVertical = compact ? 'pt-5 pb-1.5 sm:pt-4 sm:pb-1' : 'pt-5 pb-1.5';
  const textSize = compact ? 'text-[16px] sm:text-xs' : 'text-[16px] sm:text-sm';

  return (
    <div className={`relative ${containerClassName}`}>
      {leadingIcon && (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9C7254] flex items-center justify-center">
          {leadingIcon}
        </span>
      )}
      <input
        {...rest}
        id={inputId}
        placeholder=" "
        className={`peer w-full bg-white border rounded-xl pr-3 ${padLeft} ${padVertical} ${textSize} text-[#2D180A] outline-none transition-colors ${tone.border} ${className}`}
      />
      <label
        htmlFor={inputId}
        className={`pointer-events-none absolute ${labelLeft} right-3 truncate origin-left transition-all duration-150 ease-out
          top-1.5 text-[10px] font-bold tracking-wide text-[#78533A]
          peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:font-normal peer-placeholder-shown:text-[#9C7254]
          ${compact ? 'peer-placeholder-shown:text-xs' : 'peer-placeholder-shown:text-sm'}
          peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-bold ${tone.focusLabel}`}
      >
        {label}
      </label>
    </div>
  );
}

export interface FloatingTextareaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'placeholder'> {
  label: string;
  containerClassName?: string;
  borderTone?: BorderTone;
}

export function FloatingTextarea({
  label,
  containerClassName = '',
  className = '',
  borderTone = 'amber',
  id,
  ...rest
}: FloatingTextareaProps) {
  const generatedId = useId();
  const textareaId = id || generatedId;
  const tone = TONE_STYLES[borderTone];

  return (
    <div className={`relative ${containerClassName}`}>
      <textarea
        {...rest}
        id={textareaId}
        placeholder=" "
        className={`peer w-full bg-white border rounded-xl px-3.5 pt-5 pb-2 text-[16px] sm:text-xs text-[#2D180A] outline-none transition-colors ${tone.border} ${className}`}
      />
      <label
        htmlFor={textareaId}
        className={`pointer-events-none absolute left-3.5 right-3 truncate origin-left transition-all duration-150 ease-out
          top-1.5 text-[10px] font-bold tracking-wide text-[#78533A]
          peer-placeholder-shown:top-3 peer-placeholder-shown:text-xs peer-placeholder-shown:font-normal peer-placeholder-shown:text-[#9C7254]
          peer-focus:top-1.5 peer-focus:text-[10px] peer-focus:font-bold ${tone.focusLabel}`}
      >
        {label}
      </label>
    </div>
  );
}
