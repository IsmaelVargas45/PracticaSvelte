<script>
  import { mensajeDeError } from '../../lib/errores.js'
  import { tick } from 'svelte'
  import { ahorros } from '../../lib/ahorros.svelte.js'
  import { categorias } from '../../lib/categorias.js'
  import { formatearMes, mesDe, nombreMes } from '../../lib/fechas.js'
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
  import { movil } from '../../lib/movil.svelte.js'
  import FormularioGasto from '../gastos/FormularioGasto.svelte'
  import TablaMovimientos from '../gastos/TablaMovimientos.svelte'
  import Aviso from '../ui/Aviso.svelte'
  import Paginacion from '../ui/Paginacion.svelte'
  import Tarjeta from '../ui/Tarjeta.svelte'

  // Los datos los carga Tablero una sola vez; acá solo se consultan, se corrigen y se borran.
  // El mes vive en periodo para que Movimientos pueda dejarlo elegido al venir de ahí.
  let tipo = $state('')
  let categoria = $state('')
  // Orden de la lista: 'reciente' (por fecha), 'mayor' o 'menor' (por monto).
  let orden = $state('reciente')

  const POR_PAGINA = 10
  let pagina = $state(1)
  let zonaTabla = $state()

  // Celular: los filtros están en una hoja que sube desde abajo al tocar el botón.
  let verFiltros = $state(false)
  let botonFiltros = $state()
  let hoja = $state()

  const opcionesTipo = [
    { valor: '', etiqueta: 'Todos' },
    { valor: 'ingreso', etiqueta: 'Ingresos' },
    { valor: 'egreso', etiqueta: 'Gastos' },
    { valor: 'ahorro', etiqueta: 'Ahorros' },
  ]
  const opcionesOrden = [
    { valor: 'reciente', etiqueta: 'Más recientes' },
    { valor: 'mayor', etiqueta: 'Mayor precio' },
    { valor: 'menor', etiqueta: 'Menor precio' },
  ]
  const textoTipo = { ingreso: 'Solo ingresos', egreso: 'Solo gastos', ahorro: 'Solo ahorros' }
  const textoOrden = { mayor: 'Precio: mayor a menor', menor: 'Precio: menor a mayor' }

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
  let filtradas = $derived(filtrar(todas, { mes: periodo.mesHistorial, tipo, categoria }))
  // Por monto, los empates quedan del más reciente al más viejo.
  let visibles = $derived(
    orden === 'reciente'
      ? filtradas
      : [...filtradas].sort(
          (a, b) => (orden === 'mayor' ? b.monto - a.monto : a.monto - b.monto) || porFechaReciente(a, b),
        ),
  )
  let hayFiltros = $derived(Boolean(periodo.mesHistorial || tipo || categoria || orden !== 'reciente'))

  // Un "chip" por cada filtro activo; al tocarlo, ese filtro se quita.
  let chips = $derived(
    [
      periodo.mesHistorial && {
        clave: 'mes',
        texto: nombreMes(periodo.mesHistorial),
        quitar: () => (periodo.mesHistorial = ''),
      },
      tipo && { clave: 'tipo', texto: textoTipo[tipo], quitar: () => (tipo = '') },
      categoria && { clave: 'categoria', texto: categoria, quitar: () => (categoria = '') },
      orden !== 'reciente' && {
        clave: 'orden',
        texto: textoOrden[orden],
        quitar: () => (orden = 'reciente'),
      },
    ].filter(Boolean),
  )

  let hojaAbierta = $derived(movil.current && verFiltros)

  // Con la hoja abierta no se mueve la página de atrás y el foco se queda adentro.
  $effect(() => {
    if (!hojaAbierta) return
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    tick().then(() => hoja?.focus())
    return () => {
      document.body.style.overflow = anterior
    }
  })

  // Si se pasa a pantalla grande con la hoja abierta, no queda "pendiente".
  $effect(() => {
    if (!movil.current) verFiltros = false
  })

  function cerrarHoja() {
    verFiltros = false
    tick().then(() => botonFiltros?.focus())
  }

  function teclas(evento) {
    if (!hojaAbierta) return
    if (evento.key === 'Escape') {
      cerrarHoja()
      return
    }
    if (evento.key !== 'Tab' || !hoja) return

    const items = [...hoja.querySelectorAll('button, select')].filter((el) => !el.disabled)
    if (items.length === 0) return
    const primero = items[0]
    const ultimo = items[items.length - 1]
    const activo = document.activeElement
    if (evento.shiftKey && (activo === primero || activo === hoja)) {
      evento.preventDefault()
      ultimo.focus()
    } else if (!evento.shiftKey && activo === ultimo) {
      evento.preventDefault()
      primero.focus()
    }
  }

  // Los totales de arriba cuentan todo lo filtrado; la tabla muestra solo la página elegida.
  let paginado = $derived(paginar(visibles, pagina, POR_PAGINA))

  // Al cambiar un filtro se vuelve a la primera página.
  $effect(() => {
    void [periodo.mesHistorial, tipo, categoria, orden]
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
    orden = 'reciente'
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
      errorAccion = mensajeDeError(error, `No se pudo eliminar el ${que}.`)
    }
  }
</script>

<svelte:window onkeydown={teclas} />

<!-- Íconos chicos de los filtros -->
{#snippet icono(nombre)}
  <svg class="icono" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {#if nombre === 'calendario'}
      <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
    {:else if nombre === 'tipo'}
      <path d="M12 2 2 7l10 5 10-5-10-5Z" /><path d="m2 17 10 5 10-5M2 12l10 5 10-5" />
    {:else if nombre === 'etiqueta'}
      <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8Z" /><circle cx="7" cy="7" r="1.5" />
    {:else if nombre === 'orden'}
      <path d="M3 6h10M3 12h7M3 18h4" /><path d="M18 4v16m0 0-3-3m3 3 3-3" />
    {:else if nombre === 'filtro'}
      <path d="M22 3H2l8 9.5V19l4 2v-8.5L22 3Z" />
    {:else}
      <path d="M18 6 6 18M6 6l12 12" />
    {/if}
  </svg>
{/snippet}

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

    <div class="zona-filtros">
      {#if movil.current}
        <button
          bind:this={botonFiltros}
          type="button"
          class="desplegar"
          aria-haspopup="dialog"
          aria-expanded={hojaAbierta}
          onclick={() => (verFiltros = true)}
        >
          {@render icono('filtro')}
          Filtros
          {#if chips.length > 0}
            <span class="insignia" aria-label={`${chips.length} activos`}>{chips.length}</span>
          {/if}
        </button>
      {:else}
        <div class="panel">
          <div class="filtros">
            <div class="campo" class:activo={Boolean(periodo.mesHistorial)}>
              <label for="filtro-mes">{@render icono('calendario')} Mes</label>
              <div class="selector">
                <select id="filtro-mes" bind:value={periodo.mesHistorial}>
                  <option value="">Todos los meses</option>
                  {#each meses as opcion (opcion)}
                    <option value={opcion}>{formatearMes(opcion)}</option>
                  {/each}
                </select>
              </div>
            </div>

            <div class="campo" class:activo={Boolean(tipo)}>
              <label for="filtro-tipo">{@render icono('tipo')} Tipo</label>
              <div class="selector">
                <select id="filtro-tipo" bind:value={tipo}>
                  <option value="">Todos</option>
                  <option value="ingreso">Solo ingresos</option>
                  <option value="egreso">Solo gastos</option>
                  <option value="ahorro">Solo ahorros</option>
                </select>
              </div>
            </div>

            <div class="campo" class:activo={Boolean(categoria)}>
              <label for="filtro-categoria">{@render icono('etiqueta')} Categoría de gastos</label>
              <div class="selector">
                <select id="filtro-categoria" bind:value={categoria}>
                  <option value="">Todas</option>
                  {#each categorias as opcion (opcion)}
                    <option value={opcion}>{opcion}</option>
                  {/each}
                </select>
              </div>
            </div>

            <div class="campo" class:activo={orden !== 'reciente'}>
              <label for="filtro-orden">{@render icono('orden')} Ordenar por</label>
              <div class="selector">
                <select id="filtro-orden" bind:value={orden}>
                  <option value="reciente">Más recientes</option>
                  <option value="mayor">Precio: de mayor a menor</option>
                  <option value="menor">Precio: de menor a mayor</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      {/if}

      {#if chips.length > 0}
        <div class="chips" aria-label="Filtros activos">
          {#each chips as chip (chip.clave)}
            <button type="button" class="chip" aria-label={`Quitar filtro: ${chip.texto}`} onclick={chip.quitar}>
              {chip.texto}
              {@render icono('x')}
            </button>
          {/each}
          <button type="button" class="limpiar" onclick={quitarFiltros}>Quitar filtros</button>
        </div>
      {/if}
    </div>

    {#if hojaAbierta}
      <div class="capa">
        <button type="button" class="fondo" tabindex="-1" aria-label="Cerrar filtros" onclick={cerrarHoja}></button>
        <div
          bind:this={hoja}
          class="hoja"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-filtros"
          tabindex="-1"
        >
          <div class="agarre" aria-hidden="true"></div>
          <header class="hoja-cabecera">
            <h3 id="titulo-filtros">Filtros</h3>
            <button type="button" class="cerrar" aria-label="Cerrar filtros" onclick={cerrarHoja}>
              {@render icono('x')}
            </button>
          </header>

          <div class="hoja-cuerpo">
            <div class="campo" class:activo={Boolean(periodo.mesHistorial)}>
              <label for="hoja-mes">{@render icono('calendario')} Mes</label>
              <div class="selector">
                <select id="hoja-mes" bind:value={periodo.mesHistorial}>
                  <option value="">Todos los meses</option>
                  {#each meses as opcion (opcion)}
                    <option value={opcion}>{formatearMes(opcion)}</option>
                  {/each}
                </select>
              </div>
            </div>

            <div class="campo" class:activo={Boolean(tipo)}>
              <span class="rotulo">{@render icono('tipo')} Tipo</span>
              <div class="pildoras" role="group" aria-label="Tipo">
                {#each opcionesTipo as opcion (opcion.valor)}
                  <button
                    type="button"
                    class="pildora"
                    class:elegida={tipo === opcion.valor}
                    aria-pressed={tipo === opcion.valor}
                    onclick={() => (tipo = opcion.valor)}
                  >
                    {opcion.etiqueta}
                  </button>
                {/each}
              </div>
            </div>

            <div class="campo" class:activo={Boolean(categoria)}>
              <label for="hoja-categoria">{@render icono('etiqueta')} Categoría de gastos</label>
              <div class="selector">
                <select id="hoja-categoria" bind:value={categoria}>
                  <option value="">Todas</option>
                  {#each categorias as opcion (opcion)}
                    <option value={opcion}>{opcion}</option>
                  {/each}
                </select>
              </div>
            </div>

            <div class="campo" class:activo={orden !== 'reciente'}>
              <span class="rotulo">{@render icono('orden')} Ordenar por</span>
              <div class="pildoras" role="group" aria-label="Ordenar por">
                {#each opcionesOrden as opcion (opcion.valor)}
                  <button
                    type="button"
                    class="pildora"
                    class:elegida={orden === opcion.valor}
                    aria-pressed={orden === opcion.valor}
                    onclick={() => (orden = opcion.valor)}
                  >
                    {opcion.etiqueta}
                  </button>
                {/each}
              </div>
            </div>
          </div>

          <footer class="hoja-pie">
            <button type="button" class="boton secundario" disabled={!hayFiltros} onclick={quitarFiltros}>
              Quitar filtros
            </button>
            <button type="button" class="boton" onclick={cerrarHoja}>
              Ver {visibles.length} {visibles.length === 1 ? 'resultado' : 'resultados'}
            </button>
          </footer>
        </div>
      </div>
    {/if}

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

  .zona-filtros {
    margin-bottom: 1.25rem;
  }

  /* ---------- PC: panel con los cuatro filtros ---------- */
  .panel {
    padding: 1rem 1.1rem 1.1rem;
    border: 1px solid var(--borde);
    border-radius: 0.9rem;
    background: color-mix(in srgb, var(--campo) 60%, transparent);
  }

  .filtros {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.85rem;
  }

  .campo {
    display: grid;
    gap: 0.45rem;
  }

  .campo label,
  .rotulo {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--texto-secundario);
    font-size: 0.84rem;
    font-weight: 650;
  }

  .campo.activo label,
  .campo.activo .rotulo {
    color: var(--naranja);
  }

  .icono {
    flex: none;
  }

  /* Selector con flecha propia (en lugar de la del navegador) */
  .selector {
    position: relative;
  }

  .selector::after {
    content: '';
    position: absolute;
    top: 50%;
    right: 1.1rem;
    width: 0.45rem;
    height: 0.45rem;
    border-right: 2px solid var(--texto-secundario);
    border-bottom: 2px solid var(--texto-secundario);
    transform: translateY(-70%) rotate(45deg);
    pointer-events: none;
  }

  .selector select {
    appearance: none;
    padding-right: 2.6rem;
    cursor: pointer;
    transition: border-color 150ms ease, background 150ms ease;
  }

  .selector select:hover {
    border-color: color-mix(in srgb, var(--naranja) 55%, var(--borde));
  }

  /* El filtro que está aplicado se resalta con el color de acento */
  .campo.activo select {
    border-color: var(--naranja);
    background: color-mix(in srgb, var(--naranja) 12%, var(--campo));
  }

  /* Filtros activos: un chip por cada uno, se quitan tocándolos */
  .chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin-top: 0.85rem;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    min-height: 2.2rem;
    padding: 0.3rem 0.6rem 0.3rem 0.85rem;
    border: 1px solid color-mix(in srgb, var(--naranja) 45%, var(--borde));
    border-radius: 999px;
    background: color-mix(in srgb, var(--naranja) 14%, var(--tarjeta));
    color: var(--texto);
    font-size: 0.82rem;
    font-weight: 650;
    cursor: pointer;
    transition: background 150ms ease, border-color 150ms ease;
  }

  .chip:hover {
    border-color: var(--naranja);
    background: color-mix(in srgb, var(--naranja) 24%, var(--tarjeta));
  }

  .limpiar {
    min-height: 2.2rem;
    padding: 0.3rem 0.5rem;
    border: 0;
    background: transparent;
    color: var(--texto-secundario);
    font-size: 0.82rem;
    font-weight: 650;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }

  .limpiar:hover {
    color: var(--texto);
  }

  /* ---------- Celular: botón + hoja desde abajo ---------- */
  .desplegar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    width: 100%;
    min-height: 3rem;
    padding: 0.5rem 0.8rem;
    border: 1px solid var(--borde);
    border-radius: 0.7rem;
    background: var(--campo);
    color: var(--texto);
    font-weight: 650;
    cursor: pointer;
  }

  .insignia {
    display: inline-grid;
    min-width: 1.4rem;
    height: 1.4rem;
    padding: 0 0.35rem;
    place-items: center;
    border-radius: 999px;
    background: var(--naranja);
    color: var(--sobre-acento);
    font-size: 0.78rem;
    font-weight: 800;
  }

  .capa {
    position: fixed;
    inset: 0;
    z-index: 50;
  }

  .fondo {
    position: absolute;
    inset: 0;
    padding: 0;
    border: 0;
    background: rgb(0 0 0 / 55%);
    animation: aparecer 200ms ease;
  }

  .hoja {
    position: absolute;
    inset: auto 0 0;
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr) auto;
    max-height: 88dvh;
    border: 1px solid var(--borde);
    border-bottom: 0;
    border-radius: 1.25rem 1.25rem 0 0;
    background: var(--tarjeta);
    box-shadow: 0 -1rem 3rem var(--sombra);
    animation: subir 240ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .hoja:focus {
    outline: none;
  }

  .agarre {
    width: 2.5rem;
    height: 0.3rem;
    margin: 0.6rem auto 0;
    border-radius: 999px;
    background: var(--borde);
  }

  .hoja-cabecera {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 1.1rem 0.4rem;
  }

  .hoja-cabecera h3 {
    margin: 0;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 1.35rem;
    font-weight: 500;
    letter-spacing: -0.02em;
  }

  .cerrar {
    display: grid;
    width: 2.75rem;
    height: 2.75rem;
    place-items: center;
    border: 1px solid var(--borde);
    border-radius: 0.6rem;
    background: var(--campo);
    color: var(--texto);
    cursor: pointer;
  }

  .hoja-cuerpo {
    display: grid;
    align-content: start;
    gap: 1.15rem;
    padding: 0.6rem 1.1rem 1.1rem;
    overflow-y: auto;
  }

  .hoja-cuerpo .selector select {
    min-height: 3.1rem;
  }

  .pildoras {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .pildora {
    min-height: 2.75rem;
    padding: 0.4rem 1rem;
    border: 1px solid var(--borde);
    border-radius: 999px;
    background: var(--campo);
    color: var(--texto);
    font-size: 0.9rem;
    font-weight: 650;
    cursor: pointer;
  }

  .pildora.elegida {
    border-color: var(--naranja);
    background: var(--naranja);
    color: var(--sobre-acento);
  }

  .hoja-pie {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.6rem;
    padding: 0.8rem 1.1rem calc(0.8rem + env(safe-area-inset-bottom, 0px));
    border-top: 1px solid var(--borde);
    background: var(--tarjeta);
  }

  .hoja-pie .boton {
    min-height: 3rem;
  }

  .hoja-pie .boton:disabled {
    cursor: default;
    opacity: 0.45;
  }

  @keyframes subir {
    from {
      transform: translateY(100%);
    }
  }

  @keyframes aparecer {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .hoja,
    .fondo {
      animation: none;
    }

    .selector select,
    .chip {
      transition: none;
    }
  }

  /* Al subir a la tabla, que no quede pegada al borde de la pantalla */
  .zona-tabla {
    scroll-margin-top: 1rem;
  }

  /* Celular: cada total en su renglón, con el nombre a la izquierda y el monto alineado a la derecha */
  @media (max-width: 640px) {
    .totales {
      display: grid;
      gap: 0.35rem;
      width: 100%;
    }

    .totales span {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .totales strong {
      text-align: right;
    }
  }

  @media (max-width: 800px) {
    .filtros {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>