begin;
set local lock_timeout='3s';
lock table public.accounts,public.transactions in access exclusive mode nowait;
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
commit;
