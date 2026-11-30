<script>
  import { tema } from '../../lib/tema.svelte.js'

  let oscuro = $derived(tema.actual === 'oscuro')
</script>

<button
  type="button"
  class="tema"
  aria-label={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
  title={oscuro ? 'Modo claro' : 'Modo oscuro'}
  onclick={() => tema.alternar()}
>
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {#if oscuro}
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    {:else}
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    {/if}
  </svg>
</button>

<style>
  .tema {
    display: grid;
    width: 2.5rem;
    height: 2.5rem;
    place-items: center;
    padding: 0;
    border: 1px solid var(--borde);
    border-radius: 0.55rem;
    background: var(--tarjeta);
    color: var(--texto-secundario);
    cursor: pointer;
  }

  .tema:hover {
    border-color: var(--naranja);
    color: var(--texto);
  }
</style>
