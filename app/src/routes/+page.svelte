<script>
  import { TIPO_VAGA, formatarDataHora, formatarDuracao } from '$lib/formato.js';

  let { data } = $props();
  const gerente = $derived(data.perfil === 'gerente');
</script>

<svelte:head><title>Painel – SGE</title></svelte:head>

<div class="cabecalho">
  <h1>Painel de ocupação</h1>
  <div>
    <a class="botao" href="/estadias/entrada">Registrar entrada</a>
    <a class="botao secundario" href="/estadias/saida">Registrar saída</a>
  </div>
</div>

<div class="cartoes">
  <div class="cartao livre"><div class="numero">{data.totais.livres}</div>Vagas livres</div>
  <div class="cartao ocupada"><div class="numero">{data.totais.ocupadas}</div>Ocupadas</div>
  <div class="cartao manutencao"><div class="numero">{data.totais.manutencao}</div>Em manutenção</div>
  <div class="cartao"><div class="numero">{data.totais.total}</div>Total de vagas</div>
</div>

<h2>Por setor e tipo</h2>
<div class="tabela-rolagem">
  <table>
    <thead>
      <tr>
        <th>Setor</th><th>Tipo</th><th class="numero">Livres</th><th class="numero">Ocupadas</th>
        <th class="numero">Manutenção</th><th class="numero">Total</th>
      </tr>
    </thead>
    <tbody>
      {#each data.ocupacao as l}
        <tr>
          <td>{l.setor}</td><td>{TIPO_VAGA[l.tipo]}</td><td class="numero">{l.livres}</td>
          <td class="numero">{l.ocupadas}</td><td class="numero">{l.manutencao}</td><td class="numero">{l.total}</td>
        </tr>
      {:else}
        <tr><td class="vazio" colspan="6">Nenhuma vaga cadastrada.</td></tr>
      {/each}
    </tbody>
  </table>
</div>

<h2>Veículos no pátio ({data.abertas.length})</h2>
<div class="tabela-rolagem">
  <table>
    <thead>
      <tr><th>Placa</th><th>Veículo</th><th>Cliente</th><th>Vaga</th><th>Entrada</th><th>Permanência</th><th></th></tr>
    </thead>
    <tbody>
      {#each data.abertas as e}
        <tr>
          <td><strong>{e.placa}</strong></td>
          <td>{e.modelo}</td>
          <td>{e.cliente}</td>
          <td>{e.setor}-{e.numero_vaga}</td>
          <td>{formatarDataHora(e.entrada)}</td>
          <td>{formatarDuracao(e.minutos)}</td>
          <td class="acoes">
            <a class="botao pequeno" href="/estadias/{e.id}/saida">Saída</a>
            {#if gerente}<a class="botao pequeno perigo" href="/estadias/{e.id}/cancelar">Cancelar</a>{/if}
          </td>
        </tr>
      {:else}
        <tr><td class="vazio" colspan="7">Nenhum veículo estacionado no momento.</td></tr>
      {/each}
    </tbody>
  </table>
</div>
