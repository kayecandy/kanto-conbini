'use client';

import React, { useMemo, useState, useTransition } from 'react';
import { Check, Star, X } from 'lucide-react';
import {
  OrderRecord,
  ProductRatingSummary,
} from '@/lib/types';
import { Language, STOREFRONT_COPY } from '@/lib/i18n';
import { submitProductReviewAction } from '@/app/actions/store';
import ReviewImageUploader from '@/components/ReviewImageUploader';
import { useLockBodyScroll } from '@/lib/useLockBodyScroll';

export interface ReviewableProductMeta {
  id: string;
  name: string;
  image_url?: string | null;
  modal_image_url?: string | null;
  emoji: string;
  price: number;
}

export interface ExistingProductReview {
  rating: number;
  comment: string;
  imageUrls?: string[];
}

export interface SavedReviewResult {
  productId: string;
  product: ReviewableProductMeta;
  rating: number;
  comment: string;
  imageUrls: string[];
  summary?: ProductRatingSummary;
}

interface OrderReviewModalProps {
  order: OrderRecord;
  products: ReviewableProductMeta[];
  existingReviewsByProductId?: Record<string, ExistingProductReview>;
  justCompleted?: boolean;
  language: Language;
  onClose: () => void;
  onReviewsSaved?: (saved: SavedReviewResult[]) => void;
}

interface DraftReview {
  rating: number;
  comment: string;
  imageUrls: string[];
  dirty: boolean;
}

export function resolveOrderReviewableProducts(
  order: OrderRecord,
  products: ReviewableProductMeta[]
): ReviewableProductMeta[] {
  const byId = new Map<string, ReviewableProductMeta>();
  const byName = new Map<string, ReviewableProductMeta>();

  for (const p of products) {
    byId.set(p.id, p);
    byName.set(p.name.trim().toLowerCase(), p);
  }

  const seenIds = new Set<string>();
  const resolved: ReviewableProductMeta[] = [];

  for (const item of order.order_items || []) {
    const matched =
      (item.product_id ? byId.get(item.product_id) : undefined) ||
      byName.get(item.product_name.trim().toLowerCase());

    if (matched && !seenIds.has(matched.id)) {
      seenIds.add(matched.id);
      resolved.push(matched);
    } else if (item.product_id && !seenIds.has(item.product_id)) {
      seenIds.add(item.product_id);
      resolved.push({
        id: item.product_id,
        name: item.product_name,
        image_url: null,
        modal_image_url: null,
        emoji: '🍳',
        price: Number(item.unit_price) || 0,
      });
    }
  }

  return resolved;
}

export default function OrderReviewModal({
  order,
  products,
  existingReviewsByProductId = {},
  justCompleted = false,
  language,
  onClose,
  onReviewsSaved,
}: OrderReviewModalProps) {
  useLockBodyScroll(true);
  const t = STOREFRONT_COPY[language];

  const items = useMemo(
    () => resolveOrderReviewableProducts(order, products),
    [order, products]
  );

  const [drafts, setDrafts] = useState<Record<string, DraftReview>>(() => {
    const init: Record<string, DraftReview> = {};
    const singleItem = items.length === 1;
    for (const prod of items) {
      const existing = existingReviewsByProductId[prod.id];
      if (existing) {
        init[prod.id] = {
          rating: existing.rating,
          comment: existing.comment || '',
          imageUrls: existing.imageUrls ? [...existing.imageUrls] : [],
          dirty: singleItem,
        };
      } else {
        init[prod.id] = {
          rating: singleItem ? 5 : 0,
          comment: '',
          imageUrls: [],
          dirty: singleItem,
        };
      }
    }
    return init;
  });

  const [uploadingMap, setUploadingMap] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isAnyUploading = Object.values(uploadingMap).some(Boolean);

  const itemsToSubmit = useMemo(() => {
    return items.filter((prod) => {
      const d = drafts[prod.id];
      if (!d || d.rating < 1 || d.rating > 5) return false;
      const existing = existingReviewsByProductId[prod.id];
      if (!existing) return true;
      const existingImgs = existing.imageUrls || [];
      const imagesChanged =
        d.imageUrls.length !== existingImgs.length ||
        d.imageUrls.some((url, idx) => url !== existingImgs[idx]);
      return (
        d.dirty ||
        d.rating !== existing.rating ||
        d.comment.trim() !== (existing.comment || '').trim() ||
        imagesChanged
      );
    });
  }, [items, drafts, existingReviewsByProductId]);

  function updateDraft(
    productId: string,
    patch: Partial<Omit<DraftReview, 'dirty'>>
  ) {
    setDrafts((prev) => {
      const current = prev[productId] || {
        rating: 0,
        comment: '',
        imageUrls: [],
        dirty: false,
      };
      return {
        ...prev,
        [productId]: {
          ...current,
          ...patch,
          dirty: true,
        },
      };
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (itemsToSubmit.length === 0 || isAnyUploading) return;
    setError(null);

    startTransition(async () => {
      const saved: SavedReviewResult[] = [];
      for (const prod of itemsToSubmit) {
        const d = drafts[prod.id];
        const res = await submitProductReviewAction({
          productId: prod.id,
          rating: d.rating,
          comment: d.comment,
          imageUrls: d.imageUrls,
        });
        if (!res.success) {
          setError(res.error || 'Could not save review.');
          return;
        }
        saved.push({
          productId: prod.id,
          product: prod,
          rating: d.rating,
          comment: d.comment.trim(),
          imageUrls: d.imageUrls,
          summary: res.summary,
        });
      }

      onReviewsSaved?.(saved);
      onClose();
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 bg-black/55 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFDF9] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col border border-amber-200 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3.5 border-b border-amber-200/70 flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1 min-w-0">
            {justCompleted && (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-[#E9F5EC] text-[#1E5631] border border-[#B7DFC2] px-2.5 py-0.5 rounded-full">
                <Check className="w-3 h-3 stroke-[3]" />
                {t.orderCompletedReviewBanner}
              </span>
            )}
            <h2 className="font-black text-lg text-[#2D180A] leading-tight">
              {t.rateOrderModalTitle}
            </h2>
            <p className="text-xs text-[#78533A]">
              #{order.order_code} • {t.rateOrderModalSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-full bg-amber-100 text-[#5C3A21] hover:bg-amber-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {items.length === 0 ? (
              <p className="text-sm text-[#78533A] text-center py-6">
                {t.noReviewableItemsMsg}
              </p>
            ) : (
              items.map((prod) => {
                const draft = drafts[prod.id] || {
                  rating: 0,
                  comment: '',
                  imageUrls: [],
                  dirty: false,
                };
                const existing = existingReviewsByProductId[prod.id];
                const photoUrl = prod.modal_image_url || prod.image_url || null;

                return (
                  <div
                    key={prod.id}
                    className="bg-white border border-[#EFE8DC] rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-2xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#FFF1D6] to-[#FBD8A2] overflow-hidden flex items-center justify-center shrink-0">
                        {photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={photoUrl}
                            alt={prod.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-2xl select-none">
                            {prod.emoji}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-black text-sm text-[#2D180A] leading-snug truncate">
                            {prod.name}
                          </p>
                          {existing && (
                            <span className="text-[10px] font-extrabold bg-amber-100 text-[#9A3412] px-2 py-0.5 rounded-full">
                              {t.reviewedBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#78533A]">
                          {draft.rating > 0
                            ? `${draft.rating} / 5`
                            : t.tapStarToRate}
                        </p>
                      </div>
                    </div>

                    {/* Star Rating Row */}
                    <div className="flex items-center justify-center gap-1.5 py-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => updateDraft(prod.id, { rating: star })}
                          aria-label={`Rate ${prod.name} ${star} stars`}
                          className="p-1 cursor-pointer transition hover:scale-110"
                        >
                          <Star
                            className={`w-7 h-7 ${
                              star <= draft.rating
                                ? 'fill-[#E86A17] text-[#E86A17]'
                                : 'fill-amber-50 text-amber-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>

                    {/* Optional Comment & 1-3 Photos */}
                    {draft.rating > 0 && (
                      <div className="space-y-3">
                        <textarea
                          rows={2}
                          maxLength={1000}
                          value={draft.comment}
                          onChange={(e) =>
                            updateDraft(prod.id, { comment: e.target.value })
                          }
                          placeholder={t.reviewCommentPlaceholder}
                          className="w-full rounded-xl border border-amber-200 bg-[#FFFDF9] px-3 py-2 text-xs sm:text-sm text-[#2D180A] placeholder:text-[#A4836B] focus:outline-none focus:ring-2 focus:ring-[#D9531E]/35 focus:border-[#D9531E]"
                        />

                        <ReviewImageUploader
                          productId={prod.id}
                          imageUrls={draft.imageUrls}
                          onChange={(nextUrls) =>
                            updateDraft(prod.id, { imageUrls: nextUrls })
                          }
                          onUploadingChange={(isUp) =>
                            setUploadingMap((prev) => ({
                              ...prev,
                              [prod.id]: isUp,
                            }))
                          }
                          language={language}
                          compact
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                {error}
              </p>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="px-5 py-3.5 border-t border-amber-200/70 bg-[#FFFDF9] flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full text-xs font-extrabold text-[#78533A] hover:text-[#2D180A] hover:bg-amber-100/70 transition cursor-pointer"
            >
              {t.maybeLaterBtn}
            </button>

            <button
              type="submit"
              disabled={
                isPending || isAnyUploading || itemsToSubmit.length === 0
              }
              className="flex-1 bg-[#D9531E] hover:bg-[#BD4212] disabled:opacity-50 text-white font-black py-2.5 px-4 rounded-full text-sm cursor-pointer shadow-sm transition"
            >
              {isAnyUploading
                ? t.uploadingPhotosBtn
                : isPending
                ? t.submittingReviewBtn
                : t.submitReviewsBtn(Math.max(itemsToSubmit.length, 1))}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
