<script>
  // Tarjeta con un número grande para el dashboard.
  // color: el color de la tarjeta (línea de arriba y degradado).
  // tono: color del número: 'neutro', 'positivo' o 'negativo'.
  let { titulo, valor, detalle = '', color = 'var(--texto-secundario)', tono = 'neutro' } = $props()
</script>

<article class="indicador {tono}" style:--color={color}>
  <p class="titulo">{titulo}</p>
  <p class="valor">{valor}</p>
  {#if detalle}
    <p class="detalle">{detalle}</p>
  {/if}
</article>

<style>
  .indicador {
    position: relative;
    display: grid;
    align-content: start; /* si la tarjeta se estira, el contenido no se desparrama */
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

  .positivo .valor {
    color: var(--naranja);
  }

  .negativo .valor {
    color: var(--error);
  }
</style>
