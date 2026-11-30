<script>
  import { enhance } from '$app/forms';
  import Icone from '$lib/components/Icone.svelte';
  import Placa from '$lib/components/Placa.svelte';
  import { aplicarDesconto } from '$lib/regras.js';
  import { FORMA_PAGAMENTO, TIPO_VEICULO, formatarDataHora, formatarDuracao, formatarMoeda } from '$lib/formato.js';

  let { data, form } = $props();
  const e = $derived(data.estadia);
  const t = $derived(data.tarifa);

  // RN10: o total da tela acompanha o desconto escolhido; o servidor recalcula ao confirmar
  let desconto = $state(0);
  const aCobrar = $derived(aplicarDesconto(data.valor, desconto));
</script>

<svelte:head><title>Saída {e.placa} – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>Registrar saída</h1>
    <p class="sub">Confira os dados e confirme para liberar a vaga.</p>
  </div>
</div>

{#if form?.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{form.erro}</span></div>{/if}

<div class="cartao pad estreito">
  <div class="veiculo-topo">
    <Placa valor={e.placa} grande />
    <div class="info">
      <span class="etiqueta {data.mensalista ? 'mensalista' : 'avulso'}">{data.mensalista ? 'Mensalista' : 'Avulso'}</span>
      <span class="nome">{e.cliente ?? 'Cliente avulso'}</span>
      <span class="suave">{e.modelo ? `${e.modelo} · ` : ''}{TIPO_VEICULO[e.tipo_veiculo]}</span>
    </div>
  </div>

  <hr class="divisor" />

  <dl class="resumo">
    <div><dt>Vaga</dt><dd>{e.setor}-{e.numero_vaga}</dd></div>
    {#if e.prisma}<div><dt>Prisma</dt><dd>{e.prisma}</dd></div>{/if}
    <div><dt>Entrada</dt><dd>{formatarDataHora(e.entrada)}</dd></div>
    <div><dt>Saída</dt><dd>{formatarDataHora(data.saida)}</dd></div>
    <div><dt>Permanência</dt><dd>{formatarDuracao(data.minutos)}</dd></div>
  </dl>

  <hr class="divisor" />

  <form method="POST" use:enhance>
    {#if data.mensalista}
      <div class="total isento">
        <div>
          <div class="rotulo">Mensalista</div>
          <div class="valor">{formatarMoeda(0)}</div>
        </div>
        <span class="suave">Estadia coberta pela mensalidade (RN09)</span>
      </div>
    {:else if data.valor === 0}
      <div class="total isento">
        <div>
          <div class="rotulo">Isento</div>
          <div class="valor">{formatarMoeda(0)}</div>
        </div>
        <span class="suave">Dentro da tolerância de {t.tolerancia_min} minutos (RN04)</span>
      </div>
    {:else}
      <div class="total">
        <div>
          <div class="rotulo">Valor a cobrar</div>
          <div class="valor">{formatarMoeda(aCobrar)}</div>
          {#if desconto}<div class="suave">de {formatarMoeda(data.valor)}, com {desconto}% de desconto</div>{/if}
        </div>
        <span class="suave" style="text-align: right">
          1ª hora {formatarMoeda(t.valor_primeira_hora)} · adicional {formatarMoeda(t.valor_hora_adicional)}<br />
          teto da diária {formatarMoeda(t.valor_diaria)}
        </span>
      </div>

      <div class="campo" style="margin-top: 22px">
        <span>Desconto <small>· até {data.descontos.at(-1)}% neste perfil (RN10)</small></span>
        <div class="opcoes">
          {#each data.descontos as p}
            <label class="opcao">
              <input type="radio" name="desconto" value={p} bind:group={desconto} />
              <span class="caixa" style="min-height: 52px">{p === 0 ? 'Sem desconto' : p === 100 ? 'Cortesia (100%)' : `${p}%`}</span>
            </label>
          {/each}
        </div>
      </div>

      {#if aCobrar > 0}
        <div class="campo" style="margin-top: 18px">
          <span>Forma de pagamento</span>
          <div class="opcoes">
            {#each Object.entries(FORMA_PAGAMENTO) as [valor, rotulo]}
              <label class="opcao">
                <input type="radio" name="forma_pagamento" value={valor} required />
                <span class="caixa">{rotulo}</span>
              </label>
            {/each}
          </div>
        </div>
      {/if}
    {/if}

    <div class="acoes-form">
      <button class="botao grande"><Icone nome="ok" /> Confirmar saída</button>
      <a class="botao secundario grande" href="/">Voltar</a>
    </div>
    <p class="dica" style="margin-top: 12px">O valor é recalculado no servidor no instante da confirmação.</p>
  </form>
</div>
