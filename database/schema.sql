-- =========================================
-- EXTENSIONS
-- =========================================

create extension if not exists "pgcrypto";

-- =========================================
-- PROFILES
-- =========================================

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,

  full_name text,
  avatar_url text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================
-- CATEGORIES
-- =========================================

create table categories (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,

  name text not null,
  color text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================
-- TRANSACTIONS
-- =========================================

create table transactions (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,

  category_id uuid references categories(id) on delete set null,

  title text not null,
  description text,

  amount numeric(12,2) not null,

  type text not null check (
    type in ('income', 'expense')
  ),

  transaction_date date not null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================
-- ASSETS (catálogo global de ativos)
-- =========================================

create table assets (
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

-- =========================================
-- ASSET PRICES (cache de cotação mais recente)
-- =========================================

create table asset_prices (
  asset_id uuid primary key references assets(id) on delete cascade,

  price numeric(20,8) not null,
  currency text not null default 'BRL',

  source text,
  fetched_at timestamptz not null default now()
);

-- =========================================
-- PORTFOLIOS
-- =========================================

create table portfolios (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,

  name text not null,
  description text,

  is_default boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index portfolios_one_default_per_user
  on portfolios(user_id)
  where is_default;

-- =========================================
-- INVESTMENT TRANSACTIONS
-- =========================================

create table investment_transactions (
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

  quantity numeric(20,8) not null check (quantity >= 0),
  price numeric(20,8) not null check (price >= 0),
  fees numeric(12,2) not null default 0 check (fees >= 0),

  currency text not null default 'BRL',

  transaction_date date not null,
  notes text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index investment_transactions_user_date_idx
  on investment_transactions(user_id, transaction_date desc);

create index investment_transactions_portfolio_idx
  on investment_transactions(portfolio_id);

create index investment_transactions_asset_idx
  on investment_transactions(asset_id);

-- =========================================
-- UPDATED_AT TRIGGER FUNCTION
-- =========================================

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- =========================================
-- UPDATED_AT TRIGGERS
-- =========================================

create trigger update_profiles_updated_at
before update on profiles
for each row
execute function update_updated_at_column();

create trigger update_categories_updated_at
before update on categories
for each row
execute function update_updated_at_column();

create trigger update_transactions_updated_at
before update on transactions
for each row
execute function update_updated_at_column();

create trigger update_assets_updated_at
before update on assets
for each row
execute function update_updated_at_column();

create trigger update_portfolios_updated_at
before update on portfolios
for each row
execute function update_updated_at_column();

create trigger update_investment_transactions_updated_at
before update on investment_transactions
for each row
execute function update_updated_at_column();

-- =========================================
-- ROW LEVEL SECURITY
-- =========================================

alter table profiles enable row level security;
alter table categories enable row level security;
alter table transactions enable row level security;
alter table assets enable row level security;
alter table asset_prices enable row level security;
alter table portfolios enable row level security;
alter table investment_transactions enable row level security;

-- =========================================
-- PROFILES POLICIES
-- =========================================

create policy "Users can view own profile"
on profiles
for select
using (
  auth.uid() = id
);

create policy "Users can insert own profile"
on profiles
for insert
with check (
  auth.uid() = id
);

create policy "Users can update own profile"
on profiles
for update
using (
  auth.uid() = id
);

-- =========================================
-- CATEGORIES POLICIES
-- =========================================

create policy "Users can view own categories"
on categories
for select
using (
  auth.uid() = user_id
);

create policy "Users can create own categories"
on categories
for insert
with check (
  auth.uid() = user_id
);

create policy "Users can update own categories"
on categories
for update
using (
  auth.uid() = user_id
);

create policy "Users can delete own categories"
on categories
for delete
using (
  auth.uid() = user_id
);

-- =========================================
-- TRANSACTIONS POLICIES
-- =========================================

create policy "Users can view own transactions"
on transactions
for select
using (
  auth.uid() = user_id
);

create policy "Users can create own transactions"
on transactions
for insert
with check (
  auth.uid() = user_id
);

create policy "Users can update own transactions"
on transactions
for update
using (
  auth.uid() = user_id
);

create policy "Users can delete own transactions"
on transactions
for delete
using (
  auth.uid() = user_id
);

-- =========================================
-- ASSETS POLICIES (catálogo compartilhado, leitura pública)
-- =========================================

create policy "Authenticated can view assets"
on assets
for select
to authenticated
using (true);

create policy "Authenticated can create assets"
on assets
for insert
to authenticated
with check (
  auth.uid() is not null
);

create policy "Authenticated can view asset prices"
on asset_prices
for select
to authenticated
using (true);

-- =========================================
-- PORTFOLIOS POLICIES
-- =========================================

create policy "Users can view own portfolios"
on portfolios
for select
using (
  auth.uid() = user_id
);

create policy "Users can create own portfolios"
on portfolios
for insert
with check (
  auth.uid() = user_id
);

create policy "Users can update own portfolios"
on portfolios
for update
using (
  auth.uid() = user_id
);

create policy "Users can delete own portfolios"
on portfolios
for delete
using (
  auth.uid() = user_id
);

-- =========================================
-- INVESTMENT TRANSACTIONS POLICIES
-- =========================================

create policy "Users can view own investment transactions"
on investment_transactions
for select
using (
  auth.uid() = user_id
);

create policy "Users can create own investment transactions"
on investment_transactions
for insert
with check (
  auth.uid() = user_id
);

create policy "Users can update own investment transactions"
on investment_transactions
for update
using (
  auth.uid() = user_id
);

create policy "Users can delete own investment transactions"
on investment_transactions
for delete
using (
  auth.uid() = user_id
);

-- =========================================
-- GRANTS
-- =========================================

grant select, insert, update, delete
on profiles
to authenticated;

grant select, insert, update, delete
on categories
to authenticated;

grant select, insert, update, delete
on transactions
to authenticated;

grant select, insert on assets to authenticated;
grant select on asset_prices to authenticated;

grant select, insert, update, delete
on portfolios
to authenticated;

grant select, insert, update, delete
on investment_transactions
to authenticated;
