<script>
  // Contenido de la ventana "Detalle" de cada tarjeta del Resumen.
  // tipo: 'ingresos' | 'gastos' | 'ahorros' | 'disponible'
  import { colorCategoria } from '../../lib/categorias.js'
  import { formatearFecha, formatearMoneda } from '../../lib/formato.js'
  import { periodo } from '../../lib/periodo.svelte.js'

  let { tipo } = $props()

  const masReciente = (a, b) => b.fecha.localeCompare(a.fecha)
  const porcentaje = (parte, total) => (total > 0 ? Math.round((parte / total) * 100) : 0)

  let extras = $derived([...periodo.ingresosDelMes].sort(masReciente))
  let gastosSueltos = $derived([...periodo.gastosDelMes].sort(masReciente))
  let cuotasDelMes = $derived([...periodo.cuotasDelMes].sort((a, b) => b.monto - a.monto))
  let aportes = $derived([...periodo.ahorrosDelMes].sort(masReciente))
  let sobrepasado = $derived(periodo.disponible < 0)
</script>

{#snippet fila(etiqueta, valor, clase = '')}
  <div class="fila {clase}">
    <dt>{etiqueta}</dt>
    <dd>{valor}</dd>
  </div>
{/snippet}

{#if tipo === 'ingresos'}
  <dl class="resumen">
    {@render fila('Sueldo mensual', periodo.sueldoDelMes > 0 ? formatearMoneda(periodo.sueldoDelMes) : 'Sin cargar')}
    {@render fila('Ingresos extra', formatearMoneda(periodo.totalExtras))}
    {@render fila('Total de ingresos', formatearMoneda(periodo.totalIngresos), 'total')}
  </dl>

  {#if periodo.sueldoDelMes === 0}
    <p class="nota">Todavía no cargaste el sueldo de este mes. Podés hacerlo desde la pestaña Movimientos.</p>
  {/if}

  <h3 class="seccion">Ingresos extra <span>{extras.length}</span></h3>
  {#if extras.length > 0}
    <ul class="lista">
      {#each extras as ingreso (ingreso.id)}
        <li class="item">
          <div class="info">
            <strong>{ingreso.descripcion}</strong>
            <small>{ingreso.tipo} · {formatearFecha(ingreso.fecha)}</small>
          </div>
          <span class="monto">{formatearMoneda(ingreso.monto)}</span>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="vacio">No cargaste ingresos extra este mes.</p>
  {/if}
{:else if tipo === 'gastos'}
  <dl class="resumen">
    {@render fila(`Gastos sueltos (${gastosSueltos.length})`, formatearMoneda(periodo.totalGastos))}
    {@render fila(`Cuotas y servicios (${cuotasDelMes.length})`, formatearMoneda(periodo.totalCuotas))}
    {@render fila('Total de gastos', formatearMoneda(periodo.totalEgresos), 'total')}
  </dl>


  <h3 class="seccion">Gastos <span>{gastosSueltos.length}</span></h3>
  {#if gastosSueltos.length > 0}
    <ul class="lista">
      {#each gastosSueltos as gasto (gasto.id)}
        <li class="item" style:--cat={colorCategoria(gasto.categoria)}>
          <div class="info">
            <strong>{gasto.descripcion}</strong>
            <small><span class="punto" aria-hidden="true"></span>{gasto.categoria} · {formatearFecha(gasto.fecha)}</small>
          </div>
          <span class="monto">{formatearMoneda(gasto.monto)}</span>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="vacio">No anotaste gastos sueltos este mes.</p>
  {/if}

  <h3 class="seccion">Cuotas y servicios <span>{cuotasDelMes.length}</span></h3>
  {#if cuotasDelMes.length > 0}
    <ul class="lista">
      {#each cuotasDelMes as cuota (cuota.id)}
        <li class="item" style:--cat={colorCategoria(cuota.categoria)}>
          <div class="info">
            <strong>{cuota.descripcion}</strong>
            <small>
              <span class="punto" aria-hidden="true"></span>{cuota.categoria} ·
              {cuota.total_cuotas ? `cuota ${cuota.numero} de ${cuota.total_cuotas}` : 'servicio mensual'}
            </small>
          </div>
          <span class="monto">{formatearMoneda(cuota.monto)}</span>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="vacio">No hay cuotas ni servicios este mes.</p>
  {/if}
{:else if tipo === 'ahorros'}
  <dl class="resumen">
    {@render fila('Aportes del mes', String(aportes.length))}
    {#if periodo.totalIngresos > 0}
      {@render fila('Parte de tus ingresos', `${porcentaje(periodo.totalAhorro, periodo.totalIngresos)}%`)}
    {/if}
    {@render fila('Total ahorrado', formatearMoneda(periodo.totalAhorro), 'total')}
  </dl>

  <h3 class="seccion">Aportes <span>{aportes.length}</span></h3>
  {#if aportes.length > 0}
    <ul class="lista">
      {#each aportes as ahorro (ahorro.id)}
        <li class="item">
          <div class="info">
            <strong>{ahorro.descripcion}</strong>
            <small>{formatearFecha(ahorro.fecha)}</small>
          </div>
          <span class="monto">{formatearMoneda(ahorro.monto)}</span>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="vacio">No anotaste ahorros este mes.</p>
  {/if}
{:else}
  <dl class="resumen">
    {#if periodo.saldoInicial > 0}
      {@render fila('Saldo del mes anterior', `+ ${formatearMoneda(periodo.saldoInicial)}`)}
    {/if}
    {@render fila('Ingresos', `+ ${formatearMoneda(periodo.totalIngresos)}`)}
    {@render fila('Gastos', `− ${formatearMoneda(periodo.totalEgresos)}`)}
    {@render fila('Ahorros', `− ${formatearMoneda(periodo.totalAhorro)}`)}
    {@render fila(
      sobrepasado ? 'Te pasaste' : 'Te quedan',
      formatearMoneda(Math.abs(periodo.disponible)),
      sobrepasado ? 'total negativo' : 'total positivo',
    )}
  </dl>

  {#if periodo.totalIngresos > 0}
    <p class="nota">
      Gastaste el {porcentaje(periodo.totalEgresos, periodo.totalIngresos)}% de tus ingresos y
      ahorraste el {porcentaje(periodo.totalAhorro, periodo.totalIngresos)}%.
      {#if sobrepasado}
        Entre gastos y ahorros superaste lo que tenías disponible este mes.
      {/if}
    </p>
  {:else}
    <p class="nota">Todavía no hay ingresos cargados este mes, por eso no se puede calcular el porcentaje.</p>
  {/if}
{/if}

<style>
  .resumen {
    display: grid;
    gap: 0.15rem;
    margin: 0;
  }

  .fila {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.55rem 0;
  }

  dt {
    color: var(--texto-secundario);
  }

  dd {
    margin: 0;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .total {
    margin-top: 0.3rem;
    padding-top: 0.85rem;
    border-top: 1px solid var(--borde);
    font-size: 1.1rem;
    font-weight: 700;
  }

  .total dt {
    color: var(--texto);
  }

  .total dd {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 1.3rem;
  }

  .total.positivo dd {
    color: var(--naranja);
  }

  .total.negativo dd {
    color: var(--error);
  }

  .nota {
    margin: 1rem 0 0;
    padding: 0.8rem 1rem;
    border-radius: 0.7rem;
    background: var(--campo);
    color: var(--texto-secundario);
    font-size: 0.9rem;
    line-height: 1.5;
  }

  .seccion {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 1.5rem 0 0.4rem;
    color: var(--texto-secundario);
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .seccion span {
    padding: 0.05rem 0.55rem;
    border-radius: 999px;
    background: var(--campo);
    letter-spacing: 0;
  }

  .lista {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.7rem 0;
    border-bottom: 1px solid var(--borde);
  }

  .item:last-child {
    border-bottom: 0;
  }

  .info {
    display: grid;
    gap: 0.15rem;
    min-width: 0;
  }

  .info strong {
    overflow-wrap: anywhere;
    font-weight: 600;
  }

  .info small {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--texto-secundario);
    font-size: 0.8rem;
  }

  /* Los montos siempre a la derecha */
  .monto {
    flex: none;
    margin-left: auto;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    text-align: right;
  }

  .punto {
    display: inline-block;
    flex: none;
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 50%;
    background: var(--cat);
  }

  /* Gasto por categoría, con una barra proporcional */
  .categoria {
    display: grid;
    gap: 0.4rem;
    padding: 0.55rem 0;
  }

  .info-categoria {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  

  .barra {
    display: block;
    height: 0.4rem;
    overflow: hidden;
    border-radius: 999px;
    background: var(--campo);
  }

  .vacio {
    margin: 0.5rem 0 0;
    color: var(--texto-secundario);
    font-size: 0.9rem;
  }
</style>
