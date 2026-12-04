-- FinPulse stores user-entered finance records only. No bank credentials or tokens.
-- Apply this migration to a Supabase project before setting VITE_SUPABASE_*.

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  merchant text not null check (char_length(merchant) between 1 and 80),
  category text not null check (category in (
    'Food', 'Transport', 'Shopping', 'Housing', 'Health',
    'Entertainment', 'Utilities', 'Education', 'Other'
  )),
  amount numeric(12, 2) not null check (amount > 0 and amount <= 9999999999.99),
  kind text not null check (kind in ('expense', 'income')),
  transaction_date date not null check (transaction_date <= current_date),
  note text not null default '' check (char_length(note) <= 240),
  created_at timestamptz not null default now()
);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in (
    'Food', 'Transport', 'Shopping', 'Housing', 'Health',
    'Entertainment', 'Utilities', 'Education', 'Other'
  )),
  month_start date not null check (extract(day from month_start) = 1),
  monthly_limit numeric(12, 2) not null check (monthly_limit > 0 and monthly_limit <= 9999999999.99),
  created_at timestamptz not null default now(),
  unique (user_id, category, month_start)
);

create index if not exists transactions_user_date_idx
  on public.transactions (user_id, transaction_date desc);
create index if not exists transactions_user_category_date_idx
  on public.transactions (user_id, category, transaction_date desc)
  where kind = 'expense';
create index if not exists budgets_user_month_idx
  on public.budgets (user_id, month_start);

alter table public.transactions enable row level security;
alter table public.transactions force row level security;
alter table public.budgets enable row level security;
alter table public.budgets force row level security;

revoke all on table public.transactions from anon, authenticated;
revoke all on table public.budgets from anon, authenticated;
grant select, insert, update, delete on table public.transactions to authenticated;
grant select, insert, update, delete on table public.budgets to authenticated;

drop policy if exists "transactions_select_own_mfa" on public.transactions;
create policy "transactions_select_own_mfa"
  on public.transactions for select to authenticated
  using ((select auth.uid()) = user_id and (select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "transactions_insert_own_mfa" on public.transactions;
create policy "transactions_insert_own_mfa"
  on public.transactions for insert to authenticated
  with check ((select auth.uid()) = user_id and (select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "transactions_update_own_mfa" on public.transactions;
create policy "transactions_update_own_mfa"
  on public.transactions for update to authenticated
  using ((select auth.uid()) = user_id and (select auth.jwt() ->> 'aal') = 'aal2')
  with check ((select auth.uid()) = user_id and (select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "transactions_delete_own_mfa" on public.transactions;
create policy "transactions_delete_own_mfa"
  on public.transactions for delete to authenticated
  using ((select auth.uid()) = user_id and (select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "budgets_select_own_mfa" on public.budgets;
create policy "budgets_select_own_mfa"
  on public.budgets for select to authenticated
  using ((select auth.uid()) = user_id and (select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "budgets_insert_own_mfa" on public.budgets;
create policy "budgets_insert_own_mfa"
  on public.budgets for insert to authenticated
  with check ((select auth.uid()) = user_id and (select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "budgets_update_own_mfa" on public.budgets;
create policy "budgets_update_own_mfa"
  on public.budgets for update to authenticated
  using ((select auth.uid()) = user_id and (select auth.jwt() ->> 'aal') = 'aal2')
  with check ((select auth.uid()) = user_id and (select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "budgets_delete_own_mfa" on public.budgets;
create policy "budgets_delete_own_mfa"
  on public.budgets for delete to authenticated
  using ((select auth.uid()) = user_id and (select auth.jwt() ->> 'aal') = 'aal2');
