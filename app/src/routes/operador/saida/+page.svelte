<script>
  import Icone from '$lib/components/Icone.svelte';
  import Placa from '$lib/components/Placa.svelte';

  let { data } = $props();
</script>

<svelte:head><title>Saída – GUSTEC</title></svelte:head>

<div class="op-titulo">
  <a class="op-voltar" href="/operador" aria-label="Voltar"><Icone nome="voltar" tamanho={24} /></a>
  <h1>Saída</h1>
</div>

{#if data.erro}<div class="op-faixa erro"><Icone nome="alerta" tamanho={30} /> <span>{data.erro}</span></div>{/if}

<form class="op-placa" method="GET">
  <input name="placa" value={data.placa} required maxlength="8" placeholder="PLACA" autocomplete="off" autocapitalize="characters" aria-label="Placa do veículo" />
  <button class="op-botao saida centro medio">Continuar</button>
</form>

{#if data.abertas.length}
  <p class="op-pergunta">ou toque no veículo</p>
  <div class="op-lista">
    {#each data.abertas as e (e.id)}
      <a href="/operador/saida/{e.id}"><Placa valor={e.placa} /> Vaga {e.vaga}</a>
    {/each}
  </div>
{/if}
