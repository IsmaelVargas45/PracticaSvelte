<script>
  import { mensajeDeError } from '../../lib/errores.js'
  import { onMount } from 'svelte'
  import { ahorros } from '../../lib/ahorros.svelte.js'
  import { cuotas } from '../../lib/cuotas.svelte.js'
  import { gastos } from '../../lib/gastos.svelte.js'
  import { ingresos } from '../../lib/ingresos.svelte.js'
  import { sueldos } from '../../lib/sueldos.svelte.js'
  import { sesion } from '../../lib/sesion.svelte.js'
  import Aviso from '../ui/Aviso.svelte'
  import BotonTema from '../ui/BotonTema.svelte'
  import SelectorMes from '../ui/SelectorMes.svelte'
  import Cuotas from './Cuotas.svelte'
  import Historial from './Historial.svelte'
  import Movimientos from './Movimientos.svelte'
  import Resumen from './Resumen.svelte'

  const pantallas = [
    { id: 'resumen', etiqueta: 'Resumen' },
    { id: 'movimientos', etiqueta: 'Movimientos' },
    { id: 'historial', etiqueta: 'Historial' },
    { id: 'cuotas', etiqueta: 'Cuotas' },
  ]

  let actual = $state('resumen')
  let errorSesion = $state('')

  // El mes elegido solo cuenta en Resumen y Movimientos; en las otras pantallas no se muestra.
  let mostrarMes = $derived(actual === 'resumen' || actual === 'movimientos')

  let inicial = $derived((sesion.nombre || sesion.usuario?.email || '?').charAt(0).toUpperCase())

  // Los datos se cargan una sola vez al entrar y se vacían al salir
  
  onMount(() => {// (este componente se desmonta cuando se cierra la sesión).
    void gastos.cargar()
    void cuotas.cargar()
    void ingresos.cargar()
    void ahorros.cargar()
    void sueldos.cargar()

    return () => {
      gastos.vaciar()
      cuotas.vaciar()
      ingresos.vaciar()
      ahorros.vaciar()
      sueldos.vaciar()
    }
  })

  async function salir() {
    errorSesion = ''
    try {
      await sesion.cerrarSesion()
    } catch (error) {
      console.error('No se pudo cerrar la sesión:', error)
      errorSesion = mensajeDeError(error, 'No se pudo cerrar la sesión.')
    }
  }
</script>

<div class="tablero">
  <header class="superior">
    <div class="saludo">
      <p class="marca">Gestor de gastos</p>
      <h1>
        {#if sesion.nombre}
          Hola, <span>{sesion.nombre}</span>
        {:else}
          Hola de nuevo
        {/if}
      </h1>
      <p class="correo">{sesion.usuario?.email}</p>
    </div>

    {#if mostrarMes}
      <div class="mes">
        <SelectorMes />
      </div>
    {/if}

    <div class="cuenta">
      <span class="avatar" aria-hidden="true">{inicial}</span>
      <BotonTema />
      <button class="salir" type="button" aria-label="Cerrar sesión" title="Cerrar sesión" onclick={salir}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5M21 12H9" />
        </svg>
        <span class="texto-salir">Cerrar sesión</span>
      </button>
    </div>
  </header>

  {#if errorSesion}
    <Aviso tipo="error">{errorSesion}</Aviso>
  {/if}

  <nav class="pestanas" aria-label="Secciones principales">
    {#each pantallas as pantalla (pantalla.id)}
      <button
        type="button"
        class:activa={actual === pantalla.id}
        aria-current={actual === pantalla.id ? 'page' : undefined}
        onclick={() => (actual = pantalla.id)}
      >
        {pantalla.etiqueta}
      </button>
    {/each}
  </nav>

  <main>
    {#if actual === 'resumen'}
      <Resumen />
    {:else if actual === 'movimientos'}
      <Movimientos onVerHistorial={() => (actual = 'historial')} />
    {:else if actual === 'historial'}
      <Historial />
    {:else}
      <Cuotas />
    {/if}
  </main>
</div>

<style>
  .tablero {
    padding-block: 1.5rem 3rem;
  }

  /* Tres columnas: saludo a la izquierda, el mes en el centro y la cuenta a la derecha */
  .superior {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: 1rem;
    margin-bottom: 1.5rem;
  }

  .saludo {
    grid-column: 1;
  }

  .mes {
    grid-column: 2;
  }

  .cuenta {
    grid-column: 3;
    justify-self: end;
  }

  .marca {
    margin: 0 0 0.3rem;
    color: var(--naranja);
    font-size: 0.72rem;
    font-weight: 800;
    letter-spacing: 0.13em;
    text-transform: uppercase;
  }

  h1 {
    margin: 0;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: clamp(1.9rem, 6vw, 2.6rem);
    font-weight: 500;
    letter-spacing: -0.04em;
    line-height: 1.1;
  }

  h1 span {
    color: var(--naranja);
    font-style: italic;
  }

  .correo {
    margin: 0.4rem 0 0;
    color: var(--texto-secundario);
    font-size: 0.85rem;
    overflow-wrap: anywhere;
  }

  .cuenta {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  .avatar {
    display: grid;
    width: 2.5rem;
    height: 2.5rem;
    place-items: center;
    border-radius: 50%;
    background: var(--naranja);
    color: var(--sobre-acento);
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 1.1rem;
    font-weight: 700;
  }

  .salir {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    min-height: 2.5rem;
    padding: 0.4rem 0.8rem;
    white-space: nowrap;
    border: 1px solid transparent;
    border-radius: 0.55rem;
    background: transparent;
    color: var(--texto-secundario);
    font-size: 0.85rem;
    font-weight: 650;
    cursor: pointer;
  }

  .salir svg {
    display: none;
  }

  .salir:hover {
    border-color: var(--borde);
    background: var(--tarjeta);
    color: var(--texto);
  }

  .pestanas {
    display: flex;
    gap: 0.35rem;
    margin-bottom: 1.25rem;
    padding: 0.3rem;
    border: 1px solid var(--borde);
    border-radius: 0.75rem;
    background: var(--tarjeta);
  }

  .pestanas button {
    flex: 1;
    min-height: 2.8rem;
    padding: 0.5rem 0.9rem;
    border: 0;
    border-radius: 0.5rem;
    background: transparent;
    color: var(--texto-secundario);
    font-weight: 650;
    cursor: pointer;
  }

  .pestanas button:hover {
    color: var(--texto);
  }

  .pestanas button.activa {
    background: var(--texto);
    color: var(--fondo);
  }

  main {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  /* Pantallas medianas y angostas: saludo y cuenta arriba, el mes en su propia fila */
  @media (max-width: 900px) {
    .superior {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        'saludo cuenta'
        'mes mes';
    }

    .saludo {
      grid-area: saludo;
    }

    .cuenta {
      grid-area: cuenta;
    }

    .mes {
      grid-area: mes;
      justify-self: center;
      width: 100%;
      /* El aviso "Volver al mes actual" cuelga debajo del selector: se deja lugar */
      padding-bottom: 0.9rem;
    }
  }

  /* Celular: el encabezado y las pestañas ganan tamaño para acompañar a las tarjetas de abajo.
     "Cerrar sesión" pasa a ser un ícono para que el saludo y el correo tengan lugar de sobra. */
  @media (max-width: 640px) {
    .tablero {
      padding-top: 1.25rem;
    }

    .superior {
      gap: 0.85rem;
      margin-bottom: 1.25rem;
    }

    .marca {
      margin-bottom: 0.4rem;
      font-size: 0.78rem;
      letter-spacing: 0.1em;
    }

    h1 {
      font-size: 2.1rem;
    }

    .correo {
      margin-top: 0.5rem;
      font-size: 0.92rem;
    }

    .cuenta {
      gap: 0.45rem;
    }

    .avatar {
      width: 2.75rem;
      height: 2.75rem;
      font-size: 1.15rem;
    }

    .salir {
      justify-content: center;
      width: 2.75rem;
      min-height: 2.75rem;
      padding: 0;
      border-color: var(--borde);
      background: var(--tarjeta);
    }

    .salir svg {
      display: block;
    }

    .texto-salir {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    .pestanas {
      gap: 0.25rem;
      margin-bottom: 1.25rem;
      padding: 0.35rem;
    }

    .pestanas button {
      min-height: 3.1rem;
      padding: 0.5rem 0.1rem;
      /* Crece con el ancho de la pantalla, pero "Movimientos" siempre entra completo */
      font-size: clamp(0.78rem, 3.4vw, 0.92rem);
    }
  }
</style>