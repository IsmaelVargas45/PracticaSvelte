import { supabase } from './supabase.js'

const COLUMNAS_GASTO = 'id, descripcion, monto, categoria, fecha'
const COLUMNAS_INGRESO = 'id, descripcion, monto, tipo, fecha'
const COLUMNAS_SUELDO = 'id, mes_desde, monto'
const COLUMNAS_AHORRO = 'id, descripcion, monto, fecha'
const COLUMNAS_CUOTA = 'id, descripcion, monto, categoria, mes_inicio, total_cuotas, mes_baja, pausas'

// ---------- Gastos ----------
// user_id no se envía: la base lo completa con auth.uid() (default de la columna).

export async function listarGastos() {
  const { data, error } = await supabase.from('gastos').select(COLUMNAS_GASTO)
  if (error) throw error
  return data
}

export async function crearGasto(datos) {
  const { data, error } = await supabase
    .from('gastos')
    .insert(datos)
    .select(COLUMNAS_GASTO)
    .single()
  if (error) throw error
  return data
}

export async function editarGasto(id, datos) {
  const { data, error } = await supabase
    .from('gastos')
    .update(datos)
    .eq('id', id)
    .select(COLUMNAS_GASTO)
    .single()
  if (error) throw error
  return data
}

export async function borrarGasto(id) {
  const { error } = await supabase.from('gastos').delete().eq('id', id)
  if (error) throw error
}

// ---------- Cuotas y servicios ----------

export async function listarCuotas() {
  const { data, error } = await supabase.from('cuotas').select(COLUMNAS_CUOTA)
  if (error) throw error
  return data
}

export async function crearCuota(datos) {
  const { data, error } = await supabase
    .from('cuotas')
    .insert(datos)
    .select(COLUMNAS_CUOTA)
    .single()
  if (error) throw error
  return data
}

export async function actualizarCuota(id, cambios) {
  const { data, error } = await supabase
    .from('cuotas')
    .update(cambios)
    .eq('id', id)
    .select(COLUMNAS_CUOTA)
    .single()
  if (error) throw error
  return data
}

export async function borrarCuota(id) {
  const { error } = await supabase.from('cuotas').delete().eq('id', id)
  if (error) throw error
}

// ---------- Ingresos (aguinaldo, extras, etc.) ----------

export async function listarIngresos() {
  const { data, error } = await supabase.from('ingresos').select(COLUMNAS_INGRESO)
  if (error) throw error
  return data
}

export async function crearIngreso(datos) {
  const { data, error } = await supabase
    .from('ingresos')
    .insert(datos)
    .select(COLUMNAS_INGRESO)
    .single()
  if (error) throw error
  return data
}

export async function borrarIngreso(id) {
  const { error } = await supabase.from('ingresos').delete().eq('id', id)
  if (error) throw error
}

// ---------- Ahorros (plata que se aparta cada mes) ----------

export async function listarAhorros() {
  const { data, error } = await supabase.from('ahorros').select(COLUMNAS_AHORRO)
  if (error) throw error
  return data
}

export async function crearAhorro(datos) {
  const { data, error } = await supabase
    .from('ahorros')
    .insert(datos)
    .select(COLUMNAS_AHORRO)
    .single()
  if (error) throw error
  return data
}

export async function borrarAhorro(id) {
  const { error } = await supabase.from('ahorros').delete().eq('id', id)
  if (error) throw error
}

// ---------- Sueldos (cada uno rige desde un mes en adelante) ----------

export async function listarSueldos() {
  const { data, error } = await supabase.from('sueldos').select(COLUMNAS_SUELDO)
  if (error) throw error
  return data
}

// mes: 'AAAA-MM'. Si ya había un sueldo que arrancaba ese mismo mes, lo reemplaza.
export async function guardarSueldo(mes, monto) {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session) throw new Error('No hay una sesión activa.')

  const { data, error } = await supabase
    .from('sueldos')
    .upsert(
      { user_id: session.user.id, mes_desde: `${mes}-01`, monto },
      { onConflict: 'user_id,mes_desde' },
    )
    .select(COLUMNAS_SUELDO)
    .single()
  if (error) throw error
  return data
}

export async function borrarSueldo(id) {
  const { error } = await supabase.from('sueldos').delete().eq('id', id)
  if (error) throw error
}
