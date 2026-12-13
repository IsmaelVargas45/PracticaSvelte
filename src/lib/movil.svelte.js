import { MediaQuery } from 'svelte/reactivity'

// true cuando la pantalla es de celular (mismo corte que usan los estilos de las tablas y tarjetas).
export const movil = new MediaQuery('max-width: 640px')
