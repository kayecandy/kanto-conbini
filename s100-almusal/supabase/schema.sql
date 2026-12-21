-- ============================================================================
-- SINAG S100: ALMUSAL & SARI-SARI (Sunshine 100, Pioneer St.)
-- Filipino Breakfast & Condo Tindahan — Supabase Schema & Seed Data
-- Paste and run this entire script in your Supabase SQL Editor.
-- (Note: If upgrading from v1, uncomment the DROP statements directly below.)
-- ============================================================================

-- drop table if exists public.order_items cascade;
-- drop table if exists public.orders cascade;
-- drop table if exists public.products cascade;
-- drop table if exists public.wishlist_items cascade;

create extension if not exists "pgcrypto";

-- 1. PRODUCTS TABLE (Silog, Panaderya & Kakanin, Kapeng Barako, plus Sari-Sari Pantry)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  category text not null check (category in ('silog', 'panaderya', 'inumin', 'sari_sari')),
  emoji text not null default '🍳',
  badge text,
  in_stock boolean not null default true,
  is_coming_soon boolean not null default false,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

-- 2. ORDERS TABLE (Sunshine 100 Towers 1, 2, 3 Free Door-to-Door Delivery)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_name text not null,
  tower text not null check (tower in ('Tower 1', 'Tower 2', 'Tower 3')),
  unit_number text not null,
  contact_number text not null,
  dropoff_preference text not null default 'hand_to_me' check (dropoff_preference in ('hand_to_me', 'leave_at_door')),
  payment_method text not null check (payment_method in ('cod', 'gcash', 'bank_transfer')),
  cod_change_for numeric(10, 2),
  payment_reference text,
  notes text,
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  status text not null default 'pending' check (status in ('pending', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')),
  created_at timestamptz not null default now()
);

-- 3. ORDER ITEMS TABLE
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0)
);

-- 4. NEIGHBOR SARI-SARI WISHLIST TABLE
create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  item_name text not null,
  requested_by_tower text default 'Tower 1',
  votes integer not null default 1 check (votes >= 0),
  created_at timestamptz not null default now()
);

-- Atomic upvote RPC function for neighbor tindahan requests
create or replace function public.increment_wishlist_vote(row_id uuid)
returns void
language sql
security definer
as $$
  update public.wishlist_items
  set votes = votes + 1
  where id = row_id;
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Neighbors coming from Google Maps can browse, order almusal, and vote on
-- sari-sari items without creating an account. Owner manages /admin.
-- ============================================================================

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.wishlist_items enable row level security;

create policy "Anyone can view products"
  on public.products for select using (true);

create policy "Authenticated admin can insert products"
  on public.products for insert to authenticated with check (true);

create policy "Authenticated admin can update products"
  on public.products for update to authenticated using (true);

create policy "Anyone can place an order"
  on public.orders for insert with check (true);

create policy "Authenticated admin can view all orders"
  on public.orders for select to authenticated using (true);

create policy "Authenticated admin can update order status"
  on public.orders for update to authenticated using (true);

create policy "Anyone can insert order items"
  on public.order_items for insert with check (true);

create policy "Authenticated admin can view order items"
  on public.order_items for select to authenticated using (true);

create policy "Anyone can view wishlist items"
  on public.wishlist_items for select using (true);

create policy "Anyone can suggest wishlist items"
  on public.wishlist_items for insert with check (true);

grant execute on function public.increment_wishlist_vote(uuid) to anon, authenticated;

-- Enable Realtime on orders so /admin updates live when a neighbor orders
alter publication supabase_realtime add table public.orders;

-- ============================================================================
-- SEED FILIPINO BREAKFAST (ALMUSAL) + SARI-SARI PREVIEW MENU
-- ============================================================================
insert into public.products (name, description, price, category, emoji, badge, in_stock, is_coming_soon, sort_order)
values
  -- SILOG MEALS
  ('Beef Tapsilog', 'Sweet-garlicky marinated sirloin tapa, toasted garlic sinangag, crispy malasado egg & house papaya atchara.', 155, 'silog', '🥩', 'Pinoy Classic', true, false, 10),
  ('Vigan Longsilog', 'Two garlicky skinless Ilocos-style longganisa, sinangag, sunny-side itlog & spiced sukang Iloko.', 139, 'silog', '🍳', 'Bestseller', true, false, 20),
  ('Crispy Boneless Bangsilog', 'Golden Dagupan-style marinated bangus belly, sinangag, fried egg & salted egg-kamatis ensalada.', 165, 'silog', '🐟', 'Paborito', true, false, 30),
  ('Pampanga Pork Tocilog', 'Caramelized sweet-cured pork tocino with garlic fried rice, malasado egg & pickled papaya.', 135, 'silog', '🥓', null, true, false, 40),
  ('Toasted Corned Beef Silog', 'Crispy-edged shredded corned beef sautéed with red onions, sinangag & sunny-side egg.', 139, 'silog', '🥘', null, true, false, 50),

  -- PANADERYA & KAKANIN
  ('Mainit na Malunggay Pandesal (6 pcs)', 'Freshly warmed soft malunggay pandesal served with a tub of whipped salted butter.', 75, 'panaderya', '🥖', 'Bagong Luto', true, false, 60),
  ('Kesong Puti & Glazed Ham Pandesal', 'Toasted jumbo pandesal stuffed with creamy Laguna white cheese and honey-glazed ham.', 99, 'panaderya', '🥪', 'Morning Hit', true, false, 70),
  ('Tablea Champorado & Crispy Tuyo', 'Thick Davao cacao sticky rice porridge topped with flaked boneless crispy tuyo & evap swirl.', 115, 'panaderya', '🍫', 'Tag-Ulan Hit', true, false, 80),
  ('Arroz Caldo con Egg & Calamansi', 'Ginger-kasubha chicken lugaw crowned with boiled egg, toasted garlic bits, scallions & calamansi.', 110, 'panaderya', '🍲', null, true, false, 90),
  ('Suman sa Lihiya at Hinog na Mangga', 'Warm glutinous rice suman drizzled with toasted coconut latik caramel and sweet carabao mango.', 95, 'panaderya', '🥭', null, true, false, 100),

  -- KAPENG BARAKO & INUMIN
  ('Kapeng Barako (Mainit or Iced 16oz)', 'Bold Batangas Liberica coffee brewed strong and lightly sweetened with muscovado sugar.', 85, 'inumin', '☕', 'Matapang!', true, false, 110),
  ('Tsokolate de Batirol', 'Traditional whisked pure cacao tablea drink — rich, velvety, served steaming hot or over ice.', 105, 'inumin', '🧉', null, true, false, 120),
  ('Taho sa Umaga Cup (16oz)', 'Warm silken soy pudding layered with dark caramelized arnibal syrup and chewy sago pearls.', 55, 'inumin', '🥤', 'Until 10 AM', true, false, 130),
  ('Calamansi Honey Salabat', 'Fresh-squeezed calamansi juice steeped with warm ginger salabat and wildflower honey (hot or iced).', 75, 'inumin', '🍋', null, true, false, 140),

  -- SARI-SARI TINDAHAN (Coming Soon — flip is_coming_soon = false in /admin anytime!)
  ('Lucky Me! Pancit Canton (Chilimansi 2-Pack)', 'Pantry staple twin-pack for merienda or midnight condo cravings.', 34, 'sari_sari', '🍜', 'Tindahan Soon', true, true, 200),
  ('Itlog na Pula & Fresh Eggs (Half-Dozen)', '4 fresh white eggs + 2 salted red eggs delivered unbroken straight to your unit door.', 78, 'sari_sari', '🥚', 'Tindahan Soon', true, true, 210),
  ('5L Distilled Tubig Jug', 'Sealed 5-liter drinking water bottle — no heavy carrying from the ground floor.', 85, 'sari_sari', '💧', 'Tindahan Soon', true, true, 220),
  ('Kopiko Blanca / Milo Tingi Bundle (6 Sachets)', 'Assorted morning coffee & choco malt sachets for your condo pantry.', 65, 'sari_sari', '☕', 'Tindahan Soon', true, true, 230),
  ('Yelo / Purified Tube Ice (1.5kg Bag)', 'Clean party tube ice delivered cold before it melts.', 45, 'sari_sari', '🧊', 'Tindahan Soon', true, true, 240),
  ('Emergency Condo Tingi Kit', 'Safeguard soap, Colgate sachet, shampoo & bathroom tissue roll bundle.', 75, 'sari_sari', '🪥', 'Tindahan Soon', true, true, 250);

insert into public.wishlist_items (item_name, requested_by_tower, votes)
values
  ('1.5L Malamig na Coke / Coke Zero & Royal', 'Tower 2', 16),
  ('Purefoods Tender Juicy Hotdog (500g pack)', 'Tower 1', 13),
  ('Silver Swan Toyo, Datu Puti Suka & Mantika tingi pouches', 'Tower 3', 10),
  ('SkyFlakes, Fudgee Barr & Lucky Me! Beef Mami', 'Tower 2', 8);
