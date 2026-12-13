-- ============================================================================
--  DATOS DE PRUEBA 2026  ·  Gestor de gastos   (OPCIONAL)
-- ============================================================================
--  Carga un año completo de movimientos para una cuenta, así se ven los
--  resúmenes y las gráficas con datos. Incluye sueldos, ingresos extra, gastos,
--  ahorros, servicios y cuotas.
--
--  Cómo usarlo:
--    1. Creá la cuenta desde la app (registrate con un correo).
--    2. Cambiá el correo de abajo por el de esa cuenta.
--    3. Pegá todo en Supabase > SQL Editor > Run.
--
--  Se puede ejecutar todas las veces que quieras sin duplicar datos: antes de
--  cargar, borra lo de 2026 de esa cuenta y todas sus cuotas.
--  ⚠ Usalo solo con cuentas de prueba: también borra lo que se haya cargado a mano en 2026.
--
--  Para borrar los datos de prueba y dejar la cuenta vacía, poné v_solo_borrar := true.
-- ============================================================================

do $$
declare
  v_correo     text    := 'tu-correo@ejemplo.com';   -- ← cambiá esto
  v_solo_borrar boolean := false;
  v_uid        uuid;
begin
  select id into v_uid from auth.users where lower(email) = lower(v_correo);
  if v_uid is null then
    raise exception 'No existe una cuenta con el correo %. Registrala primero desde la app.', v_correo;
  end if;

  -- Limpieza (permite volver a ejecutar el script sin duplicar)
  delete from public.gastos   where user_id = v_uid and fecha between '2026-01-01' and '2026-12-31';
  delete from public.ingresos where user_id = v_uid and fecha between '2026-01-01' and '2026-12-31';
  delete from public.ahorros  where user_id = v_uid and fecha between '2026-01-01' and '2026-12-31';
  delete from public.sueldos  where user_id = v_uid and mes_desde between '2026-01-01' and '2026-12-31';
  delete from public.cuotas   where user_id = v_uid;

  if v_solo_borrar then
    raise notice 'Datos de prueba borrados para %.', v_correo;
    return;
  end if;

  -- Sueldo de cada mes: arranca en $ 1.200.000 y sube $ 45.000 por mes.
  insert into public.sueldos (user_id, mes_desde, monto)
  select v_uid, make_date(2026, m, 1), 1200000 + (m - 1) * 45000
  from generate_series(1, 12) as m;

  -- Ingresos extra: aguinaldos, bonos y trabajos aparte.
  insert into public.ingresos (user_id, descripcion, tipo, monto, fecha) values
    (v_uid, 'Trabajo freelance',        'Extra',     150000, '2026-02-12'),
    (v_uid, 'Bono por objetivos',       'Bono',      180000, '2026-03-25'),
    (v_uid, 'Venta de bicicleta usada', 'Extra',     120000, '2026-05-08'),
    (v_uid, 'Aguinaldo 1er semestre',   'Aguinaldo', 712500, '2026-06-30'),
    (v_uid, 'Trabajo freelance',        'Extra',     200000, '2026-08-14'),
    (v_uid, 'Bono de productividad',    'Bono',      220000, '2026-09-24'),
    (v_uid, 'Trabajo freelance',        'Extra',     175000, '2026-11-11'),
    (v_uid, 'Aguinaldo 2do semestre',   'Aguinaldo', 847500, '2026-12-10');

  -- Gastos fijos de todos los meses (variación de +/- 10% y 2% de aumento por mes).
  -- En diciembre los días se ajustan a "hasta el 10" para no cargar gastos futuros.
  insert into public.gastos (user_id, descripcion, monto, categoria, fecha)
  select
    v_uid,
    t.descripcion,
    round(t.base * (1 + 0.02 * (m - 1)) * (1 + (((m * 7 + t.dia) % 9) - 4) / 40.0) / 100) * 100,
    t.categoria,
    make_date(2026, m, case when m = 12 then least(t.dia, 10) else t.dia end)
  from generate_series(1, 12) as m
  cross join (values
    ('Supermercado (compra grande)', 'Comida',     120000,  3),
    ('Supermercado (reposición)',    'Comida',     135000, 17),
    ('Verdulería y carnicería',      'Comida',      48000, 10),
    ('Delivery y salidas a comer',   'Comida',      42000, 21),
    ('Carga de SUBE',                'Transporte',  22000,  2),
    ('Nafta',                        'Transporte',  55000, 14),
    ('Luz y gas',                    'Hogar',       45000, 12),
    ('Internet y celular',           'Hogar',       28000,  8),
    ('Cine y salidas',               'Ocio',        38000, 23),
    ('Gimnasio',                     'Salud',       30000,  4)
  ) as t (descripcion, categoria, base, dia);

  -- Gastos que se repiten cada dos meses.
  insert into public.gastos (user_id, descripcion, monto, categoria, fecha)
  select
    v_uid,
    t.descripcion,
    round(t.base * (1 + 0.02 * (m - 1)) / 100) * 100,
    t.categoria,
    make_date(2026, m, case when m = 12 then least(t.dia, 10) else t.dia end)
  from generate_series(1, 12) as m
  cross join (values
    ('Farmacia',   'Salud', 18000, 19, 0),
    ('Peluquería', 'Otros', 15000, 26, 1)
  ) as t (descripcion, categoria, base, dia, resto)
  where m % 2 = t.resto;

  -- Alquiler (sube en julio).
  insert into public.gastos (user_id, descripcion, monto, categoria, fecha)
  select v_uid, 'Alquiler', case when m < 7 then 380000 else 440000 end, 'Hogar', make_date(2026, m, 5)
  from generate_series(1, 12) as m;

  -- Gastos puntuales del año.
  insert into public.gastos (user_id, descripcion, monto, categoria, fecha) values
    (v_uid, 'Vacaciones de verano',       320000, 'Ocio',       '2026-01-18'),
    (v_uid, 'Útiles y ropa',               90000, 'Otros',      '2026-03-12'),
    (v_uid, 'Service del auto',            95000, 'Transporte', '2026-04-15'),
    (v_uid, 'Arreglo en el departamento', 110000, 'Hogar',      '2026-06-14'),
    (v_uid, 'Vacaciones de invierno',     260000, 'Ocio',       '2026-07-20'),
    (v_uid, 'Consulta médica y estudios',  85000, 'Salud',      '2026-09-09'),
    (v_uid, 'Regalo Día de la Madre',      60000, 'Otros',      '2026-10-17'),
    (v_uid, 'Regalos de Navidad',         140000, 'Otros',      '2026-12-08');

  -- Ahorros: un aporte por mes y uno extra con cada aguinaldo.
  insert into public.ahorros (user_id, descripcion, monto, fecha)
  select v_uid, 'Ahorro mensual', 120000 + (m % 4) * 15000, make_date(2026, m, case when m = 12 then 10 else 28 end)
  from generate_series(1, 12) as m;

  insert into public.ahorros (user_id, descripcion, monto, fecha) values
    (v_uid, 'Ahorro del aguinaldo (junio)',     200000, '2026-06-30'),
    (v_uid, 'Ahorro del aguinaldo (diciembre)', 250000, '2026-12-10');

  -- Servicios (sin fecha de fin).
  insert into public.cuotas (user_id, descripcion, monto, categoria, mes_inicio, total_cuotas) values
    (v_uid, 'Prepaga',           45000, 'Salud',      '2026-01-01', null),
    (v_uid, 'Expensas',          35000, 'Hogar',      '2026-01-01', null),
    (v_uid, 'Agua',               8000, 'Hogar',      '2026-01-01', null),
    (v_uid, 'Seguro del auto',   25000, 'Transporte', '2026-01-01', null),
    (v_uid, 'Netflix y Spotify', 11000, 'Ocio',       '2026-01-01', null);

  -- Cuotas con cantidad fija de pagos.
  insert into public.cuotas (user_id, descripcion, monto, categoria, mes_inicio, total_cuotas) values
    (v_uid, 'Celular (12 cuotas, arrancó en 2025)', 30000, 'Otros',      '2025-09-01', 12),
    (v_uid, 'Notebook',                             25000, 'Otros',      '2026-02-01', 12),
    (v_uid, 'Heladera',                             35000, 'Hogar',      '2026-03-01',  6),
    (v_uid, 'Curso de inglés',                      22000, 'Otros',      '2026-03-01', 10),
    (v_uid, 'Zapatillas',                           18000, 'Otros',      '2026-04-01',  3),
    (v_uid, 'Pasajes vacaciones de invierno',       40000, 'Ocio',       '2026-06-01',  3),
    (v_uid, 'Bicicleta',                            25000, 'Transporte', '2026-10-01',  6);

  -- Un servicio dado de baja: cuenta de enero a mayo (sirve para probar el historial).
  insert into public.cuotas (user_id, descripcion, monto, categoria, mes_inicio, total_cuotas, mes_baja) values
    (v_uid, 'Plan de streaming viejo', 9000, 'Ocio', '2026-01-01', null, '2026-06-01');

  raise notice 'Datos de prueba 2026 cargados para %.', v_correo;
end $$;
