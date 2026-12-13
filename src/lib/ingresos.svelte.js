import { mensajeDeError } from './errores.js'
import { borrarIngreso, crearIngreso, listarIngresos } from './repositorio.js'

// Ingresos anotados (aguinaldo, extras, etc.). Mismo esquema que gastos.svelte.js.
class Ingresos {
  // $state.raw: la lista solo se reemplaza (nunca se muta por dentro).
  lista = $state.raw([])
  cargando = $state(false)
  error = $state('')

  async cargar() {
    this.lista = []
    this.cargando = true
    this.error = ''
    try {
      this.lista = await listarIngresos()
    } catch (error) {
      console.error('No se pudieron cargar los ingresos:', error)
      this.error = mensajeDeError(error, 'No se pudieron cargar los ingresos.')
    } finally {
      this.cargando = false
    }
  }

  // agregar y eliminar dejan que el error llegue al componente.
  async agregar(datos) {
    const nuevo = await crearIngreso(datos)
    this.lista = [nuevo, ...this.lista]
  }

  async eliminar(id) {
    await borrarIngreso(id)
    this.lista = this.lista.filter((ingreso) => ingreso.id !== id)
  }

  vaciar() {
    this.lista = []
    this.error = ''
  }
}

export const ingresos = new Ingresos()
