-- CashSaved: tipo de categoria (entrada/saída)
-- Safe to apply to an existing environment.

alter table categories
add column if not exists type text not null default 'expense'
check (type in ('income', 'expense'));
