<script>
  import Excluir from '$lib/components/Excluir.svelte';
  import Icone from '$lib/components/Icone.svelte';
  import { TIPO_VEICULO, formatarData, formatarMoeda } from '$lib/formato.js';

  let { data, form } = $props();
  const ativas = $derived(data.tarifas.filter((t) => t.ativa));
</script>

<svelte:head><title>Tarifas – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>Tarifas</h1>
    <p class="sub">Valem para o cliente avulso. Uma nova tarifa substitui a vigente; a anterior fica no histórico.</p>
  </div>
  <div class="acoes">
    <a class="botao" href="/tarifas/novo"><Icone nome="mais" tamanho={18} /> Nova tarifa</a>
  </div>
</div>

{#if form?.erro}<div class="aviso erro"><Icone nome="alerta" /> <span>{form.erro}</span></div>{/if}

<div class="indicadores" style="grid-template-columns: repeat(auto-fit, minmax(280px, 1fr))">
  {#each ativas as t (t.id)}
    <div class="cartao pad">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px">
        <span style="display: inline-flex; align-items: center; gap: 10px; font-weight: 700; font-size: 16px">
          <span class="bolha marca" style="width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center">
            <Icone nome={t.tipo_veiculo} />
          </span>
          {TIPO_VEICULO[t.tipo_veiculo]}
        </span>
        <span class="etiqueta ativa">Vigente</span>
      </div>
      <dl class="resumo" style="grid-template-columns: 1fr 1fr">
        <div><dt>1ª hora</dt><dd>{formatarMoeda(t.valor_primeira_hora)}</dd></div>
        <div><dt>Hora adicional</dt><dd>{formatarMoeda(t.valor_hora_adicional)}</dd></div>
        <div><dt>Teto da diária</dt><dd>{formatarMoeda(t.valor_diaria)}</dd></div>
        <div><dt>Tolerância</dt><dd>{t.tolerancia_min} min</dd></div>
      </dl>
    </div>
  {/each}
</div>

<section class="secao">
  <div class="secao-topo"><h2>Todas as versões</h2></div>
  <div class="cartao tabela-rolagem">
    <table>
      <thead>
        <tr>
          <th>Tipo</th><th class="num">1ª hora</th><th class="num">Adicional</th><th class="num">Diária</th>
          <th class="num">Tolerância</th><th>Vigente desde</th><th>Situação</th><th class="num">Estadias</th><th></th>
        </tr>
      </thead>
      <tbody>
        {#each data.tarifas as t (t.id)}
          <tr>
            <td class="forte">{TIPO_VEICULO[t.tipo_veiculo]}</td>
            <td class="num">{formatarMoeda(t.valor_primeira_hora)}</td>
            <td class="num">{formatarMoeda(t.valor_hora_adicional)}</td>
            <td class="num">{formatarMoeda(t.valor_diaria)}</td>
            <td class="num">{t.tolerancia_min} min</td>
            <td>{formatarData(t.vigente_desde)}</td>
            <td>
              {#if t.ativa}<span class="etiqueta ativa">Vigente</span>{:else}<span class="etiqueta">Inativa</span>{/if}
            </td>
            <td class="num">{t.total_estadias}</td>
            <td class="acoes">
              {#if t.total_estadias === 0}
                <a class="botao fantasma pequeno icone" href="/tarifas/{t.id}" title="Editar" aria-label="Editar"><Icone nome="editar" tamanho={17} /></a>
                <Excluir id={t.id} titulo="Excluir esta tarifa?" />
              {:else}
                <span class="suave">em uso</span>
              {/if}
            </td>
          </tr>
        {:else}
          <tr><td class="vazio" colspan="9"><Icone nome="tarifa" tamanho={34} /> Nenhuma tarifa cadastrada.</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>
