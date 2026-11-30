<script>
  import { enhance } from '$app/forms';
  import CampoModelo from '$lib/components/CampoModelo.svelte';
  import Icone from '$lib/components/Icone.svelte';
  import { formatarCpf } from '$lib/formato.js';

  let { data, form } = $props();
  const v = $derived(form?.valores ?? data.veiculo ?? data.inicial ?? {});
  const avulso = $derived(Boolean(data.veiculo) && !data.veiculo.cliente_id);
  const titulo = $derived(data.veiculo ? 'Editar veículo' : 'Novo veículo de mensalista');
</script>

<svelte:head><title>{titulo} – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>{titulo}</h1>
    <p class="sub">O cadastro vincula o veículo a um cliente mensalista.</p>
  </div>
</div>

{#if data.retorno}
  <div class="aviso info"><Icone nome="info" /> <span>Depois de salvar, o sistema volta para o registro de entrada desta placa.</span></div>
{/if}
{#if avulso}
  <div class="aviso info"><Icone nome="info" /> <span>Este veículo é avulso. Ao escolher um cliente, ele passa a ser de mensalista e deixa de pagar por estadia.</span></div>
{/if}
{#if form?.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{form.erro}</span></div>{/if}

{#if data.clientes.length === 0}
  <div class="aviso atencao">
    <Icone nome="alerta" />
    <span>Não há clientes cadastrados. <a href="/clientes/novo">Cadastre um cliente</a> antes de incluir o veículo.</span>
  </div>
{:else}
  <form class="cartao pad estreito" method="POST" use:enhance>
    <input type="hidden" name="retorno" value={data.retorno} />
    <div class="campos">
      <label class="campo inteiro">
        <span>Cliente mensalista</span>
        <select name="cliente_id" required>
          <option value="">Selecione…</option>
          {#each data.clientes as c}
            <option value={c.id} selected={c.id === v.cliente_id}>{c.nome} · {formatarCpf(c.cpf)}</option>
          {/each}
        </select>
        <small><a href="/clientes/novo">Cadastrar novo cliente</a></small>
      </label>
      <label class="campo">
        <span>Placa</span>
        <input class="maiusculo mono" name="placa" value={v.placa ?? ''} required maxlength="8" placeholder="ABC1D23" />
      </label>
      <div class="campo">
        <span>Marca e modelo</span>
        <CampoModelo value={v.modelo ?? ''} required />
      </div>
      <label class="campo">
        <span>Cor <small>· opcional</small></span>
        <input name="cor" value={v.cor ?? ''} maxlength="30" />
      </label>
      <div class="campo">
        <span>Tipo</span>
        <div class="opcoes duas">
          <label class="opcao">
            <input type="radio" name="tipo" value="carro" checked={v.tipo !== 'moto'} />
            <span class="caixa" style="min-height: 44px; flex-direction: row"><Icone nome="carro" /> Carro</span>
          </label>
          <label class="opcao">
            <input type="radio" name="tipo" value="moto" checked={v.tipo === 'moto'} />
            <span class="caixa" style="min-height: 44px; flex-direction: row"><Icone nome="moto" /> Moto</span>
          </label>
        </div>
      </div>
      <label class="interruptor campo inteiro" style="flex-direction: row">
        <input type="checkbox" name="pcd" checked={Boolean(v.pcd)} />
        <span class="trilho"></span>
        <span style="font-weight: 400">Veículo de pessoa com deficiência (PCD)</span>
      </label>
    </div>
    <div class="acoes-form">
      <button class="botao">Salvar</button>
      <a class="botao secundario" href={data.retorno ? '/estadias/entrada' : '/veiculos'}>Cancelar</a>
    </div>
  </form>
{/if}
