<script>
  import Excluir from '$lib/components/Excluir.svelte';
  import Icone from '$lib/components/Icone.svelte';
  import Paginacao from '$lib/components/Paginacao.svelte';
  import Placa from '$lib/components/Placa.svelte';
  import { TIPO_VEICULO } from '$lib/formato.js';

  let { data, form } = $props();
</script>

<svelte:head><title>Veículos – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>Veículos{data.cliente ? ` de ${data.cliente.nome}` : ''}</h1>
    <p class="sub">Veículos de mensalistas e os avulsos que já passaram pelo estacionamento.</p>
  </div>
  <div class="acoes">
    <a class="botao" href="/veiculos/novo{data.cliente ? `?cliente=${data.cliente.id}` : ''}"><Icone nome="mais" tamanho={18} /> Novo veículo</a>
  </div>
</div>

{#if form?.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{form.erro}</span></div>{/if}

<form class="filtros" method="GET">
  {#if data.cliente}<input type="hidden" name="cliente" value={data.cliente.id} />{/if}
  <div class="busca">
    <Icone nome="busca" tamanho={18} />
    <input name="busca" value={data.busca} placeholder="Buscar por placa, modelo ou cliente" aria-label="Buscar" />
  </div>
  <label class="campo" style="flex: 0 0 180px">
    <select name="vinculo" aria-label="Vínculo" onchange={(e) => e.currentTarget.form.requestSubmit()}>
      <option value="">Todos</option>
      <option value="mensalista" selected={data.vinculo === 'mensalista'}>Mensalistas</option>
      <option value="avulso" selected={data.vinculo === 'avulso'}>Avulsos</option>
    </select>
  </label>
  <button class="botao secundario">Buscar</button>
  {#if data.busca || data.cliente || data.vinculo}<a class="botao fantasma" href="/veiculos">Limpar</a>{/if}
</form>

<div class="cartao">
  <div class="tabela-rolagem">
    <table>
      <thead>
        <tr><th>Placa</th><th>Veículo</th><th>Cliente</th><th>Vínculo</th><th>Situação</th><th></th></tr>
      </thead>
      <tbody>
        {#each data.itens as v (v.id)}
          <tr>
            <td><Placa valor={v.placa} /></td>
            <td>
              <span class="forte">{v.modelo ?? '—'}</span>
              <span class="sub-linha">{TIPO_VEICULO[v.tipo]}{v.cor ? ` · ${v.cor}` : ''}{v.pcd ? ' · PCD' : ''}</span>
            </td>
            <td>{v.cliente ?? '—'}</td>
            <td><span class="etiqueta {v.cliente_id ? 'mensalista' : 'avulso'}">{v.cliente_id ? 'Mensalista' : 'Avulso'}</span></td>
            <td>
              {#if v.estacionado}<span class="etiqueta ambar">No pátio</span>{:else}<span class="suave">Fora</span>{/if}
            </td>
            <td class="acoes">
              {#if !v.estacionado}
                <a class="botao secundario pequeno" href="/estadias/entrada?placa={v.placa}">Entrada</a>
              {/if}
              <a class="botao fantasma pequeno icone" href="/veiculos/{v.id}" title="Editar" aria-label="Editar"><Icone nome="editar" tamanho={17} /></a>
              <Excluir id={v.id} titulo="Excluir o veículo {v.placa}?" />
            </td>
          </tr>
        {:else}
          <tr><td class="vazio" colspan="6"><Icone nome="carro" tamanho={34} /> Nenhum veículo encontrado.</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
  <Paginacao pagina={data.pagina} temProxima={data.temProxima} />
</div>
