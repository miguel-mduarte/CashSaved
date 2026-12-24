begin;
set local lock_timeout='3s';
lock table public.investment_transactions in access exclusive mode nowait;

-- Nunca inventar uma ordem para operações antigas ambíguas ou converter moeda.
do $$
begin
  if exists (
    select from public.investment_transactions i join public.assets a on a.id=i.asset_id
    where a.currency<>'BRL' or i.transaction_date>(now() at time zone 'America/Sao_Paulo')::date
       or (i.type in ('dividend','interest') and i.fees<>0)
  ) or exists (
    select from public.investment_transactions where type in ('buy','sell')
    group by portfolio_id,asset_id,transaction_date,created_at
    having count(*)>1 and bool_or(type='sell') and bool_or(type='buy')
  ) or exists (
    select from (
      select sum(case type when 'buy' then quantity else -quantity end)
        over(partition by portfolio_id,asset_id order by transaction_date,created_at,id) as balance
      from public.investment_transactions where type in ('buy','sell')
    ) h where balance<0
  ) then raise exception 'Investment history requires review'; end if;
end $$;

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
commit;
