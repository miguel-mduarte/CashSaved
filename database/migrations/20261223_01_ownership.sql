-- Falha integralmente se houver vínculos incompatíveis. Nenhum ajuste automático.
begin;
set local lock_timeout = '5s';
alter table public.credit_cards drop constraint credit_cards_account_id_fkey;
alter table public.transactions drop constraint transactions_account_id_fkey;
alter table public.transactions drop constraint transactions_credit_card_id_fkey;
alter table public.transactions drop constraint transactions_category_id_fkey;
alter table public.investment_transactions drop constraint investment_transactions_portfolio_id_fkey;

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
alter table public.transactions add constraint transactions_category_id_fkey
  foreign key (user_id, category_id) references public.categories(user_id, id)
  on delete set null (category_id);
alter table public.investment_transactions add constraint investment_transactions_portfolio_id_fkey
  foreign key (user_id, portfolio_id) references public.portfolios(user_id, id)
  on delete cascade;
commit;
