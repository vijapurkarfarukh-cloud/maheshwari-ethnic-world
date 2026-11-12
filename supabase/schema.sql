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
