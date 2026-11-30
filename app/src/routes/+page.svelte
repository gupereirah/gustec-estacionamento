<script>
  import Icone from '$lib/components/Icone.svelte';
  import Placa from '$lib/components/Placa.svelte';
  import { TIPO_VAGA, formatarDataHora, formatarDuracao } from '$lib/formato.js';

  let { data } = $props();
  const gerente = $derived(data.perfil === 'gerente');
  const iconeVaga = { carro: 'carro', moto: 'moto', pcd: 'pcd' };
</script>

<svelte:head><title>Painel – GUSTEC</title></svelte:head>

<div class="cabecalho">
  <div>
    <h1>Painel de ocupação</h1>
    <p class="sub">Situação do pátio neste momento</p>
  </div>
  <div class="acoes">
    <a class="botao secundario" href="/estadias/saida"><Icone nome="saida" tamanho={18} /> Registrar saída</a>
    <a class="botao" href="/estadias/entrada"><Icone nome="entrada" tamanho={18} /> Registrar entrada</a>
  </div>
</div>

<div class="indicadores">
  <div class="cartao indicador">
    <span class="bolha verde"><Icone nome="ok" tamanho={22} /></span>
    <div><div class="valor">{data.totais.livres}</div><div class="rotulo">Vagas livres</div></div>
  </div>
  <div class="cartao indicador">
    <span class="bolha vermelho"><Icone nome="carro" tamanho={22} /></span>
    <div><div class="valor">{data.totais.ocupadas}</div><div class="rotulo">Ocupadas</div></div>
  </div>
  <div class="cartao indicador">
    <span class="bolha ambar"><Icone nome="ferramenta" tamanho={22} /></span>
    <div><div class="valor">{data.totais.manutencao}</div><div class="rotulo">Em manutenção</div></div>
  </div>
  <div class="cartao indicador" style="flex-direction: column; align-items: stretch; gap: 10px">
    <div style="display: flex; align-items: baseline; justify-content: space-between">
      <div class="rotulo" style="margin: 0">Taxa de ocupação</div>
      <div class="valor" style="font-size: 24px">{data.taxa}%</div>
    </div>
    <div class="barra"><span style="width: {data.taxa}%"></span></div>
    <div class="rotulo" style="margin: 0">{data.totais.ocupadas} de {data.totais.total - data.totais.manutencao} vagas em uso</div>
  </div>
</div>

<section class="secao">
  <div class="secao-topo">
    <h2>Mapa de vagas</h2>
    <span class="suave">Toque em uma vaga ocupada para registrar a saída</span>
  </div>
  <div class="setores">
    {#each data.setores as setor}
      <div class="cartao setor">
        <div class="setor-topo">
          <span class="setor-nome"><span class="setor-letra">{setor.nome}</span> Setor {setor.nome}</span>
          <span class="suave">{setor.livres} {setor.livres === 1 ? 'livre' : 'livres'} · {setor.ocupadas} {setor.ocupadas === 1 ? 'ocupada' : 'ocupadas'}</span>
        </div>
        <div class="vagas">
          {#each setor.vagas as v}
            {#if v.status === 'ocupada' && v.estadia_id}
              <a class="vaga ocupada" href="/estadias/{v.estadia_id}/saida" title="Registrar saída de {v.placa}">
                <span class="vaga-topo">{v.setor}-{v.numero} <Icone nome={iconeVaga[v.tipo]} tamanho={17} /></span>
                <span class="vaga-info">{v.placa}</span>
              </a>
            {:else}
              <div class="vaga {v.status}">
                <span class="vaga-topo">{v.setor}-{v.numero} <Icone nome={iconeVaga[v.tipo]} tamanho={17} /></span>
                <span class="vaga-info">{v.status === 'livre' ? 'Livre' : v.status === 'ocupada' ? 'Ocupada' : 'Manutenção'}</span>
              </div>
            {/if}
          {/each}
        </div>
      </div>
    {:else}
      <div class="cartao vazio">Nenhuma vaga cadastrada.</div>
    {/each}
  </div>
</section>

<section class="secao">
  <div class="secao-topo">
    <h2>Veículos no pátio</h2>
    <span class="etiqueta marca sem-ponto">{data.abertas.length}</span>
  </div>
  <div class="patio">
    {#each data.abertas as e}
      <div class="cartao patio-item">
        <Placa valor={e.placa} />
        <div class="quem">
          <strong>{e.cliente ?? 'Cliente avulso'}</strong>
          <span class="suave">{e.modelo ?? (e.tipo_veiculo === 'moto' ? 'Moto' : 'Carro')}</span>
        </div>
        <span class="etiqueta {e.cliente_id ? 'mensalista' : 'avulso'}">{e.cliente_id ? 'Mensalista' : 'Avulso'}</span>
        <div class="dado"><small>Vaga</small><span>{e.setor}-{e.numero_vaga}</span></div>
        <div class="dado"><small>Prisma</small><span>{e.prisma ?? '—'}</span></div>
        <div class="dado"><small>Entrada</small><span>{formatarDataHora(e.entrada)}</span></div>
        <div class="dado"><small>Permanência</small><span>{formatarDuracao(e.minutos)}</span></div>
        <div class="acoes">
          {#if gerente}
            <a class="botao fantasma pequeno perigo-texto" href="/estadias/{e.id}/cancelar">Cancelar</a>
          {/if}
          <a class="botao pequeno" href="/estadias/{e.id}/saida">Saída <Icone nome="seta" tamanho={16} /></a>
        </div>
      </div>
    {:else}
      <div class="cartao vazio"><Icone nome="vaga" tamanho={34} /> Nenhum veículo estacionado no momento.</div>
    {/each}
  </div>
</section>

<section class="secao">
  <div class="secao-topo"><h2>Ocupação por setor e tipo</h2></div>
  <div class="cartao tabela-rolagem">
    <table>
      <thead>
        <tr>
          <th>Setor</th><th>Tipo de vaga</th><th class="num">Livres</th><th class="num">Ocupadas</th>
          <th class="num">Manutenção</th><th class="num">Total</th>
        </tr>
      </thead>
      <tbody>
        {#each data.ocupacao as l}
          <tr>
            <td class="forte">Setor {l.setor}</td><td>{TIPO_VAGA[l.tipo]}</td><td class="num">{l.livres}</td>
            <td class="num">{l.ocupadas}</td><td class="num">{l.manutencao}</td><td class="num forte">{l.total}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>
