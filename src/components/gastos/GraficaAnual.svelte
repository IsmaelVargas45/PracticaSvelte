<script>
  // Solo se registran las piezas necesarias para barras agrupadas.
  import { untrack } from 'svelte'
  import {
    BarController,
    BarElement,
    CategoryScale,
    Chart,
    LinearScale,
    Tooltip,
  } from 'chart.js'
  import { mesActual } from '../../lib/fechas.js'
  import { formatearMoneda } from '../../lib/formato.js'
  import { tema } from '../../lib/tema.svelte.js'

  Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip)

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

  // Cada barra se va aclarando hacia abajo.
  function degradado(chart, base) {
    const { ctx, chartArea } = chart
    if (!chartArea) return base
    const relleno = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)
    relleno.addColorStop(0, base)
    relleno.addColorStop(1, conAlfa(base, 0.55))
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
      type: 'bar',
      plugins: [franjas],
      data: {
        labels: datos.map((d) => mesCorto(d.mes)),
        datasets: series.map((serie) => ({
          label: serie.etiqueta,
          data: datos.map((d) => d[serie.clave]),
          hidden: !ocultos[serie.clave],
          backgroundColor: (contexto) => degradado(contexto.chart, colores[serie.clave]),
          hoverBackgroundColor: colores[serie.clave],
          borderRadius: { topLeft: 7, topRight: 7, bottomLeft: 0, bottomRight: 0 },
          borderSkipped: 'bottom',
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 600, easing: 'easeOutQuart' },
        interaction: { mode: 'index', intersect: false },
        categoryPercentage: 0.78,
        barPercentage: 0.92,
        datasets: { bar: { maxBarThickness: 20 } },
        font: { family: familia },
        layout: { padding: { top: 8, right: 4 } },
        scales: {
          x: {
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
              labelPointStyle: () => ({ pointStyle: 'rectRounded', rotation: 0 }),
              // Misma cuenta que "Te quedan" en el Resumen del mes.
              footer: (items) => {
                const d = datos[items[0].dataIndex]
                const queda = d.ingresos - d.egresos - d.ahorros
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
  <p class="pista">Deslizá hacia los costados para ver todos los meses.</p>
  <div class="desplazable">
    <div class="lienzo">
      <canvas aria-label="Ingresos, gastos y ahorro de cada mes del año" {@attach graficar}></canvas>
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
  }

  @media (prefers-reduced-motion: reduce) {
    .total {
      transition: none;
    }

    .total:hover {
      transform: none;
    }
  }
</style>
