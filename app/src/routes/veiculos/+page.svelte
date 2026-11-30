<script>
  import Paginacao from '$lib/components/Paginacao.svelte';
  import { TIPO_VEICULO } from '$lib/formato.js';

  let { data, form } = $props();
  const confirmar = (e, placa) => {
    if (!confirm(`Excluir o veículo ${placa}?`)) e.preventDefault();
  };
</script>

<svelte:head><title>Veículos – SGE</title></svelte:head>

<div class="cabecalho">
  <h1>Veículos{data.cliente ? ` de ${data.cliente.nome}` : ''}</h1>
  <a class="botao" href="/veiculos/novo{data.cliente ? `?cliente=${data.cliente.id}` : ''}">Novo veículo</a>
</div>

{#if form?.erro}<p class="mensagem erro">{form.erro}</p>{/if}

<form class="filtros" method="GET">
  {#if data.cliente}<input type="hidden" name="cliente" value={data.cliente.id} />{/if}
  <label>Buscar por placa, modelo ou cliente
    <input name="busca" value={data.busca} placeholder="Ex.: ABC1D23" />
  </label>
  <button>Buscar</button>
  {#if data.busca || data.cliente}<a class="botao secundario" href="/veiculos">Limpar</a>{/if}
</form>

<div class="tabela-rolagem">
  <table>
    <thead>
      <tr><th>Placa</th><th>Modelo</th><th>Cor</th><th>Tipo</th><th>Cliente</th><th>Situação</th><th></th></tr>
    </thead>
    <tbody>
      {#each data.itens as v}
        <tr>
          <td><strong>{v.placa}</strong></td>
          <td>{v.modelo}</td>
          <td>{v.cor ?? '—'}</td>
          <td>{TIPO_VEICULO[v.tipo]}{#if v.pcd} <span class="etiqueta">PCD</span>{/if}</td>
          <td>{v.cliente}</td>
          <td>
            {#if v.estacionado}<span class="etiqueta ocupada">No pátio</span>{:else}<span class="suave">Fora</span>{/if}
          </td>
          <td class="acoes">
            {#if !v.estacionado}
              <a class="botao pequeno" href="/estadias/entrada?placa={v.placa}">Entrada</a>
            {/if}
            <a class="botao pequeno secundario" href="/veiculos/{v.id}">Editar</a>
            <form method="POST" action="?/excluir" onsubmit={(e) => confirmar(e, v.placa)}>
              <input type="hidden" name="id" value={v.id} />
              <button class="pequeno perigo">Excluir</button>
            </form>
          </td>
        </tr>
      {:else}
        <tr><td class="vazio" colspan="7">Nenhum veículo encontrado.</td></tr>
      {/each}
    </tbody>
  </table>
</div>

<Paginacao pagina={data.pagina} temProxima={data.temProxima} />
