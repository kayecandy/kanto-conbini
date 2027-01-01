'use client';

import React from 'react';
import { Flame, Minus, Plus } from 'lucide-react';
import { Language, StorefrontCopy } from '@/lib/i18n';
import { Product } from '@/lib/types';

interface SariSariCardProps {
  product: Product;
  qty: number;
  language: Language;
  t: StorefrontCopy;
  onOpenModal: (product: Product) => void;
  onOrderClick: (product: Product) => void;
  onVoteNotify: () => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
}

export default function SariSariCard({
  product,
  qty,
  language,
  t,
  onOpenModal,
  onOrderClick,
  onVoteNotify,
  onUpdateQuantity,
}: SariSariCardProps) {
  const disabled = !product.in_stock || product.is_coming_soon;
  const isCutout = Boolean(
    product.image_url && /\.(png|webp)(\?|$)/i.test(product.image_url)
  );

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpenModal(product)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenModal(product);
        }
      }}
      className={`group relative bg-white border rounded-[20px] sm:rounded-[26px] overflow-visible flex flex-col transition duration-200 cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C84B11] ${
        disabled
          ? 'border-[#EFE8DC] opacity-85 bg-[#FFFDF9]'
          : 'border-[#EFE8DC] hover:border-amber-300/90 shadow-[0_8px_22px_rgba(45,24,10,0.08)] sm:shadow-[0_10px_28px_rgba(45,24,10,0.08)] hover:shadow-[0_16px_36px_rgba(45,24,10,0.13)]'
      }`}
    >
      {/* Top Image Stage: compact lessened container height + floating fixed-height img */}
      {product.image_url ? (
        <div className="relative -mt-6 sm:-mt-8 px-2.5 sm:px-3 pt-1 h-24 sm:h-28 w-full flex items-center justify-center shrink-0 overflow-visible">
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className={
              isCutout
                ? 'h-24 sm:h-28 w-auto max-w-full object-contain product-card-img drop-shadow-[0_10px_10px_rgba(45,24,10,0.2)] sm:drop-shadow-[0_14px_14px_rgba(45,24,10,0.2)]'
                : 'h-24 sm:h-28 w-auto max-w-full object-contain rounded-[14px] sm:rounded-[18px] product-card-img shadow-[0_10px_18px_rgba(45,24,10,0.16)]'
            }
          />
          {!product.in_stock && !product.is_coming_soon && (
            <span className="absolute top-8 sm:top-10 right-2 sm:right-3 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wide px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md bg-stone-900/80 text-white">
              {t.soldOutToday}
            </span>
          )}
        </div>
      ) : (
        <div className="relative h-20 sm:h-24 w-full rounded-t-[19px] sm:rounded-t-[25px] bg-white flex items-center justify-center text-4xl sm:text-5xl select-none shrink-0">
          <span className="group-hover:scale-105 transition-transform duration-200 ease-out drop-shadow-[0_10px_10px_rgba(45,24,10,0.12)]">
            {product.emoji}
          </span>
        </div>
      )}

      {/* Card Body (Title -> Badge -> Description -> Price + CTA) */}
      <div className="px-3 pb-3 pt-2 sm:px-5 sm:pb-5 sm:pt-3 flex-1 flex flex-col justify-between gap-2.5 sm:gap-4">
        <div className="space-y-1.5 sm:space-y-2.5">
          <h3 className="mt-2.5 sm:mt-3.5 font-black text-[#2D180A] text-[14px] sm:text-lg leading-snug tracking-tight line-clamp-2 sm:line-clamp-none">
            {product.name}
          </h3>

          {product.badge && (
            <div>
              <span
                className={`inline-flex items-center gap-1 text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wide px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg ${
                  product.is_coming_soon
                    ? 'bg-amber-100/90 text-amber-900'
                    : 'bg-[#FDEBD7] text-[#B84316]'
                }`}
              >
                {!product.is_coming_soon && (
                  <Flame className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-[#D85422] text-[#D85422]" />
                )}
                {product.badge}
              </span>
            </div>
          )}

          <p className="text-[11px] sm:text-[13px] text-[#5C493C] line-clamp-2 sm:line-clamp-3 leading-snug sm:leading-relaxed">
            {language === 'tl' && product.description_tl
              ? product.description_tl
              : product.description}
          </p>
        </div>

        {/* Price + Action Button */}
        <div className="pt-1 sm:pt-2 flex items-center justify-between gap-1.5 sm:gap-2">
          <span className="font-black text-base sm:text-xl text-[#2D180A] shrink-0">
            ₱{product.price}
          </span>

          {product.is_coming_soon ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onVoteNotify();
              }}
              className="text-[10px] sm:text-xs font-bold text-[#9A3412] bg-amber-50 border border-amber-300 px-2 py-1.5 sm:px-3.5 sm:py-2.5 rounded-lg sm:rounded-xl hover:bg-amber-100 cursor-pointer whitespace-nowrap"
            >
              {t.voteNotify}
            </button>
          ) : !product.in_stock ? (
            <span className="text-[10px] sm:text-xs text-stone-400 font-semibold text-right">
              {t.backTomorrow}
            </span>
          ) : qty === 0 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOrderClick(product);
              }}
              className="inline-flex items-center gap-1 sm:gap-1.5 bg-gradient-to-b from-[#E75E26] to-[#CF4614] hover:from-[#D85422] hover:to-[#B83B0F] text-white text-[11px] sm:text-xs font-extrabold px-2.5 py-1.5 sm:px-4 sm:py-2.5 rounded-lg sm:rounded-xl shadow-[0_4px_12px_rgba(207,70,20,0.32)] cursor-pointer transition whitespace-nowrap"
            >
              <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />{' '}
              {t.orderBtn}
            </button>
          ) : (
            <div
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#3B1F0E] text-amber-50 rounded-lg sm:rounded-xl px-2 py-1 sm:px-3 sm:py-1.5"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateQuantity(product.id, -1);
                }}
                className="p-0.5 hover:text-amber-300 cursor-pointer"
              >
                <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
              <span className="text-[11px] sm:text-xs font-black min-w-3.5 sm:min-w-4 text-center">
                {qty}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateQuantity(product.id, 1);
                }}
                className="p-0.5 hover:text-amber-300 cursor-pointer"
              >
                <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
