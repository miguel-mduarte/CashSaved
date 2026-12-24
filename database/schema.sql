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

  type text not null default 'expense' check (
    type in ('income', 'expense')
  ),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================
-- TRANSACTIONS
-- =========================================

create table transactions (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,

  category_id uuid,

  -- account_id / credit_card_id adicionados após a criação de accounts/credit_cards
  -- (ver seção "TRANSACTIONS LINKAGE" abaixo).

  title text not null,
  description text,

  amount numeric not null
    constraint transactions_amount_money
    check (amount between 0.01 and 9999999999.99 and amount = trunc(amount, 2)),

  type text not null check (
    type in ('income', 'expense')
  ),

  transaction_date date not null,

  -- ID externo do banco (FITID do OFX, ID de operação do PDF Mercado Pago).
  -- NULL para transações manuais ou imports sem identificador único.
  external_id text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================
-- PLANNED EXPENSES
-- =========================================

create table planned_expenses (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,

  title text not null,
  description text,
  amount numeric not null check (amount > 0)
    constraint planned_expenses_amount_money
    check (amount between 0.01 and 9999999999.99 and amount = trunc(amount, 2)),
  type text not null default 'expense' check (
    type in ('income', 'expense')
  ),
  recurrence text not null default 'once' check (
    recurrence in ('once', 'monthly', 'yearly')
  ),
  recurrence_interval int not null default 1 check (recurrence_interval >= 1),
  expected_date date not null,
  recurrence_end_date date,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  check (
    recurrence_end_date is null
    or recurrence_end_date >= expected_date
  )
);

create table planned_expense_overrides (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,
  planned_expense_id uuid not null references planned_expenses(id) on delete cascade,

  month date not null,
  title text,
  description text,
  amount numeric check (amount > 0)
    constraint planned_expense_overrides_amount_money
    check (amount between 0.01 and 9999999999.99 and amount = trunc(amount, 2)),
  expected_date date,
  is_skipped boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (planned_expense_id, month),

  check (
    date_trunc('month', month)::date = month
  )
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
  portfolio_id uuid not null,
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
  fees numeric not null default 0 check (fees >= 0)
    constraint investment_transactions_fees_money
    check (fees between 0 and 9999999999.99 and fees = trunc(fees, 2)),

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

create index planned_expenses_user_expected_date_idx
  on planned_expenses(user_id, expected_date);

create index planned_expenses_user_recurrence_idx
  on planned_expenses(user_id, recurrence, expected_date);

create index planned_expense_overrides_user_month_idx
  on planned_expense_overrides(user_id, month);

-- =========================================
-- ACCOUNTS (contas bancárias)
-- =========================================

create table accounts (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,

  name text not null,
  bank text,

  type text not null check (
    type in ('checking', 'savings', 'cash', 'investment')
  ),

  initial_balance numeric not null default 0
    constraint accounts_initial_balance_money
    check (initial_balance between -9999999999.99 and 9999999999.99 and initial_balance = trunc(initial_balance, 2)),
  color text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================
-- CREDIT CARDS (cartões de crédito)
-- =========================================

create table credit_cards (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,
  account_id uuid not null,

  name text not null,
  bank text,

  brand text check (
    brand in ('visa', 'mastercard', 'elo', 'amex', 'hipercard', 'other')
  ),

  credit_limit numeric not null default 0 check (credit_limit >= 0)
    constraint credit_cards_credit_limit_money
    check (credit_limit between 0 and 9999999999.99 and credit_limit = trunc(credit_limit, 2)),
  used_amount numeric not null default 0 check (used_amount >= 0)
    constraint credit_cards_used_amount_money
    check (used_amount between 0 and 9999999999.99 and used_amount = trunc(used_amount, 2)),

  closing_day smallint check (closing_day is null or (closing_day between 1 and 31)),
  due_day smallint check (due_day is null or (due_day between 1 and 31)),

  color text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index accounts_user_idx
  on accounts(user_id);

create index credit_cards_user_idx
  on credit_cards(user_id);

create index credit_cards_account_idx
  on credit_cards(account_id);

-- =========================================
-- TRANSACTIONS LINKAGE (conta ou cartão)
-- =========================================

-- Uma transação pode estar vinculada a uma conta OU a um cartão, nunca aos dois.
alter table transactions
  add column account_id uuid,
  add column credit_card_id uuid,
  add constraint transactions_single_source_check
    check (account_id is null or credit_card_id is null);

-- A referência e o titular devem identificar a mesma linha. PostgreSQL 15+.
alter table public.accounts add unique (user_id, id);
alter table public.categories add unique (user_id, id);
alter table public.credit_cards add unique (user_id, id);
alter table public.portfolios add unique (user_id, id);

alter table public.credit_cards add constraint credit_cards_account_id_fkey
  foreign key (user_id, account_id) references public.accounts(user_id, id)
  on delete cascade;
alter table public.transactions add constraint transactions_account_id_fkey
  foreign key (user_id, account_id) references public.accounts(user_id, id)
  on delete set null (account_id);
alter table public.transactions add constraint transactions_credit_card_id_fkey
  foreign key (user_id, credit_card_id) references public.credit_cards(user_id, id)
  on delete set null (credit_card_id);
alter table public.categories add constraint categories_owner_id_type_key
  unique (user_id, id, type);
alter table public.transactions add constraint transactions_category_id_fkey
  foreign key (user_id, category_id, type)
  references public.categories(user_id, id, type)
  on delete set null (category_id);
alter table public.transactions add constraint transactions_civil_dates
  check (transaction_date between date '0001-01-01' and date '9999-12-31');
alter table public.investment_transactions add constraint investment_transactions_civil_dates
  check (transaction_date between date '0001-01-01' and date '9999-12-31');
alter table public.planned_expenses add constraint planned_expenses_civil_dates
  check (expected_date between date '0001-01-01' and date '9999-12-31'
    and recurrence_end_date between date '0001-01-01' and date '9999-12-31');
alter table public.planned_expense_overrides add constraint planned_expense_overrides_civil_dates
  check (month between date '0001-01-01' and date '9999-12-31'
    and expected_date between date '0001-01-01' and date '9999-12-31'
    and date_trunc('month', expected_date)::date = month);

alter table public.investment_transactions add constraint investment_transactions_portfolio_id_fkey
  foreign key (user_id, portfolio_id) references public.portfolios(user_id, id)
  on delete cascade;

create index transactions_account_idx
  on transactions(account_id);

create index transactions_credit_card_idx
  on transactions(credit_card_id);

-- Deduplicação por external_id (FITID/OFX, ID operação PDF): apenas quando não-nulo.
create unique index transactions_user_external_id_idx
  on transactions(user_id, external_id)
  where external_id is not null;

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

create trigger update_planned_expenses_updated_at
before update on planned_expenses
for each row
execute function update_updated_at_column();

create trigger update_planned_expense_overrides_updated_at
before update on planned_expense_overrides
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

create trigger update_accounts_updated_at
before update on accounts
for each row
execute function update_updated_at_column();

create trigger update_credit_cards_updated_at
before update on credit_cards
for each row
execute function update_updated_at_column();

-- =========================================
-- ROW LEVEL SECURITY
-- =========================================

alter table profiles enable row level security;
alter table categories enable row level security;
alter table transactions enable row level security;
alter table planned_expenses enable row level security;
alter table planned_expense_overrides enable row level security;
alter table assets enable row level security;
alter table asset_prices enable row level security;
alter table portfolios enable row level security;
alter table investment_transactions enable row level security;
alter table accounts enable row level security;
alter table credit_cards enable row level security;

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
-- PLANNED EXPENSES POLICIES
-- =========================================

create policy "Users can view own planned expenses"
on planned_expenses
for select
using (
  auth.uid() = user_id
);

create policy "Users can create own planned expenses"
on planned_expenses
for insert
with check (
  auth.uid() = user_id
);

create policy "Users can update own planned expenses"
on planned_expenses
for update
using (
  auth.uid() = user_id
);

create policy "Users can delete own planned expenses"
on planned_expenses
for delete
using (
  auth.uid() = user_id
);

-- =========================================
-- PLANNED EXPENSE OVERRIDES POLICIES
-- =========================================

create policy "Users can view own planned expense overrides"
on planned_expense_overrides
for select
using (
  auth.uid() = user_id
);

create policy "Users can create own planned expense overrides"
on planned_expense_overrides
for insert
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from planned_expenses
    where planned_expenses.id = planned_expense_id
      and planned_expenses.user_id = auth.uid()
  )
);

create policy "Users can update own planned expense overrides"
on planned_expense_overrides
for update
using (
  auth.uid() = user_id
)
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from planned_expenses
    where planned_expenses.id = planned_expense_id
      and planned_expenses.user_id = auth.uid()
  )
);

create policy "Users can delete own planned expense overrides"
on planned_expense_overrides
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
-- ACCOUNTS POLICIES
-- =========================================

create policy "Users can view own accounts"
on accounts
for select
using (
  auth.uid() = user_id
);

create policy "Users can create own accounts"
on accounts
for insert
with check (
  auth.uid() = user_id
);

create policy "Users can update own accounts"
on accounts
for update
using (
  auth.uid() = user_id
);

create policy "Users can delete own accounts"
on accounts
for delete
using (
  auth.uid() = user_id
);

-- =========================================
-- CREDIT CARDS POLICIES
-- =========================================

create policy "Users can view own credit cards"
on credit_cards
for select
using (
  auth.uid() = user_id
);

create policy "Users can create own credit cards"
on credit_cards
for insert
with check (
  auth.uid() = user_id
);

create policy "Users can update own credit cards"
on credit_cards
for update
using (
  auth.uid() = user_id
);

create policy "Users can delete own credit cards"
on credit_cards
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

grant select, insert, update, delete
on planned_expenses
to authenticated;

grant select, insert, update, delete
on planned_expense_overrides
to authenticated;

grant select, insert on assets to authenticated;
grant select on asset_prices to authenticated;

grant select, insert, update, delete
on portfolios
to authenticated;

grant select, insert, update, delete
on investment_transactions
to authenticated;

grant select, insert, update, delete
on accounts
to authenticated;

grant select, insert, update, delete
on credit_cards
to authenticated;

-- =========================================
-- STORAGE (AVATARS)
-- =========================================

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "Avatar images are publicly accessible"
on storage.objects
for select
using (bucket_id = 'avatars');

create policy "Users can upload their own avatar"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can update their own avatar"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can delete their own avatar"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Não inferir a origem de um ID antigo a partir da conta editável.
alter table public.transactions add column import_origin text;
create unique index transactions_origin_external_idx
  on public.transactions(user_id, import_origin, external_id) nulls not distinct
  where external_id is not null;
drop index public.transactions_user_external_id_idx;

-- Inclui as escritas manuais na mesma ordem de confirmação por titular.
create function public.serialize_movement() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(
    (case when tg_op='DELETE' then old.user_id else new.user_id end)::text,0));
  if tg_op='DELETE' then return old; end if;
  if tg_op='INSERT' then
    new.import_origin := case when new.external_id is not null then
      coalesce('account:'||new.account_id, 'card:'||new.credit_card_id) end;
  else
    new.import_origin := old.import_origin;
    if new.external_id is distinct from old.external_id then
      raise exception 'Immutable external ID' using errcode='22023';
    end if;
  end if;
  return new;
end;
$$;
create trigger serialize_movement before insert or update or delete on public.transactions
  for each row execute function public.serialize_movement();

create table public.import_receipts (
  user_id uuid not null references public.profiles(id) on delete cascade,
  request_id uuid not null,
  fingerprint bytea not null check (octet_length(fingerprint)=32),
  saved integer not null check (saved between 0 and 5000),
  created_at timestamptz not null default now(),
  primary key(user_id,request_id)
);
alter table public.import_receipts enable row level security;
revoke all on public.import_receipts from public,anon,authenticated;
grant select,insert on public.import_receipts to authenticated;
create policy receipt_read on public.import_receipts for select to authenticated using(user_id=auth.uid());
create policy receipt_write on public.import_receipts for insert to authenticated with check(user_id=auth.uid());

-- Uma consulta para todos os candidatos, sem truncamento por paginação HTTP.
create function public.review_import(p_rows jsonb) returns jsonb
language sql stable security invoker set search_path='' as $$
  with incoming as (
    select value - 'decision' - 'replace_id' - 'replace_version' as item, ord
    from jsonb_array_elements(p_rows) with ordinality r(value,ord)
  ), source as (
    select (p_rows->0->>'account_id')::uuid a, (p_rows->0->>'credit_card_id')::uuid c
  ), candidates as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',t.id,'version',t.updated_at,'title',t.title,'date',t.transaction_date,
      'amount',t.amount,'type',t.type,'external_id',t.external_id,
      'origin',t.import_origin,'same_destination',
      t.account_id is not distinct from s.a and t.credit_card_id is not distinct from s.c
    ) order by t.id),'[]'::jsonb) matches
    from public.transactions t cross join source s
    where t.user_id=auth.uid() and (
      (t.account_id is not distinct from s.a and t.credit_card_id is not distinct from s.c
       and (t.transaction_date,t.amount,t.type) in
        (select (item->>'transaction_date')::date,(item->>'amount')::numeric,item->>'type' from incoming))
      or ((t.import_origin is null or t.import_origin=coalesce('account:'||s.a,'card:'||s.c))
          and t.external_id in (select item->>'external_id' from incoming))
    )
  )
  select jsonb_build_object('matches',matches,'revision',encode(sha256(convert_to(
    jsonb_build_array(auth.uid(),(select jsonb_agg(item order by ord) from incoming),matches)::text,'UTF8')),'hex'))
  from candidates;
$$;
revoke all on function public.review_import(jsonb) from public,anon;
grant execute on function public.review_import(jsonb) to authenticated;

create or replace function public.confirm_import(p_rows jsonb,p_request uuid,p_revision text)
returns integer
language plpgsql security invoker set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  expected integer;
  removed integer;
  saved integer;
  signature bytea;
  prior record;
begin
  if owner_id is null or jsonb_typeof(p_rows) is distinct from 'array'
     or jsonb_array_length(p_rows) not between 1 and 5000 then
    raise exception 'Invalid import';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 0));
  if p_request is not null then
    signature := sha256(convert_to(jsonb_build_array(p_rows,p_revision)::text,'UTF8'));
    select fingerprint,h.saved into prior from public.import_receipts h
      where user_id=owner_id and request_id=p_request;
    if found then
      if prior.fingerprint<>signature then
        raise exception 'Request changed' using errcode='22023';
      end if;
      return prior.saved;
    end if;
    if p_revision is distinct from (public.review_import(p_rows)->>'revision') then
      raise exception 'Import review expired';
    end if;
  elsif p_revision is not null or exists (
    select from jsonb_array_elements(p_rows) r where r ? 'decision'
  ) then
    raise exception 'Missing request' using errcode='22023';
  end if;

  -- Validar antes de substituir registros e antes de qualquer coerção de escala.
  if exists (
    select 1 from jsonb_to_recordset(p_rows) as r(amount numeric)
    where r.amount is null or r.amount not between 0.01 and 9999999999.99
       or r.amount <> trunc(r.amount, 2)
  ) then
    raise exception 'Invalid monetary amount' using errcode = '22003';
  end if;

  -- Conferir o lote inteiro antes de qualquer substituição ou filtro de duplicatas.
  if exists (
    select 1 from jsonb_to_recordset(p_rows) as r(
      transaction_date text, account_id uuid, credit_card_id uuid
    )
    where num_nonnulls(r.account_id, r.credit_card_id) <> 1
       or r.account_id is distinct from (p_rows->0->>'account_id')::uuid
       or r.credit_card_id is distinct from (p_rows->0->>'credit_card_id')::uuid
       or r.transaction_date is null
       or r.transaction_date !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
       or not pg_input_is_valid(r.transaction_date, 'date')
  ) then
    raise exception 'Invalid import date or destination' using errcode = '22023';
  end if;

  -- A FK também protege contra uma alteração concorrente após esta leitura.
  if exists (
    select 1 from jsonb_to_recordset(p_rows) as r(category_id uuid, type text)
    where r.category_id is not null and not exists (
      select 1 from public.categories c
      where c.user_id = owner_id and c.id = r.category_id and c.type = r.type
    )
  ) then
    raise exception 'Invalid import category' using errcode = '23503';
  end if;

  if exists (select from jsonb_array_elements(p_rows) r
    where coalesce(r->>'decision','auto') not in ('auto','add','skip','replace')
      or (p_request is not null and ((r->>'decision'='replace') is true) <> (r->>'replace_id' is not null))
      or (r->>'external_id' is not null and r->>'replace_id' is not null))
  then raise exception 'Invalid choice' using errcode='22023'; end if;

  select coalesce(jsonb_agg(r order by i),'[]'::jsonb) into p_rows
    from jsonb_array_elements(p_rows) with ordinality x(r,i)
    where r->>'decision' is distinct from 'skip';

  if exists (select from jsonb_array_elements(p_rows) r where r->>'external_id' is not null
    group by r->>'external_id' having count(*)>1)
  or exists (
    select from jsonb_to_recordset(p_rows) r(external_id text,account_id uuid,credit_card_id uuid,
      title text,transaction_date date,amount numeric,type text)
    join public.transactions t on t.user_id=owner_id and t.external_id=r.external_id
    where t.import_origin is null or (t.import_origin=coalesce('account:'||r.account_id,'card:'||r.credit_card_id)
      and (t.title,t.amount,t.type,t.transaction_date) is distinct from (r.title,r.amount,r.type,r.transaction_date))
  ) then raise exception 'Conflicting external ID' using errcode='22023'; end if;

  select count(*) into expected from jsonb_array_elements(p_rows) r
    where r->>'replace_id' is not null;

  -- A revisão D5 mantém a identidade e a origem do movimento substituído.
  if expected > 0 and p_request is not null then
    update public.transactions t set title=r.title, category_id=r.category_id
    from jsonb_to_recordset(p_rows) as r(
      replace_id uuid, replace_version timestamptz, account_id uuid, credit_card_id uuid,
      transaction_date date, amount numeric, type text, title text, category_id uuid)
    where t.user_id=owner_id and t.id=r.replace_id and t.updated_at=r.replace_version
      and t.account_id is not distinct from r.account_id
      and t.credit_card_id is not distinct from r.credit_card_id
      and t.transaction_date=r.transaction_date and t.amount=r.amount and t.type=r.type;
    get diagnostics removed = row_count;
    if removed <> expected then raise exception 'Import review expired'; end if;
    select coalesce(jsonb_agg(r),'[]'::jsonb) into p_rows
      from jsonb_array_elements(p_rows) r where r->>'replace_id' is null;
  elsif expected > 0 then
    delete from public.transactions t using jsonb_to_recordset(p_rows) as r(
      replace_id uuid, replace_version timestamptz, account_id uuid, credit_card_id uuid,
      transaction_date date, amount numeric, type text, external_id text
    )
    where t.user_id = owner_id and t.id = r.replace_id and t.updated_at = r.replace_version
      and t.account_id is not distinct from r.account_id
      and t.credit_card_id is not distinct from r.credit_card_id
      and t.transaction_date = r.transaction_date and t.amount = r.amount
      and t.type = r.type and r.external_id is null;
    get diagnostics removed = row_count;
    if removed <> expected then
      raise exception 'Import review expired';
    end if;
  end if;

  -- O snapshot anterior ao INSERT preserva pagamentos iguais dentro do mesmo lote.
  insert into public.transactions
    (user_id, account_id, credit_card_id, category_id, title, amount, type, transaction_date, external_id)
  select owner_id, r.account_id, r.credit_card_id, r.category_id, r.title,
    r.amount, r.type, r.transaction_date, r.external_id
  from jsonb_to_recordset(p_rows) as r(
    account_id uuid, credit_card_id uuid, category_id uuid, title text,
    amount numeric, type text, transaction_date date, external_id text, replace_id uuid,decision text
  )
  where r.replace_id is not null or not exists (
    select 1 from public.transactions t
    where t.user_id = owner_id and (
      (t.external_id = r.external_id and t.import_origin=coalesce('account:'||r.account_id,'card:'||r.credit_card_id)) or (
        r.decision is distinct from 'add' and
        r.external_id is null and t.account_id is not distinct from r.account_id
        and t.credit_card_id is not distinct from r.credit_card_id
        and t.transaction_date = r.transaction_date and t.amount = r.amount
        and t.type = r.type and lower(trim(t.title)) = lower(trim(r.title))
      )
    )
  );
  get diagnostics saved = row_count;
  if p_request is not null then
    saved := saved + expected;
    insert into public.import_receipts(user_id,request_id,fingerprint,saved)
      values(owner_id,p_request,signature,saved);
  end if;
  return saved;
end;
$$;

revoke all on function public.confirm_import(jsonb,uuid,text) from public,anon;
grant execute on function public.confirm_import(jsonb,uuid,text) to authenticated;

-- Compatibilidade com a chamada D4 sem decisões novas.
create or replace function public.import_transactions(p_rows jsonb) returns integer
language sql security invoker set search_path='' as $$
  select public.confirm_import(p_rows,null,null);
$$;
revoke all on function public.import_transactions(jsonb) from public,anon;
grant execute on function public.import_transactions(jsonb) to authenticated;

-- D6 · Instalação nova sem histórico anterior.
-- Sem typmod, o CHECK recebe o valor antes de qualquer arredondamento.
alter table public.investment_transactions
  alter column quantity type numeric,
  alter column price type numeric,
  add column position_order bigint,
  add constraint investment_units check (
    currency='BRL' and quantity between 0 and 999999999999.99999999
    and price between 0.00000001 and 999999999999.99999999
    and quantity=trunc(quantity,8) and price=trunc(price,8)
    and ((type in ('buy','sell') and quantity>0)
      or (type in ('dividend','interest') and quantity=0))
  );
create unique index investment_entry_order on public.investment_transactions(user_id,position_order);
create index investment_history on public.investment_transactions
  (user_id,portfolio_id,asset_id,transaction_date,position_order nulls first,created_at,id);

-- Uma trava por titular inclui transferências de chave em UPDATE e evita
-- adquirir duas posições em ordens opostas. Leituras posteriores usam novo snapshot.
create function public.prepare_investment() returns trigger
language plpgsql security invoker set search_path='' as $$
declare
  owner_id uuid := case when tg_op='DELETE' then old.user_id else new.user_id end;
begin
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Read committed required' using errcode='40001';
  end if;
  if tg_op='UPDATE' and (new.user_id<>old.user_id or new.id<>old.id) then
    raise exception 'Immutable owner and id' using errcode='23514';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text,6));
  if tg_op='DELETE' then return old; end if;
  if new.transaction_date>(now() at time zone 'America/Sao_Paulo')::date
     or not exists (select from public.assets where id=new.asset_id and currency='BRL')
     or new.type not in ('buy','sell','dividend') and (tg_op='INSERT' or new.type<>old.type)
  then raise exception 'Unsupported investment' using errcode='23514'; end if;
  if tg_op='INSERT' then
    select coalesce(max(position_order),0)+1 into new.position_order
    from public.investment_transactions where user_id=owner_id;
  else
    new.position_order := old.position_order;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;

create function public.check_investment_history() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if exists (
    select from (
      select sum(case i.type when 'buy' then i.quantity else -i.quantity end) over (
        partition by i.portfolio_id,i.asset_id
        order by i.transaction_date,i.position_order nulls first,i.created_at,i.id
        rows unbounded preceding
      ) balance
      from public.investment_transactions i
      where i.type in ('buy','sell') and (
        (i.user_id,i.portfolio_id,i.asset_id)=(old.user_id,old.portfolio_id,old.asset_id)
        or (i.user_id,i.portfolio_id,i.asset_id)=(new.user_id,new.portfolio_id,new.asset_id)
      )
    ) history where balance<0
  ) then raise exception 'Insufficient historical position' using errcode='P6001'; end if;
  return null;
end $$;

create trigger prepare_investment before insert or update or delete on public.investment_transactions
  for each row execute function public.prepare_investment();
create trigger validate_investment after insert or update or delete on public.investment_transactions
  for each row execute function public.check_investment_history();

-- Ativo e operação são confirmados juntos. O UUID é estável para a mesma submissão.
create function public.record_investment(p_id uuid,p_portfolio uuid,p_symbol text,p_market text,
  p_name text,p_asset_type text,p_type text,p_quantity numeric,p_price numeric,
  p_fees numeric,p_date date,p_notes text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare
  owner_id uuid := auth.uid();
  instrument public.assets%rowtype;
  prior public.investment_transactions%rowtype;
begin
  if owner_id is null or not exists(
    select from public.portfolios where id=p_portfolio and user_id=owner_id
  ) then raise exception 'Portfolio unavailable' using errcode='42501'; end if;
  if nullif(trim(p_symbol),'') is null or nullif(trim(p_market),'') is null
     or nullif(trim(p_name),'') is null or p_type not in ('buy','sell','dividend')
  then raise exception 'Invalid investment' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text,6));
  insert into public.assets(symbol,market,name,type,currency)
    values(upper(trim(p_symbol)),upper(trim(p_market)),trim(p_name),p_asset_type,'BRL')
    on conflict (symbol,market) do nothing;
  select * into strict instrument from public.assets
    where symbol=upper(trim(p_symbol)) and market=upper(trim(p_market));
  if instrument.currency<>'BRL' or instrument.type<>p_asset_type then
    raise exception 'Asset mismatch' using errcode='22023';
  end if;
  select * into prior from public.investment_transactions where id=p_id and user_id=owner_id;
  if found then
    if (prior.portfolio_id,prior.asset_id,prior.type,prior.quantity,prior.price,prior.fees,prior.transaction_date,prior.notes)
      is distinct from (p_portfolio,instrument.id,p_type,p_quantity,p_price,p_fees,p_date,p_notes)
    then raise exception 'Changed request' using errcode='22023'; end if;
    return p_id;
  end if;
  insert into public.investment_transactions(id,user_id,portfolio_id,asset_id,type,quantity,price,fees,transaction_date,notes)
    values(p_id,owner_id,p_portfolio,instrument.id,p_type,p_quantity,p_price,p_fees,p_date,p_notes);
  return p_id;
end $$;

-- Um único snapshot, sem corte por limite de linhas do PostgREST.
create function public.investment_snapshot() returns jsonb
language sql stable security invoker set search_path='' set timezone='UTC' as $$
  with movements as (
    select * from public.investment_transactions where user_id=auth.uid()
  )
  select jsonb_build_object(
    'portfolios',coalesce((select jsonb_agg(p order by created_at,id) from public.portfolios p where user_id=auth.uid()),'[]'::jsonb),
    'assets',coalesce((select jsonb_agg(a) from public.assets a where id in(select asset_id from movements)),'[]'::jsonb),
    'transactions',coalesce((select jsonb_agg(
      (to_jsonb(i)-'notes') || jsonb_build_object('quantity',quantity::text,'price',price::text,
        'fees',fees::text,'position_order',position_order::text)
      order by transaction_date desc,position_order desc nulls last,created_at desc,id desc
    ) from movements i),'[]'::jsonb)
  );
$$;
revoke all on function public.record_investment(uuid,uuid,text,text,text,text,text,numeric,numeric,numeric,date,text),
  public.investment_snapshot() from public,anon;
grant execute on function public.record_investment(uuid,uuid,text,text,text,text,text,numeric,numeric,numeric,date,text),
  public.investment_snapshot() to authenticated;

-- balance_date legado não é confirmação de abertura.
alter table public.accounts add column opening_date date;
alter table public.transactions add column invoice_entry boolean not null default false;

-- Uma instrução, uma visão MVCC. Retorno escalar não sofre paginação de linhas.
create function public.cash_snapshot() returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
 'accounts',coalesce((select jsonb_agg(to_jsonb(a) order by name,id)
   from public.accounts a where user_id=auth.uid()),'[]'),
 'cards',coalesce((select jsonb_agg(to_jsonb(c) order by name,id)
   from public.credit_cards c where user_id=auth.uid()),'[]'),
 'categories',coalesce((select jsonb_agg(to_jsonb(c) order by name,id)
   from public.categories c where user_id=auth.uid()),'[]'),
 'transactions',coalesce((select jsonb_agg(to_jsonb(t) order by transaction_date desc,created_at desc,id desc)
   from (select id,user_id,account_id,credit_card_id,category_id,title,description,
         amount,type,transaction_date,invoice_entry,created_at,updated_at
         from public.transactions where user_id=auth.uid()) t),'[]'),
 'plans',coalesce((select jsonb_agg(to_jsonb(p) order by expected_date,id)
   from public.planned_expenses p where user_id=auth.uid()),'[]'),
 'overrides',coalesce((select jsonb_agg(to_jsonb(o) order by month,id)
   from public.planned_expense_overrides o where user_id=auth.uid()),'[]')
 );
$$;
revoke all on function public.cash_snapshot() from public,anon;
grant execute on function public.cash_snapshot() to authenticated;
