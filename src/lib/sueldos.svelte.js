import { mensajeDeError } from './errores.js'
import { mesDe } from './fechas.js'
import { borrarSueldo, guardarSueldo, listarSueldos } from './repositorio.js'

// Cada mes tiene su propio sueldo: no se arrastra de un mes al siguiente.
// En la tabla, mes_desde es el primer día de ese mes ('AAAA-MM-01').
class Sueldos {
  lista = $state.raw([])
  cargando = $state(false)
  error = $state('')

  // El sueldo cargado para un mes ('AAAA-MM'), o null si todavía no se cargó.
  registroDe(mes) {
    return this.lista.find((sueldo) => mesDe(sueldo.mes_desde) === mes) ?? null
  }

  // Monto del mes. Un mes sin sueldo cargado vale 0.
  delMes(mes) {
    return this.registroDe(mes)?.monto ?? 0
  }

  async cargar() {
    this.lista = []
    this.cargando = true
    this.error = ''
    try {
      this.lista = await listarSueldos()
    } catch (error) {
      console.error('No se pudo cargar el sueldo:', error)
      this.error = mensajeDeError(error, 'No se pudo cargar el sueldo.')
    } finally {
      this.cargando = false
    }
  }

  // establecer y eliminar dejan que el error llegue al componente.
  // Si el mes ya tenía sueldo, lo reemplaza.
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
