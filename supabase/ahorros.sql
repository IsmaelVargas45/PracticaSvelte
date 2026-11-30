-- Tabla de ahorros (plata que apartás cada mes).


create table if not exists public.ahorros (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  descripcion text not null check (char_length(descripcion) between 1 and 80),
  monto       numeric(12, 2) not null check (monto > 0),
  fecha       date not null default current_date,
  created_at  timestamptz not null default now()
);

-- Cada persona ve y modifica solo sus propios ahorros.
alter table public.ahorros enable row level security;

drop policy if exists "ahorros_select_propios" on public.ahorros;
create policy "ahorros_select_propios" on public.ahorros
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "ahorros_insert_propios" on public.ahorros;
create policy "ahorros_insert_propios" on public.ahorros
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "ahorros_update_propios" on public.ahorros;
create policy "ahorros_update_propios" on public.ahorros
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "ahorros_delete_propios" on public.ahorros;
create policy "ahorros_delete_propios" on public.ahorros
  for delete to authenticated using ((select auth.uid()) = user_id);
