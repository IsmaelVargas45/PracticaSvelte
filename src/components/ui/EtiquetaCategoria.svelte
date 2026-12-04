<script>
  import { colorCategoria } from '../../lib/categorias.js'

  let { categoria } = $props()
</script>

<!-- Etiqueta de categoría: solo el color de fondo, sin punto ni borde -->
<span class="etiqueta" style:--cat={colorCategoria(categoria)}>
  {categoria}
</span>

<style>
  .etiqueta {
    display: inline-block;
    padding: 0.25rem 0.8rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--cat) 32%, var(--campo));
    color: var(--texto);
    font-size: 0.82rem;
    font-weight: 650;
  }
</style>
