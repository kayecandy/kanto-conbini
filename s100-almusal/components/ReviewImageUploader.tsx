'use client';

import React, { useId, useState } from 'react';
import { Camera, Loader2, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Language, STOREFRONT_COPY } from '@/lib/i18n';

export const MAX_REVIEW_IMAGES = 3;
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface ReviewImageUploaderProps {
  productId: string;
  imageUrls: string[];
  onChange: (nextUrls: string[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
  language: Language;
  compact?: boolean;
}

export default function ReviewImageUploader({
  productId,
  imageUrls,
  onChange,
  onUploadingChange,
  language,
  compact = false,
}: ReviewImageUploaderProps) {
  const inputId = useId();
  const t = STOREFRONT_COPY[language];
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const remaining = Math.max(0, MAX_REVIEW_IMAGES - imageUrls.length);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const selected = Array.from(fileList);
    // Reset input value so selecting the same file again still triggers onChange
    e.target.value = '';

    setUploadError(null);

    if (remaining <= 0) {
      setUploadError(t.reviewPhotoLimitError);
      return;
    }

    const toUpload = selected.slice(0, remaining);
    if (selected.length > remaining) {
      setUploadError(t.reviewPhotoLimitError);
    }

    for (const file of toUpload) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setUploadError(t.reviewPhotoTypeError);
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setUploadError(t.reviewPhotoSizeError);
        return;
      }
    }

    setUploading(true);
    onUploadingChange?.(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setUploadError(t.loginToReviewHint);
        return;
      }

      const uploadedUrls: string[] = [];
      for (const file of toUpload) {
        const ext =
          file.type === 'image/png'
            ? 'png'
            : file.type === 'image/webp'
            ? 'webp'
            : 'jpg';
        const safeProd = productId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36) || 'item';
        const rand = Math.random().toString(36).slice(2, 8);
        const path = `${user.id}/${safeProd}-${Date.now()}-${rand}.${ext}`;

        const { error } = await supabase.storage
          .from('review-images')
          .upload(path, file, {
            upsert: false,
            contentType: file.type,
          });

        if (error) {
          throw new Error(error.message);
        }

        const { data } = supabase.storage
          .from('review-images')
          .getPublicUrl(path);
        if (data?.publicUrl) {
          uploadedUrls.push(data.publicUrl);
        }
      }

      if (uploadedUrls.length > 0) {
        onChange([...imageUrls, ...uploadedUrls].slice(0, MAX_REVIEW_IMAGES));
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not upload image.'
      );
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  }

  function handleRemove(index: number) {
    setUploadError(null);
    onChange(imageUrls.filter((_, idx) => idx !== index));
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[#78533A]">
          {t.reviewPhotosLabel}
        </span>
        <span className="text-[11px] font-extrabold text-[#9A6B49]">
          {imageUrls.length}/{MAX_REVIEW_IMAGES}
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {imageUrls.map((url, idx) => (
          <div
            key={`${url}-${idx}`}
            className={`relative rounded-xl overflow-hidden border border-amber-200 bg-amber-50 shrink-0 ${
              compact ? 'w-16 h-16' : 'w-[72px] h-[72px]'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={`Review upload ${idx + 1}`}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              aria-label={`Remove photo ${idx + 1}`}
              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer transition"
            >
              <X className="w-3 h-3 stroke-[2.5]" />
            </button>
          </div>
        ))}

        {remaining > 0 && (
          <label
            htmlFor={inputId}
            className={`rounded-xl border-2 border-dashed border-amber-300 hover:border-[#D9531E] bg-amber-50/60 hover:bg-amber-50 text-[#78533A] hover:text-[#C84B11] flex flex-col items-center justify-center gap-1 transition cursor-pointer shrink-0 ${
              compact ? 'w-16 h-16' : 'w-[72px] h-[72px]'
            } ${uploading ? 'opacity-60 pointer-events-none' : ''}`}
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#D9531E]" />
            ) : (
              <Camera className="w-4 h-4" />
            )}
            <span className="text-[10px] font-extrabold leading-none text-center px-1">
              {uploading ? '...' : t.addPhotosBtn}
            </span>
            <input
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={uploading}
              onChange={handleFileSelect}
              className="sr-only"
            />
          </label>
        )}
      </div>

      <p className="text-[10px] text-[#9A806C]">{t.reviewPhotosHint}</p>

      {uploadError && (
        <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
          {uploadError}
        </p>
      )}
    </div>
  );
}

export function ReviewPhotoStrip({
  imageUrls,
  onSelectPhoto,
  size = 'sm',
}: {
  imageUrls?: string[];
  onSelectPhoto?: (url: string) => void;
  size?: 'xs' | 'sm';
}) {
  if (!imageUrls || imageUrls.length === 0) return null;

  const tileSize = size === 'xs' ? 'w-11 h-11 rounded-lg' : 'w-16 h-16 rounded-xl';

  return (
    <div className="flex items-center gap-1.5 flex-wrap pt-1">
      {imageUrls.slice(0, MAX_REVIEW_IMAGES).map((url, idx) => (
        <button
          key={`${url}-${idx}`}
          type="button"
          onClick={(e) => {
            if (onSelectPhoto) {
              e.stopPropagation();
              onSelectPhoto(url);
            }
          }}
          className={`${tileSize} overflow-hidden border border-amber-200/90 bg-amber-50 shrink-0 ${
            onSelectPhoto ? 'cursor-pointer hover:opacity-90 transition' : 'cursor-default'
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={`Review photo ${idx + 1}`}
            className="w-full h-full object-cover"
          />
        </button>
      ))}
    </div>
  );
}
