-- ============================================================================
-- ADD SEPARATE MODAL PHOTO URL TO PRODUCTS
-- ============================================================================

alter table public.products
  add column if not exists modal_image_url text;
