<script>
  import { enhance } from '$app/forms';
  import CampoModelo from '$lib/components/CampoModelo.svelte';
  import Icone from '$lib/components/Icone.svelte';
  import Placa from '$lib/components/Placa.svelte';

  let { data, form } = $props();
  const c = $derived(data.consulta);
  const erro = $derived(form?.erro ?? data.erro);
</script>

<svelte:head><title>Entrada – GUSTEC</title></svelte:head>

<div class="op-titulo">
  <a class="op-voltar" href={c ? '/operador/entrada' : '/operador'} aria-label="Voltar"><Icone nome="voltar" tamanho={24} /></a>
  <h1>Entrada</h1>
</div>

{#if erro}<div class="op-faixa erro"><Icone nome="alerta" tamanho={30} /> <span>{erro}</span></div>{/if}

{#snippet opcionais()}
  <!-- Prisma (RN12) e marca/modelo (RF13): o manobrista pode deixar os dois em branco -->
  <div class="op-opcionais" class:so-prisma={Boolean(c.modelo)}>
    <label>
      <span>Prisma <small>opcional</small></span>
      <input name="prisma" value={form?.prisma ?? ''} inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Nº" autocomplete="off" />
    </label>
    {#if !c.modelo}
      <label>
        <span>Marca e modelo <small>opcional</small></span>
        <CampoModelo value={form?.modelo ?? ''} placeholder="Ex.: Fiat Argo" />
      </label>
    {/if}
  </div>
{/snippet}

{#if !c}
  <form class="op-placa" method="GET">
    <!-- svelte-ignore a11y_autofocus -->
    <input name="placa" value={data.placa} required maxlength="8" placeholder="PLACA" autocomplete="off" autocapitalize="characters" autofocus aria-label="Placa do veículo" />
    <button class="op-botao entrada centro medio">Continuar</button>
  </form>
{:else}
  <div class="op-cartao">
    <Placa valor={data.placa} grande />
    {#if c.mensalista}
      <span class="etiqueta mensalista">Mensalista</span>
      <strong>{c.cliente}</strong>
    {:else}
      <span class="etiqueta avulso">Avulso</span>
    {/if}
    {#if c.modelo}<span class="suave">{c.modelo}</span>{/if}
    {#if c.vaga && !c.jaEstacionado}
      <span class="rotulo">Vaga</span>
      <span class="grande">{c.vaga}</span>
    {/if}
  </div>

  {#if c.jaEstacionado}
    <div class="op-faixa erro"><Icone nome="alerta" tamanho={30} /> <span>Este veículo já está no pátio.</span></div>
    <a class="op-botao saida centro medio" href="/operador/saida?placa={data.placa}">Dar saída</a>
  {:else if c.conhecido}
    {#if c.vaga}
      <form method="POST" use:enhance>
        <input type="hidden" name="placa" value={data.placa} />
        {@render opcionais()}
        <button class="op-botao entrada centro"><Icone nome="ok" tamanho={40} traco={2.2} /> Confirmar</button>
      </form>
    {:else}
      <div class="op-faixa erro"><Icone nome="alerta" tamanho={30} /> <span>Não há vaga livre para este veículo.</span></div>
    {/if}
  {:else}
    <form class="op-menu" style="flex: 0" method="POST" use:enhance>
      <input type="hidden" name="placa" value={data.placa} />
      {@render opcionais()}
      <p class="op-pergunta">Que veículo é?</p>
      {#if c.temVaga.carro}
        <button class="op-botao entrada medio" name="tipo" value="carro"><Icone nome="carro" tamanho={38} /> Carro</button>
      {/if}
      {#if c.temVaga.moto}
        <button class="op-botao entrada medio" name="tipo" value="moto"><Icone nome="moto" tamanho={38} /> Moto</button>
      {/if}
      {#if c.temVaga.pcd}
        <button class="op-botao neutro medio" name="tipo" value="pcd"><Icone nome="pcd" tamanho={38} /> Carro PCD</button>
      {/if}
      {#if !c.temVaga.carro && !c.temVaga.moto && !c.temVaga.pcd}
        <div class="op-faixa erro"><Icone nome="alerta" tamanho={30} /> <span>Pátio lotado.</span></div>
      {/if}
    </form>
  {/if}
{/if}
