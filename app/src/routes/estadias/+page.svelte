<script>
  import Icone from '$lib/components/Icone.svelte';
  import Paginacao from '$lib/components/Paginacao.svelte';
  import Placa from '$lib/components/Placa.svelte';
  import { FORMA_PAGAMENTO, STATUS_ESTADIA, formatarDataHora, formatarMoeda } from '$lib/formato.js';

  let { data } = $props();
  const f = $derived(data.filtros);
  const filtrado = $derived(Object.values(data.filtros).some(Boolean));
</script>

<svelte:head><title>Histórico – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>Histórico de estadias</h1>
    <p class="sub">Entradas, saídas e valores cobrados.</p>
  </div>
</div>

<form class="cartao pad filtros" method="GET" style="align-items: flex-end">
  <label class="campo"><span>Placa</span><input class="maiusculo mono" name="placa" value={f.placa} maxlength="8" placeholder="ABC1D23" /></label>
  <label class="campo"><span>Cliente</span><input name="cliente" value={f.cliente} placeholder="Nome do mensalista" /></label>
  <label class="campo"><span>Entrada de</span><input name="de" type="date" value={f.de} /></label>
  <label class="campo"><span>até</span><input name="ate" type="date" value={f.ate} /></label>
  <label class="campo">
    <span>Status</span>
    <select name="status">
      <option value="">Todos</option>
      {#each Object.entries(STATUS_ESTADIA) as [valor, rotulo]}
        <option value={valor} selected={f.status === valor}>{rotulo}</option>
      {/each}
    </select>
  </label>
  <button class="botao"><Icone nome="busca" tamanho={18} /> Filtrar</button>
  {#if filtrado}<a class="botao fantasma" href="/estadias">Limpar</a>{/if}
</form>

<div class="cartao">
  <div class="tabela-rolagem">
    <table>
      <thead>
        <tr>
          <th>Placa</th><th>Cliente</th><th>Vaga</th><th>Entrada</th><th>Saída</th>
          <th class="num">Valor</th><th>Pagamento</th><th>Status</th><th></th>
        </tr>
      </thead>
      <tbody>
        {#each data.itens as e (e.id)}
          <tr>
            <td><Placa valor={e.placa} /></td>
            <td>
              <span class="forte">{e.cliente ?? 'Cliente avulso'}</span>
              <span class="sub-linha">{e.cliente_id ? 'Mensalista' : 'Avulso'}</span>
            </td>
            <td>{e.setor}-{e.numero_vaga}{#if e.prisma}<span class="sub-linha">prisma {e.prisma}</span>{/if}</td>
            <td>{formatarDataHora(e.entrada)}</td>
            <td>{formatarDataHora(e.saida)}</td>
            <td class="num forte">
              {formatarMoeda(e.valor_cobrado)}
              {#if e.desconto_percentual}<span class="sub-linha">desconto de {e.desconto_percentual}%</span>{/if}
            </td>
            <td>{FORMA_PAGAMENTO[e.forma_pagamento] ?? '—'}</td>
            <td>
              <span class="etiqueta {e.status}">{STATUS_ESTADIA[e.status]}</span>
              {#if e.motivo_cancelamento}<span class="sub-linha">{e.motivo_cancelamento}</span>{/if}
            </td>
            <td class="acoes">
              {#if e.status === 'aberta'}
                <a class="botao fantasma pequeno perigo-texto" href="/estadias/{e.id}/cancelar">Cancelar</a>
                <a class="botao pequeno" href="/estadias/{e.id}/saida">Saída</a>
              {/if}
            </td>
          </tr>
        {:else}
          <tr><td class="vazio" colspan="9"><Icone nome="historico" tamanho={34} /> Nenhuma estadia encontrada.</td></tr>
        {/each}
      </tbody>
      {#if data.itens.length}
        <tfoot>
          <tr>
            <td colspan="5" class="suave" style="text-align: right">Total cobrado nesta página</td>
            <td class="num forte">{formatarMoeda(data.totalCobrado)}</td>
            <td colspan="3"></td>
          </tr>
        </tfoot>
      {/if}
    </table>
  </div>
  <Paginacao pagina={data.pagina} temProxima={data.temProxima} />
</div>
