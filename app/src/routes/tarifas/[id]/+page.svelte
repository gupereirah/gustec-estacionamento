<script>
  let { data, form } = $props();
  const v = $derived(form?.valores ?? data.tarifa ?? {});
  const titulo = $derived(data.tarifa ? 'Editar tarifa' : 'Nova tarifa');
  const valor = (n) => (n === undefined || n === null || Number.isNaN(n) ? '' : String(n).replace('.', ','));
</script>

<svelte:head><title>{titulo} – SGE</title></svelte:head>

<h1>{titulo}</h1>

{#if form?.erro}<p class="mensagem erro">{form.erro}</p>{/if}

{#if data.emUso}
  <p class="mensagem aviso">
    Esta tarifa já foi usada em estadias e não pode ser alterada. <a href="/tarifas/novo">Cadastre uma nova tarifa</a>:
    ela passa a valer para as próximas entradas.
  </p>
  <a class="botao secundario" href="/tarifas">Voltar</a>
{:else}
  {#if !data.tarifa}
    <p class="mensagem aviso">A nova tarifa fica ativa e substitui a tarifa ativa atual do mesmo tipo de veículo.</p>
  {/if}
  <form class="painel-form" method="POST">
    <div class="campos">
      <label>Tipo de veículo
        <select name="tipo_veiculo" required disabled={Boolean(data.tarifa)}>
          <option value="carro" selected={v.tipo_veiculo !== 'moto'}>Carro</option>
          <option value="moto" selected={v.tipo_veiculo === 'moto'}>Moto</option>
        </select>
        {#if data.tarifa}<input type="hidden" name="tipo_veiculo" value={data.tarifa.tipo_veiculo} />{/if}
      </label>
      <label>Vigente desde
        <input name="vigente_desde" type="date" value={v.vigente_desde ?? data.hoje} required />
      </label>
      <label>Valor da 1ª hora (R$)
        <input name="valor_primeira_hora" value={valor(v.valor_primeira_hora)} required inputmode="decimal" placeholder="12,00" />
      </label>
      <label>Valor da hora adicional (R$)
        <input name="valor_hora_adicional" value={valor(v.valor_hora_adicional)} required inputmode="decimal" placeholder="6,00" />
      </label>
      <label>Teto da diária (R$)
        <input name="valor_diaria" value={valor(v.valor_diaria)} required inputmode="decimal" placeholder="45,00" />
      </label>
      <label>Tolerância (minutos)
        <input name="tolerancia_min" type="number" min="0" max="120" step="1" value={v.tolerancia_min ?? 15} required />
      </label>
    </div>
    <div class="acoes-form">
      <button>Salvar</button>
      <a class="botao secundario" href="/tarifas">Cancelar</a>
    </div>
  </form>
{/if}
