<script>
  import { enhance } from '$app/forms';
  import Icone from '$lib/components/Icone.svelte';

  let { data, form } = $props();
  const v = $derived(form?.valores ?? data.vaga ?? {});
  const titulo = $derived(data.vaga ? `Editar vaga ${data.vaga.setor}-${data.vaga.numero}` : 'Nova vaga');
  const ocupada = $derived(data.vaga?.status === 'ocupada');
  const tipos = [
    ['carro', 'Carro', 'carro'],
    ['moto', 'Moto', 'moto'],
    ['pcd', 'PCD', 'pcd']
  ];
</script>

<svelte:head><title>{titulo} – GUSTEC</title></svelte:head>

<div class="cabecalho"><div><h1>{titulo}</h1></div></div>

{#if form?.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{form.erro}</span></div>{/if}

{#if ocupada}
  <div class="aviso atencao estreito">
    <Icone nome="alerta" />
    <span>A vaga está ocupada. Registre a saída do veículo antes de alterá-la.</span>
  </div>
  <a class="botao secundario" href="/vagas">Voltar</a>
{:else}
  <form class="cartao pad estreito" method="POST" use:enhance>
    <div class="campos">
      <label class="campo">
        <span>Setor</span>
        <input class="maiusculo" name="setor" value={v.setor ?? ''} required maxlength="10" placeholder="Ex.: A" />
      </label>
      <label class="campo">
        <span>Número</span>
        <input name="numero" type="number" min="1" step="1" value={v.numero ?? ''} required />
      </label>
      <div class="campo inteiro">
        <span>Tipo</span>
        <div class="opcoes">
          {#each tipos as [valor, rotulo, icone]}
            <label class="opcao">
              <input type="radio" name="tipo" value={valor} checked={(v.tipo ?? 'carro') === valor} />
              <span class="caixa"><Icone nome={icone} tamanho={24} /> {rotulo}</span>
            </label>
          {/each}
        </div>
      </div>
      <label class="campo inteiro">
        <span>Status <small>· "Ocupada" é definido pela entrada e pela saída</small></span>
        <select name="status">
          <option value="livre" selected={v.status !== 'manutencao'}>Livre</option>
          <option value="manutencao" selected={v.status === 'manutencao'}>Em manutenção</option>
        </select>
      </label>
    </div>
    <div class="acoes-form">
      <button class="botao">Salvar</button>
      <a class="botao secundario" href="/vagas">Cancelar</a>
    </div>
  </form>
{/if}
