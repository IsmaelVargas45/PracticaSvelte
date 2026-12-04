<script>
  import { tick } from 'svelte'
  import { ahorros } from '../../lib/ahorros.svelte.js'
  import { categorias } from '../../lib/categorias.js'
  import { formatearMes, mesDe } from '../../lib/fechas.js'
  import { formatearMoneda } from '../../lib/formato.js'
  import { gastos } from '../../lib/gastos.svelte.js'
  import { ingresos } from '../../lib/ingresos.svelte.js'
  import { paginar } from '../../lib/paginacion.js'
  import { periodo } from '../../lib/periodo.svelte.js'
  import {
    filaDeAhorro,
    filaDeGasto,
    filaDeIngreso,
    filtrar,
    porFechaReciente,
  } from '../../lib/movimientos.js'
  import FormularioGasto from '../gastos/FormularioGasto.svelte'
  import TablaMovimientos from '../gastos/TablaMovimientos.svelte'
  import Aviso from '../ui/Aviso.svelte'
  import Paginacion from '../ui/Paginacion.svelte'
  import Tarjeta from '../ui/Tarjeta.svelte'

  // Los datos los carga Tablero una sola vez; acá solo se consultan, se corrigen y se borran.
  // El mes vive en periodo para que Movimientos pueda dejarlo elegido al venir de ahí.
  let tipo = $state('')
  let categoria = $state('')

  const POR_PAGINA = 10
  let pagina = $state(1)
  let zonaTabla = $state()

  let gastoEditando = $state(null)
  let errorAccion = $state('')
  let zonaEdicion = $state()

  let todas = $derived(
    [
      ...gastos.lista.map(filaDeGasto),
      ...ingresos.lista.map(filaDeIngreso),
      ...ahorros.lista.map(filaDeAhorro),
    ].sort(porFechaReciente),
  )
  // Meses que tienen movimientos, del más nuevo al más viejo.
  let meses = $derived([...new Set(todas.map((fila) => mesDe(fila.fecha)))].sort().reverse())
  let visibles = $derived(filtrar(todas, { mes: periodo.mesHistorial, tipo, categoria }))
  let hayFiltros = $derived(Boolean(periodo.mesHistorial || tipo || categoria))

  // Los totales de arriba cuentan todo lo filtrado; la tabla muestra solo la página elegida.
  let paginado = $derived(paginar(visibles, pagina, POR_PAGINA))

  // Al cambiar un filtro se vuelve a la primera página.
  $effect(() => {
    void [periodo.mesHistorial, tipo, categoria]
    pagina = 1
  })

  function cambiarPagina(nueva) {
    pagina = nueva
    // Los botones están debajo de la tabla: se sube hasta el principio de la lista nueva.
    zonaTabla?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  let totalIngresos = $derived(
    visibles.filter((fila) => fila.tipo === 'ingreso').reduce((suma, fila) => suma + fila.monto, 0),
  )
  let totalEgresos = $derived(
    visibles.filter((fila) => fila.tipo === 'egreso').reduce((suma, fila) => suma + fila.monto, 0),
  )
  let totalAhorros = $derived(
    visibles.filter((fila) => fila.tipo === 'ahorro').reduce((suma, fila) => suma + fila.monto, 0),
  )

  function quitarFiltros() {
    periodo.mesHistorial = ''
    tipo = ''
    categoria = ''
  }

  async function editar(fila) {
    gastoEditando = gastos.lista.find((gasto) => gasto.id === fila.id) ?? null
    // El formulario aparece arriba de la tabla: se lleva la vista hasta ahí.
    await tick()
    zonaEdicion?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function guardar(datos) {
    await gastos.editar(gastoEditando.id, datos)
    gastoEditando = null
  }

  async function eliminar(fila) {
    const que = fila.origen
    if (!confirm(`¿Seguro que querés eliminar este ${que}?`)) return

    errorAccion = ''
    try {
      if (fila.origen === 'gasto') {
        await gastos.eliminar(fila.id)
        if (gastoEditando?.id === fila.id) gastoEditando = null
      } else if (fila.origen === 'ingreso') {
        await ingresos.eliminar(fila.id)
      } else {
        await ahorros.eliminar(fila.id)
      }
    } catch (error) {
      console.error(`No se pudo eliminar el ${que}:`, error)
      errorAccion = error.message || `No se pudo eliminar el ${que}.`
    }
  }
</script>

{#if gastoEditando}
  <div bind:this={zonaEdicion}>
    <Tarjeta titulo="Editar gasto">
      {#key gastoEditando.id}
        <FormularioGasto
          {gastoEditando}
          onGuardar={guardar}
          onCancelar={() => (gastoEditando = null)}
        />
      {/key}
    </Tarjeta>
  </div>
{/if}

<Tarjeta titulo="Historial">
  {#snippet acciones()}
    <p class="totales">
      <span>Ingresos <strong class="ingreso">{formatearMoneda(totalIngresos)}</strong></span>
      <span>Gastos <strong>{formatearMoneda(totalEgresos)}</strong></span>
      <span>Ahorros <strong>{formatearMoneda(totalAhorros)}</strong></span>
    </p>
  {/snippet}

  {#if gastos.cargando || ingresos.cargando || ahorros.cargando}
    <Aviso>Cargando tu historial...</Aviso>
  {:else if gastos.error}
    <Aviso tipo="error">{gastos.error}</Aviso>
    <button class="boton secundario" type="button" onclick={() => gastos.cargar()}>
      Reintentar
    </button>
  {:else}
    {#if ingresos.error || ahorros.error}
      <Aviso tipo="error">
        No se pudieron cargar los ingresos o ahorros: {ingresos.error || ahorros.error}
      </Aviso>
    {/if}

    {#if errorAccion}
      <Aviso tipo="error">{errorAccion}</Aviso>
    {/if}

    <div class="filtros">
      <div class="campo">
        <label for="filtro-mes">Mes</label>
        <select id="filtro-mes" bind:value={periodo.mesHistorial}>
          <option value="">Todos los meses</option>
          {#each meses as opcion (opcion)}
            <option value={opcion}>{formatearMes(opcion)}</option>
          {/each}
        </select>
      </div>

      <div class="campo">
        <label for="filtro-tipo">Tipo</label>
        <select id="filtro-tipo" bind:value={tipo}>
          <option value="">Todos</option>
          <option value="ingreso">Solo ingresos</option>
          <option value="egreso">Solo gastos</option>
          <option value="ahorro">Solo ahorros</option>
        </select>
      </div>

      <div class="campo">
        <label for="filtro-categoria">Categoría de gastos</label>
        <select id="filtro-categoria" bind:value={categoria}>
          <option value="">Todas</option>
          {#each categorias as opcion (opcion)}
            <option value={opcion}>{opcion}</option>
          {/each}
        </select>
      </div>

      {#if hayFiltros}
        <button class="boton" type="button" onclick={quitarFiltros}>
          Quitar filtros
        </button>
      {/if}
    </div>

    <div bind:this={zonaTabla} class="zona-tabla">
      <TablaMovimientos
        filas={paginado.filas}
        onEditar={editar}
        onEliminar={eliminar}
        vacio={hayFiltros ? 'No hay movimientos con esos filtros.' : 'Todavía no anotaste nada.'}
      />
    </div>

    <Paginacion resultado={paginado} onCambiar={cambiarPagina} />
  {/if}
</Tarjeta>

<style>
  .totales {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1.25rem;
    margin: 0;
    color: var(--texto-secundario);
    font-size: 0.9rem;
  }

  .totales strong {
    color: var(--texto);
    font-variant-numeric: tabular-nums;
  }

  .totales .ingreso {
    color: var(--naranja);
  }

  .filtros {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
    gap: 0.85rem;
    align-items: end;
    margin-bottom: 1.25rem;
  }

  .campo {
    display: grid;
    gap: 0.4rem;
  }

  /* Al subir a la tabla, que no quede pegada al borde de la pantalla */
  .zona-tabla {
    scroll-margin-top: 1rem;
  }

  @media (max-width: 800px) {
    .filtros {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 480px) {
    .filtros {
      grid-template-columns: 1fr;
    }
  }
</style>