<script>
  let { data } = $props();
</script>

<svelte:head><title>Registrar saída – SGE</title></svelte:head>

<h1>Registrar saída</h1>

{#if data.erro}<p class="mensagem erro">{data.erro}</p>{/if}

<form class="filtros" method="GET">
  <label>Placa do veículo
    <!-- svelte-ignore a11y_autofocus -->
    <input name="placa" value={data.placa} required maxlength="8" placeholder="ABC1D23" autofocus style="text-transform: uppercase" />
  </label>
  <button>Buscar estadia</button>
</form>

<p class="suave">Os veículos que estão no pátio também aparecem no <a href="/">painel</a>, com o botão de saída.</p>
