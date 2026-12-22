-- ============================================================================
-- SINAG S100: ALMUSAL & SARI-SARI (Sunshine 100, Pioneer St.)
-- Squashed Baseline Schema: Tables, RLS, Grants, Triggers, Realtime, Storage & Seed
-- ============================================================================

create extension if not exists "pgcrypto";

-- 0. Promote owner account to admin via app_metadata (never user_metadata)
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where lower(email) = 'candicecanoso@gmail.com';

-- 1. PRODUCTS TABLE (Silog, Barako & Taho, Sari-Sari Pantry)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  description_tl text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  category text not null check (category in ('silog', 'inumin', 'sari_sari')),
  emoji text not null default '🍳',
  image_url text,
  image_crop jsonb,
  badge text,
  in_stock boolean not null default true,
  is_coming_soon boolean not null default false,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

-- 2. ORDERS TABLE (Sunshine 100 Towers 1, 2, 3 Free Delivery)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  order_code text not null unique,
  customer_name text not null,
  tower text not null check (tower in ('Tower 1', 'Tower 2', 'Tower 3')),
  unit_number text not null,
  contact_number text not null,
  dropoff_preference text not null default 'unit_door'
    check (dropoff_preference in ('unit_door', 'lobby', 'hand_to_me', 'leave_at_door')),
  payment_method text not null check (payment_method in ('cod', 'gcash', 'bank_transfer')),
  cod_change_for numeric(10, 2),
  payment_reference text,
  notes text,
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  status text not null default 'pending'
    check (status in ('to_pay', 'pending', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_user_id on public.orders (user_id);

-- 3. ORDER ITEMS TABLE (with per-item options JSONB for Silog egg/rice/add-ons)
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  options jsonb
);

create index if not exists idx_order_items_order_id on public.order_items (order_id);
create index if not exists idx_order_items_product_id on public.order_items (product_id);

-- 4. NEIGHBOR SARI-SARI WISHLIST TABLE
create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  item_name text not null,
  requested_by_tower text default 'Tower 1',
  votes integer not null default 1 check (votes >= 0),
  created_at timestamptz not null default now()
);

create or replace function public.increment_wishlist_vote(row_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.wishlist_items
  set votes = votes + 1
  where id = row_id;
$$;

grant execute on function public.increment_wishlist_vote(uuid) to anon, authenticated;

-- 5. CUSTOMER PROFILES TABLE
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  full_name text not null default '',
  tower text not null default 'Tower 1' check (tower in ('Tower 1', 'Tower 2', 'Tower 3')),
  unit_number text not null default '',
  contact_number text not null default '',
  phone_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_profiles_username_lower
  on public.profiles (lower(username));

create or replace function public.guard_profile_phone_verified()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), '') in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.phone_verified := false;
    elsif tg_op = 'UPDATE' then
      new.phone_verified := old.phone_verified;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_phone_verified on public.profiles;
create trigger trg_guard_profile_phone_verified
  before insert or update on public.profiles
  for each row
  execute function public.guard_profile_phone_verified();

-- 6. PRIVATE SIGNUP OTPS TABLE (service_role only — never accessible to clients)
create table if not exists public.signup_otps (
  user_id uuid primary key references auth.users(id) on delete cascade,
  otp_code text not null,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  attempts integer not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) & LEAST-PRIVILEGE GRANTS
-- ============================================================================

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.profiles enable row level security;
alter table public.signup_otps enable row level security;

-- Products policies
create policy "Anyone can view products"
  on public.products for select using (true);

create policy "Admin can insert products"
  on public.products for insert to authenticated
  with check ((select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)));

create policy "Admin can update products"
  on public.products for update to authenticated
  using ((select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)))
  with check ((select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)));

-- Orders policies
create policy "Authenticated users can place own order"
  on public.orders for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can view own orders or admin views all"
  on public.orders for select to authenticated
  using (
    (select auth.uid()) = user_id
    or (select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false))
  );

create policy "Admin can update orders"
  on public.orders for update to authenticated
  using ((select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)))
  with check ((select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)));

-- Order items policies
create policy "Authenticated users can insert items for own order"
  on public.order_items for insert to authenticated
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid())
    )
  );

create policy "Users can view own order items or admin views all"
  on public.order_items for select to authenticated
  using (
    (select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false))
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid())
    )
  );

-- Wishlist policies
create policy "Anyone can view wishlist items"
  on public.wishlist_items for select using (true);

create policy "Anyone can suggest wishlist items"
  on public.wishlist_items for insert with check (true);

-- Profiles policies
create policy "Users can view own profile or admin views all"
  on public.profiles for select to authenticated
  using (
    (select auth.uid()) = user_id
    or (select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false))
  );

create policy "Users can insert own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Data API explicit table grants
grant select on table public.products to anon, authenticated;
grant insert, update on table public.products to authenticated;

grant insert on table public.orders to anon, authenticated;
grant select, update on table public.orders to authenticated;

grant insert on table public.order_items to anon, authenticated;
grant select on table public.order_items to authenticated;

grant select, insert on table public.wishlist_items to anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;

revoke all on table public.signup_otps from anon, authenticated, public;

grant select, insert, update, delete on table public.products to service_role;
grant select, insert, update, delete on table public.orders to service_role;
grant select, insert, update, delete on table public.order_items to service_role;
grant select, insert, update, delete on table public.wishlist_items to service_role;
grant select, insert, update, delete on table public.profiles to service_role;
grant select, insert, update, delete on table public.signup_otps to service_role;

-- Realtime on orders
alter publication supabase_realtime add table public.orders;

-- ============================================================================
-- STORAGE: PUBLIC 'product-images' BUCKET (5MB, JPEG/PNG/WebP)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Anyone can view product images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

create policy "Admin can upload product images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and (select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false))
  );

create policy "Admin can update product images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and (select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false))
  )
  with check (
    bucket_id = 'product-images'
    and (select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false))
  );

create policy "Admin can delete product images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and (select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false))
  );

-- ============================================================================
-- SEED MENU (Silog, Barako & Taho, Sari-Sari Pantry) + WISHLIST
-- ============================================================================

insert into public.products (
  name, description, description_tl, price, category, emoji, badge, in_stock, is_coming_soon, sort_order
)
values
  -- SILOG MEALS
  ('Beef Tapsilog', 'Sweet-garlicky marinated sirloin tapa, toasted garlic sinangag, crispy malasado egg & house papaya atchara.', 'Manamis-namis at mabawang na marinated sirloin tapa, sinangag, crispy malasado na itlog, at house papaya atchara.', 155, 'silog', '🥩', 'Pinoy Classic', true, false, 10),
  ('Vigan Longsilog', 'Two garlicky skinless Ilocos-style longganisa, sinangag, sunny-side itlog & spiced sukang Iloko.', 'Dalawang mabawang na skinless Ilocos-style longganisa, sinangag, sunny-side na itlog, at spiced sukang Iloko.', 139, 'silog', '🍳', 'Bestseller', true, false, 20),
  ('Crispy Boneless Bangsilog', 'Golden Dagupan-style marinated bangus belly, sinangag, fried egg & salted egg-kamatis ensalada.', 'Malutong na Dagupan-style marinated bangus belly, sinangag, pritong itlog, at ensaladang itlog na pula at kamatis.', 165, 'silog', '🐟', 'Paborito', true, false, 30),
  ('Pampanga Pork Tocilog', 'Caramelized sweet-cured pork tocino with garlic fried rice, malasado egg & pickled papaya.', 'Caramelized na sweet-cured pork tocino na may sinangag, malasado na itlog, at atsara.', 135, 'silog', '🥓', null, true, false, 40),
  ('Toasted Corned Beef Silog', 'Crispy-edged shredded corned beef sautéed with red onions, sinangag & sunny-side egg.', 'Malutong at ginisang corned beef na may pulang sibuyas, sinangag, at sunny-side na itlog.', 139, 'silog', '🥘', null, true, false, 50),
  ('Crispy Baconsilog', 'Smoky honey-cured crispy pork bacon strips served with toasted garlic sinangag & sunny-side egg.', 'Malutong na smoky honey-cured bacon strips na may kasamang sinangag at sunny-side na itlog.', 145, 'silog', '🥓', 'Bagong Luto', true, false, 55),
  ('Jumbo Hotsilog', 'Two pan-seared juicy red jumbo hotdogs with toasted garlic sinangag, fried egg & banana ketchup on the side.', 'Dalawang juicy jumbo red hotdog na may sinangag, pritong itlog, at banana ketchup sa tabi.', 115, 'silog', '🌭', 'Sulit', true, false, 58),

  -- KAPENG BARAKO & INUMIN
  ('Kapeng Barako (Mainit or Iced 16oz)', 'Bold Batangas Liberica coffee brewed strong and lightly sweetened with muscovado sugar.', 'Matapang na Batangas Liberica coffee na bahagyang pinatamis ng muscovado sugar (mainit o iced).', 85, 'inumin', '☕', 'Matapang!', true, false, 110),
  ('Tsokolate de Batirol', 'Traditional whisked pure cacao tablea drink — rich, velvety, served steaming hot or over ice.', 'Tradisyonal na hinalong purong tablea tsokolate — malapot, rich, mainit o iced.', 105, 'inumin', '🧉', null, true, false, 120),
  ('Taho sa Umaga Cup (16oz)', 'Warm silken soy pudding layered with dark caramelized arnibal syrup and chewy sago pearls.', 'Mainit at malambot na taho na may arnibal at makunat na sago.', 55, 'inumin', '🥤', 'Until 10 AM', true, false, 130),
  ('Calamansi Honey Salabat', 'Fresh-squeezed calamansi juice steeped with warm ginger salabat and wildflower honey (hot or iced).', 'Bagong pigang kalamansi na hinalo sa mainit na salabat at honey (mainit o iced).', 75, 'inumin', '🍋', null, true, false, 140),

  -- SARI-SARI TINDAHAN
  ('Lucky Me! Pancit Canton (Chilimansi 2-Pack)', 'Pantry staple twin-pack for merienda or midnight condo cravings.', 'Paboritong twin-pack pancit canton para sa meryenda o midnight craving sa condo.', 34, 'sari_sari', '🍜', 'Tindahan Soon', true, true, 200),
  ('Itlog na Pula & Fresh Eggs (Half-Dozen)', '4 fresh white eggs + 2 salted red eggs delivered unbroken straight to your unit door.', '4 sariwang puting itlog + 2 itlog na pula, ligtas na ihahatid hanggang pinto ng unit.', 78, 'sari_sari', '🥚', 'Tindahan Soon', true, true, 210),
  ('5L Distilled Tubig Jug', 'Sealed 5-liter drinking water bottle — no heavy carrying from the ground floor.', 'Selyadong 5-liter drinking water — hindi na kailangang magbuhat mula ground floor.', 85, 'sari_sari', '💧', 'Tindahan Soon', true, true, 220),
  ('Kopiko Blanca / Milo Tingi Bundle (6 Sachets)', 'Assorted morning coffee & choco malt sachets for your condo pantry.', 'Assorted na kape at choco malt sachets para sa pantry ng unit mo.', 65, 'sari_sari', '☕', 'Tindahan Soon', true, true, 230),
  ('Yelo / Purified Tube Ice (1.5kg Bag)', 'Clean party tube ice delivered cold before it melts.', 'Malinis na tube ice na ihahatid nang malamig bago pa matunaw.', 45, 'sari_sari', '🧊', 'Tindahan Soon', true, true, 240),
  ('Emergency Condo Tingi Kit', 'Safeguard soap, Colgate sachet, shampoo & bathroom tissue roll bundle.', 'Safeguard sabon, Colgate sachet, shampoo, at tissue roll bundle.', 75, 'sari_sari', '🪥', 'Tindahan Soon', true, true, 250);

insert into public.wishlist_items (item_name, requested_by_tower, votes)
values
  ('1.5L Malamig na Coke / Coke Zero & Royal', 'Tower 2', 16),
  ('Purefoods Tender Juicy Hotdog (500g pack)', 'Tower 1', 13),
  ('Silver Swan Toyo, Datu Puti Suka & Mantika tingi pouches', 'Tower 3', 10),
  ('SkyFlakes, Fudgee Barr & Lucky Me! Beef Mami', 'Tower 2', 8);
