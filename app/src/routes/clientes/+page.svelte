<script>
  import Paginacao from '$lib/components/Paginacao.svelte';
  import { formatarCpf, formatarTelefone } from '$lib/formato.js';

  let { data, form } = $props();
  const confirmar = (e, nome) => {
    if (!confirm(`Excluir o cliente ${nome}?`)) e.preventDefault();
  };
</script>

<svelte:head><title>Clientes – SGE</title></svelte:head>

<div class="cabecalho">
  <h1>Clientes</h1>
  <a class="botao" href="/clientes/novo">Novo cliente</a>
</div>

{#if form?.erro}<p class="mensagem erro">{form.erro}</p>{/if}

<form class="filtros" method="GET">
  <label>Buscar por nome ou CPF
    <input name="busca" value={data.busca} placeholder="Ex.: Ana ou 123456" />
  </label>
  <button>Buscar</button>
  {#if data.busca}<a class="botao secundario" href="/clientes">Limpar</a>{/if}
</form>

<div class="tabela-rolagem">
  <table>
    <thead>
      <tr><th>Nome</th><th>CPF</th><th>Telefone</th><th class="numero">Veículos</th><th></th></tr>
    </thead>
    <tbody>
      {#each data.itens as c}
        <tr>
          <td>{c.nome}</td>
          <td>{formatarCpf(c.cpf)}</td>
          <td>{formatarTelefone(c.telefone)}</td>
          <td class="numero"><a href="/veiculos?cliente={c.id}">{c.total_veiculos}</a></td>
          <td class="acoes">
            <a class="botao pequeno secundario" href="/clientes/{c.id}">Editar</a>
            <form method="POST" action="?/excluir" onsubmit={(e) => confirmar(e, c.nome)}>
              <input type="hidden" name="id" value={c.id} />
              <button class="pequeno perigo">Excluir</button>
            </form>
          </td>
        </tr>
      {:else}
        <tr><td class="vazio" colspan="5">Nenhum cliente encontrado.</td></tr>
      {/each}
    </tbody>
  </table>
</div>

<Paginacao pagina={data.pagina} temProxima={data.temProxima} />
