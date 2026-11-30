<script>
  import { colorCategoria } from '../../lib/categorias.js'

  let { categoria } = $props()
</script>

<!-- Mismo aspecto que los chips del selector de categoría -->
<span class="etiqueta" style:--cat={colorCategoria(categoria)}>
  <span class="punto" aria-hidden="true"></span>
  {categoria}
</span>

<style>
  .etiqueta {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.25rem 0.8rem;
    border: 1px solid var(--cat);
    border-radius: 999px;
    background: color-mix(in srgb, var(--cat) 22%, var(--campo));
    color: var(--texto);
    font-size: 0.82rem;
    font-weight: 650;
  }

  .punto {
    flex: none;
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 50%;
    background: var(--cat);
  }
</style>
