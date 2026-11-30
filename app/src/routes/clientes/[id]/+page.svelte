<script>
  import { enhance } from '$app/forms';
  import Icone from '$lib/components/Icone.svelte';

  let { data, form } = $props();
  const v = $derived(form?.valores ?? data.cliente ?? {});
  const titulo = $derived(data.cliente ? 'Editar cliente' : 'Novo cliente mensalista');
</script>

<svelte:head><title>{titulo} – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>{titulo}</h1>
    <p class="sub">Depois de salvar, cadastre os veículos do cliente em Veículos.</p>
  </div>
</div>

{#if form?.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{form.erro}</span></div>{/if}

<form class="cartao pad estreito" method="POST" use:enhance>
  <div class="campos">
    <label class="campo inteiro">
      <span>Nome completo</span>
      <input name="nome" value={v.nome ?? ''} required minlength="3" maxlength="120" placeholder="Nome do cliente" />
    </label>
    <label class="campo">
      <span>CPF</span>
      <input name="cpf" value={v.cpf ?? ''} required inputmode="numeric" maxlength="14" placeholder="000.000.000-00" />
    </label>
    <label class="campo">
      <span>Telefone <small>· opcional</small></span>
      <input name="telefone" value={v.telefone ?? ''} inputmode="tel" maxlength="16" placeholder="(11) 90000-0000" />
    </label>
  </div>
  <div class="acoes-form">
    <button class="botao">Salvar</button>
    <a class="botao secundario" href="/clientes">Cancelar</a>
  </div>
</form>
