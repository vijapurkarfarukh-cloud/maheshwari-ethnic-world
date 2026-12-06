-- Schema applied to Supabase project maheshwari-ethnic-world (vzhdhqkmpezyvqzfkwfq).
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  order_code text not null unique default ('MEW-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,6))),
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 100),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  email text check (email is null or (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  address text not null check (char_length(btrim(address)) between 5 and 500),
  city text not null check (char_length(btrim(city)) between 2 and 80),
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  notes text check (notes is null or char_length(notes) <= 1000),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50 and pg_column_size(items) <= 20000),
  total integer not null check (total > 0 and total <= 10000000),
  status text not null default 'new' check (status in ('new','confirmed','shipped','delivered','cancelled'))
);
create index orders_created_at_idx on public.orders (created_at desc);
create index orders_status_idx on public.orders (status);
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
grant insert (order_code, customer_name, phone, email, address, city, pincode, notes, items, total) on public.orders to anon, authenticated;
grant select, update (status) on public.orders to authenticated;
grant delete on public.orders to authenticated;

create table public.admins (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create policy "anon can place new orders" on public.orders for insert to anon with check (status = 'new');
create policy "authenticated can place new orders" on public.orders for insert to authenticated with check (status = 'new');
create policy "admins can read orders" on public.orders for select to authenticated using ((select public.is_admin()));
create policy "admins can update orders" on public.orders for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins can delete orders" on public.orders for delete to authenticated using ((select public.is_admin()));


-- ==========================================================================
-- Admin panel v2: payments, status history, product costs, expenses
-- (migration "admin_panel_v2"; all admin-only through public.is_admin())
-- ==========================================================================

-- Payment tracking + private admin note on orders (visitors can't set these: no insert grant)
alter table public.orders
  add column payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid')),
  add column payment_method text check (payment_method is null or payment_method in ('upi','cod','bank','cash','other')),
  add column admin_notes text check (admin_notes is null or char_length(admin_notes) <= 1000);
grant update (payment_status, payment_method, admin_notes) on public.orders to authenticated;

-- Status history, filled automatically by trigger
create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  old_status text,
  new_status text not null,
  changed_by text,
  changed_at timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, changed_at);
alter table public.order_status_history enable row level security;
revoke all on public.order_status_history from anon, authenticated;
grant select on public.order_status_history to authenticated;
create policy "admins can read status history" on public.order_status_history for select to authenticated using ((select public.is_admin()));

create or replace function public.log_order_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, old_status, new_status, changed_by) values (new.id, null, new.status, 'customer');
  elsif new.status is distinct from old.status then
    insert into public.order_status_history (order_id, old_status, new_status, changed_by)
      values (new.id, old.status, new.status, coalesce(auth.jwt() ->> 'email', 'system'));
  end if;
  return new;
end $$;
revoke all on function public.log_order_status() from public, anon, authenticated;
create trigger orders_log_status after insert or update of status on public.orders
  for each row execute function public.log_order_status();
insert into public.order_status_history (order_id, old_status, new_status, changed_by, changed_at)
  select id, null, status, 'backfill', created_at from public.orders;

-- Cost price per product (key = product id from js/products.js)
create table public.product_costs (
  product_id text primary key check (char_length(product_id) between 1 and 100),
  cost integer not null check (cost >= 0 and cost <= 10000000),
  updated_at timestamptz not null default now()
);
alter table public.product_costs enable row level security;
revoke all on public.product_costs from anon, authenticated;
grant select, insert, update, delete on public.product_costs to authenticated;
create policy "admins manage product costs" on public.product_costs for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Business expenses (shipping, packaging, ads...) subtracted for net profit
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null default current_date,
  category text not null check (category in ('shipping','packaging','ads','other')),
  description text check (description is null or char_length(description) <= 200),
  amount integer not null check (amount > 0 and amount <= 10000000),
  created_at timestamptz not null default now()
);
create index expenses_spent_on_idx on public.expenses (spent_on desc);
alter table public.expenses enable row level security;
revoke all on public.expenses from anon, authenticated;
grant select, insert, update, delete on public.expenses to authenticated;
create policy "admins manage expenses" on public.expenses for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
