import { ahorros } from './ahorros.svelte.js'
import { cuotas } from './cuotas.svelte.js'
import { mesActual, mesDe, sumarMeses } from './fechas.js'
import { gastos } from './gastos.svelte.js'
import { ingresos } from './ingresos.svelte.js'
import { filaDeAhorro, filaDeGasto, filaDeIngreso, porFechaReciente } from './movimientos.js'
import { sueldos } from './sueldos.svelte.js'

// Mes elegido y sus totales. Lo comparten Resumen y Movimientos,
// así el mes se mantiene al cambiar de pestaña.
class Periodo {
  mes = $state(mesActual())

  // Mes elegido en el filtro del Historial ('' = todos los meses).
  mesHistorial = $state('')

  // Año que muestra la gráfica anual del Resumen.
  anio = $state(Number(mesActual().slice(0, 4)))

  gastosDelMes = $derived(gastos.lista.filter((gasto) => mesDe(gasto.fecha) === this.mes))
  cuotasDelMes = $derived(cuotas.delMes(this.mes))

  totalGastos = $derived(this.gastosDelMes.reduce((suma, gasto) => suma + gasto.monto, 0))
  totalCuotas = $derived(this.cuotasDelMes.reduce((suma, cuota) => suma + cuota.monto, 0))

  ingresosDelMes = $derived(ingresos.lista.filter((ingreso) => mesDe(ingreso.fecha) === this.mes))
  totalExtras = $derived(this.ingresosDelMes.reduce((suma, ingreso) => suma + ingreso.monto, 0))

  ahorrosDelMes = $derived(ahorros.lista.filter((ahorro) => mesDe(ahorro.fecha) === this.mes))
  totalAhorro = $derived(this.ahorrosDelMes.reduce((suma, ahorro) => suma + ahorro.monto, 0))

  // El sueldo que rige en el mes elegido (puede ser distinto en cada mes).
  sueldoDelMes = $derived(sueldos.delMes(this.mes))

  // Ingreso mensual: sueldo + lo que se anotó en el mes (aguinaldo, extras...).
  totalIngresos = $derived(this.sueldoDelMes + this.totalExtras)
  // Egreso mensual: todo lo que sale en el mes.
  totalEgresos = $derived(this.totalGastos + this.totalCuotas)
  // Lo que sobró (o faltó) de todos los meses anteriores: pasa al mes siguiente como saldo inicial.
  saldoInicial = $derived(this.saldoInicialDe(this.mes))
  // Lo que queda para gastar: el saldo que viene de antes + ingresos - gastos - ahorros.
  // Lo ahorrado no es un gasto, pero ya está apartado.
  disponible = $derived(this.saldoInicial + this.totalIngresos - this.totalEgresos - this.totalAhorro)

  // Primer mes con algún dato: desde ahí empieza a arrastrarse el saldo.
  primerMes = $derived.by(() => {
    const fechas = [
      ...gastos.lista.map((item) => item.fecha),
      ...ingresos.lista.map((item) => item.fecha),
      ...ahorros.lista.map((item) => item.fecha),
      ...cuotas.lista.map((item) => item.mes_inicio),
      ...sueldos.lista.map((item) => item.mes_desde),
    ].map((fecha) => mesDe(String(fecha)))
    return fechas.length ? fechas.reduce((a, b) => (a < b ? a : b)) : null
  })

  // Saldo con el que arranca cada mes: { 'AAAA-MM': monto }. Es la suma de lo que sobró
  // (ingresos - gastos - ahorros) en los meses anteriores. Los déficits no se arrastran.
  saldosIniciales = $derived.by(() => {
    const saldos = {}
    const primero = this.primerMes
    if (!primero) return saldos

    const sumarPorMes = (lista) => {
      const totales = {}
      for (const item of lista) {
        const mes = mesDe(item.fecha)
        totales[mes] = (totales[mes] ?? 0) + item.monto
      }
      return totales
    }
    const gastosPorMes = sumarPorMes(gastos.lista)
    const extrasPorMes = sumarPorMes(ingresos.lista)
    const ahorrosPorMes = sumarPorMes(ahorros.lista)

    // Se calcula hasta el último mes que se puede mirar (el elegido o diciembre del año de la gráfica)
    const fin = [this.mes, `${this.anio}-12`, `${this.anioMaximo}-12`].reduce((a, b) => (a > b ? a : b))
    let acumulado = 0
    for (let mes = primero; mes <= fin; mes = sumarMeses(mes, 1)) {
      saldos[mes] = acumulado
      const cuotasDelMes = cuotas.delMes(mes).reduce((suma, cuota) => suma + cuota.monto, 0)
      // Solo pasa al mes siguiente lo que sobra: si el mes cierra en negativo, el saldo vuelve a 0
      acumulado = Math.max(
        0,
        acumulado +
          sueldos.delMes(mes) + (extrasPorMes[mes] ?? 0) -
          ((gastosPorMes[mes] ?? 0) + cuotasDelMes) -
          (ahorrosPorMes[mes] ?? 0),
      )
    }
    return saldos
  })

  saldoInicialDe(mes) {
    return this.saldosIniciales[mes] ?? 0
  }

  // Todo lo que entró y salió en el mes, en una sola lista para la tabla.
  movimientos = $derived.by(() => {
    const conFecha = [
      ...this.gastosDelMes.map(filaDeGasto),
      ...this.ingresosDelMes.map(filaDeIngreso),
      ...this.ahorrosDelMes.map(filaDeAhorro),
    ].sort(porFechaReciente)

    // Lo que se repite todos los meses no tiene fecha: va al final.
    const mensuales = this.cuotasDelMes.map((cuota) => ({
      clave: `cuota-${cuota.id}`,
      origen: 'cuota',
      id: cuota.id,
      tipo: 'egreso',
      fecha: null,
      descripcion: `${cuota.descripcion} (cuota ${cuota.numero}${cuota.total_cuotas ? ` de ${cuota.total_cuotas}` : ''})`,
      categoria: cuota.categoria,
      monto: cuota.monto,
    }))

    if (this.sueldoDelMes > 0) {
      mensuales.unshift({
        clave: 'sueldo',
        origen: 'sueldo',
        id: 0,
        tipo: 'ingreso',
        fecha: null,
        descripcion: 'Sueldo mensual',
        categoria: 'Sueldo',
        monto: this.sueldoDelMes,
      })
    }

    return [...conFecha, ...mensuales]
  })

  // Años para elegir en la gráfica anual: el actual y todos los que tienen movimientos.
  aniosDisponibles = $derived.by(() => {
    const anios = new Set([Number(mesActual().slice(0, 4))])
    for (const lista of [gastos.lista, ingresos.lista, ahorros.lista]) {
      for (const item of lista) anios.add(Number(item.fecha.slice(0, 4)))
    }
    return [...anios].sort((a, b) => b - a)
  })

  // Rango de años que se puede recorrer en la gráfica: desde el primero con datos hasta el año que viene.
  anioMinimo = $derived.by(() => {
    let minimo = Number(mesActual().slice(0, 4))
    const fechas = [
      ...gastos.lista.map((item) => item.fecha),
      ...ingresos.lista.map((item) => item.fecha),
      ...ahorros.lista.map((item) => item.fecha),
      ...cuotas.lista.map((item) => item.mes_inicio),
      ...sueldos.lista.map((item) => item.mes_desde),
    ]
    for (const fecha of fechas) {
      const anio = Number(String(fecha).slice(0, 4))
      if (anio < minimo) minimo = anio
    }
    return minimo
  })
  anioMaximo = $derived(Number(mesActual().slice(0, 4)) + 1)

  // Los 12 meses del año elegido con sus tres totales: ingresos, egresos y ahorros.
  // Se calculan igual que los del mes (sueldo + extras / gastos + cuotas / ahorros).
  totalesDelAnio = $derived.by(() => {
    const sumarPorMes = (lista) => {
      const totales = {}
      for (const item of lista) {
        const mes = mesDe(item.fecha)
        totales[mes] = (totales[mes] ?? 0) + item.monto
      }
      return totales
    }
    const gastosPorMes = sumarPorMes(gastos.lista)
    const extrasPorMes = sumarPorMes(ingresos.lista)
    const ahorrosPorMes = sumarPorMes(ahorros.lista)

    return Array.from({ length: 12 }, (_, indice) => {
      const mes = `${this.anio}-${String(indice + 1).padStart(2, '0')}`
      const cuotasDelMes = cuotas.delMes(mes).reduce((suma, cuota) => suma + cuota.monto, 0)
      return {
        mes,
        ingresos: sueldos.delMes(mes) + (extrasPorMes[mes] ?? 0),
        egresos: (gastosPorMes[mes] ?? 0) + cuotasDelMes,
        ahorros: ahorrosPorMes[mes] ?? 0,
        saldoInicial: this.saldoInicialDe(mes),
      }
    })
  })

  porCategoria = $derived.by(() => {
    const totales = {}
    for (const gasto of this.gastosDelMes) {
      totales[gasto.categoria] = (totales[gasto.categoria] ?? 0) + gasto.monto
    }
    for (const cuota of this.cuotasDelMes) {
      totales[cuota.categoria] = (totales[cuota.categoria] ?? 0) + cuota.monto
    }
    return Object.entries(totales)
      .map(([categoria, total]) => ({ categoria, total }))
      .sort((a, b) => b.total - a.total)
  })
}

export const periodo = new Periodo()
