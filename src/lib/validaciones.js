// Validaciones de los formularios. Cada función devuelve '' si el dato está bien,
// o el texto del problema (en español) para mostrarlo con <Aviso>.

export const MAX_DESCRIPCION = 80
export const MAX_NOMBRE = 40
export const MAX_MONTO = 999_999_999.99
export const MAX_CUOTAS = 120
export const MIN_PASSWORD = 6

export function validarDescripcion(texto, nombre = 'La descripción') {
  const limpio = String(texto ?? '').trim()
  if (limpio === '') return `${nombre} no puede estar vacía.`
  if (limpio.length > MAX_DESCRIPCION) return `${nombre} puede tener hasta ${MAX_DESCRIPCION} caracteres.`
  return ''
}

export function validarMonto(valor) {
  if (valor === '' || valor === null || valor === undefined) return 'Ingresá un monto.'
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return 'El monto no es un número válido.'
  if (numero <= 0) return 'El monto debe ser mayor a cero.'
  if (numero > MAX_MONTO) return 'El monto es demasiado grande.'
  // Solo hasta 2 decimales (centavos)
  if (Math.abs(numero * 100 - Math.round(numero * 100)) > 1e-6) {
    return 'El monto puede tener hasta 2 decimales.'
  }
  return ''
}

// Fecha en formato AAAA-MM-DD, que exista en el calendario y sea razonable.
export function validarFecha(fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha ?? ''))) return 'Elegí una fecha válida.'
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const real = new Date(anio, mes - 1, dia)
  const existe = real.getFullYear() === anio && real.getMonth() === mes - 1 && real.getDate() === dia
  if (!existe || anio < 2000 || anio > 2100) return 'Elegí una fecha válida.'
  return ''
}

// Mes en formato AAAA-MM.
export function validarMes(mes) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(mes ?? ''))) return 'Elegí un mes válido.'
  const anio = Number(mes.slice(0, 4))
  if (anio < 2000 || anio > 2100) return 'Elegí un mes válido.'
  return ''
}

// La cantidad de cuotas es opcional (vacío = servicio sin fin).
export function validarTotalCuotas(valor) {
  if (valor === '' || valor === null || valor === undefined) return ''
  const numero = Number(valor)
  if (!Number.isInteger(numero)) return 'La cantidad de cuotas debe ser un número entero.'
  if (numero < 1) return 'La cantidad de cuotas debe ser al menos 1.'
  if (numero > MAX_CUOTAS) return `La cantidad de cuotas no puede superar ${MAX_CUOTAS}.`
  return ''
}

export function validarEmail(email) {
  const limpio = String(email ?? '').trim()
  if (limpio === '') return 'Ingresá tu correo.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpio)) return 'El correo no tiene un formato válido.'
  return ''
}

export function validarPassword(password, { esRegistro = false } = {}) {
  if (!password) return 'Ingresá tu contraseña.'
  if (esRegistro && password.length < MIN_PASSWORD) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`
  }
  return ''
}

// Devuelve el primer problema de la lista (o '' si no hay ninguno).
export function primerError(...problemas) {
  return problemas.find(Boolean) ?? ''
}
