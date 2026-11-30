<script>
  import { enhance } from '$app/forms';
  import Icone from '$lib/components/Icone.svelte';
  import Placa from '$lib/components/Placa.svelte';
  import { FORMA_PAGAMENTO, formatarDuracao, formatarMoeda } from '$lib/formato.js';

  let { data, form } = $props();
  const rotuloCurto = { dinheiro: 'Dinheiro', pix: 'Pix', cartao_debito: 'Débito', cartao_credito: 'Crédito' };
</script>

<svelte:head><title>Saída {data.placa} – GUSTEC</title></svelte:head>

<div class="op-titulo">
  <a class="op-voltar" href="/operador/saida" aria-label="Voltar"><Icone nome="voltar" tamanho={24} /></a>
  <h1>Saída</h1>
</div>

{#if form?.erro}<div class="op-faixa erro"><Icone nome="alerta" tamanho={30} /> <span>{form.erro}</span></div>{/if}

<div class="op-cartao">
  <Placa valor={data.placa} grande />
  {#if data.modelo}<strong>{data.modelo}</strong>{/if}
  <span class="suave">{data.prisma ? `Vaga ${data.vaga} · Prisma ${data.prisma}` : `Vaga ${data.vaga}`} · {formatarDuracao(data.minutos)}</span>
  {#if data.mensalista}
    <span class="etiqueta mensalista">Mensalista</span>
    <span class="grande">Não paga</span>
  {:else if data.valorCalculado === 0}
    <span class="rotulo">Dentro da tolerância</span>
    <span class="grande">Não paga</span>
  {:else}
    <span class="rotulo">Cobrar</span>
    <span class="grande">{formatarMoeda(data.valor)}</span>
    {#if data.desconto}<span class="riscado">{formatarMoeda(data.valorCalculado)}</span>{/if}
  {/if}
</div>

{#if data.valorCalculado > 0 && data.opcoes.length > 1}
  <div class="op-chips" aria-label="Desconto">
    {#each data.opcoes as p}
      <a class:ativo={p === data.desconto} href="?desconto={p}" data-sveltekit-replacestate data-sveltekit-noscroll>
        {p === 0 ? 'Sem desconto' : `− ${p}%`}
      </a>
    {/each}
  </div>
{/if}

<form method="POST" use:enhance>
  <input type="hidden" name="desconto" value={data.desconto} />
  {#if data.valor > 0}
    <p class="op-pergunta" style="margin-bottom: 12px">Como o cliente pagou?</p>
    <div class="op-grade">
      {#each Object.keys(FORMA_PAGAMENTO) as valor}
        <button class="op-botao saida centro medio" name="forma_pagamento" value={valor}>{rotuloCurto[valor]}</button>
      {/each}
    </div>
  {:else}
    <button class="op-botao entrada centro"><Icone nome="ok" tamanho={40} traco={2.2} /> Liberar saída</button>
  {/if}
</form>
