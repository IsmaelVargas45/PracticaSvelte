<script>
  // Tarjeta con un número grande para el dashboard.
  // color: el color de la tarjeta (línea de arriba y degradado).
  // tono: color del número: 'neutro', 'positivo' o 'negativo'.
  // onDetalle (opcional): si se pasa, la tarjeta muestra un botón "Detalle" que la llama.
  let {
    titulo,
    valor,
    detalle = '',
    color = 'var(--texto-secundario)',
    tono = 'neutro',
    onDetalle = null,
  } = $props()
</script>

<article class="indicador {tono}" style:--color={color}>
  <p class="titulo">{titulo}</p>
  <p class="valor">{valor}</p>
  {#if detalle}
    <p class="detalle">{detalle}</p>
  {/if}
  {#if onDetalle}
    <div class="pie">
      <button type="button" class="ver-detalle" aria-label={`Ver el detalle: ${titulo}`} onclick={onDetalle}>
        Detalle
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"
          stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m9 6 6 6-6 6" />
        </svg>
      </button>
    </div>
  {/if}
</article>

<style>
  .indicador {
    position: relative;
    display: flex;
    flex-direction: column; /* el botón "Detalle" queda siempre abajo, aunque la tarjeta se estire */
    gap: 0.35rem;
    padding: 1.1rem 1.25rem;
    overflow: hidden;
    border: 1px solid var(--borde);
    border-radius: 1rem;
    background: linear-gradient(
      160deg,
      color-mix(in srgb, var(--color) 12%, var(--campo)),
      var(--campo) 70%
    );
  }

  /* Línea de color arriba de la tarjeta */
  .indicador::before {
    content: '';
    position: absolute;
    inset: 0 0 auto;
    height: 3px;
    background: var(--color);
  }

  p {
    margin: 0;
  }

  .titulo {
    color: var(--texto-secundario);
    font-size: 0.84rem;
    font-weight: 650;
  }

  /* Los montos siempre a la derecha */
  .valor {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: clamp(1.35rem, 3vw, 1.65rem);
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
    text-align: right;
  }

  .detalle {
    color: var(--texto-secundario);
    font-size: 0.8rem;
    text-align: right;
  }

  /* Pie de la tarjeta: el botón "Detalle" queda abajo a la derecha, aunque la tarjeta se estire */
  .pie {
    display: flex;
    justify-content: flex-end;
    margin-top: auto;
    padding-top: 0.5rem;
  }

  .ver-detalle {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    min-height: 2.25rem;
    padding: 0.3rem 0.7rem;
    border: 1px solid color-mix(in srgb, var(--color) 45%, var(--borde));
    border-radius: 999px;
    background: color-mix(in srgb, var(--color) 10%, transparent);
    color: var(--texto);
    font-size: 0.8rem;
    font-weight: 650;
    cursor: pointer;
    transition: background 150ms ease, border-color 150ms ease;
  }

  .ver-detalle:hover {
    border-color: var(--color);
    background: color-mix(in srgb, var(--color) 22%, transparent);
  }

  .positivo .valor {
    color: var(--naranja);
  }

  .negativo .valor {
    color: var(--error);
  }

  /* Celular: tarjeta más compacta */
  @media (max-width: 640px) {
    .indicador {
      gap: 0.2rem;
      padding: 0.75rem 0.8rem;
    }

    .titulo {
      font-size: 0.74rem;
    }

    .valor {
      font-size: 1.1rem;
    }

    .detalle {
      font-size: 0.7rem;
    }
  }
</style>
