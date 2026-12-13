<script>
  import { mensajeDeError } from '../../lib/errores.js'
  import { primerError, validarDescripcion, validarFecha, validarMonto } from '../../lib/validaciones.js'
  import Aviso from '../ui/Aviso.svelte'

  // fechaInicial: la fecha con la que arranca el formulario (por defecto, hoy).
  let { fechaInicial = null, onGuardar } = $props()

  let descripcion = $state('')
  let monto = $state('')
  // svelte-ignore state_referenced_locally
  let fecha = $state(fechaInicial ?? new Date().toLocaleDateString('en-CA'))

  let error = $state('')
  let guardando = $state(false)
  let campoDescripcion = $state()

  async function enviar(event) {
    event.preventDefault()
    error = primerError(
      validarDescripcion(descripcion),
      validarMonto(monto),
      validarFecha(fecha),
    )
    if (error) return

    guardando = true

    try {
      await onGuardar({
        descripcion: descripcion.trim(),
        monto: Number(monto),
        fecha,
      })

      descripcion = ''
      monto = ''
      campoDescripcion?.focus()
    } catch (errorGuardado) {
      console.error('No se pudo guardar el ahorro:', errorGuardado)
      error = mensajeDeError(errorGuardado, 'No se pudo guardar el ahorro.')
    } finally {
      guardando = false
    }
  }
</script>

<form onsubmit={enviar}>
  <div class="fila-principal">
    <div class="campo descripcion">
      <label for="ahorro-descripcion">Descripción</label>
      <input
        id="ahorro-descripcion"
        type="text"
        placeholder="Ej: Fondo de emergencia"
        maxlength="80"
        bind:value={descripcion}
        bind:this={campoDescripcion}
        required
        disabled={guardando}
      />
    </div>

    <div class="campo">
      <label for="ahorro-monto">Monto</label>
      <div class="monto">
        <span class="prefijo" aria-hidden="true">$</span>
        <input
          id="ahorro-monto"
          type="number"
          min="0.01"
          step="0.01"
          inputmode="decimal"
          placeholder="0,00"
          bind:value={monto}
          required
          disabled={guardando}
        />
      </div>
    </div>

    <div class="campo">
      <label for="ahorro-fecha">Fecha</label>
      <input id="ahorro-fecha" type="date" bind:value={fecha} required disabled={guardando} />
    </div>
  </div>

  <div class="acciones">
    <button class="boton" type="submit" disabled={guardando}>
      {guardando ? 'Guardando...' : 'Anotar ahorro'}
    </button>
  </div>

  {#if error}
    <Aviso tipo="error">{error}</Aviso>
  {/if}
</form>

<style>
  form {
    display: grid;
    gap: 1rem;
  }

  .fila-principal {
    display: grid;
    grid-template-columns: minmax(0, 2fr) repeat(2, minmax(0, 1fr));
    gap: 0.85rem;
  }

  .campo {
    display: grid;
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
    justify-content: flex-end;
  }

  @media (max-width: 700px) {
    .fila-principal {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .descripcion {
      grid-column: 1 / -1;
    }
  }

  @media (max-width: 420px) {
    .fila-principal {
      grid-template-columns: 1fr;
    }

    .acciones,
    .acciones :global(.boton) {
      width: 100%;
    }
  }
</style>
