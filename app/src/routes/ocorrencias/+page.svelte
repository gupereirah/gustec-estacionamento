<script>
  import { enhance } from '$app/forms';
  import Icone from '$lib/components/Icone.svelte';
  import Paginacao from '$lib/components/Paginacao.svelte';
  import Placa from '$lib/components/Placa.svelte';
  import { STATUS_OCORRENCIA, TIPO_OCORRENCIA, formatarDataHora } from '$lib/formato.js';

  let { data, form } = $props();
  const abas = [['', 'Todas'], ['aberta', 'Abertas'], ['resolvida', 'Resolvidas']];
</script>

<svelte:head><title>Ocorrências – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>Ocorrências</h1>
    <p class="sub">Abertas pelo operador no pátio. Registre aqui como cada uma foi resolvida.</p>
  </div>
</div>

{#if form?.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{form.erro}</span></div>{/if}

<nav class="abas">
  {#each abas as [valor, rotulo]}
    <a class:ativo={data.status === valor} href={valor ? `/ocorrencias?status=${valor}` : '/ocorrencias'}>{rotulo}</a>
  {/each}
</nav>

<div class="ocorrencias">
  {#each data.itens as o (o.id)}
    <article class="cartao ocorrencia {o.status}">
      <span class="bolha"><Icone nome={o.status === 'aberta' ? 'alerta' : 'ok'} tamanho={22} /></span>
      <div class="linha">
        <strong>{TIPO_OCORRENCIA[o.tipo]}</strong>
        {#if o.placa}<Placa valor={o.placa} />{/if}
        {#if o.setor}<span class="etiqueta marca sem-ponto">Vaga {o.setor}-{o.numero_vaga}</span>{/if}
        <span class="etiqueta {o.status === 'aberta' ? 'ambar' : 'verde'}">{STATUS_OCORRENCIA[o.status]}</span>
      </div>
      <div>
        {#if o.descricao}<p>{o.descricao}</p>{/if}
        <p class="suave">Aberta em {formatarDataHora(o.aberta_em)}</p>
      </div>
      {#if o.status === 'aberta'}
        <form method="POST" action="?/resolver" use:enhance>
          <input type="hidden" name="id" value={o.id} />
          <input name="resolucao" required minlength="5" maxlength="300" placeholder="Como foi resolvida?" aria-label="Como foi resolvida?" />
          <button class="botao"><Icone nome="ok" tamanho={18} /> Resolver</button>
        </form>
      {:else}
        <p><span class="suave">Resolvida em {formatarDataHora(o.resolvida_em)}:</span> {o.resolucao}</p>
      {/if}
    </article>
  {:else}
    <div class="cartao vazio"><Icone nome="ok" tamanho={34} /> Nenhuma ocorrência por aqui.</div>
  {/each}
</div>
{#if data.pagina > 1 || data.temProxima}
  <div class="cartao" style="margin-top: 12px"><Paginacao pagina={data.pagina} temProxima={data.temProxima} /></div>
{/if}
