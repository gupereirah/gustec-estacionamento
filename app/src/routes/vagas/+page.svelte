<script>
  import Excluir from '$lib/components/Excluir.svelte';
  import Icone from '$lib/components/Icone.svelte';
  import Paginacao from '$lib/components/Paginacao.svelte';
  import { STATUS_VAGA, TIPO_VAGA } from '$lib/formato.js';

  let { data, form } = $props();
  const icone = { carro: 'carro', moto: 'moto', pcd: 'pcd' };
</script>

<svelte:head><title>Vagas – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>Vagas</h1>
    <p class="sub">A ocupação muda sozinha na entrada e na saída; aqui você cria vagas e as coloca em manutenção.</p>
  </div>
  <div class="acoes">
    <a class="botao" href="/vagas/novo"><Icone nome="mais" tamanho={18} /> Nova vaga</a>
  </div>
</div>

{#if form?.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{form.erro}</span></div>{/if}

<div class="cartao">
  <div class="tabela-rolagem">
    <table>
      <thead>
        <tr><th>Vaga</th><th>Setor</th><th>Tipo</th><th>Status</th><th></th></tr>
      </thead>
      <tbody>
        {#each data.itens as v (v.id)}
          <tr>
            <td class="forte">{v.setor}-{v.numero}</td>
            <td>Setor {v.setor}</td>
            <td><span style="display: inline-flex; align-items: center; gap: 8px"><Icone nome={icone[v.tipo]} tamanho={18} /> {TIPO_VAGA[v.tipo]}</span></td>
            <td><span class="etiqueta {v.status}">{STATUS_VAGA[v.status]}</span></td>
            <td class="acoes">
              <a class="botao fantasma pequeno icone" href="/vagas/{v.id}" title="Editar" aria-label="Editar"><Icone nome="editar" tamanho={17} /></a>
              <Excluir id={v.id} titulo="Excluir a vaga {v.setor}-{v.numero}?" />
            </td>
          </tr>
        {:else}
          <tr><td class="vazio" colspan="5"><Icone nome="vaga" tamanho={34} /> Nenhuma vaga cadastrada.</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
  <Paginacao pagina={data.pagina} temProxima={data.temProxima} />
</div>
