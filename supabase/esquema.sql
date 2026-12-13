-- ============================================================================
--  ESQUEMA DE LA BASE DE DATOS  ·  Gestor de gastos
-- ============================================================================
--  Crea todo lo que necesita la app: las 5 tablas, la seguridad por usuario y
--  las reglas de validación.
--
--  Cómo usarlo: pegalo completo en Supabase > SQL Editor > Run.
--  Se puede ejecutar más de una vez sin problema: no borra ni duplica nada.
-- ============================================================================


-- 1) TABLAS ------------------------------------------------------------------
--    Todas llevan user_id, que la base completa sola con el usuario logueado.

-- Gastos sueltos (supermercado, nafta, salidas...).
create table if not exists public.gastos (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  descripcion text not null,
  monto       numeric(12, 2) not null,
  categoria   text not null default 'Otros',
  fecha       date not null default current_date,
  created_at  timestamptz not null default now()
);

-- Ingresos extra: aguinaldo, bono, extra. (El sueldo mensual va en la tabla "sueldos".)
create table if not exists public.ingresos (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  descripcion text not null,
  tipo        text not null default 'Extra',
  monto       numeric(12, 2) not null,
  fecha       date not null default current_date,
  created_at  timestamptz not null default now()
);

-- Ahorros: la plata que se aparta.
create table if not exists public.ahorros (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  descripcion text not null,
  monto       numeric(12, 2) not null,
  fecha       date not null default current_date,
  created_at  timestamptz not null default now()
);

-- Cuotas y servicios. Si total_cuotas es null, es un servicio sin fin.
-- mes_baja: desde ese mes ya no se cuenta. pausas: lista de {desde, hasta} en formato AAAA-MM.
create table if not exists public.cuotas (
  id           bigint generated always as identity primary key,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  descripcion  text not null,
  monto        numeric(12, 2) not null,
  categoria    text not null default 'Otros',
  mes_inicio   date not null,
  total_cuotas integer,
  mes_baja     date,
  pausas       jsonb not null default '[]'::jsonb,
  created_at   timestamptz not null default now()
);

-- Sueldo mensual: uno por mes y por persona.
create table if not exists public.sueldos (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mes_desde  date not null,
  monto      numeric(12, 2) not null,
  created_at timestamptz not null default now(),
  unique (user_id, mes_desde)
);


-- 2) SEGURIDAD (Row Level Security) -------------------------------------------
--    Cada persona puede ver, crear, editar y borrar solamente sus propias filas.

do $$
declare
  tabla text;
begin
  foreach tabla in array array['gastos', 'ingresos', 'ahorros', 'cuotas', 'sueldos'] loop
    execute format('alter table public.%I enable row level security', tabla);

    execute format('drop policy if exists %I on public.%I', tabla || '_select_propios', tabla);
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)',
      tabla || '_select_propios', tabla);

    execute format('drop policy if exists %I on public.%I', tabla || '_insert_propios', tabla);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)',
      tabla || '_insert_propios', tabla);

    execute format('drop policy if exists %I on public.%I', tabla || '_update_propios', tabla);
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      tabla || '_update_propios', tabla);

    execute format('drop policy if exists %I on public.%I', tabla || '_delete_propios', tabla);
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id)',
      tabla || '_delete_propios', tabla);
  end loop;
end $$;


-- 3) REGLAS DE VALIDACIÓN -------------------------------------------------------
--    Segunda barrera, además de la validación de los formularios.
--    "not valid": se aplican a lo que se guarde desde ahora, sin fallar por datos viejos.

do $$
declare
  regla record;
begin
  for regla in
    select * from (values
      ('gastos',   'gastos_monto_positivo',       'check (monto > 0)'),
      ('gastos',   'gastos_descripcion_valida',   'check (char_length(btrim(descripcion)) between 1 and 80)'),
      ('gastos',   'gastos_categoria_valida',     'check (categoria in (''Comida'', ''Transporte'', ''Hogar'', ''Salud'', ''Ocio'', ''Otros''))'),
      ('ingresos', 'ingresos_monto_positivo',     'check (monto > 0)'),
      ('ingresos', 'ingresos_descripcion_valida', 'check (char_length(btrim(descripcion)) between 1 and 80)'),
      ('ahorros',  'ahorros_monto_positivo',      'check (monto > 0)'),
      ('ahorros',  'ahorros_descripcion_valida',  'check (char_length(btrim(descripcion)) between 1 and 80)'),
      ('cuotas',   'cuotas_monto_positivo',       'check (monto > 0)'),
      ('cuotas',   'cuotas_descripcion_valida',   'check (char_length(btrim(descripcion)) between 1 and 80)'),
      ('cuotas',   'cuotas_categoria_valida',     'check (categoria in (''Comida'', ''Transporte'', ''Hogar'', ''Salud'', ''Ocio'', ''Otros''))'),
      ('cuotas',   'cuotas_total_valido',         'check (total_cuotas is null or total_cuotas >= 1)'),
      ('sueldos',  'sueldos_monto_positivo',      'check (monto > 0)')
    ) as r (tabla, nombre, definicion)
  loop
    if not exists (
      select 1 from pg_constraint
      where conname = regla.nombre and conrelid = format('public.%I', regla.tabla)::regclass
    ) then
      execute format('alter table public.%I add constraint %I %s not valid',
                     regla.tabla, regla.nombre, regla.definicion);
    end if;
  end loop;
end $$;

-- Tipos de ingreso permitidos (se vuelve a crear siempre para incluir "Bono";
-- "Otro" se sigue aceptando para no romper ingresos viejos).
alter table public.ingresos drop constraint if exists ingresos_tipo_check;
alter table public.ingresos
  add constraint ingresos_tipo_check check (tipo in ('Aguinaldo', 'Bono', 'Extra', 'Otro'));
