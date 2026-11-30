<script>
  import '../app.css';
  import { enhance } from '$app/forms';
  import { onNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import Icone from '$lib/components/Icone.svelte';

  let { data, children } = $props();

  const gerente = $derived(data.perfil === 'gerente');
  const ok = $derived(page.url.searchParams.get('ok'));
  const erro = $derived(page.url.searchParams.get('erro'));
  let fechada = $state('');
  const chave = $derived(`${page.url.pathname}|${ok}|${erro}`);

  const ativo = (prefixo, exato = false) =>
    exato ? page.url.pathname === prefixo : page.url.pathname.startsWith(prefixo);

  // Transição suave entre páginas (View Transitions API, quando o navegador oferece)
  onNavigate((navegacao) => {
    if (!document.startViewTransition) return;
    return new Promise((resolver) => {
      document.startViewTransition(async () => {
        resolver();
        await navegacao.complete;
      });
    });
  });
</script>

<div class="app">
  <aside class="lateral">
    <a class="marca" href="/">
      <span class="marca-icone">G</span>
      <span class="marca-texto">
        <span class="marca-nome">GUSTEC</span><br />
        <span class="marca-sub">Estacionamento</span>
      </span>
    </a>

    <span class="grupo">Operação</span>
    <a class="item" class:ativo={ativo('/', true)} href="/"><Icone nome="painel" /> Painel</a>
    <a class="item" class:ativo={ativo('/estadias/entrada')} href="/estadias/entrada"><Icone nome="entrada" /> Entrada</a>
    <a class="item" class:ativo={ativo('/estadias/saida') || /^\/estadias\/\d+\/saida/.test(page.url.pathname)} href="/estadias/saida">
      <Icone nome="saida" /> Saída
    </a>

    <span class="grupo">Mensalistas</span>
    <a class="item" class:ativo={ativo('/clientes')} href="/clientes"><Icone nome="pessoas" /> Clientes</a>
    <a class="item" class:ativo={ativo('/veiculos')} href="/veiculos"><Icone nome="carro" /> Veículos</a>

    {#if gerente}
      <span class="grupo">Gerência</span>
      <a class="item" class:ativo={ativo('/vagas')} href="/vagas"><Icone nome="vaga" /> Vagas</a>
      <a class="item" class:ativo={ativo('/tarifas')} href="/tarifas"><Icone nome="tarifa" /> Tarifas</a>
      <a class="item" class:ativo={ativo('/estadias', true)} href="/estadias"><Icone nome="historico" /> Histórico</a>
    {/if}

    <form class="perfil" method="POST" action="/perfil" use:enhance>
      <span class="perfil-rotulo">Perfil</span>
      <div class="alternador">
        <button name="perfil" value="operador" class:ativo={!gerente}>Operador</button>
        <button name="perfil" value="gerente" class:ativo={gerente}>Gerente</button>
      </div>
    </form>
  </aside>

  <main class="conteudo">
    {@render children()}
  </main>
</div>

{#if (ok || erro) && fechada !== chave}
  {#key chave}
    <div class="torradas" role="status">
      <div class="torrada" class:ok={ok} class:erro={!ok}>
        <Icone nome={ok ? 'ok' : 'alerta'} />
        <span>{ok ?? erro}</span>
        <button aria-label="Fechar" onclick={() => (fechada = chave)}><Icone nome="fechar" tamanho={16} /></button>
      </div>
    </div>
  {/key}
{/if}
