<script>
  import { TIPO_VAGA, TIPO_VEICULO } from '$lib/formato.js';

  let { data, form } = $props();
  const c = $derived(data.consulta);
</script>

<svelte:head><title>Registrar entrada – SGE</title></svelte:head>

<h1>Registrar entrada</h1>

{#if form?.erro}<p class="mensagem erro">{form.erro}</p>{/if}
{#if data.erro}<p class="mensagem erro">{data.erro}</p>{/if}

<form class="filtros" method="GET">
  <label>Placa do veículo
    <!-- svelte-ignore a11y_autofocus -->
    <input name="placa" value={data.placa} required maxlength="8" placeholder="ABC1D23" autofocus={!c} style="text-transform: uppercase" />
  </label>
  <button>Buscar</button>
</form>

{#if c && !c.veiculo}
  <!-- «extend» Cadastrar Veículo na Hora -->
  <p class="mensagem aviso">
    A placa <strong>{c.placa}</strong> ainda não está cadastrada.
    <a href="/veiculos/novo?placa={c.placa}&retorno=entrada">Cadastrar o veículo agora</a> e voltar para a entrada.
  </p>
{:else if c}
  <div class="painel-form">
    <dl class="resumo">
      <dt>Placa</dt><dd>{c.veiculo.placa}</dd>
      <dt>Veículo</dt>
      <dd>{c.veiculo.modelo}{c.veiculo.cor ? `, ${c.veiculo.cor}` : ''} – {TIPO_VEICULO[c.veiculo.tipo]}{c.veiculo.pcd ? ' (PCD)' : ''}</dd>
      <dt>Cliente</dt><dd>{c.veiculo.cliente}</dd>
    </dl>

    {#if c.jaEstacionado}
      <p class="mensagem erro">Este veículo já possui uma estadia aberta (RN01).</p>
      <a class="botao" href="/estadias/saida?placa={c.veiculo.placa}">Registrar saída</a>
    {:else if c.vagas.length === 0}
      <p class="mensagem erro">Não há vaga livre compatível com este veículo no momento (RN02 e RN03).</p>
    {:else}
      <form method="POST">
        <input type="hidden" name="placa" value={c.veiculo.placa} />
        <label>Vaga livre compatível ({c.vagas.length})
          <select name="vaga_id" required>
            {#each c.vagas as v}
              <option value={v.id}>{v.setor}-{v.numero} · {TIPO_VAGA[v.tipo]}</option>
            {/each}
          </select>
        </label>
        <div class="acoes-form">
          <button>Confirmar entrada</button>
          <a class="botao secundario" href="/">Cancelar</a>
        </div>
      </form>
    {/if}
  </div>
{/if}
