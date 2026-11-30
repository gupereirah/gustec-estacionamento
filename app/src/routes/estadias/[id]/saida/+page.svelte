<script>
  import { FORMA_PAGAMENTO, TIPO_VEICULO, formatarDataHora, formatarDuracao, formatarMoeda } from '$lib/formato.js';

  let { data, form } = $props();
  const e = $derived(data.estadia);
  const t = $derived(data.tarifa);
</script>

<svelte:head><title>Saída {e.placa} – SGE</title></svelte:head>

<h1>Registrar saída e cobrar</h1>

{#if form?.erro}<p class="mensagem erro">{form.erro}</p>{/if}

<div class="painel-form">
  <dl class="resumo">
    <dt>Placa</dt><dd>{e.placa}</dd>
    <dt>Veículo</dt><dd>{e.modelo} – {TIPO_VEICULO[e.tipo_veiculo]}</dd>
    <dt>Cliente</dt><dd>{e.cliente}</dd>
    <dt>Vaga</dt><dd>{e.setor}-{e.numero_vaga}</dd>
    <dt>Entrada</dt><dd>{formatarDataHora(e.entrada)}</dd>
    <dt>Saída</dt><dd>{formatarDataHora(data.saida)}</dd>
    <dt>Permanência</dt><dd>{formatarDuracao(data.minutos)}</dd>
    <dt>Tarifa aplicada</dt>
    <dd>
      1ª hora {formatarMoeda(t.valor_primeira_hora)} · adicional {formatarMoeda(t.valor_hora_adicional)} ·
      diária {formatarMoeda(t.valor_diaria)} · tolerância {t.tolerancia_min} min
    </dd>
  </dl>

  <p class="suave">Valor a cobrar</p>
  <p class="valor-grande">{formatarMoeda(data.valor)}</p>

  <form method="POST">
    {#if data.valor > 0}
      <label>Forma de pagamento
        <select name="forma_pagamento" required>
          <option value="">Selecione…</option>
          {#each Object.entries(FORMA_PAGAMENTO) as [valor, rotulo]}
            <option value={valor}>{rotulo}</option>
          {/each}
        </select>
      </label>
    {:else}
      <p class="mensagem ok">Dentro da tolerância de {t.tolerancia_min} minutos: saída isenta de cobrança (RN04).</p>
    {/if}
    <p class="dica">O valor é recalculado no servidor no instante da confirmação.</p>
    <div class="acoes-form">
      <button>Confirmar saída</button>
      <a class="botao secundario" href="/">Voltar</a>
    </div>
  </form>
</div>
