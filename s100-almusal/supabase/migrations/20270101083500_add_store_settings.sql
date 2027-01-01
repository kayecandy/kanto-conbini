-- Storefront global settings (single-row config table for offline / closed mode)
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  is_offline boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id, is_offline)
values (1, false)
on conflict (id) do nothing;

alter table public.store_settings enable row level security;

create policy "Anyone can view store settings"
  on public.store_settings for select
  using (true);

create policy "Admin can insert store settings"
  on public.store_settings for insert to authenticated
  with check ((select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)));

create policy "Admin can update store settings"
  on public.store_settings for update to authenticated
  using ((select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)))
  with check ((select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)));

grant select on table public.store_settings to anon, authenticated;
grant insert, update on table public.store_settings to authenticated;
grant select, insert, update, delete on table public.store_settings to service_role;

alter publication supabase_realtime add table public.store_settings;
