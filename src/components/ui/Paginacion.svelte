<script>
  // resultado: lo que devuelve paginar() de lib/paginacion.js.
  // onCambiar recibe el número de la página a la que hay que ir.
  let { resultado, onCambiar } = $props()
</script>

{#if resultado.totalPaginas > 1}
  <nav class="paginacion" aria-label="Paginación">
    <p class="rango">{resultado.desde}–{resultado.hasta} de {resultado.total}</p>

    <div class="controles">
      <button
        class="boton secundario"
        type="button"
        disabled={resultado.pagina === 1}
        onclick={() => onCambiar(resultado.pagina - 1)}
      >
        Anterior
      </button>

      <span class="pagina" aria-current="page">
        Página {resultado.pagina} de {resultado.totalPaginas}
      </span>

      <button
        class="boton secundario"
        type="button"
        disabled={resultado.pagina === resultado.totalPaginas}
        onclick={() => onCambiar(resultado.pagina + 1)}
      >
        Siguiente
      </button>
    </div>
  </nav>
{/if}

<style>
  .paginacion {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem 1rem;
    margin-top: 1rem;
  }

  .rango {
    margin: 0;
    color: var(--texto-secundario);
    font-size: 0.85rem;
    font-variant-numeric: tabular-nums;
  }

  .controles {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  .pagina {
    font-size: 0.85rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  /* El .boton global usa cursor "wait" cuando está deshabilitado (es para guardar); acá no */
  .controles :global(.boton:disabled) {
    cursor: not-allowed;
    opacity: 0.45;
  }

  @media (max-width: 480px) {
    .paginacion {
      flex-direction: column-reverse;
      align-items: stretch;
      text-align: center;
    }

    .controles {
      justify-content: space-between;
    }
  }
</style>
