// Los meses se manejan como texto 'AAAA-MM' (es lo que entrega <input type="month">).

export function mesActual() {
  return new Date().toLocaleDateString('en-CA').slice(0, 7)
}

export function mesDe(fecha) {
  return fecha.slice(0, 7)
}

// Cantidad de meses entre dos meses 'AAAA-MM'. Negativa si hasta es anterior a desde.
export function mesesEntre(desde, hasta) {
  const [anioDesde, mesDesde] = desde.split('-').map(Number)
  const [anioHasta, mesHasta] = hasta.split('-').map(Number)
  return (anioHasta - anioDesde) * 12 + (mesHasta - mesDesde)
}

// Mes 'AAAA-MM' que queda cantidad meses después (o antes, si es negativa).
export function sumarMeses(mes, cantidad) {
  const [anio, numero] = mes.split('-').map(Number)
  const total = anio * 12 + (numero - 1) + cantidad
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`
}

// 'AAAA-MM' -> 'Diciembre 2026' (para el selector de mes).
export function nombreMes(mes) {
  const texto = new Date(`${mes}-15T12:00:00`).toLocaleDateString('es-AR', {
    month: 'long',
    year: 'numeric',
  })
  return (texto.charAt(0).toUpperCase() + texto.slice(1)).replace(' de ', ' ')
}

// 'AAAA-MM' -> 'diciembre' (solo el nombre del mes, en minúscula).
export function soloMes(mes) {
  return new Date(`${mes}-15T12:00:00`).toLocaleDateString('es-AR', { month: 'long' })
}

// Fecha ('AAAA-MM-DD') con la que arrancan los formularios: hoy si se mira el mes actual,
// o el primer día del mes elegido si se mira otro.
export function fechaDelMes(mes) {
  return mes === mesActual() ? new Date().toLocaleDateString('en-CA') : `${mes}-01`
}

export function formatearMes(mes) {
  return new Date(`${mes}-15T12:00:00`).toLocaleDateString('es-AR', {
    month: 'long',
    year: 'numeric',
  })
}