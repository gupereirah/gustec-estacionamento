<script>
  import { enhance } from '$app/forms';
  import Icone from '$lib/components/Icone.svelte';

  let { data, form } = $props();
  const v = $derived(form?.valores ?? data.tarifa ?? {});
  const titulo = $derived(data.tarifa ? 'Editar tarifa' : 'Nova tarifa');
  const valor = (n) => (n === undefined || n === null || Number.isNaN(n) ? '' : String(n).replace('.', ','));
</script>

<svelte:head><title>{titulo} – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>{titulo}</h1>
    {#if !data.tarifa}<p class="sub">Passa a valer para as próximas entradas e substitui a tarifa vigente do mesmo tipo.</p>{/if}
  </div>
</div>

{#if form?.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{form.erro}</span></div>{/if}

{#if data.emUso}
  <div class="aviso atencao estreito">
    <Icone nome="alerta" />
    <span>Esta tarifa já foi usada em estadias e não pode ser alterada. <a href="/tarifas/novo">Cadastre uma nova tarifa</a>.</span>
  </div>
  <a class="botao secundario" href="/tarifas">Voltar</a>
{:else}
  <form class="cartao pad estreito" method="POST" use:enhance>
    <div class="campos">
      <div class="campo">
        <span>Tipo de veículo</span>
        {#if data.tarifa}
          <input type="hidden" name="tipo_veiculo" value={data.tarifa.tipo_veiculo} />
          <input value={data.tarifa.tipo_veiculo === 'moto' ? 'Moto' : 'Carro'} disabled />
        {:else}
          <div class="opcoes duas">
            <label class="opcao">
              <input type="radio" name="tipo_veiculo" value="carro" checked={v.tipo_veiculo !== 'moto'} />
              <span class="caixa" style="min-height: 44px; flex-direction: row"><Icone nome="carro" /> Carro</span>
            </label>
            <label class="opcao">
              <input type="radio" name="tipo_veiculo" value="moto" checked={v.tipo_veiculo === 'moto'} />
              <span class="caixa" style="min-height: 44px; flex-direction: row"><Icone nome="moto" /> Moto</span>
            </label>
          </div>
        {/if}
      </div>
      <label class="campo">
        <span>Vigente desde</span>
        <input name="vigente_desde" type="date" value={v.vigente_desde ?? data.hoje} required />
      </label>
      <label class="campo">
        <span>Valor da 1ª hora (R$)</span>
        <input name="valor_primeira_hora" value={valor(v.valor_primeira_hora)} required inputmode="decimal" placeholder="12,00" />
      </label>
      <label class="campo">
        <span>Valor da hora adicional (R$)</span>
        <input name="valor_hora_adicional" value={valor(v.valor_hora_adicional)} required inputmode="decimal" placeholder="6,00" />
      </label>
      <label class="campo">
        <span>Teto da diária (R$)</span>
        <input name="valor_diaria" value={valor(v.valor_diaria)} required inputmode="decimal" placeholder="45,00" />
      </label>
      <label class="campo">
        <span>Tolerância (minutos)</span>
        <input name="tolerancia_min" type="number" min="0" max="120" step="1" value={v.tolerancia_min ?? 15} required />
      </label>
    </div>
    <div class="acoes-form">
      <button class="botao">Salvar</button>
      <a class="botao secundario" href="/tarifas">Cancelar</a>
    </div>
  </form>
{/if}
