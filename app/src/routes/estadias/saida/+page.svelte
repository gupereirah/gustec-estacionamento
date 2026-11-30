<script>
  import Icone from '$lib/components/Icone.svelte';
  import Placa from '$lib/components/Placa.svelte';
  import { formatarDuracao } from '$lib/formato.js';

  let { data } = $props();
</script>

<svelte:head><title>Registrar saída – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>Registrar saída</h1>
    <p class="sub">Digite a placa ou o número do prisma, ou escolha um dos veículos que estão no pátio.</p>
  </div>
</div>

{#if data.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{data.erro}</span></div>{/if}

<form class="placa-entrada estreito" method="GET">
  <!-- svelte-ignore a11y_autofocus -->
  <input name="placa" value={data.placa} required maxlength="8" placeholder="ABC1D23" autocomplete="off" autofocus aria-label="Placa ou número do prisma" />
  <button class="botao"><Icone nome="busca" tamanho={19} /> Buscar</button>
</form>

<section class="secao">
  <div class="secao-topo">
    <h2>No pátio agora</h2>
    <span class="etiqueta marca sem-ponto">{data.abertas.length}</span>
  </div>
  <div class="patio">
    {#each data.abertas as e}
      <a class="cartao patio-item" href="/estadias/{e.id}/saida" style="color: inherit; text-decoration: none">
        <Placa valor={e.placa} />
        <div class="quem">
          <strong>{e.cliente ?? 'Cliente avulso'}</strong>
          <span class="suave">{e.modelo ?? (e.tipo_veiculo === 'moto' ? 'Moto' : 'Carro')}</span>
        </div>
        <span class="etiqueta {e.cliente_id ? 'mensalista' : 'avulso'}">{e.cliente_id ? 'Mensalista' : 'Avulso'}</span>
        <div class="dado"><small>Vaga</small><span>{e.setor}-{e.numero_vaga}</span></div>
        <div class="dado"><small>Prisma</small><span>{e.prisma ?? '—'}</span></div>
        <div class="dado"><small>Permanência</small><span>{formatarDuracao(e.minutos)}</span></div>
        <Icone nome="seta" />
      </a>
    {:else}
      <div class="cartao vazio"><Icone nome="vaga" tamanho={34} /> Nenhum veículo estacionado no momento.</div>
    {/each}
  </div>
</section>
