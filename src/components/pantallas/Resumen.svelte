<script>
  import { ahorros } from '../../lib/ahorros.svelte.js'
  import { cuotas } from '../../lib/cuotas.svelte.js'
  import { nombreMes, soloMes } from '../../lib/fechas.js'
  import { formatearMoneda } from '../../lib/formato.js'
  import { gastos } from '../../lib/gastos.svelte.js'
  import { ingresos } from '../../lib/ingresos.svelte.js'
  import { periodo } from '../../lib/periodo.svelte.js'
  import { sueldos } from '../../lib/sueldos.svelte.js'
  import GraficaAnual from '../gastos/GraficaAnual.svelte'
  import GraficaTorta from '../gastos/GraficaTorta.svelte'
  import Aviso from '../ui/Aviso.svelte'
  import Indicador from '../ui/Indicador.svelte'
  import Modal from '../ui/Modal.svelte'
  import Tarjeta from '../ui/Tarjeta.svelte'
  import DetalleResumen from './DetalleResumen.svelte'

  let sobrepasado = $derived(periodo.disponible < 0)
  let mes = $derived(soloMes(periodo.mes))

  // Tarjeta cuyo detalle se está viendo: 'ingresos', 'gastos', 'ahorros', 'disponible' o null.
  let detalleAbierto = $state(null)

  let tituloDetalle = $derived.by(() => {
    const base = {
      ingresos: 'Ingresos',
      gastos: 'Gastos',
      ahorros: 'Ahorros',
      disponible: sobrepasado ? 'Te pasaste' : 'Te quedan',
    }[detalleAbierto]
    return `${base} · ${nombreMes(periodo.mes)}`
  })

  // "1 gasto y 3 cuotas", "2 gastos y 1 cuota"
  let detalleGastos = $derived.by(() => {
    const gastosDelMes = periodo.gastosDelMes.length
    const cuotasDelMes = periodo.cuotasDelMes.length
    return `${gastosDelMes} ${gastosDelMes === 1 ? 'gasto' : 'gastos'} y ${cuotasDelMes} ${cuotasDelMes === 1 ? 'cuota' : 'cuotas'}`
  })

  let detalleIngresos = $derived(
    periodo.sueldoDelMes === 0
      ? 'Falta cargar el sueldo de este mes'
      : periodo.totalExtras > 0
        ? `Incluye ${formatearMoneda(periodo.totalExtras)} de extras`
        : 'Solo sueldo mensual',
  )
</script>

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
      primera vez, ejecutá supabase/esquema.sql en el SQL Editor de Supabase.
    </Aviso>
  {/if}

  <section class="indicadores" aria-label="Resumen del mes">
    <Indicador
      titulo={`Ingresos de ${mes}`}
      color="var(--naranja)"
      valor={formatearMoneda(periodo.totalIngresos)}
      detalle={detalleIngresos}
      onDetalle={() => (detalleAbierto = 'ingresos')}
    />
    <Indicador
      titulo={`Gastos de ${mes}`}
      color="var(--error)"
      valor={formatearMoneda(periodo.totalEgresos)}
      detalle={detalleGastos}
      onDetalle={() => (detalleAbierto = 'gastos')}
    />
    <Indicador
      titulo={`Ahorros de ${mes}`}
      color="var(--ahorro)"
      valor={formatearMoneda(periodo.totalAhorro)}
      detalle={periodo.ahorrosDelMes.length === 0
        ? 'Sin ahorros este mes'
        : `${periodo.ahorrosDelMes.length} ${periodo.ahorrosDelMes.length === 1 ? 'aporte' : 'aportes'}`}
      onDetalle={() => (detalleAbierto = 'ahorros')}
    />
    <Indicador
      titulo={sobrepasado ? `Te pasaste en ${mes}` : `Te quedan en ${mes}`}
      color={sobrepasado ? 'var(--error)' : 'var(--naranja)'}
      valor={formatearMoneda(Math.abs(periodo.disponible))}
      tono={sobrepasado ? 'negativo' : 'positivo'}
      detalle={periodo.totalIngresos === 0 ? 'Todavía no hay ingresos' : ''}
      onDetalle={() => (detalleAbierto = 'disponible')}
    />
  </section>

  {#if detalleAbierto}
    <Modal titulo={tituloDetalle} onCerrar={() => (detalleAbierto = null)}>
      <DetalleResumen tipo={detalleAbierto} />
    </Modal>
  {/if}

  <Tarjeta titulo="Cómo se reparte el mes">
    <GraficaTorta datos={periodo.porCategoria} />
  </Tarjeta>

  <Tarjeta titulo="Resumen del año">
    {#snippet acciones()}
      <div class="selector-anio" role="group" aria-label="Año de la gráfica">
        <button
          type="button"
          aria-label="Año anterior"
          disabled={periodo.anio <= periodo.anioMinimo}
          onclick={() => (periodo.anio -= 1)}
        >
          ‹
        </button>
        <span class="anio" aria-live="polite">{periodo.anio}</span>
        <button
          type="button"
          aria-label="Año siguiente"
          disabled={periodo.anio >= periodo.anioMaximo}
          onclick={() => (periodo.anio += 1)}
        >
          ›
        </button>
      </div>
    {/snippet}

    <GraficaAnual datos={periodo.totalesDelAnio} />
  </Tarjeta>
{/if}

<style>
  .selector-anio {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  .selector-anio button {
    display: grid;
    width: 2.5rem;
    height: 2.5rem;
    place-items: center;
    border: 1px solid var(--borde);
    border-radius: 0.55rem;
    background: var(--campo);
    color: var(--texto);
    font-size: 1.3rem;
    line-height: 1;
    cursor: pointer;
  }

  .selector-anio button:hover:not(:disabled) {
    background: var(--texto);
    color: var(--fondo);
  }

  .selector-anio button:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .anio {
    min-width: 3.2rem;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 1.15rem;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }

  .indicadores {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1rem;
  }

  @media (max-width: 900px) {
    .indicadores {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  /* Celular: se mantiene 2 por 2 y se achican los espacios para ver más información */
  @media (max-width: 640px) {
    .indicadores {
      gap: 0.6rem;
    }
  }
</style>
