<script>
  import Icone from '$lib/components/Icone.svelte';

  let { data } = $props();
</script>

<svelte:head><title>Operador – GUSTEC</title></svelte:head>

<nav class="op-menu">
  <a class="op-botao entrada" href="/operador/entrada"><Icone nome="entrada" tamanho={44} traco={2.2} /> <span>Entrada<small>Carro chegando</small></span></a>
  <a class="op-botao saida" href="/operador/saida"><Icone nome="saida" tamanho={44} traco={2.2} /> <span>Saída<small>Carro indo embora</small></span></a>
  <a class="op-botao ocorrencia" href="/operador/ocorrencia"><Icone nome="alerta" tamanho={44} traco={2.2} /> <span>Ocorrência<small>Avisar o supervisor</small></span></a>
</nav>

<p class="op-rodape">
  {data.livres} {data.livres === 1 ? 'vaga livre' : 'vagas livres'} · {data.ocupadas} no pátio
</p>
