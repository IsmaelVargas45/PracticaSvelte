<script>
  // Solo se registran las piezas necesarias para los gráficos de líneas y de barras.
  import { untrack } from 'svelte'
  import {
    BarController,
    BarElement,
    CategoryScale,
    Chart,
    Filler,
    LinearScale,
    LineController,
    LineElement,
    PointElement,
    Tooltip,
  } from 'chart.js'
  import { mesActual } from '../../lib/fechas.js'
  import { formatearMoneda } from '../../lib/formato.js'
  import { tema } from '../../lib/tema.svelte.js'

  Chart.register(
    LineController,
    LineElement,
    PointElement,
    Filler,
    BarController,
    BarElement,
    CategoryScale,
    LinearScale,
    Tooltip,
  )

  // datos: [{ mes: 'AAAA-MM', ingresos, egresos, ahorros }] x 12 (totalesDelAnio de periodo).
  let { datos } = $props()


  const compacto = new Intl.NumberFormat('es-AR', { notation: 'compact', maximumFractionDigits: 1 })
  const porcentaje = new Intl.NumberFormat('es-AR', { style: 'percent', maximumFractionDigits: 0 })

  // Las tres series. Las tarjetas de abajo las muestran y también las prenden o apagan.
  const series = [
    { clave: 'ingresos', etiqueta: 'Ingresos', variable: '--naranja', detalle: 'Sueldo y extras' },
    { clave: 'egresos', etiqueta: 'Gastos', variable: '--error', detalle: 'Gastos y cuotas' },
    { clave: 'ahorros', etiqueta: 'Ahorro', variable: '--ahorro', detalle: 'Lo que apartaste' },
  ]

  let visibles = $state({ ingresos: true, egresos: true, ahorros: true })
  let grafico = null

  // Tipo de gráfica que eligió la persona: 'lineas' o 'barras'. Se recuerda entre visitas.
  const tipos = [
    { clave: 'lineas', etiqueta: 'Líneas' },
    { clave: 'barras', etiqueta: 'Barras' },
  ]

  function tipoGuardado() {
    try {
      const guardado = localStorage.getItem('graficaAnual')
      return guardado === 'barras' ? 'barras' : 'lineas'
    } catch {
      return 'lineas'
    }
  }

  let tipo = $state(tipoGuardado())

  function elegirTipo(clave) {
    tipo = clave
    try {
      localStorage.setItem('graficaAnual', clave)
    } catch {}
  }

  let hayDatos = $derived(datos.some((d) => d.ingresos || d.egresos || d.ahorros))
  let totales = $derived({
    ingresos: datos.reduce((suma, d) => suma + d.ingresos, 0),
    egresos: datos.reduce((suma, d) => suma + d.egresos, 0),
    ahorros: datos.reduce((suma, d) => suma + d.ahorros, 0),
  })

  // Cuánto pesa cada total sobre los ingresos del año (solo si hubo ingresos).
  function peso(clave) {
    if (clave === 'ingresos') return series[0].detalle
    if (totales.ingresos <= 0) return series.find((s) => s.clave === clave).detalle
    return `${porcentaje.format(totales[clave] / totales.ingresos)} de los ingresos`
  }

  function mayuscula(texto) {
    return texto.charAt(0).toUpperCase() + texto.slice(1)
  }

  function mesCorto(mes) {
    const texto = new Date(`${mes}-15T12:00:00`).toLocaleDateString('es-AR', { month: 'short' })
    return mayuscula(texto.replace('.', ''))
  }

  function mesLargo(mes) {
    const texto = new Date(`${mes}-15T12:00:00`).toLocaleDateString('es-AR', {
      month: 'long',
      year: 'numeric',
    })
    return mayuscula(texto)
  }

  // Canvas no entiende var(--color) ni color-mix: se pasan colores #rrggbb ya resueltos.
  function conAlfa(hex, alfa) {
    const h = hex.replace('#', '')
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
    return `rgba(${r}, ${g}, ${b}, ${alfa})`
  }

  // El área bajo cada línea se va aclarando hacia abajo.
  function degradado(chart, base) {
    const { ctx, chartArea } = chart
    if (!chartArea) return conAlfa(base, 0.1)
    const relleno = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)
    relleno.addColorStop(0, conAlfa(base, 0.22))
    relleno.addColorStop(1, conAlfa(base, 0))
    return relleno
  }

  function alternar(clave, indice) {
    visibles[clave] = !visibles[clave]
    grafico?.setDatasetVisibility(indice, visibles[clave])
    grafico?.update()
  }

  // Attachment: conecta Chart.js con el <canvas>. Al leer `datos` y el tema acá adentro,
  // el gráfico se vuelve a crear cuando cambia el año, los movimientos o el modo claro/oscuro.
  function graficar(canvas) {
    void tema.actual

    const estilos = getComputedStyle(document.documentElement)
    const color = (nombre) => estilos.getPropertyValue(nombre).trim()
    const acento = color('--naranja')
    const textoSecundario = color('--texto-secundario')
    const familia = getComputedStyle(canvas).fontFamily
    const colores = { ingresos: acento, egresos: color('--error'), ahorros: color('--ahorro') }

    // Mes de hoy dentro del año que se está viendo (-1 si es otro año).
    // Al leer `tipo` acá, cambiar de líneas a barras vuelve a crear el gráfico.
    const esBarras = tipo === 'barras'

    const indiceActual = datos.findIndex((d) => d.mes === mesActual())
    const ocultos = untrack(() => ({ ...visibles }))

    // Franja de fondo detrás del mes: suave en el mes actual, más fuerte bajo el mouse.
    const franjas = {
      id: 'franjas',
      beforeDatasetsDraw(chart) {
        const { ctx, chartArea, scales } = chart
        const activo = chart.tooltip?.getActiveElements?.()[0]?.index
        const dibujar = (indice, alfa) => {
          const ancho = scales.x.getPixelForTick(1) - scales.x.getPixelForTick(0)
          const x = scales.x.getPixelForTick(indice) - ancho / 2 + 2
          ctx.save()
          ctx.fillStyle = conAlfa(acento, alfa)
          ctx.beginPath()
          if (ctx.roundRect) ctx.roundRect(x, chartArea.top, ancho - 4, chartArea.height, 10)
          else ctx.rect(x, chartArea.top, ancho - 4, chartArea.height)
          ctx.fill()
          ctx.restore()
        }
        if (indiceActual >= 0 && activo !== indiceActual) dibujar(indiceActual, 0.07)
        if (activo !== undefined) dibujar(activo, 0.13)
      },
    }

    grafico = new Chart(canvas, {
      type: esBarras ? 'bar' : 'line',
      plugins: [franjas],
      data: {
        labels: datos.map((d) => mesCorto(d.mes)),
        datasets: series.map((serie) => {
          const base = {
            label: serie.etiqueta,
            data: datos.map((d) => d[serie.clave]),
            hidden: !ocultos[serie.clave],
            borderColor: colores[serie.clave],
          }

          if (esBarras) {
            return {
              ...base,
              backgroundColor: conAlfa(colores[serie.clave], 0.85),
              hoverBackgroundColor: colores[serie.clave],
              borderWidth: 0,
              borderRadius: serie.clave === 'ahorros' || serie.clave === 'ingresos' ? 5 : 0,
              borderSkipped: false,
              categoryPercentage: 0.82,
              barPercentage: 0.92,
              maxBarThickness: 22,
              // Dos columnas por mes: ingresos solos y, al lado, gastos + ahorro apilados
              stack: serie.clave === 'ingresos' ? 'ingresos' : 'salidas',
            }
          }

          return {
            ...base,
            backgroundColor: (contexto) => degradado(contexto.chart, colores[serie.clave]),
            fill: true,
            tension: 0.35,
            borderWidth: 2.5,
            pointRadius: 3.5,
            pointHoverRadius: 6,
            pointBackgroundColor: colores[serie.clave],
            pointBorderColor: color('--tarjeta'),
            pointBorderWidth: 2,
          }
        }),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 600, easing: 'easeOutQuart' },
        interaction: { mode: 'index', intersect: false },
        font: { family: familia },
        layout: { padding: { top: 8, right: 4 } },
        scales: {
          x: {
            // Con offset los puntos quedan en el centro de cada mes, igual que la franja de fondo
            offset: true,
            stacked: esBarras,
            grid: { display: false },
            border: { display: false },
            ticks: {
              padding: 8,
              color: (c) => (c.index === indiceActual ? acento : textoSecundario),
              font: (c) => ({ size: 12, weight: c.index === indiceActual ? 700 : 500 }),
            },
          },
          y: {
            beginAtZero: true,
            stacked: esBarras,
            border: { display: false },
            grid: { color: conAlfa(textoSecundario, 0.18), tickBorderDash: [3, 4], borderDash: [3, 4] },
            ticks: {
              padding: 10,
              maxTicksLimit: 6,
              color: textoSecundario,
              font: { size: 11.5 },
              callback: (valor) => `$ ${compacto.format(valor)}`,
            },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: color('--tarjeta'),
            titleColor: color('--texto'),
            bodyColor: color('--texto'),
            footerColor: color('--texto'),
            borderColor: color('--borde'),
            borderWidth: 1,
            cornerRadius: 12,
            padding: 14,
            animation: { duration: 120 },
            caretSize: 0,
            caretPadding: 10,
            boxPadding: 6,
            usePointStyle: true,
            titleFont: { size: 13, weight: 700 },
            bodyFont: { size: 12.5 },
            footerFont: { size: 12.5, weight: 700 },
            titleMarginBottom: 8,
            footerMarginTop: 10,
            callbacks: {
              title: (items) => mesLargo(datos[items[0].dataIndex].mes),
              label: (item) => ` ${item.dataset.label}:  ${formatearMoneda(item.parsed.y)}`,
              labelPointStyle: () => ({ pointStyle: 'circle', rotation: 0 }),
              // Misma cuenta que "Te quedan" en el Resumen del mes (incluye el saldo que viene de antes).
              footer: (items) => {
                const d = datos[items[0].dataIndex]
                const queda = (d.saldoInicial ?? 0) + d.ingresos - d.egresos - d.ahorros
                return `${queda < 0 ? 'Te pasaste por' : 'Te quedan'}  ${formatearMoneda(Math.abs(queda))}`
              },
            },
          },
        },
      },
    })

    // En pantallas angostas la gráfica se desliza: se deja a la vista el mes actual (o el último).
    const contenedor = canvas.closest('.desplazable')
    if (contenedor && contenedor.scrollWidth > contenedor.clientWidth) {
      const indiceVisible = indiceActual >= 0 ? indiceActual : datos.length - 1
      const centro = ((indiceVisible + 0.5) / datos.length) * contenedor.scrollWidth
      contenedor.scrollLeft = centro - contenedor.clientWidth / 2
    }

    return () => {
      grafico?.destroy()
      grafico = null
    }
  }
</script>

{#if !hayDatos}
  <p class="vacio">Todavía no hay movimientos en este año para graficar.</p>
{:else}
  <!-- En pantallas angostas la gráfica mantiene un ancho mínimo y se desliza hacia los costados -->
  <div class="tipos" role="group" aria-label="Tipo de gráfica">
    {#each tipos as opcion (opcion.clave)}
      <button
        type="button"
        class="tipo"
        class:activo={tipo === opcion.clave}
        aria-pressed={tipo === opcion.clave}
        onclick={() => elegirTipo(opcion.clave)}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          {#if opcion.clave === 'lineas'}
            <path d="M3 17l5-6 4 3 8-9" />
          {:else}
            <path d="M6 20v-8M12 20V5M18 20v-5" />
          {/if}
        </svg>
        {opcion.etiqueta}
      </button>
    {/each}
  </div>

  <p class="pista">Deslizá hacia los costados para ver todos los meses.</p>
  <div class="desplazable">
    <div class="lienzo" class:barras={tipo === 'barras'}>
      <canvas aria-label={`Evolución mensual de ingresos, gastos y ahorro durante el año, en ${tipo === 'barras' ? 'barras' : 'líneas'}`} {@attach graficar}></canvas>
    </div>
  </div>

  <!-- Los totales del año; tocar uno muestra u oculta esa serie en la gráfica -->
  <ul class="totales">
    {#each series as serie, indice (serie.clave)}
      <li>
        <button
          type="button"
          class="total"
          class:apagado={!visibles[serie.clave]}
          style:--color={`var(${serie.variable})`}
          aria-pressed={visibles[serie.clave]}
          onclick={() => alternar(serie.clave, indice)}
        >
          <span class="titulo">{serie.etiqueta} del año</span>
          <strong>{formatearMoneda(totales[serie.clave])}</strong>
          <span class="detalle">{peso(serie.clave)}</span>
        </button>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .desplazable {
    overflow-x: auto;
  }

  .lienzo {
    position: relative;
    min-width: 30rem;
    height: 21rem;
  }

  /* Las barras necesitan un poco más de ancho para no quedar apretadas */
  .lienzo.barras {
    min-width: 38rem;
  }

  /* Selector entre gráfica de líneas y de barras */
  .tipos {
    display: flex;
    width: fit-content;
    margin: 0 0 0.9rem auto;
    padding: 0.2rem;
    gap: 0.2rem;
    border: 1px solid var(--borde);
    border-radius: 0.7rem;
    background: var(--campo);
  }

  .tipo {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    min-height: 2.2rem;
    padding: 0.3rem 0.8rem;
    border: 0;
    border-radius: 0.5rem;
    background: transparent;
    color: var(--texto-secundario);
    font-size: 0.82rem;
    font-weight: 650;
    cursor: pointer;
    transition: background 150ms ease, color 150ms ease;
  }

  .tipo:hover:not(.activo) {
    color: var(--texto);
  }

  .tipo.activo {
    background: var(--naranja);
    color: var(--sobre-acento);
  }

  /* Solo hace falta en pantallas donde la gráfica no entra completa */
  .pista {
    display: none;
    margin: 0 0 0.5rem;
    color: var(--texto-secundario);
    font-size: 0.78rem;
  }

  .totales {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: 0.85rem;
    margin: 1.5rem 0 0;
    padding: 0;
    list-style: none;
  }

  .total {
    --color: var(--naranja);

    position: relative;
    display: grid;
    gap: 0.25rem;
    width: 100%;
    padding: 0.9rem 1rem 0.85rem;
    overflow: hidden;
    border: 1px solid var(--borde);
    border-radius: 0.9rem;
    background: linear-gradient(
      160deg,
      color-mix(in srgb, var(--color) 12%, var(--campo)),
      var(--campo) 70%
    );
    color: var(--texto);
    text-align: left;
    cursor: pointer;
    transition: transform 150ms ease, border-color 150ms ease, opacity 150ms ease;
  }

  /* Línea de color arriba de cada tarjeta */
  .total::before {
    content: '';
    position: absolute;
    inset: 0 0 auto;
    height: 3px;
    background: var(--color);
  }

  .total:hover {
    transform: translateY(-2px);
    border-color: color-mix(in srgb, var(--color) 55%, var(--borde));
  }

  .total.apagado {
    opacity: 0.5;
    background: var(--campo);
  }

  .total.apagado::before {
    background: var(--borde);
  }

  .titulo {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--texto-secundario);
    font-size: 0.82rem;
    font-weight: 650;
  }

  /* Los montos siempre a la derecha */
  strong {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 1.3rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
    text-align: right;
  }

  .detalle {
    color: var(--texto-secundario);
    font-size: 0.78rem;
    text-align: right;
  }

  .vacio {
    margin: 0;
    color: var(--texto-secundario);
    font-size: 0.86rem;
  }

  @media (max-width: 560px) {
    .pista {
      display: block;
    }
  }

  @media (max-width: 480px) {
    .lienzo {
      height: 18rem;
    }

    .tipos {
      width: 100%;
    }

    .tipo {
      flex: 1;
      justify-content: center;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .total,
    .tipo {
      transition: none;
    }

    .total:hover {
      transform: none;
    }
  }
</style>
