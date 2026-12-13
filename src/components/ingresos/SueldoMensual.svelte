<script>
  import { mensajeDeError } from '../../lib/errores.js'
  import { validarMonto } from '../../lib/validaciones.js'
  import { formatearMoneda } from '../../lib/formato.js'
  import { nombreMes, sumarMeses } from '../../lib/fechas.js'
  import { periodo } from '../../lib/periodo.svelte.js'
  import { sueldos } from '../../lib/sueldos.svelte.js'
  import Aviso from '../ui/Aviso.svelte'
  import Tarjeta from '../ui/Tarjeta.svelte'

  // onGuardado (opcional): se llama después de guardar o eliminar el sueldo.
  let { onGuardado } = $props()

  // El padre usa {#key periodo.mes} para recrear este componente al cambiar de mes,
  // por eso alcanza con leer el mes una sola vez.
  // svelte-ignore state_referenced_locally
  const mes = periodo.mes
  // svelte-ignore state_referenced_locally
  const mesAnterior = sumarMeses(mes, -1)

  let registro = $derived(sueldos.registroDe(mes))
  let anterior = $derived(sueldos.registroDe(mesAnterior))

  // Lo que se escribió en el campo; null = no se tocó (se muestra el sueldo guardado).
  let escrito = $state(null)
  let monto = $derived(escrito ?? registro?.monto ?? '')

  let guardando = $state(false)
  let error = $state('')
  let campo = $state()

  async function guardar(evento) {
    evento.preventDefault()
    error = validarMonto(monto)
    if (error) return

    guardando = true
    try {
      await sueldos.establecer(mes, Number(monto))
      escrito = null
      onGuardado?.()
    } catch (errorGuardado) {
      console.error('No se pudo guardar el sueldo:', errorGuardado)
      error = mensajeDeError(errorGuardado, 'No se pudo guardar el sueldo.')
    } finally {
      guardando = false
    }
  }

  async function eliminar() {
    if (!confirm(`¿Seguro que querés eliminar el sueldo de ${nombreMes(mes)}?`)) return

    error = ''
    try {
      await sueldos.eliminar(registro.id)
      escrito = null
    } catch (errorEliminar) {
      console.error('No se pudo eliminar el sueldo:', errorEliminar)
      error = mensajeDeError(errorEliminar, 'No se pudo eliminar el sueldo.')
    }
  }

  // Deja el monto del mes anterior en el campo; queda para revisarlo y guardarlo.
  function copiarAnterior() {
    escrito = String(anterior.monto)
    campo?.focus()
  }
</script>

<Tarjeta titulo={`Sueldo de ${nombreMes(mes)}`}>
  {#snippet acciones()}
    <span class="estado" class:cargado={registro}>
      {registro ? 'Cargado' : 'Sin cargar'}
    </span>
  {/snippet}

  <p class="ayuda">
    {#if registro}
      El sueldo de este mes es {formatearMoneda(registro.monto)}. Cada mes tiene el suyo: los demás
      meses no cambian.
    {:else}
      Todavía no cargaste el sueldo de este mes. Cada mes tiene el suyo, no se repite solo.
    {/if}
  </p>

  <form onsubmit={guardar}>
    <div class="campo">
      <label for="sueldo-monto">Monto</label>
      <div class="monto">
        <span class="prefijo" aria-hidden="true">$</span>
        <input
          id="sueldo-monto"
          type="number"
          min="0.01"
          step="0.01"
          inputmode="decimal"
          placeholder="0,00"
          value={monto}
          oninput={(evento) => (escrito = evento.currentTarget.value)}
          bind:this={campo}
          required
          disabled={guardando}
        />
      </div>
    </div>

    <div class="acciones">
      <button class="boton" type="submit" disabled={guardando}>
        {guardando ? 'Guardando...' : registro ? 'Actualizar sueldo' : 'Guardar sueldo'}
      </button>

      {#if !registro && anterior}
        <button class="boton secundario" type="button" onclick={copiarAnterior} disabled={guardando}>
          Copiar de {nombreMes(mesAnterior).split(' ')[0].toLowerCase()} ({formatearMoneda(anterior.monto)})
        </button>
      {/if}

      {#if registro}
        <button class="eliminar" type="button" onclick={eliminar} disabled={guardando}>
          Eliminar
        </button>
      {/if}
    </div>
  </form>

  {#if error}
    <Aviso tipo="error">{error}</Aviso>
  {/if}
</Tarjeta>

<style>
  .ayuda {
    margin: 0 0 1rem;
    color: var(--texto-secundario);
    font-size: 0.86rem;
    line-height: 1.5;
  }

  .estado {
    padding: 0.15rem 0.7rem;
    border-radius: 999px;
    background: var(--campo);
    color: var(--texto-secundario);
    font-size: 0.75rem;
    font-weight: 700;
  }

  .estado.cargado {
    background: color-mix(in srgb, var(--naranja) 18%, var(--campo));
    color: var(--naranja);
  }

  form {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 0.85rem;
  }

  .campo {
    display: grid;
    flex: 1 1 14rem;
    max-width: 22rem;
    gap: 0.4rem;
  }

  /* Monto con el signo $ dentro del campo */
  .monto {
    position: relative;
  }

  .prefijo {
    position: absolute;
    top: 50%;
    left: 0.85rem;
    transform: translateY(-50%);
    color: var(--texto-secundario);
    font-weight: 700;
    pointer-events: none;
  }

  .monto input {
    padding-left: 1.9rem;
  }

  .acciones {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
  }

  .eliminar {
    min-height: 2.8rem;
    padding: 0.65rem 1rem;
    border: 1px solid color-mix(in srgb, var(--error) 45%, transparent);
    border-radius: 0.55rem;
    background: color-mix(in srgb, var(--error) 14%, var(--tarjeta));
    color: var(--error);
    font-weight: 700;
    cursor: pointer;
  }

  .eliminar:hover:not(:disabled) {
    border-color: var(--error);
    background: var(--error);
    color: var(--sobre-acento);
  }

  @media (max-width: 480px) {
    .campo {
      flex-basis: 100%;
      max-width: none;
    }

    .acciones,
    .acciones :global(.boton),
    .eliminar {
      width: 100%;
    }
  }
</style>
