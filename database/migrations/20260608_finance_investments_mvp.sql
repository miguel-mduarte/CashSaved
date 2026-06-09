-- CashSaved: investments MVP
-- Safe to apply to an existing environment with profiles already configured.

create extension if not exists "pgcrypto";

-- =========================================
-- TABLES
-- =========================================

create table if not exists assets (
  id uuid primary key default gen_random_uuid(),

  symbol text not null,
  name text not null,

  type text not null check (
    type in ('stock', 'etf', 'fii', 'crypto', 'fixed_income', 'other')
  ),

  market text,
  currency text not null default 'BRL',
  metadata jsonb not null default '{}'::jsonb,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (symbol, market)
);

create table if not exists asset_prices (
  asset_id uuid primary key references assets(id) on delete cascade,

  price numeric(20,8) not null,
  currency text not null default 'BRL',
  source text,
  fetched_at timestamptz not null default now()
);

create table if not exists portfolios (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  description text,
  is_default boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists investment_transactions (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,
  portfolio_id uuid not null references portfolios(id) on delete cascade,
  asset_id uuid not null references assets(id) on delete restrict,

  type text not null check (
    type in (
      'buy',
      'sell',
      'dividend',
      'interest',
      'split',
      'transfer_in',
      'transfer_out',
      'fee'
    )
  ),

  quantity numeric(20,8) not null,
  price numeric(20,8) not null,
  fees numeric(12,2) not null default 0,
  currency text not null default 'BRL',
  transaction_date date not null,
  notes text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================
-- CONSTRAINTS AND INDEXES
-- =========================================

alter table investment_transactions
drop constraint if exists investment_transactions_quantity_check;

alter table investment_transactions
add constraint investment_transactions_quantity_check
check (quantity >= 0);

alter table investment_transactions
drop constraint if exists investment_transactions_price_check;

alter table investment_transactions
add constraint investment_transactions_price_check
check (price >= 0);

alter table investment_transactions
drop constraint if exists investment_transactions_fees_check;

alter table investment_transactions
add constraint investment_transactions_fees_check
check (fees >= 0);

create unique index if not exists portfolios_one_default_per_user
on portfolios(user_id)
where is_default;

create index if not exists investment_transactions_user_date_idx
on investment_transactions(user_id, transaction_date desc);

create index if not exists investment_transactions_portfolio_idx
on investment_transactions(portfolio_id);

create index if not exists investment_transactions_asset_idx
on investment_transactions(asset_id);

-- =========================================
-- UPDATED_AT
-- =========================================

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_assets_updated_at on assets;

create trigger update_assets_updated_at
before update on assets
for each row
execute function update_updated_at_column();

drop trigger if exists update_portfolios_updated_at on portfolios;

create trigger update_portfolios_updated_at
before update on portfolios
for each row
execute function update_updated_at_column();

drop trigger if exists update_investment_transactions_updated_at
on investment_transactions;

create trigger update_investment_transactions_updated_at
before update on investment_transactions
for each row
execute function update_updated_at_column();

-- =========================================
-- ROW LEVEL SECURITY
-- =========================================

alter table assets enable row level security;
alter table asset_prices enable row level security;
alter table portfolios enable row level security;
alter table investment_transactions enable row level security;

-- Assets are a shared catalog.

drop policy if exists "Authenticated can view assets" on assets;
create policy "Authenticated can view assets"
on assets
for select
to authenticated
using (true);

drop policy if exists "Authenticated can create assets" on assets;
create policy "Authenticated can create assets"
on assets
for insert
to authenticated
with check (
  auth.uid() is not null
);

drop policy if exists "Authenticated can view asset prices" on asset_prices;
create policy "Authenticated can view asset prices"
on asset_prices
for select
to authenticated
using (true);

-- Portfolios are private to their owner.

drop policy if exists "Users can view own portfolios" on portfolios;
create policy "Users can view own portfolios"
on portfolios
for select
using (
  auth.uid() = user_id
);

drop policy if exists "Users can create own portfolios" on portfolios;
create policy "Users can create own portfolios"
on portfolios
for insert
with check (
  auth.uid() = user_id
);

drop policy if exists "Users can update own portfolios" on portfolios;
create policy "Users can update own portfolios"
on portfolios
for update
using (
  auth.uid() = user_id
)
with check (
  auth.uid() = user_id
);

drop policy if exists "Users can delete own portfolios" on portfolios;
create policy "Users can delete own portfolios"
on portfolios
for delete
using (
  auth.uid() = user_id
);

-- Investment operations are private to their owner.

drop policy if exists "Users can view own investment transactions"
on investment_transactions;
create policy "Users can view own investment transactions"
on investment_transactions
for select
using (
  auth.uid() = user_id
);

drop policy if exists "Users can create own investment transactions"
on investment_transactions;
create policy "Users can create own investment transactions"
on investment_transactions
for insert
with check (
  auth.uid() = user_id
);

drop policy if exists "Users can update own investment transactions"
on investment_transactions;
create policy "Users can update own investment transactions"
on investment_transactions
for update
using (
  auth.uid() = user_id
)
with check (
  auth.uid() = user_id
);

drop policy if exists "Users can delete own investment transactions"
on investment_transactions;
create policy "Users can delete own investment transactions"
on investment_transactions
for delete
using (
  auth.uid() = user_id
);

-- =========================================
-- GRANTS
-- =========================================

grant select, insert
on assets
to authenticated;

grant select
on asset_prices
to authenticated;

grant select, insert, update, delete
on portfolios
to authenticated;

grant select, insert, update, delete
on investment_transactions
to authenticated;
