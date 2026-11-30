import { mesDe } from './fechas.js'

// Un "movimiento" es una fila de la tabla: un gasto (egreso), un ingreso o un ahorro.
// Esto lo comparten Movimientos (el mes) e Historial (todo).

export function filaDeGasto(gasto) {
  return {
    clave: `gasto-${gasto.id}`,
    origen: 'gasto',
    id: gasto.id,
    tipo: 'egreso',
    fecha: gasto.fecha,
    descripcion: gasto.descripcion,
    categoria: gasto.categoria,
    monto: gasto.monto,
  }
}

export function filaDeIngreso(ingreso) {
  return {
    clave: `ingreso-${ingreso.id}`,
    origen: 'ingreso',
    id: ingreso.id,
    tipo: 'ingreso',
    fecha: ingreso.fecha,
    descripcion: ingreso.descripcion,
    categoria: ingreso.tipo,
    monto: ingreso.monto,
  }
}

export function filaDeAhorro(ahorro) {
  return {
    clave: `ahorro-${ahorro.id}`,
    origen: 'ahorro',
    id: ahorro.id,
    tipo: 'ahorro',
    fecha: ahorro.fecha,
    descripcion: ahorro.descripcion,
    categoria: 'Ahorro',
    monto: ahorro.monto,
  }
}

// Para sort(): primero lo más reciente.
export function porFechaReciente(a, b) {
  return b.fecha.localeCompare(a.fecha) || b.id - a.id
}

// Filtros vacíos ('') no filtran. La categoría es de los egresos:
// al elegir una, los ingresos quedan afuera.
export function filtrar(filas, { mes = '', tipo = '', categoria = '' }) {
  return filas.filter(
    (fila) =>
      (!mes || mesDe(fila.fecha) === mes) &&
      (!tipo || fila.tipo === tipo) &&
      (!categoria || (fila.tipo === 'egreso' && fila.categoria === categoria)),
  )
}
