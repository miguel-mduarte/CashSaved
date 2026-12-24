begin;
set local lock_timeout='3s';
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
commit;
