<script>
  let { data, form } = $props();
  const v = $derived(form?.valores ?? data.vaga ?? {});
  const titulo = $derived(data.vaga ? 'Editar vaga' : 'Nova vaga');
  const ocupada = $derived(data.vaga?.status === 'ocupada');
</script>

<svelte:head><title>{titulo} – SGE</title></svelte:head>

<h1>{titulo}</h1>

{#if form?.erro}<p class="mensagem erro">{form.erro}</p>{/if}

{#if ocupada}
  <p class="mensagem aviso">
    A vaga {data.vaga.setor}-{data.vaga.numero} está ocupada. Registre a saída do veículo antes de alterá-la.
  </p>
  <a class="botao secundario" href="/vagas">Voltar</a>
{:else}
  <form class="painel-form" method="POST">
    <div class="campos">
      <label>Setor
        <input name="setor" value={v.setor ?? ''} required maxlength="10" placeholder="Ex.: A" style="text-transform: uppercase" />
      </label>
      <label>Número
        <input name="numero" type="number" min="1" step="1" value={v.numero ?? ''} required />
      </label>
      <label>Tipo
        <select name="tipo" required>
          <option value="carro" selected={!v.tipo || v.tipo === 'carro'}>Carro</option>
          <option value="moto" selected={v.tipo === 'moto'}>Moto</option>
          <option value="pcd" selected={v.tipo === 'pcd'}>PCD</option>
        </select>
      </label>
      <label>Status <span class="dica">"Ocupada" é definido pela entrada e saída</span>
        <select name="status">
          <option value="livre" selected={v.status !== 'manutencao'}>Livre</option>
          <option value="manutencao" selected={v.status === 'manutencao'}>Em manutenção</option>
        </select>
      </label>
    </div>
    <div class="acoes-form">
      <button>Salvar</button>
      <a class="botao secundario" href="/vagas">Cancelar</a>
    </div>
  </form>
{/if}
