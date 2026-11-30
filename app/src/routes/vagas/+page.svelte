<script>
  import Paginacao from '$lib/components/Paginacao.svelte';
  import { STATUS_VAGA, TIPO_VAGA } from '$lib/formato.js';

  let { data, form } = $props();
  const confirmar = (e, nome) => {
    if (!confirm(`Excluir a vaga ${nome}?`)) e.preventDefault();
  };
</script>

<svelte:head><title>Vagas – SGE</title></svelte:head>

<div class="cabecalho">
  <h1>Vagas</h1>
  <a class="botao" href="/vagas/novo">Nova vaga</a>
</div>

{#if form?.erro}<p class="mensagem erro">{form.erro}</p>{/if}

<div class="tabela-rolagem">
  <table>
    <thead>
      <tr><th>Setor</th><th class="numero">Número</th><th>Tipo</th><th>Status</th><th></th></tr>
    </thead>
    <tbody>
      {#each data.itens as v}
        <tr>
          <td>{v.setor}</td>
          <td class="numero">{v.numero}</td>
          <td>{TIPO_VAGA[v.tipo]}</td>
          <td><span class="etiqueta {v.status}">{STATUS_VAGA[v.status]}</span></td>
          <td class="acoes">
            <a class="botao pequeno secundario" href="/vagas/{v.id}">Editar</a>
            <form method="POST" action="?/excluir" onsubmit={(e) => confirmar(e, `${v.setor}-${v.numero}`)}>
              <input type="hidden" name="id" value={v.id} />
              <button class="pequeno perigo">Excluir</button>
            </form>
          </td>
        </tr>
      {:else}
        <tr><td class="vazio" colspan="5">Nenhuma vaga cadastrada.</td></tr>
      {/each}
    </tbody>
  </table>
</div>

<Paginacao pagina={data.pagina} temProxima={data.temProxima} />
