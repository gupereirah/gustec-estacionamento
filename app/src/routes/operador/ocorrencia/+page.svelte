<script>
  import { enhance } from '$app/forms';
  import Icone from '$lib/components/Icone.svelte';
  import { TIPO_OCORRENCIA } from '$lib/formato.js';

  let { form } = $props();
  const v = $derived(form?.valores ?? {});
  const icone = { avaria: 'carro', objeto: 'busca', vaga: 'vaga', outro: 'info' };
</script>

<svelte:head><title>Ocorrência – GUSTEC</title></svelte:head>

<div class="op-titulo">
  <a class="op-voltar" href="/operador" aria-label="Voltar"><Icone nome="voltar" tamanho={24} /></a>
  <h1>Ocorrência</h1>
</div>

{#if form?.erro}<div class="op-faixa erro"><Icone nome="alerta" tamanho={30} /> <span>{form.erro}</span></div>{/if}

<form method="POST" use:enhance style="display: grid; gap: 16px">
  <p class="op-pergunta">O que aconteceu?</p>
  <div class="op-tipos">
    {#each Object.entries(TIPO_OCORRENCIA) as [valor, rotulo]}
      <label class="opcao">
        <input type="radio" name="tipo" value={valor} required checked={v.tipo === valor} />
        <span class="caixa"><Icone nome={icone[valor]} tamanho={26} /> {rotulo}</span>
      </label>
    {/each}
  </div>
  <div class="op-placa">
    <input name="placa" value={v.placa ?? ''} maxlength="8" placeholder="PLACA" autocomplete="off" autocapitalize="characters" aria-label="Placa do veículo (se houver)" style="height: 72px !important; font-size: 32px" />
  </div>
  <textarea name="descricao" maxlength="300" rows="3" placeholder="Detalhes (se quiser)" aria-label="Detalhes">{v.descricao ?? ''}</textarea>
  <button class="op-botao ocorrencia centro medio">Abrir ocorrência</button>
</form>
