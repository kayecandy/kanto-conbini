-- ============================================================================
-- PRODUCT REVIEWS (Neighbor Star Ratings & Comments)
-- ============================================================================

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reviewer_name text not null,
  tower text check (tower in ('Tower 1', 'Tower 2', 'Tower 3')),
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);

create index if not exists idx_product_reviews_product_created
  on public.product_reviews (product_id, created_at desc);

create index if not exists idx_product_reviews_user_id
  on public.product_reviews (user_id);

alter table public.product_reviews enable row level security;

create policy "Anyone can view product reviews"
  on public.product_reviews for select
  using (true);

create policy "Authenticated users can insert own review"
  on public.product_reviews for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own review"
  on public.product_reviews for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users or admin can delete review"
  on public.product_reviews for delete to authenticated
  using (
    (select auth.uid()) = user_id
    or (select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false))
  );

-- Explicit least-privilege grants (auto-grants disabled on project)
grant select on table public.product_reviews to anon, authenticated;
grant insert, update, delete on table public.product_reviews to authenticated;
grant select, insert, update, delete on table public.product_reviews to service_role;
