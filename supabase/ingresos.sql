-- Tabla de ingresos (aguinaldo, extras, etc.).

-- El sueldo mensual fijo sigue guardándose en user_data, como hasta ahora.

create table if not exists public.ingresos (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  descripcion text not null check (char_length(descripcion) between 1 and 80),
  tipo        text not null default 'Otro' check (tipo in ('Aguinaldo', 'Extra', 'Otro')),
  monto       numeric(12, 2) not null check (monto > 0),
  fecha       date not null default current_date,
  created_at  timestamptz not null default now()
);

-- Cada persona ve y modifica solo sus propios ingresos.
alter table public.ingresos enable row level security;

drop policy if exists "ingresos_select_propios" on public.ingresos;
create policy "ingresos_select_propios" on public.ingresos
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "ingresos_insert_propios" on public.ingresos;
create policy "ingresos_insert_propios" on public.ingresos
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "ingresos_update_propios" on public.ingresos;
create policy "ingresos_update_propios" on public.ingresos
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "ingresos_delete_propios" on public.ingresos;
create policy "ingresos_delete_propios" on public.ingresos
  for delete to authenticated using ((select auth.uid()) = user_id);
