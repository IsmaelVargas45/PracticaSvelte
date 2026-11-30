const CLAVE = 'tema'

// Tema de la app ('claro' u 'oscuro'). Aplica data-tema en <html>; los colores
// de cada tema están en app.css. Si la persona nunca eligió, se sigue al sistema.
class Tema {
  actual = $state('claro')

  #manual = false

  iniciar() {
    let guardado = null
    try {
      guardado = localStorage.getItem(CLAVE)
    } catch {
      // sin acceso al almacenamiento (modo privado, por ejemplo): se usa el del sistema
    }

    this.#manual = guardado === 'claro' || guardado === 'oscuro'
    const sistema = matchMedia('(prefers-color-scheme: dark)')
    this.#aplicar(this.#manual ? guardado : sistema.matches ? 'oscuro' : 'claro')

    sistema.addEventListener('change', (evento) => {
      if (!this.#manual) this.#aplicar(evento.matches ? 'oscuro' : 'claro')
    })
  }

  alternar() {
    const nuevo = this.actual === 'oscuro' ? 'claro' : 'oscuro'
    this.#manual = true
    try {
      localStorage.setItem(CLAVE, nuevo)
    } catch {
      // si no se puede guardar, el cambio vale solo para esta visita
    }
    this.#aplicar(nuevo)
  }

  #aplicar(tema) {
    this.actual = tema
    document.documentElement.dataset.tema = tema
  }
}

export const tema = new Tema()
