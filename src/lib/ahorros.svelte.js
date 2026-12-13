import { mensajeDeError } from './errores.js'
import { borrarAhorro, crearAhorro, listarAhorros } from './repositorio.js'

// Ahorros anotados (plata que se aparta cada mes). Mismo esquema que gastos.svelte.js.
class Ahorros {
  // $state.raw: la lista solo se reemplaza (nunca se muta por dentro).
  lista = $state.raw([])
  cargando = $state(false)
  error = $state('')

  async cargar() {
    this.lista = []
    this.cargando = true
    this.error = ''
    try {
      this.lista = await listarAhorros()
    } catch (error) {
      console.error('No se pudieron cargar los ahorros:', error)
      this.error = mensajeDeError(error, 'No se pudieron cargar los ahorros.')
    } finally {
      this.cargando = false
    }
  }

  // agregar y eliminar dejan que el error llegue al componente.
  async agregar(datos) {
    const nuevo = await crearAhorro(datos)
    this.lista = [nuevo, ...this.lista]
  }

  async eliminar(id) {
    await borrarAhorro(id)
    this.lista = this.lista.filter((ahorro) => ahorro.id !== id)
  }

  vaciar() {
    this.lista = []
    this.error = ''
  }
}

export const ahorros = new Ahorros()
