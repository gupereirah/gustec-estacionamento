<script>
  import { formatarDataHora } from '$lib/formato.js';

  let { data, form } = $props();
  const e = $derived(data.estadia);
</script>

<svelte:head><title>Cancelar estadia – SGE</title></svelte:head>

<h1>Cancelar estadia</h1>

{#if form?.erro}<p class="mensagem erro">{form.erro}</p>{/if}

<div class="painel-form">
  <dl class="resumo">
    <dt>Placa</dt><dd>{e.placa}</dd>
    <dt>Cliente</dt><dd>{e.cliente}</dd>
    <dt>Vaga</dt><dd>{e.setor}-{e.numero_vaga}</dd>
    <dt>Entrada</dt><dd>{formatarDataHora(e.entrada)}</dd>
  </dl>
  <p class="mensagem aviso">O cancelamento encerra a estadia sem cobrança e libera a vaga. Não pode ser desfeito.</p>
  <form method="POST">
    <label>Motivo do cancelamento
      <textarea name="motivo" rows="3" required minlength="5" maxlength="200">{form?.motivo ?? ''}</textarea>
    </label>
    <div class="acoes-form">
      <button class="perigo">Cancelar estadia</button>
      <a class="botao secundario" href="/">Voltar</a>
    </div>
  </form>
</div>
