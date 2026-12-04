//lista de las categorías de los gastos.
export const categorias = ['Comida', 'Transporte', 'Hogar', 'Salud', 'Ocio', 'Otros']

// Tipos de ingreso extra (el sueldo mensual fijo se carga aparte).
export const tiposIngreso = ['Aguinaldo', 'Extra', 'Otro']

// Cada categoría tiene su color fijo (en la dona, los chips y las tablas).
// Ninguno es verde a propósito (ese es el color de acento de los botones) ni azul acero
// (ese es el de los ahorros), para que en el Historial no se confundan.
const colores = {
  Comida: '#e0a14f',
  Transporte: '#2fa5b8',
  Hogar: '#9a86bd',
  Salud: '#e0705a',
  Ocio: '#c9679f',
  Otros: '#9a9a92',
}

export function colorCategoria(categoria) {
  return colores[categoria] ?? colores.Otros
}
