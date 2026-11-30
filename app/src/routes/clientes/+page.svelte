<script>
  import Excluir from '$lib/components/Excluir.svelte';
  import Icone from '$lib/components/Icone.svelte';
  import Paginacao from '$lib/components/Paginacao.svelte';
  import { formatarCpf, formatarTelefone } from '$lib/formato.js';

  let { data, form } = $props();
</script>

<svelte:head><title>Clientes – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>Clientes mensalistas</h1>
    <p class="sub">Quem tem cadastro não paga por estadia. Avulso não precisa de cadastro.</p>
  </div>
  <div class="acoes">
    <a class="botao" href="/clientes/novo"><Icone nome="mais" tamanho={18} /> Novo cliente</a>
  </div>
</div>

{#if form?.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{form.erro}</span></div>{/if}

<form class="filtros" method="GET">
  <div class="busca">
    <Icone nome="busca" tamanho={18} />
    <input name="busca" value={data.busca} placeholder="Buscar por nome ou CPF" aria-label="Buscar por nome ou CPF" />
  </div>
  <button class="botao secundario">Buscar</button>
  {#if data.busca}<a class="botao fantasma" href="/clientes">Limpar</a>{/if}
</form>

<div class="cartao">
  <div class="tabela-rolagem">
    <table>
      <thead>
        <tr><th>Nome</th><th>CPF</th><th>Telefone</th><th class="num">Veículos</th><th></th></tr>
      </thead>
      <tbody>
        {#each data.itens as c (c.id)}
          <tr>
            <td class="forte">{c.nome}</td>
            <td class="mono">{formatarCpf(c.cpf)}</td>
            <td>{formatarTelefone(c.telefone)}</td>
            <td class="num"><a class="etiqueta marca sem-ponto" href="/veiculos?cliente={c.id}">{c.total_veiculos}</a></td>
            <td class="acoes">
              <a class="botao fantasma pequeno icone" href="/clientes/{c.id}" title="Editar" aria-label="Editar"><Icone nome="editar" tamanho={17} /></a>
              <Excluir id={c.id} titulo="Excluir {c.nome}?" />
            </td>
          </tr>
        {:else}
          <tr><td class="vazio" colspan="5"><Icone nome="pessoas" tamanho={34} /> Nenhum cliente encontrado.</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
  <Paginacao pagina={data.pagina} temProxima={data.temProxima} />
</div>
