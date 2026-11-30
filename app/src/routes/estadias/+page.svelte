<script>
  import Paginacao from '$lib/components/Paginacao.svelte';
  import { FORMA_PAGAMENTO, STATUS_ESTADIA, formatarDataHora, formatarMoeda } from '$lib/formato.js';

  let { data } = $props();
  const f = $derived(data.filtros);
  const filtrado = $derived(Object.values(data.filtros).some(Boolean));
</script>

<svelte:head><title>Histórico de estadias – SGE</title></svelte:head>

<h1>Histórico de estadias</h1>

<form class="filtros" method="GET">
  <label>Placa <input name="placa" value={f.placa} maxlength="8" style="text-transform: uppercase" /></label>
  <label>Cliente <input name="cliente" value={f.cliente} /></label>
  <label>Entrada de <input name="de" type="date" value={f.de} /></label>
  <label>até <input name="ate" type="date" value={f.ate} /></label>
  <label>Status
    <select name="status">
      <option value="">Todos</option>
      {#each Object.entries(STATUS_ESTADIA) as [valor, rotulo]}
        <option value={valor} selected={f.status === valor}>{rotulo}</option>
      {/each}
    </select>
  </label>
  <button>Filtrar</button>
  {#if filtrado}<a class="botao secundario" href="/estadias">Limpar</a>{/if}
</form>

<div class="tabela-rolagem">
  <table>
    <thead>
      <tr>
        <th>Placa</th><th>Cliente</th><th>Vaga</th><th>Entrada</th><th>Saída</th>
        <th class="numero">Valor</th><th>Pagamento</th><th>Status</th><th></th>
      </tr>
    </thead>
    <tbody>
      {#each data.itens as e}
        <tr>
          <td><strong>{e.placa}</strong></td>
          <td>{e.cliente}</td>
          <td>{e.setor}-{e.numero_vaga}</td>
          <td>{formatarDataHora(e.entrada)}</td>
          <td>{formatarDataHora(e.saida)}</td>
          <td class="numero">{formatarMoeda(e.valor_cobrado)}</td>
          <td>{FORMA_PAGAMENTO[e.forma_pagamento] ?? '—'}</td>
          <td>
            <span class="etiqueta {e.status}" title={e.motivo_cancelamento ?? ''}>{STATUS_ESTADIA[e.status]}</span>
            {#if e.motivo_cancelamento}<span class="suave"> {e.motivo_cancelamento}</span>{/if}
          </td>
          <td class="acoes">
            {#if e.status === 'aberta'}
              <a class="botao pequeno" href="/estadias/{e.id}/saida">Saída</a>
              <a class="botao pequeno perigo" href="/estadias/{e.id}/cancelar">Cancelar</a>
            {/if}
          </td>
        </tr>
      {:else}
        <tr><td class="vazio" colspan="9">Nenhuma estadia encontrada.</td></tr>
      {/each}
    </tbody>
    {#if data.itens.length}
      <tfoot>
        <tr>
          <td colspan="5" class="direita suave">Total cobrado nesta página</td>
          <td class="numero"><strong>{formatarMoeda(data.totalCobrado)}</strong></td>
          <td colspan="3"></td>
        </tr>
      </tfoot>
    {/if}
  </table>
</div>

<Paginacao pagina={data.pagina} temProxima={data.temProxima} />
