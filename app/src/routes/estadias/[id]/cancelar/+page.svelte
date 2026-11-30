<script>
  import { enhance } from '$app/forms';
  import Icone from '$lib/components/Icone.svelte';
  import Placa from '$lib/components/Placa.svelte';
  import { formatarDataHora } from '$lib/formato.js';

  let { data, form } = $props();
  const e = $derived(data.estadia);
</script>

<svelte:head><title>Cancelar estadia – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>Cancelar estadia</h1>
    <p class="sub">Encerra a estadia sem cobrança e libera a vaga.</p>
  </div>
</div>

{#if form?.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{form.erro}</span></div>{/if}

<div class="cartao pad estreito">
  <div class="veiculo-topo">
    <Placa valor={e.placa} grande />
    <div class="info">
      <span class="etiqueta {e.cliente_id ? 'mensalista' : 'avulso'}">{e.cliente_id ? 'Mensalista' : 'Avulso'}</span>
      <span class="nome">{e.cliente ?? 'Cliente avulso'}</span>
      <span class="suave">Vaga {e.setor}-{e.numero_vaga} · entrada {formatarDataHora(e.entrada)}</span>
    </div>
  </div>

  <hr class="divisor" />

  <div class="aviso atencao"><Icone nome="alerta" /> <span>O cancelamento não pode ser desfeito. O motivo fica registrado no histórico.</span></div>

  <form method="POST" use:enhance>
    <label class="campo">
      <span>Motivo do cancelamento</span>
      <textarea name="motivo" rows="3" required minlength="5" maxlength="200" placeholder="Ex.: placa registrada incorretamente">{form?.motivo ?? ''}</textarea>
    </label>
    <div class="acoes-form">
      <button class="botao perigo grande"><Icone nome="cancelar" /> Cancelar estadia</button>
      <a class="botao secundario grande" href="/">Voltar</a>
    </div>
  </form>
</div>
