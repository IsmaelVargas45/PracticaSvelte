<script>
  import { mesActual, nombreMes, sumarMeses } from '../../lib/fechas.js'
  import { periodo } from '../../lib/periodo.svelte.js'

  // Campo de mes escondido: solo sirve para abrir el calendario nativo y saltar a un mes lejano.
  let campo = $state()

  let esActual = $derived(periodo.mes === mesActual())

  function mover(cantidad) {
    periodo.mes = sumarMeses(periodo.mes, cantidad)
  }

  function abrirCalendario() {
    try {
      campo?.showPicker()
    } catch {
      // navegadores sin showPicker: las flechas siguen funcionando
    }
  }

  function teclas(evento) {
    if (evento.key === 'ArrowLeft') mover(-1)
    else if (evento.key === 'ArrowRight') mover(1)
    else return
    evento.preventDefault()
  }
</script>

<div class="selector">
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div class="barra" role="group" aria-label="Elegir mes" onkeydown={teclas}>
    <button class="flecha" type="button" aria-label="Mes anterior" onclick={() => mover(-1)}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>

    <button
      class="mes"
      type="button"
      title="Elegir otro mes"
      aria-live="polite"
      onclick={abrirCalendario}
    >
      {nombreMes(periodo.mes)}
    </button>

    <input
      class="oculto"
      type="month"
      tabindex="-1"
      aria-hidden="true"
      bind:value={periodo.mes}
      bind:this={campo}
    />

    <button class="flecha" type="button" aria-label="Mes siguiente" onclick={() => mover(1)}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M9 5l7 7-7 7" />
      </svg>
    </button>
  </div>

  {#if !esActual}
    <button class="hoy" type="button" onclick={() => (periodo.mes = mesActual())}>
      Volver al mes actual
    </button>
  {/if}
</div>

<style>
  .selector {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
  }

  .barra {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.25rem;
    width: 20rem;
    max-width: 100%;
    padding: 0.3rem;
    border: 1px solid var(--borde);
    border-radius: 0.95rem;
    background: var(--tarjeta);
  }

  button {
    border: 0;
    background: transparent;
    color: var(--texto);
    cursor: pointer;
  }

  .flecha {
    display: grid;
    flex: none;
    width: 2.9rem;
    height: 2.9rem;
    place-items: center;
    border-radius: 0.65rem;
    color: var(--texto-secundario);
    transition: background 150ms ease, color 150ms ease;
  }

  .flecha svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .flecha:hover {
    background: var(--campo);
    color: var(--texto);
  }

  .flecha:active {
    background: color-mix(in srgb, var(--naranja) 16%, var(--campo));
    color: var(--naranja);
  }

  /* El mes va en el medio, en grande */
  .mes {
    flex: 1;
    min-width: 0;
    min-height: 2.9rem;
    padding: 0 0.5rem;
    border-radius: 0.65rem;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: clamp(1.1rem, 4.5vw, 1.3rem);
    letter-spacing: -0.01em;
    text-align: center;
    white-space: nowrap;
  }

  .mes:hover {
    background: var(--campo);
  }

  /* Sin esto el campo se vería: se saca del flujo y se deja invisible, debajo del mes */
  .oculto {
    position: absolute;
    bottom: 0;
    left: 50%;
    width: 1px;
    min-height: 0;
    height: 1px;
    padding: 0;
    border: 0;
    opacity: 0;
    pointer-events: none;
  }

  /* Cuelga debajo de la barra sin ocupar lugar, así el encabezado no cambia de alto */
  .hoy {
    position: absolute;
    top: calc(100% + 0.15rem);
    left: 50%;
    transform: translateX(-50%);
    white-space: nowrap;
    padding: 0.2rem 0.5rem;
    border-radius: 0.4rem;
    color: var(--naranja);
    font-size: 0.82rem;
    font-weight: 700;
  }

  .hoy:hover {
    text-decoration: underline;
  }

  @media (prefers-reduced-motion: reduce) {
    .flecha {
      transition: none;
    }
  }
</style>
