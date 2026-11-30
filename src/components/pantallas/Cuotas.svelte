<script>
  import { categorias } from '../../lib/categorias.js'
  import { cuotas } from '../../lib/cuotas.svelte.js'
  import { formatearMes, mesActual, mesDe } from '../../lib/fechas.js'
  import { formatearMoneda } from '../../lib/formato.js'
  import Aviso from '../ui/Aviso.svelte'
  import EtiquetaCategoria from '../ui/EtiquetaCategoria.svelte'
  import SelectorCategoria from '../ui/SelectorCategoria.svelte'
  import Tarjeta from '../ui/Tarjeta.svelte'

  const hoy = mesActual()

  let descripcion = $state('')
  let monto = $state('')
  let categoria = $state(categorias[0])
  let mesInicio = $state(hoy)
  let totalCuotas = $state(null)
  let error = $state('')
  let guardando = $state(false)
  let errorAccion = $state('')
  let campoDescripcion = $state()

  // id de cada cuota que se paga este mes -> número de cuota que toca
  let numeroEsteMes = $derived(new Map(cuotas.delMes(hoy).map((c) => [c.id, c.numero])))

  async function enviar(event) {
    event.preventDefault()
    error = ''
    guardando = true

    try {
      await cuotas.agregar({
        descripcion: descripcion.trim(),
        monto: Number(monto),
        categoria,
        mes_inicio: `${mesInicio}-01`,
        total_cuotas: totalCuotas ? Number(totalCuotas) : null,
      })
      descripcion = ''
      monto = ''
      totalCuotas = null
      campoDescripcion?.focus()
    } catch (errorGuardado) {
      console.error('No se pudo guardar la cuota:', errorGuardado)
      error = errorGuardado.message || 'No se pudo guardar la cuota.'
    } finally {
      guardando = false
    }
  }

  async function eliminar(id) {
    if (!confirm('¿Seguro que querés eliminar esta cuota? Desde este mes ya no se cuenta, pero los meses anteriores se mantienen en tu historial.')) return

    errorAccion = ''
    try {
      await cuotas.eliminar(id)
    } catch (errorEliminar) {
      console.error('No se pudo eliminar la cuota:', errorEliminar)
      errorAccion = errorEliminar.message || 'No se pudo eliminar la cuota.'
    }
  }

  // Solo para las cuotas sin fin: desactivarla (deja de contarse desde este mes) o volver a activarla.
  async function alternarPausa(cuota) {
    errorAccion = ''
    try {
      if (cuotas.estaPausada(cuota)) await cuotas.reactivar(cuota.id)
      else await cuotas.pausar(cuota.id)
    } catch (errorPausa) {
      console.error('No se pudo cambiar el estado de la cuota:', errorPausa)
      errorAccion = errorPausa.message || 'No se pudo cambiar el estado de la cuota.'
    }
  }
</script>

<Tarjeta titulo="Nueva cuota o servicio">
  <form onsubmit={enviar}>
    <div class="fila-principal">
      <div class="campo descripcion">
        <label for="cuota-descripcion">Descripción</label>
        <input
          id="cuota-descripcion"
          type="text"
          placeholder="Ej: Heladera en cuotas"
          maxlength="80"
          bind:value={descripcion}
          bind:this={campoDescripcion}
          required
          disabled={guardando}
        />
      </div>

      <div class="campo">
        <label for="cuota-monto">Monto mensual</label>
        <div class="monto">
          <span class="prefijo" aria-hidden="true">$</span>
          <input
            id="cuota-monto"
            type="number"
            min="0.01"
            step="0.01"
            inputmode="decimal"
            placeholder="0,00"
            bind:value={monto}
            required
            disabled={guardando}
          />
        </div>
      </div>

      <div class="campo">
        <label for="cuota-total">Cantidad de cuotas</label>
        <input
          id="cuota-total"
          type="number"
          min="1"
          step="1"
          placeholder="Sin fin"
          bind:value={totalCuotas}
          disabled={guardando}
        />
      </div>

      <div class="campo">
        <label for="cuota-inicio">Primera cuota</label>
        <input id="cuota-inicio" type="month" bind:value={mesInicio} required disabled={guardando} />
      </div>
    </div>

    <p class="ayuda">
      Dejá la cantidad de cuotas vacía para servicios sin fecha de fin, como internet o una
      suscripción.
    </p>

    <div class="fila-inferior">
      <SelectorCategoria bind:value={categoria} name="cuota-categoria" disabled={guardando} />

      <div class="acciones">
        <button class="boton" type="submit" disabled={guardando}>
          {guardando ? 'Guardando...' : 'Agregar'}
        </button>
      </div>
    </div>

    {#if error}
      <Aviso tipo="error">{error}</Aviso>
    {/if}
  </form>
</Tarjeta>

<Tarjeta titulo="Tus cuotas y servicios">
  {#if errorAccion}
    <Aviso tipo="error">{errorAccion}</Aviso>
  {/if}

  {#if cuotas.cargando}
    <Aviso>Cargando tus cuotas...</Aviso>
  {:else if cuotas.error}
    <Aviso tipo="error">{cuotas.error}</Aviso>
    <button class="boton secundario" type="button" onclick={() => cuotas.cargar()}>
      Reintentar
    </button>
  {:else if cuotas.ordenadas.length === 0}
    <p class="ayuda">Todavía no cargaste ninguna cuota ni servicio.</p>
  {:else}
    <div class="contenedor">
      <table class="tabla">
        <thead>
          <tr>
            <th scope="col">Descripción</th>
            <th scope="col" class="centro">Categoría</th>
            <th scope="col">Desde</th>
            <th scope="col" class="numero">Cuotas</th>
            <th scope="col" class="numero">Este mes</th>
            <th scope="col" class="numero">Monto</th>
            <th scope="col"><span class="solo-lectores">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {#each cuotas.ordenadas as cuota (cuota.id)}
            <tr class:pausada={cuotas.estaPausada(cuota)}>
              <td class="nombre"><strong>{cuota.descripcion}</strong></td>
              <td class="centro"><EtiquetaCategoria categoria={cuota.categoria} /></td>
              <td>{formatearMes(mesDe(cuota.mes_inicio))}</td>
              <td class="numero">{cuota.total_cuotas ?? 'Sin fin'}</td>
              <td class="numero">
                {#if cuotas.estaPausada(cuota)}
                  <span class="estado">Desactivada</span>
                {:else if numeroEsteMes.has(cuota.id)}
                  <span class="estado">
                    {numeroEsteMes.get(cuota.id)}{cuota.total_cuotas ? ` de ${cuota.total_cuotas}` : ''}
                  </span>
                {:else}
                  —
                {/if}
              </td>
              <td class="numero"><strong>{formatearMoneda(cuota.monto)}</strong></td>
              <td class="acciones">
                <div class="botones">
                  {#if cuota.total_cuotas === null}
                    {#if cuotas.estaPausada(cuota)}
                      <button
                        type="button"
                        class="activar"
                        aria-label={`Activar ${cuota.descripcion}`}
                        onclick={() => alternarPausa(cuota)}
                      >
                        Activar
                      </button>
                    {:else}
                      <button
                        type="button"
                        class="pausar"
                        aria-label={`Desactivar ${cuota.descripcion}`}
                        onclick={() => alternarPausa(cuota)}
                      >
                        Desactivar
                      </button>
                    {/if}
                  {/if}
                  <button
                    type="button"
                    aria-label={`Eliminar ${cuota.descripcion}`}
                    onclick={() => eliminar(cuota.id)}
                  >
                    Eliminar
                  </button>
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</Tarjeta>

<style>
  form {
    display: grid;
    gap: 1rem;
  }

  .fila-principal {
    display: grid;
    grid-template-columns: minmax(0, 2fr) repeat(3, minmax(0, 1fr));
    gap: 0.85rem;
  }

  .campo {
    display: grid;
    gap: 0.4rem;
  }

  /* Monto con el signo $ dentro del campo */
  .monto {
    position: relative;
  }

  .prefijo {
    position: absolute;
    top: 50%;
    left: 0.85rem;
    transform: translateY(-50%);
    color: var(--texto-secundario);
    font-weight: 700;
    pointer-events: none;
  }

  .monto input {
    padding-left: 1.9rem;
  }

  .ayuda {
    margin: 0;
    color: var(--texto-secundario);
    font-size: 0.84rem;
    line-height: 1.5;
  }

  .fila-inferior {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem;
  }

  .contenedor {
    overflow-x: auto;
  }

  .tabla {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.88rem;
  }

  .tabla th,
  .tabla td {
    padding: 0.7rem 0.6rem;
    border-bottom: 1px solid var(--borde);
    text-align: left;
    white-space: nowrap;
  }

  .tabla th {
    color: var(--texto-secundario);
    font-size: 0.78rem;
    font-weight: 650;
  }

  .tabla .centro {
    text-align: center;
  }

  .tabla .nombre {
    min-width: 9rem;
    white-space: normal;
  }

  /* Cantidades y montos: siempre a la derecha */
  .tabla .numero {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .tabla .estado {
    color: var(--naranja);
    font-weight: 650;
  }

  .tabla .acciones {
    text-align: right;
  }

  .botones {
    display: flex;
    justify-content: flex-end;
    gap: 0.4rem;
  }

  /* Eliminar en rojo, Activar en verde y Desactivar en gris: fondo suave y borde del color;
     al pasar el mouse se rellenan */
  .tabla button {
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

  .tabla button.activar {
    --color: var(--naranja);
  }

  .tabla button.pausar {
    --color: var(--texto-secundario);
  }

  .tabla button:hover {
    border-color: var(--color);
    background: var(--color);
    color: var(--sobre-acento);
  }

  /* Cuota desactivada: el texto se apaga para que se note que no cuenta este mes */
  .tabla tr.pausada td {
    color: var(--texto-secundario);
  }

  .solo-lectores {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  @media (max-width: 900px) {
    .fila-principal {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .descripcion {
      grid-column: 1 / -1;
    }
  }

  @media (max-width: 560px) {
    .fila-principal {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 420px) {
    .fila-principal {
      grid-template-columns: 1fr;
    }

    .fila-inferior :global(.boton) {
      width: 100%;
    }
  }
</style>