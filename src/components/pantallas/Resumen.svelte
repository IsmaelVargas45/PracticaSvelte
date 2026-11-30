<script>
  import { ahorros } from '../../lib/ahorros.svelte.js'
  import { cuotas } from '../../lib/cuotas.svelte.js'
  import { formatearMoneda } from '../../lib/formato.js'
  import { gastos } from '../../lib/gastos.svelte.js'
  import { ingresos } from '../../lib/ingresos.svelte.js'
  import { periodo } from '../../lib/periodo.svelte.js'
  import { sueldos } from '../../lib/sueldos.svelte.js'
  import GraficaTorta from '../gastos/GraficaTorta.svelte'
  import Aviso from '../ui/Aviso.svelte'
  import Indicador from '../ui/Indicador.svelte'
  import SelectorMes from '../ui/SelectorMes.svelte'
  import Tarjeta from '../ui/Tarjeta.svelte'

  let sobrepasado = $derived(periodo.disponible < 0)

  let detalleIngresos = $derived(
    periodo.sueldoDelMes === 0
      ? 'Cargá tu sueldo en Movimientos'
      : periodo.totalExtras > 0
        ? `Incluye ${formatearMoneda(periodo.totalExtras)} de extras`
        : 'Solo sueldo mensual',
  )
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

  <section class="indicadores" aria-label="Resumen del mes">
    <Indicador
      titulo="Ingresos"
      valor={formatearMoneda(periodo.totalIngresos)}
      detalle={detalleIngresos}
    />
    <Indicador
      titulo="Egresos"
      valor={formatearMoneda(periodo.totalEgresos)}
      detalle={`${periodo.gastosDelMes.length} gastos y ${periodo.cuotasDelMes.length} cuotas`}
    />
    <Indicador
      titulo="Ahorros"
      valor={formatearMoneda(periodo.totalAhorro)}
      detalle={periodo.ahorrosDelMes.length === 0
        ? 'Sin ahorros este mes'
        : `${periodo.ahorrosDelMes.length} ${periodo.ahorrosDelMes.length === 1 ? 'aporte' : 'aportes'}`}
    />
    <Indicador
      titulo={sobrepasado ? 'Te pasaste por' : 'Te quedan'}
      valor={formatearMoneda(Math.abs(periodo.disponible))}
      tono={sobrepasado ? 'negativo' : 'positivo'}
      detalle={periodo.totalIngresos === 0 ? 'Todavía no hay ingresos' : ''}
    />
  </section>

  <Tarjeta titulo="Cómo se reparte el mes">
    <GraficaTorta datos={periodo.porCategoria} />
  </Tarjeta>
{/if}

<style>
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
