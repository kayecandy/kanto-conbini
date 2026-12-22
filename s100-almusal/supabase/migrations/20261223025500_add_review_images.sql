-- Add up to 3 customer review photos per product review + dedicated review-images storage bucket.

alter table public.product_reviews
  add column if not exists image_urls text[] not null default '{}';

alter table public.product_reviews
  drop constraint if exists product_reviews_image_urls_max_3;

alter table public.product_reviews
  add constraint product_reviews_image_urls_max_3
  check (coalesce(cardinality(image_urls), 0) <= 3);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'review-images',
  'review-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can view review images" on storage.objects;
create policy "Anyone can view review images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'review-images');

drop policy if exists "Authenticated users can upload own review images" on storage.objects;
create policy "Authenticated users can upload own review images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'review-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can update own review images" on storage.objects;
create policy "Users can update own review images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'review-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'review-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users or admin can delete review images" on storage.objects;
create policy "Users or admin can delete review images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'review-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false))
    )
  );
