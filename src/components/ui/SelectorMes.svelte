<script>
  import { periodo } from '../../lib/periodo.svelte.js'
</script>

<div class="selector">
  <label for="mes">Mes</label>
  <input id="mes" type="month" bind:value={periodo.mes} />
</div>

<style>
  .selector {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  .selector input {
    width: auto;
  }
</style>
