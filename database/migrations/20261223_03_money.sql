begin;
set local lock_timeout = '3s';
-- numeric(12,2) arredonda antes do CHECK. Conservar limites sem coerção.
-- NOT VALID preserva o histórico para conciliação e protege novas escritas.
alter table public.transactions
  alter column amount type numeric,
  add constraint transactions_amount_money
    check (amount between 0.01 and 9999999999.99 and amount = trunc(amount, 2)) not valid;

alter table public.planned_expenses
  alter column amount type numeric,
  add constraint planned_expenses_amount_money
    check (amount between 0.01 and 9999999999.99 and amount = trunc(amount, 2)) not valid;

alter table public.planned_expense_overrides
  alter column amount type numeric,
  add constraint planned_expense_overrides_amount_money
    check (amount between 0.01 and 9999999999.99 and amount = trunc(amount, 2)) not valid;

alter table public.accounts
  alter column initial_balance type numeric,
  add constraint accounts_initial_balance_money
    check (initial_balance between -9999999999.99 and 9999999999.99 and initial_balance = trunc(initial_balance, 2)) not valid;

alter table public.credit_cards
  alter column credit_limit type numeric,
  add constraint credit_cards_credit_limit_money
    check (credit_limit between 0 and 9999999999.99 and credit_limit = trunc(credit_limit, 2)) not valid;

alter table public.credit_cards
  alter column used_amount type numeric,
  add constraint credit_cards_used_amount_money
    check (used_amount between 0 and 9999999999.99 and used_amount = trunc(used_amount, 2)) not valid;

alter table public.investment_transactions
  alter column fees type numeric,
  add constraint investment_transactions_fees_money
    check (fees between 0 and 9999999999.99 and fees = trunc(fees, 2)) not valid;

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
