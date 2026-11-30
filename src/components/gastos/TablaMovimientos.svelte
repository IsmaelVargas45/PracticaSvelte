<script>
  import { formatearFecha, formatearMoneda } from '../../lib/formato.js'
  import EtiquetaCategoria from '../ui/EtiquetaCategoria.svelte'

  // filas: ver lib/movimientos.js. Solo los gastos y los ingresos anotados se pueden
  // eliminar; el sueldo y las cuotas se manejan en otro lado. Editar es opcional y
  // solo aplica a gastos. Sin onEliminar la tabla es de solo lectura (sin acciones).
  const etiquetasTipo = { ingreso: 'Ingreso', egreso: 'Egreso', ahorro: 'Ahorro' }
  const signos = { ingreso: '+ ', egreso: '− ', ahorro: '' }
  const eliminables = ['gasto', 'ingreso', 'ahorro']

  let { filas, onEliminar, onEditar, vacio = 'No hay movimientos en este mes.' } = $props()
</script>

{#if filas.length === 0}
  <p class="vacio">{vacio}</p>
{:else}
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
          <tr>
            <td>{fila.fecha ? formatearFecha(fila.fecha) : 'Mensual'}</td>
            <td class="descripcion">{fila.descripcion}</td>
            <td>
              <span class="tipo {fila.tipo}">{etiquetasTipo[fila.tipo]}</span>
            </td>
            <td class="centro">
              {#if fila.tipo === 'egreso'}
                <EtiquetaCategoria categoria={fila.categoria} />
              {:else if fila.tipo === 'ingreso'}
                {fila.categoria}
              {:else}
                —
              {/if}
            </td>
            <td class="monto" class:ingreso={fila.tipo === 'ingreso'}>
              {signos[fila.tipo]}{formatearMoneda(fila.monto)}
            </td>
            {#if onEliminar}
              <td class="acciones">
                {#if eliminables.includes(fila.origen)}
                  <div class="botones">
                    {#if onEditar && fila.origen === 'gasto'}
                      <button
                        type="button"
                        class="editar"
                        aria-label={`Editar ${fila.descripcion}`}
                        onclick={() => onEditar(fila)}
                      >
                        Editar
                      </button>
                    {/if}
                    <button
                      type="button"
                      aria-label={`Eliminar ${fila.descripcion}`}
                      onclick={() => onEliminar(fila)}
                    >
                      Eliminar
                    </button>
                  </div>
                {/if}
              </td>
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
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

  .tipo {
    display: inline-block;
    padding: 0.15rem 0.6rem;
    border-radius: 999px;
    background: var(--campo);
    color: var(--texto-secundario);
    font-size: 0.75rem;
    font-weight: 700;
  }

  .tipo.ingreso {
    background: color-mix(in srgb, var(--naranja) 18%, var(--campo));
    color: var(--naranja);
  }

  .tipo.ahorro {
    background: color-mix(in srgb, var(--texto) 12%, var(--campo));
    color: var(--texto);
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
</style>