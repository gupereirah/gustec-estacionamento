<script>
  import { formatarCpf } from '$lib/formato.js';

  let { data, form } = $props();
  const v = $derived(form?.valores ?? data.veiculo ?? data.inicial ?? {});
  const titulo = $derived(data.veiculo ? 'Editar veículo' : 'Novo veículo');
</script>

<svelte:head><title>{titulo} – SGE</title></svelte:head>

<h1>{titulo}</h1>

{#if data.retorno}
  <p class="mensagem aviso">Placa ainda não cadastrada. Depois de salvar, o sistema volta para o registro de entrada.</p>
{/if}
{#if form?.erro}<p class="mensagem erro">{form.erro}</p>{/if}

{#if data.clientes.length === 0}
  <p class="mensagem aviso">
    Não há clientes cadastrados. <a href="/clientes/novo">Cadastre um cliente</a> antes de incluir o veículo.
  </p>
{:else}
  <form class="painel-form" method="POST">
    <input type="hidden" name="retorno" value={data.retorno} />
    <div class="campos">
      <label>Cliente
        <select name="cliente_id" required>
          <option value="">Selecione…</option>
          {#each data.clientes as c}
            <option value={c.id} selected={c.id === v.cliente_id}>{c.nome} – {formatarCpf(c.cpf)}</option>
          {/each}
        </select>
        <span class="dica"><a href="/clientes/novo">Cadastrar novo cliente</a></span>
      </label>
      <label>Placa
        <input name="placa" value={v.placa ?? ''} required maxlength="8" placeholder="ABC1D23" style="text-transform: uppercase" />
      </label>
      <label>Modelo
        <input name="modelo" value={v.modelo ?? ''} required maxlength="60" placeholder="Ex.: Fiat Argo" />
      </label>
      <label>Cor <span class="dica">opcional</span>
        <input name="cor" value={v.cor ?? ''} maxlength="30" />
      </label>
      <label>Tipo
        <select name="tipo" required>
          <option value="carro" selected={v.tipo !== 'moto'}>Carro</option>
          <option value="moto" selected={v.tipo === 'moto'}>Moto</option>
        </select>
      </label>
      <label class="linha">
        <input type="checkbox" name="pcd" checked={Boolean(v.pcd)} /> Veículo de pessoa com deficiência (PCD)
      </label>
    </div>
    <div class="acoes-form">
      <button>Salvar</button>
      <a class="botao secundario" href={data.retorno ? '/estadias/entrada' : '/veiculos'}>Cancelar</a>
    </div>
  </form>
{/if}
