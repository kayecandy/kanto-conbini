-- Add 'complete' order status and allow customers to mark their own delivered orders as complete.
-- Keeps 'delivered' orders active until the customer (or admin) marks them 'complete'.

alter table public.orders
  drop constraint if exists orders_status_check;

alter table public.orders
  add constraint orders_status_check
  check (status in ('to_pay', 'pending', 'preparing', 'out_for_delivery', 'delivered', 'complete', 'cancelled'));

drop policy if exists "Users can complete own delivered orders" on public.orders;
create policy "Users can complete own delivered orders"
  on public.orders for update to authenticated
  using (
    (select auth.uid()) = user_id
    and status = 'delivered'
  )
  with check (
    (select auth.uid()) = user_id
    and status = 'complete'
  );

create or replace function public.guard_customer_order_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  jwt_role text := coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), '');
  is_admin boolean := coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
begin
  if jwt_role in ('anon', 'authenticated') and not is_admin then
    if old.status <> 'delivered' or new.status <> 'complete' then
      raise exception 'Customers can only mark delivered orders as complete';
    end if;
    new.id := old.id;
    new.user_id := old.user_id;
    new.order_code := old.order_code;
    new.customer_name := old.customer_name;
    new.tower := old.tower;
    new.unit_number := old.unit_number;
    new.contact_number := old.contact_number;
    new.dropoff_preference := old.dropoff_preference;
    new.payment_method := old.payment_method;
    new.cod_change_for := old.cod_change_for;
    new.payment_reference := old.payment_reference;
    new.notes := old.notes;
    new.total_amount := old.total_amount;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_customer_order_update on public.orders;
create trigger trg_guard_customer_order_update
  before update on public.orders
  for each row
  execute function public.guard_customer_order_update();
