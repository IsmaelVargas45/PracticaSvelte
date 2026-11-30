import { mesDe } from './fechas.js'
import { borrarSueldo, guardarSueldo, listarSueldos } from './repositorio.js'

// Los sueldos que rigen desde el comienzo (la migración los deja en enero de 2000).
export const MES_COMIENZO = '2000-01'

class Sueldos {
  lista = $state.raw([])
  cargando = $state(false)
  error = $state('')

  // Del que rige desde más reciente al más viejo.
  ordenados = $derived([...this.lista].sort((a, b) => b.mes_desde.localeCompare(a.mes_desde)))

  // El sueldo de un mes ('AAAA-MM') es el último que empezó a regir en ese mes o antes.
  // Así, cambiar el sueldo de diciembre no toca noviembre.
  vigenteEn(mes) {
    return this.ordenados.find((sueldo) => mesDe(sueldo.mes_desde) <= mes) ?? null
  }

  delMes(mes) {
    return this.vigenteEn(mes)?.monto ?? 0
  }

  async cargar() {
    this.lista = []
    this.cargando = true
    this.error = ''
    try {
      this.lista = await listarSueldos()
    } catch (error) {
      console.error('No se pudo cargar el sueldo:', error)
      this.error = error.message || 'No se pudo cargar el sueldo.'
    } finally {
      this.cargando = false
    }
  }

  // establecer y eliminar dejan que el error llegue al componente.
  async establecer(mes, monto) {
    const guardado = await guardarSueldo(mes, monto)
    this.lista = [...this.lista.filter((sueldo) => sueldo.id !== guardado.id), guardado]
  }

  async eliminar(id) {
    await borrarSueldo(id)
    this.lista = this.lista.filter((sueldo) => sueldo.id !== id)
  }

  vaciar() {
    this.lista = []
    this.error = ''
  }
}

export const sueldos = new Sueldos()
