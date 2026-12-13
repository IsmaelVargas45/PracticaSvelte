<script>
  // Ventana emergente. Usa el elemento nativo <dialog>, que ya se encarga de dejar el
  // resto de la página inactiva, atrapar el foco adentro y cerrarse con Escape.
  // titulo: texto del encabezado. onCerrar: se llama al cerrar (✕, "Cerrar", Escape o tocar afuera).
  let { titulo, onCerrar, children } = $props()

  const id = $props.id()
  let dialogo = $state()

  $effect(() => {
    if (!dialogo) return

    const anterior = document.activeElement
    if (!dialogo.open) dialogo.showModal()

    // Con la ventana abierta no se mueve la página de atrás.
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = overflow
      // Al cerrar, el foco vuelve al botón que la abrió.
      if (anterior instanceof HTMLElement) anterior.focus()
    }
  })

  function alCancelar(evento) {
    // Escape: se cierra desde el estado de la pantalla, no desde el navegador.
    evento.preventDefault()
    onCerrar()
  }

  function alTocar(evento) {
    // Tocar el fondo oscuro (que cuenta como tocar el <dialog> en sí) cierra la ventana.
    if (evento.target === dialogo) onCerrar()
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialogo}
  class="modal"
  aria-labelledby={`${id}-titulo`}
  oncancel={alCancelar}
  onclick={alTocar}
>
  <div class="caja">
    <header>
      <h2 id={`${id}-titulo`}>{titulo}</h2>
      <button type="button" class="cerrar" aria-label="Cerrar" onclick={onCerrar}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
    </header>

    <div class="cuerpo">
      {@render children()}
    </div>

    <footer>
      <button type="button" class="boton" onclick={onCerrar}>Cerrar</button>
    </footer>
  </div>
</dialog>

<style>
  .modal {
    width: min(36rem, calc(100% - 2rem));
    max-width: none;
    max-height: min(88dvh, 46rem);
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--borde);
    border-radius: 1.25rem;
    background: var(--tarjeta);
    color: var(--texto);
    box-shadow: 0 1.5rem 4rem var(--sombra);
  }

  .modal[open] {
    animation: entrar 200ms ease;
  }

  .modal::backdrop {
    background: rgb(0 0 0 / 55%);
  }

  .caja {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    max-height: min(88dvh, 46rem);
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 1.1rem 1.25rem 0.9rem;
    border-bottom: 1px solid var(--borde);
  }

  h2 {
    margin: 0;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 1.35rem;
    font-weight: 500;
    letter-spacing: -0.02em;
  }

  .cerrar {
    display: grid;
    flex: none;
    width: 2.75rem;
    height: 2.75rem;
    place-items: center;
    border: 1px solid var(--borde);
    border-radius: 0.6rem;
    background: var(--campo);
    color: var(--texto);
    cursor: pointer;
  }

  .cuerpo {
    padding: 1.1rem 1.25rem 1.25rem;
    overflow-y: auto;
  }

  footer {
    display: flex;
    justify-content: flex-end;
    padding: 0.8rem 1.25rem calc(0.8rem + env(safe-area-inset-bottom, 0px));
    border-top: 1px solid var(--borde);
  }

  footer .boton {
    min-height: 2.9rem;
  }

  @keyframes entrar {
    from {
      opacity: 0;
      transform: translateY(0.75rem) scale(0.98);
    }
  }

  @keyframes subir {
    from {
      transform: translateY(100%);
    }
  }

  /* Celular: la ventana sube desde abajo y ocupa todo el ancho */
  @media (max-width: 640px) {
    .modal {
      width: 100%;
      margin: auto 0 0;
      border-bottom: 0;
      border-radius: 1.25rem 1.25rem 0 0;
    }

    .modal[open] {
      animation: subir 240ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    footer .boton {
      width: 100%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .modal[open] {
      animation: none;
    }
  }
</style>
