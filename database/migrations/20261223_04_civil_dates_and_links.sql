begin;
set local lock_timeout = '3s';
-- PostgreSQL 16+. Qualquer incompatibilidade histórica desfaz o incremento.
alter table public.transactions drop constraint transactions_category_id_fkey;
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

-- Uma chamada PostgREST confirma ou desfaz o lote inteiro sob as políticas do titular.
create or replace function public.import_transactions(p_rows jsonb)
returns integer
language plpgsql security invoker set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  expected integer;
  removed integer;
  saved integer;
begin
  if owner_id is null or jsonb_typeof(p_rows) is distinct from 'array'
     or jsonb_array_length(p_rows) not between 1 and 5000 then
    raise exception 'Invalid import';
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

  -- Serializa importações do mesmo titular antes de reavaliar duplicatas.
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 0));
  select count(*) into expected from jsonb_array_elements(p_rows) r
    where r->>'replace_id' is not null;

  if expected > 0 then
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
    amount numeric, type text, transaction_date date, external_id text, replace_id uuid
  )
  where r.replace_id is not null or not exists (
    select 1 from public.transactions t
    where t.user_id = owner_id and (
      t.external_id = r.external_id or (
        r.external_id is null and t.account_id is not distinct from r.account_id
        and t.credit_card_id is not distinct from r.credit_card_id
        and t.transaction_date = r.transaction_date and t.amount = r.amount
        and t.type = r.type and lower(trim(t.title)) = lower(trim(r.title))
      )
    )
  );
  get diagnostics saved = row_count;
  return saved;
end;
$$;

revoke all on function public.import_transactions(jsonb) from public, anon;
grant execute on function public.import_transactions(jsonb) to authenticated;
commit;
