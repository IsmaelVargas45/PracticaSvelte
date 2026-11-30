<script>
  import { ahorros } from '../../lib/ahorros.svelte.js'
  import { cuotas } from '../../lib/cuotas.svelte.js'
  import { formatearMes, mesDe } from '../../lib/fechas.js'
  import { formatearMoneda } from '../../lib/formato.js'
  import { gastos } from '../../lib/gastos.svelte.js'
  import { ingresos } from '../../lib/ingresos.svelte.js'
  import { periodo } from '../../lib/periodo.svelte.js'
  import { MES_COMIENZO, sueldos } from '../../lib/sueldos.svelte.js'
  import FormularioAhorro from '../ahorros/FormularioAhorro.svelte'
  import FormularioGasto from '../gastos/FormularioGasto.svelte'
  import TablaMovimientos from '../gastos/TablaMovimientos.svelte'
  import FormularioIngreso from '../ingresos/FormularioIngreso.svelte'
  import Aviso from '../ui/Aviso.svelte'
  import SelectorMes from '../ui/SelectorMes.svelte'
  import Tarjeta from '../ui/Tarjeta.svelte'

  // onVerHistorial lo pasa Tablero: cambia a la pestaña Historial.
  let { onVerHistorial } = $props()

  // Qué se está anotando: 'gasto', 'ingreso' o 'ahorro'.
  let modo = $state('gasto')

  // Sueldo: el monto rige desde el mes que se elija en adelante (los anteriores no cambian).
  // Mientras no se toque, el mes sale del selector de arriba y el monto es el que rige en ese mes.
  let desdeElegido = $state('')
  let montoElegido = $state(null)
  let desde = $derived(desdeElegido || periodo.mes)
  let montoSueldo = $derived(montoElegido ?? sueldos.delMes(desde))

  let guardandoSueldo = $state(false)
  let errorSueldo = $state('')

  let vigenteId = $derived(sueldos.vigenteEn(periodo.mes)?.id)

  function etiquetaDesde(sueldo) {
    const mes = mesDe(sueldo.mes_desde)
    return mes <= MES_COMIENZO ? 'Desde el comienzo' : `Desde ${formatearMes(mes)}`
  }

  // Después de anotar algo se muestra el mes de esa fecha, para que se vea enseguida en la lista.
  async function anotarGasto(datos) {
    await gastos.agregar(datos)
    periodo.mes = mesDe(datos.fecha)
  }

  async function anotarIngreso(datos) {
    await ingresos.agregar(datos)
    periodo.mes = mesDe(datos.fecha)
  }

  async function anotarAhorro(datos) {
    await ahorros.agregar(datos)
    periodo.mes = mesDe(datos.fecha)
  }

  // Solo lo más reciente del mes (con fecha); la lista completa y editar/eliminar están en Historial.
  let ultimos = $derived(periodo.movimientos.filter((fila) => fila.fecha).slice(0, 5))

  function verHistorial() {
    periodo.mesHistorial = periodo.mes
    onVerHistorial()
  }

  async function guardarSueldo(event) {
    event.preventDefault()

    errorSueldo = ''
    guardandoSueldo = true
    try {
      await sueldos.establecer(desde, Number(montoSueldo))
      montoElegido = null
    } catch (error) {
      console.error('No se pudo guardar el sueldo:', error)
      errorSueldo = error.message || 'No se pudo guardar el sueldo.'
    } finally {
      guardandoSueldo = false
    }
  }

  async function eliminarSueldo(sueldo) {
    if (!confirm(`¿Seguro que querés eliminar este sueldo (${etiquetaDesde(sueldo).toLowerCase()})?`)) return

    errorSueldo = ''
    try {
      await sueldos.eliminar(sueldo.id)
    } catch (error) {
      console.error('No se pudo eliminar el sueldo:', error)
      errorSueldo = error.message || 'No se pudo eliminar el sueldo.'
    }
  }
</script>

<SelectorMes />

{#if gastos.cargando || cuotas.cargando || sueldos.cargando || ingresos.cargando || ahorros.cargando}
  <Aviso>Cargando tus datos...</Aviso>
{:else if gastos.error || cuotas.error || sueldos.error}
  <Aviso tipo="error">
    {gastos.error || cuotas.error || sueldos.error}
    {#if sueldos.error}
      Si es la primera vez, ejecutá supabase/sueldos.sql en el SQL Editor de Supabase.
    {/if}
  </Aviso>
{:else}
  {#if ingresos.error || ahorros.error}
    <Aviso tipo="error">
      No se pudieron cargar los ingresos o ahorros: {ingresos.error || ahorros.error} Si es la
      primera vez, ejecutá supabase/ingresos.sql y supabase/ahorros.sql en el SQL Editor de
      Supabase.
    </Aviso>
  {/if}

  <!-- Entradas -->
  <Tarjeta titulo="Nueva entrada">
    <div class="modos" role="group" aria-label="Qué querés anotar">
      <button type="button" aria-pressed={modo === 'gasto'} onclick={() => (modo = 'gasto')}>
        Gasto
      </button>
      <button type="button" aria-pressed={modo === 'ingreso'} onclick={() => (modo = 'ingreso')}>
        Ingreso
      </button>
      <button type="button" aria-pressed={modo === 'ahorro'} onclick={() => (modo = 'ahorro')}>
        Ahorro
      </button>
    </div>

    {#if modo === 'gasto'}
      <FormularioGasto onGuardar={anotarGasto} />
    {:else if modo === 'ahorro'}
      <FormularioAhorro onGuardar={anotarAhorro} />
    {:else}
      <section class="sueldo" aria-labelledby="titulo-sueldo">
        <h3 id="titulo-sueldo">Sueldo mensual</h3>
        <p class="ayuda">Rige desde el mes que elijas en adelante. Los meses anteriores no cambian.</p>

        <form onsubmit={guardarSueldo}>
          <div class="fila-sueldo">
            <div class="campo">
              <label for="sueldo">Monto</label>
              <input
                id="sueldo"
                type="number"
                min="0"
                step="0.01"
                inputmode="decimal"
                value={montoSueldo}
                oninput={(event) => (montoElegido = event.currentTarget.value)}
                required
                disabled={guardandoSueldo}
              />
            </div>
            <div class="campo">
              <label for="sueldo-desde">Desde</label>
              <input
                id="sueldo-desde"
                type="month"
                value={desde}
                oninput={(event) => (desdeElegido = event.currentTarget.value)}
                required
                disabled={guardandoSueldo}
              />
            </div>
            <button class="boton" type="submit" disabled={guardandoSueldo}>
              {guardandoSueldo ? 'Guardando...' : 'Guardar sueldo'}
            </button>
          </div>
        </form>

        {#if errorSueldo}
          <Aviso tipo="error">{errorSueldo}</Aviso>
        {/if}

        {#if sueldos.ordenados.length > 0}
          <ul class="lista-sueldos">
            {#each sueldos.ordenados as sueldo (sueldo.id)}
              <li>
                <span class="desde">
                  {etiquetaDesde(sueldo)}
                  {#if sueldo.id === vigenteId}
                    <span class="vigente">Rige en {formatearMes(periodo.mes)}</span>
                  {/if}
                </span>
                <span class="importe">{formatearMoneda(sueldo.monto)}</span>
                <button
                  type="button"
                  aria-label={`Eliminar sueldo: ${etiquetaDesde(sueldo).toLowerCase()}`}
                  onclick={() => eliminarSueldo(sueldo)}
                >
                  Eliminar
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </section>

      <FormularioIngreso onGuardar={anotarIngreso} />
    {/if}
  </Tarjeta>

  <!-- Últimos movimientos del mes -->
  <Tarjeta titulo={`Últimos movimientos de ${formatearMes(periodo.mes)}`}>
    {#snippet acciones()}
      {#if ultimos.length > 0}
        <button class="boton" type="button" onclick={verHistorial}>
          Ver todo el historial
        </button>
      {/if}
    {/snippet}

    <TablaMovimientos filas={ultimos} vacio="Todavía no anotaste nada este mes." />
  </Tarjeta>
{/if}

<style>
  .modos {
    display: flex;
    gap: 0.35rem;
    width: fit-content;
    max-width: 100%;
    margin-bottom: 1.25rem;
    padding: 0.25rem;
    border: 1px solid var(--borde);
    border-radius: 0.7rem;
    background: var(--campo);
  }

  .modos button {
    min-height: 2.4rem;
    padding: 0.4rem 1.1rem;
    border: 0;
    border-radius: 0.5rem;
    background: transparent;
    color: var(--texto-secundario);
    font-weight: 650;
    cursor: pointer;
  }

  .modos button[aria-pressed='true'] {
    background: var(--texto);
    color: var(--fondo);
  }

  .sueldo {
    display: grid;
    gap: 0.6rem;
    margin-bottom: 1.5rem;
    padding-bottom: 1.25rem;
    border-bottom: 1px solid var(--borde);
  }

  .sueldo h3 {
    margin: 0;
    font-size: 1rem;
  }

  .ayuda {
    margin: 0;
    color: var(--texto-secundario);
    font-size: 0.84rem;
  }

  /* Ancho acotado: no hace falta que estos campos ocupen toda la tarjeta */
  .fila-sueldo {
    display: flex;
    flex-wrap: wrap;
    gap: 0.65rem;
    align-items: end;
    max-width: 40rem;
  }

  .campo {
    display: grid;
    flex: 1 1 11rem;
    gap: 0.4rem;
  }

  .lista-sueldos {
    display: grid;
    gap: 0.4rem;
    max-width: 40rem;
    margin: 0.4rem 0 0;
    padding: 0;
    list-style: none;
  }

  .lista-sueldos li {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 0.9rem;
    align-items: center;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--borde);
    border-radius: 0.55rem;
    background: var(--campo);
    font-size: 0.88rem;
  }

  .desde {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
  }

  .vigente {
    padding: 0.1rem 0.55rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--naranja) 18%, var(--campo));
    color: var(--naranja);
    font-size: 0.74rem;
    font-weight: 700;
  }

  /* Los montos siempre a la derecha */
  .importe {
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    text-align: right;
  }

  .lista-sueldos button {
    min-height: 2.2rem;
    padding: 0.3rem 0.65rem;
    border: 1px solid color-mix(in srgb, var(--error) 45%, transparent);
    border-radius: 0.45rem;
    background: color-mix(in srgb, var(--error) 14%, var(--tarjeta));
    color: var(--error);
    font-size: 0.78rem;
    font-weight: 700;
    cursor: pointer;
  }

  .lista-sueldos button:hover {
    border-color: var(--error);
    background: var(--error);
    color: var(--sobre-acento);
  }
</style>
