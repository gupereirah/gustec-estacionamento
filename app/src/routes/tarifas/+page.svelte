<script>
  import { TIPO_VEICULO, formatarData, formatarMoeda } from '$lib/formato.js';

  let { data, form } = $props();
  const confirmar = (e) => {
    if (!confirm('Excluir esta tarifa?')) e.preventDefault();
  };
</script>

<svelte:head><title>Tarifas – SGE</title></svelte:head>

<div class="cabecalho">
  <h1>Tarifas</h1>
  <a class="botao" href="/tarifas/novo">Nova tarifa</a>
</div>

<p class="suave">
  A tarifa é versionada: uma nova tarifa passa a valer para as próximas entradas e a anterior fica inativa.
  Cada estadia guarda a tarifa vigente no momento da entrada.
</p>

{#if form?.erro}<p class="mensagem erro">{form.erro}</p>{/if}

<div class="tabela-rolagem">
  <table>
    <thead>
      <tr>
        <th>Tipo</th><th class="numero">1ª hora</th><th class="numero">Hora adicional</th><th class="numero">Diária (teto)</th>
        <th class="numero">Tolerância</th><th>Vigente desde</th><th>Situação</th><th class="numero">Estadias</th><th></th>
      </tr>
    </thead>
    <tbody>
      {#each data.tarifas as t}
        <tr>
          <td>{TIPO_VEICULO[t.tipo_veiculo]}</td>
          <td class="numero">{formatarMoeda(t.valor_primeira_hora)}</td>
          <td class="numero">{formatarMoeda(t.valor_hora_adicional)}</td>
          <td class="numero">{formatarMoeda(t.valor_diaria)}</td>
          <td class="numero">{t.tolerancia_min} min</td>
          <td>{formatarData(t.vigente_desde)}</td>
          <td>
            {#if t.ativa}<span class="etiqueta ativa">Ativa</span>{:else}<span class="suave">Inativa</span>{/if}
          </td>
          <td class="numero">{t.total_estadias}</td>
          <td class="acoes">
            {#if t.total_estadias === 0}
              <a class="botao pequeno secundario" href="/tarifas/{t.id}">Editar</a>
              <form method="POST" action="?/excluir" onsubmit={confirmar}>
                <input type="hidden" name="id" value={t.id} />
                <button class="pequeno perigo">Excluir</button>
              </form>
            {:else}
              <span class="suave">em uso</span>
            {/if}
          </td>
        </tr>
      {:else}
        <tr><td class="vazio" colspan="9">Nenhuma tarifa cadastrada.</td></tr>
      {/each}
    </tbody>
  </table>
</div>
