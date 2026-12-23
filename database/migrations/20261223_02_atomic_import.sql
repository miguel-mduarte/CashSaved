begin;
-- Uma chamada PostgREST confirma ou desfaz o lote inteiro sob as políticas do titular.
create function public.import_transactions(p_rows jsonb)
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
