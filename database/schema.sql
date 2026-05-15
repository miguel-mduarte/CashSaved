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

-- =========================================
-- ROW LEVEL SECURITY
-- =========================================

alter table profiles enable row level security;
alter table categories enable row level security;
alter table transactions enable row level security;