import { mensajeDeError } from './errores.js'
import { mesActual, mesDe, mesesEntre, sumarMeses } from './fechas.js'
import { actualizarCuota, borrarCuota, crearCuota, listarCuotas } from './repositorio.js'

// Pausas de una cuota sin fin: cada una va de `desde` (incluido) a `hasta` (no incluido).
// Sin `hasta` sigue pausada. Los meses son 'AAAA-MM', así que se comparan como texto.
function pausadaEn(cuota, mes) {
  return (cuota.pausas ?? []).some((pausa) => mes >= pausa.desde && (!pausa.hasta || mes < pausa.hasta))
}

// Número de cuota que toca en un mes: los meses pausados no cuentan.
function numeroDeCuota(cuota, transcurridos) {
  if (!(cuota.pausas ?? []).length) return transcurridos + 1

  const inicio = mesDe(cuota.mes_inicio)
  let numero = 0
  for (let i = 0; i <= transcurridos; i++) {
    if (!pausadaEn(cuota, sumarMeses(inicio, i))) numero++
  }
  return numero
}

class Cuotas {
  // lista tiene TODAS las cuotas, también las dadas de baja: sirven para calcular los meses
  // anteriores. ordenadas es lo que se muestra: solo las que no se eliminaron.
  lista = $state.raw([])
  cargando = $state(false)
  error = $state('')

  ordenadas = $derived(
    this.lista
      .filter((cuota) => !cuota.mes_baja)
      .sort((a, b) => a.descripcion.localeCompare(b.descripcion, 'es')),
  )

  // Cuotas que se pagan en un mes ('AAAA-MM'), con el número de cuota que toca.
  delMes(mes) {
    if (!mes) return []

    const activas = []
    for (const cuota of this.lista) {
      if (cuota.mes_baja && mes >= mesDe(cuota.mes_baja)) continue

      const transcurridos = mesesEntre(mesDe(cuota.mes_inicio), mes)
      if (transcurridos < 0) continue
      if (cuota.total_cuotas !== null && transcurridos >= cuota.total_cuotas) continue
      if (pausadaEn(cuota, mes)) continue

      activas.push({ ...cuota, numero: numeroDeCuota(cuota, transcurridos) })
    }
    return activas
  }

  // ¿Está desactivada ahora? (tiene una pausa que todavía no se cerró)
  estaPausada(cuota) {
    return (cuota.pausas ?? []).some((pausa) => !pausa.hasta)
  }

  async cargar() {
    this.lista = []
    this.cargando = true
    this.error = ''
    try {
      this.lista = await listarCuotas()
    } catch (error) {
      console.error('No se pudieron cargar las cuotas:', error)
      this.error = mensajeDeError(error, 'No se pudieron cargar las cuotas.')
    } finally {
      this.cargando = false
    }
  }

  // agregar, pausar, reactivar y eliminar dejan que el error llegue al componente.
  async agregar(datos) {
    const nueva = await crearCuota(datos)
    this.lista = [...this.lista, nueva]
  }

  // Desde este mes la cuota deja de contarse. Los meses anteriores no cambian.
  async pausar(id) {
    const cuota = this.#buscar(id)
    const pausas = [...(cuota.pausas ?? []), { desde: mesActual(), hasta: null }]
    await this.#guardar(id, { pausas })
  }

  // Cierra la pausa abierta: desde este mes vuelve a contarse. Los meses pausados siguen sin contar.
  async reactivar(id) {
    const cuota = this.#buscar(id)
    const hoy = mesActual()
    const pausas = (cuota.pausas ?? [])
      .map((pausa) => (pausa.hasta ? pausa : { ...pausa, hasta: hoy }))
      .filter((pausa) => pausa.desde < pausa.hasta) // una pausa de cero meses no sirve
    await this.#guardar(id, { pausas })
  }

  // Desde este mes la cuota deja de contarse y se oculta, pero los meses anteriores se mantienen
  // (si no, desaparecerían del historial y de las gráficas).
  async eliminar(id) {
    const cuota = this.#buscar(id)
    const hoy = mesActual()

    if (hoy <= mesDe(cuota.mes_inicio)) {
      // Todavía no se contó ningún mes anterior: no hay historial que cuidar, se borra de verdad.
      await borrarCuota(id)
      this.lista = this.lista.filter((otra) => otra.id !== id)
      return
    }

    await this.#guardar(id, { mes_baja: `${hoy}-01` })
  }

  vaciar() {
    this.lista = []
    this.error = ''
  }

  #buscar(id) {
    const cuota = this.lista.find((otra) => otra.id === id)
    if (!cuota) throw new Error('No se encontró la cuota.')
    return cuota
  }

  async #guardar(id, cambios) {
    const actualizada = await actualizarCuota(id, cambios)
    this.lista = this.lista.map((cuota) => (cuota.id === id ? actualizada : cuota))
  }
}

export const cuotas = new Cuotas()
