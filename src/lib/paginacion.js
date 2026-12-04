// Corta una lista en páginas. Si la página pedida ya no existe (por ejemplo, después de
// borrar o de filtrar), devuelve la última que sí existe.
export function paginar(filas, pagina, porPagina) {
  const totalPaginas = Math.max(1, Math.ceil(filas.length / porPagina))
  const actual = Math.min(Math.max(pagina, 1), totalPaginas)
  const inicio = (actual - 1) * porPagina

  return {
    filas: filas.slice(inicio, inicio + porPagina),
    pagina: actual,
    totalPaginas,
    total: filas.length,
    desde: filas.length === 0 ? 0 : inicio + 1,
    hasta: Math.min(inicio + porPagina, filas.length),
  }
}
