<script>
  let { data, form } = $props();
  const v = $derived(form?.valores ?? data.cliente ?? {});
  const titulo = $derived(data.cliente ? 'Editar cliente' : 'Novo cliente');
</script>

<svelte:head><title>{titulo} – SGE</title></svelte:head>

<h1>{titulo}</h1>

{#if form?.erro}<p class="mensagem erro">{form.erro}</p>{/if}

<form class="painel-form" method="POST">
  <div class="campos">
    <label>Nome
      <input name="nome" value={v.nome ?? ''} required minlength="3" maxlength="120" />
    </label>
    <label>CPF
      <input name="cpf" value={v.cpf ?? ''} required inputmode="numeric" maxlength="14" placeholder="000.000.000-00" />
    </label>
    <label>Telefone <span class="dica">opcional, com DDD</span>
      <input name="telefone" value={v.telefone ?? ''} inputmode="tel" maxlength="16" placeholder="(11) 90000-0000" />
    </label>
  </div>
  <div class="acoes-form">
    <button>Salvar</button>
    <a class="botao secundario" href="/clientes">Cancelar</a>
  </div>
</form>
