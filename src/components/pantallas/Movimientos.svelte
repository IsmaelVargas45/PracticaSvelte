<script>
  import { ahorros } from '../../lib/ahorros.svelte.js'
  import { cuotas } from '../../lib/cuotas.svelte.js'
  import { movil } from '../../lib/movil.svelte.js'
  import { fechaDelMes, formatearMes, mesDe } from '../../lib/fechas.js'
  import { gastos } from '../../lib/gastos.svelte.js'
  import { ingresos } from '../../lib/ingresos.svelte.js'
  import { periodo } from '../../lib/periodo.svelte.js'
  import { sueldos } from '../../lib/sueldos.svelte.js'
  import FormularioAhorro from '../ahorros/FormularioAhorro.svelte'
  import FormularioGasto from '../gastos/FormularioGasto.svelte'
  import TablaMovimientos from '../gastos/TablaMovimientos.svelte'
  import FormularioIngreso from '../ingresos/FormularioIngreso.svelte'
  import SueldoMensual from '../ingresos/SueldoMensual.svelte'
  import Aviso from '../ui/Aviso.svelte'
  import Tarjeta from '../ui/Tarjeta.svelte'

  // onVerHistorial lo pasa Tablero: cambia a la pestaña Historial.
  let { onVerHistorial } = $props()

  // Qué formulario está abierto: null = ninguno (solo se ven los botones),
  // 'sueldo' (solo en celular), 'gasto', 'ingreso' (extra) o 'ahorro'.
  let abierto = $state(null)

  // PC: qué se está anotando ('gasto', 'ingreso' o 'ahorro'); el formulario siempre está a la vista.
  let modo = $state('gasto')

  const tiposDeMovimiento = [
    { id: 'gasto', etiqueta: 'Gasto' },
    { id: 'ingreso', etiqueta: 'Ingreso extra' },
    { id: 'ahorro', etiqueta: 'Ahorro' },
  ]

  // En el celular los botones van de a 2 por fila e incluyen el sueldo.
  const botonesMovil = [{ id: 'sueldo', etiqueta: 'Guardar sueldo' }, ...tiposDeMovimiento.map((t) => ({ ...t, etiqueta: t.id === 'gasto' ? 'Anotar gasto' : t.etiqueta }))]

  function alternar(id) {
    abierto = abierto === id ? null : id
  }

  // Los formularios arrancan con una fecha dentro del mes elegido (hoy, si es el mes actual).
  let fechaInicial = $derived(fechaDelMes(periodo.mes))

  // Después de anotar algo se muestra el mes de esa fecha, para que se vea enseguida en la lista.
  async function anotarGasto(datos) {
    await gastos.agregar(datos)
    periodo.mes = mesDe(datos.fecha)
    abierto = null
  }

  async function anotarIngreso(datos) {
    await ingresos.agregar(datos)
    periodo.mes = mesDe(datos.fecha)
    abierto = null
  }

  async function anotarAhorro(datos) {
    await ahorros.agregar(datos)
    periodo.mes = mesDe(datos.fecha)
    abierto = null
  }

  // Solo lo más reciente del mes (con fecha); la lista completa y editar/eliminar están en Historial.
  let ultimos = $derived(periodo.movimientos.filter((fila) => fila.fecha).slice(0, 5))

  function verHistorial() {
    periodo.mesHistorial = periodo.mes
    onVerHistorial()
  }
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

  {#if movil.current}
    <!-- Celular: botones que despliegan cada formulario -->
    <div class="desplegables" role="group" aria-label="Qué querés anotar">
      {#each botonesMovil as boton (boton.id)}
        <button
          type="button"
          class="desplegar"
          aria-expanded={abierto === boton.id}
          onclick={() => alternar(boton.id)}
        >
          {boton.etiqueta}
        </button>
      {/each}
    </div>

    {#if abierto === 'sueldo'}
      {#key periodo.mes}
        <SueldoMensual onGuardado={() => (abierto = null)} />
      {/key}
    {:else if abierto}
      <Tarjeta>
        {#if abierto === 'ingreso'}
          <p class="ayuda">Aguinaldo, bonos y otros ingresos extra.</p>
        {/if}

        {#key periodo.mes}
          {#if abierto === 'gasto'}
            <FormularioGasto {fechaInicial} onGuardar={anotarGasto} />
          {:else if abierto === 'ahorro'}
            <FormularioAhorro {fechaInicial} onGuardar={anotarAhorro} />
          {:else}
            <FormularioIngreso {fechaInicial} onGuardar={anotarIngreso} />
          {/if}
        {/key}
      </Tarjeta>
    {/if}
  {:else}
    <!-- Sueldo: uno por mes. Se recrea al cambiar de mes para que no arrastre lo escrito. -->
    {#key periodo.mes}
      <SueldoMensual />
    {/key}

    <!-- Entradas -->
    <Tarjeta titulo="Agregar movimiento">
      <div class="modos" role="group" aria-label="Qué querés anotar">
        {#each tiposDeMovimiento as tipo (tipo.id)}
          <button type="button" aria-pressed={modo === tipo.id} onclick={() => (modo = tipo.id)}>
            {tipo.etiqueta}
          </button>
        {/each}
      </div>

      {#if modo === 'ingreso'}
        <p class="ayuda">Aguinaldo, bonos y otros ingresos extra. El sueldo se carga arriba.</p>
      {/if}

      <!-- Al cambiar de mes el formulario se recrea con una fecha de ese mes -->
      {#key periodo.mes}
        {#if modo === 'gasto'}
          <FormularioGasto {fechaInicial} onGuardar={anotarGasto} />
        {:else if modo === 'ahorro'}
          <FormularioAhorro {fechaInicial} onGuardar={anotarAhorro} />
        {:else}
          <FormularioIngreso {fechaInicial} onGuardar={anotarIngreso} />
        {/if}
      {/key}
    </Tarjeta>
  {/if}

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

  .ayuda {
    margin: -0.25rem 0 1rem;
    color: var(--texto-secundario);
    font-size: 0.84rem;
  }

  /* Celular: 2 por 2 botones; el abierto queda marcado */
  .desplegables {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.6rem;
  }

  .desplegar {
    min-height: 3rem;
    padding: 0.5rem 0.6rem;
    border: 1px solid var(--borde);
    border-radius: 0.7rem;
    background: var(--tarjeta);
    color: var(--texto);
    font-weight: 650;
    cursor: pointer;
  }

  .desplegar[aria-expanded='true'] {
    background: var(--texto);
    color: var(--fondo);
  }

  @media (max-width: 420px) {
    .modos {
      width: 100%;
    }

    .modos button {
      flex: 1;
      padding-inline: 0.3rem;
      font-size: 0.84rem;
      white-space: nowrap;
    }
  }
</style>
