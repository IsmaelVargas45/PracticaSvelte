<script>
  import { ahorros } from '../../lib/ahorros.svelte.js'
  import { cuotas } from '../../lib/cuotas.svelte.js'
  import { soloMes } from '../../lib/fechas.js'
  import { formatearMoneda } from '../../lib/formato.js'
  import { gastos } from '../../lib/gastos.svelte.js'
  import { ingresos } from '../../lib/ingresos.svelte.js'
  import { periodo } from '../../lib/periodo.svelte.js'
  import { sueldos } from '../../lib/sueldos.svelte.js'
  import GraficaAnual from '../gastos/GraficaAnual.svelte'
  import GraficaTorta from '../gastos/GraficaTorta.svelte'
  import Aviso from '../ui/Aviso.svelte'
  import Indicador from '../ui/Indicador.svelte'
  import Tarjeta from '../ui/Tarjeta.svelte'

  let sobrepasado = $derived(periodo.disponible < 0)
  let mes = $derived(soloMes(periodo.mes))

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
      primera vez, ejecutá supabase/ingresos.sql y supabase/ahorros.sql en el SQL Editor de
      Supabase.
    </Aviso>
  {/if}

  <section class="indicadores" aria-label="Resumen del mes">
    <Indicador
      titulo={`Ingresos de ${mes}`}
      color="var(--naranja)"
      valor={formatearMoneda(periodo.totalIngresos)}
      detalle={detalleIngresos}
    />
    <Indicador
      titulo={`Gastos de ${mes}`}
      color="var(--error)"
      valor={formatearMoneda(periodo.totalEgresos)}
      detalle={detalleGastos}
    />
    <Indicador
      titulo={`Ahorros de ${mes}`}
      color="var(--ahorro)"
      valor={formatearMoneda(periodo.totalAhorro)}
      detalle={periodo.ahorrosDelMes.length === 0
        ? 'Sin ahorros este mes'
        : `${periodo.ahorrosDelMes.length} ${periodo.ahorrosDelMes.length === 1 ? 'aporte' : 'aportes'}`}
    />
    <Indicador
      titulo={sobrepasado ? `Te pasaste en ${mes}` : `Te quedan en ${mes}`}
      color={sobrepasado ? 'var(--error)' : 'var(--naranja)'}
      valor={formatearMoneda(Math.abs(periodo.disponible))}
      tono={sobrepasado ? 'negativo' : 'positivo'}
      detalle={periodo.totalIngresos === 0 ? 'Todavía no hay ingresos' : ''}
    />
  </section>

  <Tarjeta titulo="Cómo se reparte el mes">
    <GraficaTorta datos={periodo.porCategoria} />
  </Tarjeta>

  <Tarjeta titulo="Resumen del año">
    {#snippet acciones()}
      <div class="selector-anio">
        <label for="anio">Año</label>
        <select id="anio" bind:value={periodo.anio}>
          {#each periodo.aniosDisponibles as anio (anio)}
            <option value={anio}>{anio}</option>
          {/each}
        </select>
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

  .selector-anio select {
    width: auto;
    min-height: 2.5rem;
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

  @media (max-width: 480px) {
    .indicadores {
      grid-template-columns: 1fr;
    }
  }
</style>
