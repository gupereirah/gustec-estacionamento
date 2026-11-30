// A3 – GUSTEC: Diagramas de Sequência (2), Atividades (1) e Implantação (complementar)
// Executar: node diagramas/gera_uml_comportamentais.js   (a partir de A3_Estacionamento/)
const path = require('path');
const { sequencia, atividade, implantacao } = require('../../templates/lib_uml_comport');
const out = f => path.join(__dirname, f);

const participantes = [
  { k: 'op',   nome: 'Operador', tipo: 'ator' },
  { k: 'tela', nome: ':PaginaSvelteKit', estereotipo: 'boundary' },
  { k: 'srv',  nome: ':ServicoEstadia', estereotipo: 'control' },
  { k: 'calc', nome: ':CalculadoraTarifa', estereotipo: 'control' },
  { k: 'repo', nome: ':RepositorioD1', estereotipo: 'entity' },
  { k: 'db',   nome: 'Cloudflare D1', tipo: 'db', estereotipo: 'database' },
];

// ---------------------------------------------------------------------------
// SEQ 1 – Registrar Saída e Cobrar (UC06, caso de uso mais crítico)
// ---------------------------------------------------------------------------
sequencia({
  titulo: 'GUSTEC – Diagrama de Sequência: Registrar Saída e Cobrar (UC06)',
  legenda: 'Fluxo principal (cliente avulso) com alternativa de erro. Cálculo aplica RN04 e RN05; veículo de mensalista sai com valor 0 (RN09). O desconto (RN10), quando há, é aplicado pelo ServicoEstadia sobre o valor do passo 16.',
  largura: 1300, altura: 1300, deslocY: 100, legendaY: 1130, x0: 110, espaco: 210,
  participantes,
  passos: [
    { de: 'op',   para: 'tela', t: '1. informar placa e forma de pagamento', tipo: 'sync' },
    { de: 'tela', para: 'srv',  t: '2. registrarSaida(placa, fp)', tipo: 'sync' },
    { de: 'srv',  para: 'repo', t: '3. buscarEstadiaAberta(placa)', tipo: 'sync' },
    { de: 'repo', para: 'db',   t: '4. SELECT estadia ⋈ veiculo WHERE placa=? AND status=\'aberta\'', tipo: 'sync' },
    { de: 'db',   para: 'repo', t: '5. linha | vazio', tipo: 'ret' },
    { de: 'repo', para: 'srv',  t: '6. estadia | null', tipo: 'ret' },
    { frag: 'alt', cond: '[estadia == null]  (RN08)', de: 'op', para: 'db', ate: 24 },
    { de: 'srv',  para: 'tela', t: '7. erro "Veículo sem estadia aberta"', tipo: 'ret' },
    { de: 'tela', para: 'op',   t: '8. exibir mensagem de erro', tipo: 'ret' },
    { else: '[else]' },
    { de: 'srv',  para: 'repo', t: '9. buscar(tarifaId)', tipo: 'sync' },
    { de: 'repo', para: 'db',   t: '10. SELECT * FROM tarifa WHERE id=?', tipo: 'sync' },
    { de: 'db',   para: 'repo', t: '11. linha', tipo: 'ret' },
    { de: 'repo', para: 'srv',  t: '12. tarifa', tipo: 'ret' },
    { de: 'srv',  para: 'calc', t: '13. calcular(entrada, agora, tarifa)', tipo: 'sync' },
    { de: 'calc', para: 'calc', t: '14. horasCobraveis(minutos, toleranciaMin)  [RN04]', tipo: 'self' },
    { de: 'calc', para: 'calc', t: '15. aplicarTetoDiaria(valor, tarifa)  [RN05]', tipo: 'self' },
    { de: 'calc', para: 'srv',  t: '16. valor', tipo: 'ret' },
    { de: 'srv',  para: 'repo', t: '17. fecharEstadiaELiberarVaga(id, saida, valor, fp, vagaId)', tipo: 'sync' },
    { de: 'repo', para: 'db',   t: '18. batch [UPDATE estadia; UPDATE vaga SET status=\'livre\']', tipo: 'sync' },
    { de: 'db',   para: 'repo', t: '19. ok (transação atômica)', tipo: 'ret' },
    { de: 'repo', para: 'srv',  t: '20. estadia fechada', tipo: 'ret' },
    { de: 'srv',  para: 'tela', t: '21. recibo {placa, entrada, saida, valor, fp}', tipo: 'ret' },
    { de: 'tela', para: 'op',   t: '22. exibir recibo', tipo: 'ret' },
    { fim: true },
  ],
}, out('GUSTEC_Sequencia_Registrar_Saida'));

// ---------------------------------------------------------------------------
// SEQ 2 – Registrar Entrada (UC05)
// ---------------------------------------------------------------------------
sequencia({
  titulo: 'GUSTEC – Diagrama de Sequência: Registrar Entrada (UC05)',
  legenda: 'Valida RN01, RN02 e RN03 antes de gravar. Placa sem cadastro entra como avulso: o veículo é gravado só com placa e tipo, sem cliente.',
  largura: 1300, altura: 1400, deslocY: 30, legendaY: 1350, x0: 110, espaco: 210,
  participantes: participantes.filter(p => p.k !== 'calc'),
  passos: [
    { de: 'op',   para: 'tela', t: '1. informar placa e vaga', tipo: 'sync' },
    { de: 'tela', para: 'srv',  t: '2. registrarEntrada(placa, vagaId, avulso?, opcionais?)', tipo: 'sync' },
    { de: 'srv',  para: 'repo', t: '3. buscarVeiculoPorPlaca(placa)', tipo: 'sync' },
    { de: 'repo', para: 'db',   t: '4. SELECT * FROM veiculo WHERE placa=?', tipo: 'sync' },
    { de: 'db',   para: 'repo', t: '5. linha | vazio', tipo: 'ret' },
    { de: 'repo', para: 'srv',  t: '6. veiculo | null', tipo: 'ret' },
    { frag: 'alt', cond: '[veiculo == null e tipo não informado]  («extend» Registrar Veículo Avulso)', de: 'op', para: 'db', ate: 9 },
    { de: 'srv',  para: 'tela', t: '7. solicitarTipoDoVeiculo(placa)', tipo: 'ret' },
    { de: 'tela', para: 'op',   t: '8. pedir tipo (carro | moto) do avulso', tipo: 'ret' },
    { fim: true },
    { de: 'srv',  para: 'repo', t: '9. possuiEstadiaAberta(veiculoId)', tipo: 'sync' },
    { de: 'repo', para: 'db',   t: '10. SELECT 1 FROM estadia WHERE veiculo_id=? AND status=aberta', tipo: 'sync' },
    { de: 'db',   para: 'repo', t: '11. existe?', tipo: 'ret' },
    { de: 'repo', para: 'srv',  t: '12. boolean', tipo: 'ret' },
    { de: 'srv',  para: 'repo', t: '13. buscarVaga(vagaId)', tipo: 'sync' },
    { de: 'repo', para: 'db',   t: '14. SELECT * FROM vaga WHERE id=?', tipo: 'sync' },
    { de: 'db',   para: 'repo', t: '15. linha', tipo: 'ret' },
    { de: 'repo', para: 'srv',  t: '16. vaga', tipo: 'ret' },
    { de: 'srv',  para: 'srv',  t: '17. validar RN01, RN02 e RN03', tipo: 'self' },
    { frag: 'alt', cond: '[violação de regra]', de: 'op', para: 'db', ate: 31 },
    { de: 'srv',  para: 'tela', t: '18. erro (RN01 | RN02 | RN03)', tipo: 'ret' },
    { de: 'tela', para: 'op',   t: '19. exibir erro', tipo: 'ret' },
    { else: '[regras atendidas]' },
    { de: 'srv',  para: 'repo', t: '20. buscarTarifaAtiva(veiculo.tipo)', tipo: 'sync' },
    { de: 'repo', para: 'srv',  t: '21. tarifa', tipo: 'ret' },
    { de: 'srv',  para: 'repo', t: '22. abrirEstadia(veiculoId, vagaId, tarifaId)', tipo: 'sync' },
    { de: 'repo', para: 'db',   t: '23. batch [INSERT estadia; UPDATE vaga SET status=\'ocupada\']', tipo: 'sync' },
    { de: 'db',   para: 'repo', t: '24. ok', tipo: 'ret' },
    { de: 'repo', para: 'srv',  t: '25. estadia', tipo: 'ret' },
    { de: 'srv',  para: 'tela', t: '26. estadia aberta', tipo: 'ret' },
    { de: 'tela', para: 'op',   t: '27. exibir ticket de entrada', tipo: 'ret' },
    { fim: true },
  ],
}, out('GUSTEC_Sequencia_Registrar_Entrada'));

// ---------------------------------------------------------------------------
// ATIVIDADES – Registrar Saída e Cobrar (regra de negócio central)
// ---------------------------------------------------------------------------
atividade({
  titulo: 'GUSTEC – Diagrama de Atividades: Registrar Saída e Cobrar',
  legenda: 'Desvios condicionais para RN08, RN09 (mensalista) e RN04 (tolerância); barra de divisão/junção para fechar a estadia e liberar a vaga em paralelo.',
  largura: 1250, altura: 1250, deslocY: 0, legendaY: 1235,
  nos: {
    ini:     { tipo: 'inicio',  x: 448, y: 60 },
    placa:   { tipo: 'acao',    x: 360, y: 110, t: 'Informar placa e\nforma de pagamento' },
    buscar:  { tipo: 'acao',    x: 360, y: 190, t: 'Buscar estadia aberta\ndo veículo' },
    d1:      { tipo: 'decisao', x: 438, y: 270, t: 'estadia encontrada?', tx: 130, ty: 20 },
    erro:    { tipo: 'acao',    x: 60,  y: 268, t: 'Exibir erro: veículo sem\nestadia aberta (RN08)' },
    fimErro: { tipo: 'fim',     x: 146, y: 360 },
    minutos: { tipo: 'acao',    x: 360, y: 350, t: 'Calcular minutos de\npermanência (agora − entrada)' },
    d2:      { tipo: 'decisao', x: 438, y: 430, t: 'mensalista ou minutos ≤ tolerância?', tx: 135, ty: 20 },
    isento:  { tipo: 'acao',    x: 60,  y: 500, t: 'Valor = 0,00\n(RN09 ou RN04)' },
    hora1:   { tipo: 'acao',    x: 360, y: 510, t: 'Cobrar primeira hora integral' },
    horasAd: { tipo: 'acao',    x: 360, y: 590, t: 'Cobrar cada hora adicional\niniciada' },
    teto:    { tipo: 'acao',    x: 360, y: 670, t: 'Aplicar teto da diária (RN05)\ne o desconto, se houver (RN10)' },
    merge:   { tipo: 'merge',   x: 438, y: 750 },
    fork:    { tipo: 'fork',    x: 260, y: 830, w: 420 },
    fechar:  { tipo: 'acao',    x: 150, y: 870, t: 'Fechar estadia: gravar saída,\nvalor, desconto e pagamento' },
    liberar: { tipo: 'acao',    x: 570, y: 870, t: 'Liberar vaga\n(status = livre)' },
    join:    { tipo: 'join',    x: 260, y: 960, w: 420 },
    recibo:  { tipo: 'acao',    x: 360, y: 1000, t: 'Emitir recibo' },
    fim:     { tipo: 'fim',     x: 446, y: 1090 },
  },
  fluxos: [
    { de: 'ini', para: 'placa' },
    { de: 'placa', para: 'buscar' },
    { de: 'buscar', para: 'd1' },
    { de: 'd1', para: 'erro', t: '[não]', dy: -8 },
    { de: 'erro', para: 'fimErro' },
    { de: 'd1', para: 'minutos', t: '[sim]', dx: 22, dy: 4 },
    { de: 'minutos', para: 'd2' },
    { de: 'd2', para: 'isento', t: '[sim]', dy: -8 },
    { de: 'd2', para: 'hora1', t: '[não]', dx: 22, dy: 4 },
    { de: 'hora1', para: 'horasAd' },
    { de: 'horasAd', para: 'teto' },
    { de: 'teto', para: 'merge' },
    { de: 'isento', para: 'merge', via: [[160, 772]] },
    { de: 'merge', para: 'fork' },
    { de: 'fork', para: 'fechar', via: [[290, 834]] },
    { de: 'fork', para: 'liberar', via: [[650, 834]] },
    { de: 'fechar', para: 'join', via: [[290, 964]] },
    { de: 'liberar', para: 'join', via: [[650, 964]] },
    { de: 'join', para: 'recibo' },
    { de: 'recibo', para: 'fim' },
  ],
}, out('GUSTEC_Atividades_Registrar_Saida'));

// ---------------------------------------------------------------------------
// IMPLANTAÇÃO – diagrama complementar
// ---------------------------------------------------------------------------
implantacao({
  titulo: 'GUSTEC – Diagrama de Implantação',
  legenda: 'Aplicação SvelteKit publicada como Worker na borda do Cloudflare, com persistência no D1 (SQLite gerenciado).',
  largura: 1250, altura: 1250, deslocY: 220, legendaY: 800,
  nos: {
    cliente: { x: 60, y: 140, w: 300, h: 300, estereotipo: 'device', nome: 'Celular do Operador / Computador',
      filhos: [
        { estereotipo: 'executionEnvironment', nome: 'Navegador Web', linhas: ['Chrome / Firefox / Safari'] },
        { estereotipo: 'artifact', nome: 'Páginas GUSTEC', linhas: ['HTML + CSS + JS (Svelte)', 'renderizadas no servidor'] },
      ] },
    edge: { x: 470, y: 100, w: 340, h: 380, estereotipo: 'node', nome: 'Cloudflare Edge (Workers)',
      filhos: [
        { estereotipo: 'executionEnvironment', nome: 'Workers Runtime (V8)', linhas: ['isolates sem servidor'] },
        { estereotipo: 'artifact', nome: 'gustec-worker', linhas: ['SvelteKit + adapter-cloudflare', 'rotas /clientes /veiculos', '/operador /estadias /ocorrencias', 'lib/server: estadia.js, tarifa.js, db.js'] },
      ] },
    d1: { x: 920, y: 160, w: 270, h: 250, estereotipo: 'node', nome: 'Cloudflare D1',
      filhos: [
        { estereotipo: 'database', nome: 'gustec (SQLite)', linhas: ['cliente, veiculo, vaga, tarifa,', 'estadia, ocorrencia', 'schema.sql (DDL + DML)'] },
      ] },
    dev: { x: 470, y: 600, w: 340, h: 170, estereotipo: 'device', nome: 'Estação de Desenvolvimento',
      filhos: [
        { estereotipo: 'artifact', nome: 'Repositório Git (GitHub)', linhas: ['wrangler deploy / wrangler d1 execute'] },
      ] },
  },
  ligacoes: [
    { de: 'cliente', para: 'edge', t: 'HTTPS (TLS 1.3)\nrequisições e form actions', dy: -18 },
    { de: 'edge', para: 'd1', t: 'binding platform.env.DB\nAPI D1 (SQL parametrizado)', dy: -18 },
    { de: 'dev', para: 'edge', t: '«deploy» wrangler', tracejada: true, dx: 90 },
    { de: 'dev', para: 'd1', t: '«deploy» schema.sql', tracejada: true, dx: 60, dy: 10 },
  ],
}, out('GUSTEC_Implantacao'));

console.log('ok');
