<script>
  // RNF02: listagens paginadas a cada 50 registros
  import { page } from '$app/state';

  let { pagina, temProxima } = $props();

  const link = (n) => {
    const url = new URL(page.url);
    url.searchParams.set('pagina', String(n));
    url.searchParams.delete('ok');
    return url.pathname + url.search;
  };
</script>

{#if pagina > 1 || temProxima}
  <nav class="paginacao">
    {#if pagina > 1}<a class="botao secundario pequeno" href={link(pagina - 1)}>← Anterior</a>{/if}
    <span class="suave">Página {pagina}</span>
    {#if temProxima}<a class="botao secundario pequeno" href={link(pagina + 1)}>Próxima →</a>{/if}
  </nav>
{/if}
