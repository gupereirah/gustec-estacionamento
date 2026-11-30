<script>
  // Campo "Marca e modelo" com sugestões do catálogo (RF13). É opcional e aceita texto livre:
  // se a busca falhar, o campo continua funcionando como um campo de texto comum.
  let { name = 'modelo', value = '', tipo = null, required = false, placeholder = 'Ex.: Fiat Argo', grande = false } = $props();

  // svelte-ignore state_referenced_locally (valor inicial; depois o campo é do usuário)
  let texto = $state(value ?? '');
  let sugestoes = $state([]);
  let pedido = 0;
  let espera;

  function aoDigitar() {
    clearTimeout(espera);
    const q = texto.trim();
    if (q.length < 2) {
      sugestoes = [];
      return;
    }
    espera = setTimeout(async () => {
      const meu = ++pedido;
      try {
        const r = await fetch(`/operador/modelos?q=${encodeURIComponent(q)}${tipo ? `&tipo=${tipo}` : ''}`);
        const itens = r.ok ? await r.json() : [];
        if (meu === pedido) sugestoes = itens.filter((s) => s.rotulo.toLowerCase() !== q.toLowerCase());
      } catch {
        if (meu === pedido) sugestoes = [];
      }
    }, 160);
  }

  function escolher(rotulo) {
    texto = rotulo;
    sugestoes = [];
    pedido++;
  }
</script>

<div class="modelo" class:grande>
  <input {name} bind:value={texto} oninput={aoDigitar} {required} {placeholder} maxlength="60" autocomplete="off" aria-label="Marca e modelo" />
  {#if sugestoes.length}
    <div class="modelo-sugestoes">
      {#each sugestoes as s (s.rotulo + s.tipo)}
        <button type="button" onclick={() => escolher(s.rotulo)}>{s.rotulo}</button>
      {/each}
    </div>
  {/if}
</div>
