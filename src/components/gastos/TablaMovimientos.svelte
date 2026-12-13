<script>
  import { colorCategoria } from '../../lib/categorias.js'
  import { formatearFecha, formatearMoneda } from '../../lib/formato.js'

  // filas: ver lib/movimientos.js. Solo los gastos y los ingresos anotados se pueden
  // eliminar; el sueldo y las cuotas se manejan en otro lado. Editar es opcional y
  // solo aplica a gastos. Sin onEliminar la tabla es de solo lectura (sin acciones).
  const etiquetasTipo = { ingreso: 'Ingreso', egreso: 'Gasto', ahorro: 'Ahorro' }
  const signos = { ingreso: '+ ', egreso: '− ', ahorro: '' }
  const eliminables = ['gasto', 'ingreso', 'ahorro']

  // Cada fila lleva un color suave: el de su categoría si es un gasto, verde si es un ingreso
  // y azul si es un ahorro (los mismos colores de la gráfica y las tarjetas del Resumen).
  function colorFila(fila) {
    if (fila.tipo === 'egreso') return colorCategoria(fila.categoria)
    return fila.tipo === 'ingreso' ? 'var(--naranja)' : 'var(--ahorro)'
  }

  let { filas, onEliminar, onEditar, vacio = 'No hay movimientos en este mes.' } = $props()
</script>

<!-- Editar y eliminar (si corresponde). En el celular van como íconos para ocupar poco lugar. -->
{#snippet acciones(fila, compacto)}
  {#if eliminables.includes(fila.origen)}
    <div class="botones">
      {#if onEditar && fila.origen === 'gasto'}
        <button
          type="button"
          class="editar"
          class:icono={compacto}
          aria-label={`Editar ${fila.descripcion}`}
          title="Editar"
          onclick={() => onEditar(fila)}
        >
          {#if compacto}
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          {:else}
            Editar
          {/if}
        </button>
      {/if}
      <button
        type="button"
        class:icono={compacto}
        aria-label={`Eliminar ${fila.descripcion}`}
        title="Eliminar"
        onclick={() => onEliminar(fila)}
      >
        {#if compacto}
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M3 6h18" />
            <path d="M8 6V4h8v2" />
            <path d="M19 6l-1 14H6L5 6" />
            <path d="M10 11v6M14 11v6" />
          </svg>
        {:else}
          Eliminar
        {/if}
      </button>
    </div>
  {/if}
{/snippet}

{#if filas.length === 0}
  <p class="vacio">{vacio}</p>
{:else}
  <!-- Pantallas grandes: tabla -->
  <div class="contenedor">
    <table>
      <thead>
        <tr>
          <th scope="col">Fecha</th>
          <th scope="col">Descripción</th>
          <th scope="col">Tipo</th>
          <th scope="col" class="centro">Categoría</th>
          <th scope="col" class="monto">Monto</th>
          {#if onEliminar}
            <th scope="col"><span class="solo-lectores">Acciones</span></th>
          {/if}
        </tr>
      </thead>
      <tbody>
        {#each filas as fila (fila.clave)}
          <tr style:--fila={colorFila(fila)}>
            <td>{fila.fecha ? formatearFecha(fila.fecha) : 'Mensual'}</td>
            <td class="descripcion">{fila.descripcion}</td>
            <td>
              <span class="tipo {fila.tipo}">{etiquetasTipo[fila.tipo]}</span>
            </td>
            <td class="centro">{fila.tipo === 'ahorro' ? '—' : fila.categoria}</td>
            <td class="monto" class:ingreso={fila.tipo === 'ingreso'}>
              {signos[fila.tipo]}{formatearMoneda(fila.monto)}
            </td>
            {#if onEliminar}
              <td class="acciones">{@render acciones(fila, false)}</td>
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <!-- Celular: una tarjeta por movimiento, solo con lo importante -->
  <ul class="tarjetas">
    {#each filas as fila (fila.clave)}
      <li class="tarjeta-movimiento" style:--fila={colorFila(fila)}>
        <div class="principal">
          <span class="nombre">{fila.descripcion}</span>
          <span class="importe" class:ingreso={fila.tipo === 'ingreso'}>
            {signos[fila.tipo]}{formatearMoneda(fila.monto)}
          </span>
        </div>

        <div class="detalle">
          <span class="fecha">{fila.fecha ? formatearFecha(fila.fecha) : 'Mensual'}</span>

          <span class="tipo">{etiquetasTipo[fila.tipo]}</span>
          {#if fila.tipo !== 'ahorro' && fila.categoria}
            <span class="subtipo">{fila.categoria}</span>
          {/if}

          {#if onEliminar}
            <div class="acciones-tarjeta">{@render acciones(fila, true)}</div>
          {/if}
        </div>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .contenedor {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.88rem;
  }

  th,
  td {
    padding: 0.7rem 0.6rem;
    border-bottom: 1px solid var(--borde);
    text-align: left;
    white-space: nowrap;
  }

  th {
    color: var(--texto-secundario);
    font-size: 0.78rem;
    font-weight: 650;
  }

  /* Cada fila lleva solo un fondo suave del color de su tipo */
  tbody tr {
    background: color-mix(in srgb, var(--fila) 9%, transparent);
    transition: background 120ms ease;
  }

  /* Al pasar el mouse la fila se resalta */
  tbody tr:hover {
    background: color-mix(in srgb, var(--fila) 24%, transparent);
  }

  .descripcion {
    min-width: 9rem;
    white-space: normal;
  }

  .centro {
    text-align: center;
  }

  /* Montos siempre a la derecha */
  .monto {
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    text-align: right;
  }

  td.monto.ingreso {
    color: var(--naranja);
  }

  /* El tipo es la etiqueta resaltada, con el color de su fila */
  .tipo {
    display: inline-block;
    padding: 0.25rem 0.8rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--fila) 32%, var(--campo));
    color: var(--texto);
    font-size: 0.82rem;
    font-weight: 650;
  }

  .botones {
    display: flex;
    justify-content: flex-end;
    gap: 0.4rem;
  }

  /* Eliminar va en rojo y Editar en verde: fondo suave y borde del color; al pasar el mouse se rellenan */
  button {
    --color: var(--error);

    min-height: 2.4rem;
    padding: 0.4rem 0.7rem;
    border: 1px solid color-mix(in srgb, var(--color) 45%, transparent);
    border-radius: 0.45rem;
    background: color-mix(in srgb, var(--color) 14%, var(--tarjeta));
    color: var(--color);
    font-size: 0.78rem;
    font-weight: 700;
    cursor: pointer;
  }

  button.editar {
    --color: var(--naranja);
  }

  button:hover {
    border-color: var(--color);
    background: var(--color);
    color: var(--sobre-acento);
  }

  .vacio {
    margin: 0;
    color: var(--texto-secundario);
  }

  .solo-lectores {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  /* Las tarjetas solo existen en el celular */
  .tarjetas {
    display: none;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tarjeta-movimiento {
    display: grid;
    gap: 0.45rem;
    padding: 0.8rem 0.9rem;
    border: 1px solid color-mix(in srgb, var(--fila) 30%, var(--borde));
    border-radius: 0.85rem;
    background: color-mix(in srgb, var(--fila) 10%, var(--campo));
  }

  /* Descripción a la izquierda, monto a la derecha */
  .principal {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.15rem 0.75rem;
  }

  /* Un nombre corto comparte la línea con el monto; uno largo hace que el monto baje, a la derecha */
  .nombre {
    max-width: 100%;
    font-size: 0.95rem;
    font-weight: 650;
    overflow-wrap: break-word;
  }

  .importe {
    flex: none;
    margin-left: auto;
    font-size: 1rem;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    text-align: right;
  }

  .importe.ingreso {
    color: var(--naranja);
  }

  /* Fecha, categoría o tipo y acciones en una sola línea (bajan si no entran) */
  .detalle {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem 0.6rem;
  }

  .fecha,
  .subtipo {
    color: var(--texto-secundario);
    font-size: 0.8rem;
    font-variant-numeric: tabular-nums;
  }

  .acciones-tarjeta {
    margin-left: auto;
  }

  /* En el celular no hay mouse: la tarjeta se resalta mientras se toca */
  .tarjeta-movimiento:active {
    background: color-mix(in srgb, var(--fila) 22%, var(--campo));
  }

  /* Botones de solo ícono (más grandes para tocarlos con el dedo) */
  button.icono {
    display: grid;
    width: 2.75rem;
    min-height: 2.75rem;
    padding: 0;
    place-items: center;
  }

  button.icono svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (max-width: 640px) {
    .contenedor {
      display: none;
    }

    .tarjetas {
      display: grid;
      gap: 0.6rem;
    }
  }
</style>
