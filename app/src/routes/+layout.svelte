<script>
  import '../app.css';
  import { page } from '$app/state';

  let { data, children } = $props();

  const gerente = $derived(data.perfil === 'gerente');
  const ok = $derived(page.url.searchParams.get('ok'));
  const erro = $derived(page.url.searchParams.get('erro'));
  const ativo = (prefixo) =>
    prefixo === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(prefixo);
</script>

<header class="topo">
  <div class="topo-conteudo">
    <a class="marca" href="/">SGE<small>Estacionamento</small></a>
    <nav class="menu">
      <a href="/" class:ativo={ativo('/')}>Painel</a>
      <a href="/estadias/entrada" class:ativo={ativo('/estadias/entrada')}>Entrada</a>
      <a href="/estadias/saida" class:ativo={ativo('/estadias/saida')}>Saída</a>
      <a href="/clientes" class:ativo={ativo('/clientes')}>Clientes</a>
      <a href="/veiculos" class:ativo={ativo('/veiculos')}>Veículos</a>
      {#if gerente}
        <a href="/vagas" class:ativo={ativo('/vagas')}>Vagas</a>
        <a href="/tarifas" class:ativo={ativo('/tarifas')}>Tarifas</a>
        <a href="/estadias" class:ativo={page.url.pathname === '/estadias'}>Histórico</a>
      {/if}
    </nav>
    <form class="perfil" method="POST" action="/perfil">
      <label class="linha" for="perfil">Perfil</label>
      <select id="perfil" name="perfil" onchange={(e) => e.currentTarget.form.requestSubmit()}>
        <option value="operador" selected={!gerente}>Operador</option>
        <option value="gerente" selected={gerente}>Gerente</option>
      </select>
      <noscript><button class="pequeno secundario">Trocar</button></noscript>
    </form>
  </div>
</header>

<main>
  {#if ok}<p class="mensagem ok">{ok}</p>{/if}
  {#if erro}<p class="mensagem erro">{erro}</p>{/if}
  {@render children()}
</main>
