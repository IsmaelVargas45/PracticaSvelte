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

export function formatearMes(mes) {
  return new Date(`${mes}-15T12:00:00`).toLocaleDateString('es-AR', {
    month: 'long',
    year: 'numeric',
  })
}