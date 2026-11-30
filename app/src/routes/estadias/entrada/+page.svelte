<script>
  import { enhance } from '$app/forms';
  import CampoModelo from '$lib/components/CampoModelo.svelte';
  import Icone from '$lib/components/Icone.svelte';
  import Placa from '$lib/components/Placa.svelte';
  import { TIPO_VAGA, TIPO_VEICULO } from '$lib/formato.js';
  import { tiposDeVagaCompativeis } from '$lib/regras.js';

  let { data, form } = $props();
  const c = $derived(data.consulta);

  // avulso de primeira vez: o operador informa o tipo
  let tipo = $state('carro');
  let pcd = $state(false);
  let vagaEscolhida = $state(null);

  const perfilVeiculo = $derived(c?.veiculo ?? { tipo, pcd: tipo === 'carro' && pcd });
  // RN03: só as vagas livres compatíveis com o veículo
  const vagas = $derived(
    c ? c.vagas.filter((v) => tiposDeVagaCompativeis(perfilVeiculo).includes(v.tipo)) : []
  );
  const selecionada = $derived(vagas.some((v) => v.id === vagaEscolhida) ? vagaEscolhida : (vagas[0]?.id ?? null));
  const iconeVaga = { carro: 'carro', moto: 'moto', pcd: 'pcd' };
</script>

<svelte:head><title>Registrar entrada – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>Registrar entrada</h1>
    <p class="sub">Digite a placa. Mensalista é reconhecido pelo cadastro; qualquer outra placa entra como avulso.</p>
  </div>
</div>

{#if form?.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{form.erro}</span></div>{/if}
{#if data.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{data.erro}</span></div>{/if}

<form class="placa-entrada estreito" method="GET">
  <!-- svelte-ignore a11y_autofocus -->
  <input name="placa" value={data.placa} required maxlength="8" placeholder="ABC1D23" autocomplete="off" autofocus={!c} aria-label="Placa do veículo" />
  <button class="botao"><Icone nome="busca" tamanho={19} /> Buscar</button>
</form>

{#if c}
  <div class="cartao pad estreito" style="margin-top: 20px">
    <div class="veiculo-topo">
      <Placa valor={c.placa} grande />
      <div class="info">
        {#if c.veiculo?.cliente_id}
          <span class="etiqueta mensalista">Mensalista</span>
          <span class="nome">{c.veiculo.cliente}</span>
          <span class="suave">
            {c.veiculo.modelo}{c.veiculo.cor ? `, ${c.veiculo.cor}` : ''} · {TIPO_VEICULO[c.veiculo.tipo]}{c.veiculo.pcd ? ' · PCD' : ''}
          </span>
        {:else if c.veiculo}
          <span class="etiqueta avulso">Avulso</span>
          <span class="nome">Cliente avulso</span>
          <span class="suave">{c.veiculo.modelo ? `${c.veiculo.modelo} · ` : ''}{TIPO_VEICULO[c.veiculo.tipo]}{c.veiculo.pcd ? ' · PCD' : ''} · já esteve aqui antes</span>
        {:else}
          <span class="etiqueta avulso">Avulso</span>
          <span class="nome">Cliente avulso</span>
          <span class="suave">Placa sem cadastro: paga pela tarifa na saída.</span>
        {/if}
      </div>
    </div>

    {#if c.jaEstacionado}
      <hr class="divisor" />
      <div class="aviso erro" style="margin: 0 0 16px"><Icone nome="alerta" /> <span>Este veículo já possui uma estadia aberta (RN01).</span></div>
      <a class="botao" href="/estadias/saida?placa={c.placa}"><Icone nome="saida" tamanho={18} /> Registrar saída</a>
    {:else}
      <form method="POST" use:enhance>
        <input type="hidden" name="placa" value={c.placa} />

        {#if !c.veiculo}
          <hr class="divisor" />
          <div class="campo">
            <span>Tipo do veículo</span>
            <div class="opcoes duas">
              <label class="opcao">
                <input type="radio" name="tipo" value="carro" bind:group={tipo} />
                <span class="caixa"><Icone nome="carro" tamanho={26} /> Carro</span>
              </label>
              <label class="opcao">
                <input type="radio" name="tipo" value="moto" bind:group={tipo} />
                <span class="caixa"><Icone nome="moto" tamanho={26} /> Moto</span>
              </label>
            </div>
          </div>
          {#if tipo === 'carro'}
            <label class="interruptor">
              <input type="checkbox" name="pcd" bind:checked={pcd} />
              <span class="trilho"></span>
              <span>Veículo de pessoa com deficiência (libera a vaga PCD)</span>
            </label>
          {/if}
          <p class="dica">É mensalista? <a href="/veiculos/novo?placa={c.placa}&retorno=entrada">Cadastre o veículo</a> antes da entrada.</p>
        {/if}

        <hr class="divisor" />

        {#if vagas.length === 0}
          <div class="aviso atencao" style="margin: 0"><Icone nome="alerta" /> <span>Não há vaga livre compatível com este veículo no momento (RN02 e RN03).</span></div>
        {:else}
          <div class="campo">
            <span>Vaga livre compatível <small>· {vagas.length} {vagas.length === 1 ? 'disponível' : 'disponíveis'}</small></span>
            <div class="opcoes">
              {#each vagas as v (v.id)}
                <label class="opcao">
                  <input type="radio" name="vaga_id" value={v.id} checked={v.id === selecionada} onchange={() => (vagaEscolhida = v.id)} />
                  <span class="caixa">
                    <Icone nome={iconeVaga[v.tipo]} tamanho={20} />
                    {v.setor}-{v.numero}
                    <small>{TIPO_VAGA[v.tipo]}</small>
                  </span>
                </label>
              {/each}
            </div>
          </div>
          <div class="campos" style="margin-top: 18px">
            <label class="campo">
              <span>Prisma <small>· opcional</small></span>
              <input class="mono" name="prisma" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Nº do prisma" autocomplete="off" />
            </label>
            {#if !c.veiculo?.modelo}
              <div class="campo">
                <span>Marca e modelo <small>· opcional</small></span>
                <CampoModelo tipo={c.veiculo?.tipo ?? tipo} />
              </div>
            {/if}
          </div>
          <div class="acoes-form">
            <button class="botao grande"><Icone nome="ok" /> Confirmar entrada</button>
            <a class="botao secundario grande" href="/">Cancelar</a>
          </div>
        {/if}
      </form>
    {/if}
  </div>
{/if}
