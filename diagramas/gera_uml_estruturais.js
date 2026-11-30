// A3 – GUSTEC: Diagrama de Casos de Uso e Diagrama de Classes
// Executar: node diagramas/gera_uml_estruturais.js   (a partir de A3_Estacionamento/)
const path = require('path');
const casoUso = require('../../templates/lib_caso_uso');
const classes = require('../../templates/lib_classes');
const out = f => path.join(__dirname, f);

// ---------------------------------------------------------------------------
// 1) CASOS DE USO – include: base → incluído; extend: extensão → base
// ---------------------------------------------------------------------------
const uc = {
  titulo: 'GUSTEC – Diagrama de Casos de Uso',
  largura: 1320, altura: 1320, deslocY: 20,
  sistema: { x: 250, y: 30, w: 740, h: 1230, nome: 'GUSTEC – Sistema de Gestão de Estacionamento' },
  atores: {
    operador:   { x: 60, y: 185,  nome: 'Operador' },
    supervisor: { x: 60, y: 580,  nome: 'Supervisor' },
    gerente:    { x: 60, y: 990,  nome: 'Gerente' },
  },
  ucs: {
    // Operador (manobrista)
    entrada:  { x: 290, y: 80,   t: 'Registrar Entrada' },
    saida:    { x: 290, y: 185,  t: 'Registrar Saída e Cobrar' },
    abrirOc:  { x: 290, y: 290,  t: 'Abrir Ocorrência' },
    // Supervisor
    tratarOc: { x: 290, y: 420,  t: 'Tratar Ocorrência' },
    ocupacao: { x: 290, y: 525,  t: 'Consultar Ocupação' },
    cliente:  { x: 290, y: 630,  t: 'Manter Cliente' },
    veiculo:  { x: 290, y: 735,  t: 'Manter Veículo' },
    // Gerente
    historico:{ x: 290, y: 865,  t: 'Consultar Histórico' },
    cancelar: { x: 290, y: 970,  t: 'Cancelar Estadia' },
    vaga:     { x: 290, y: 1075, t: 'Manter Vaga' },
    tarifa:   { x: 290, y: 1180, t: 'Manter Tarifa' },
    cadhora:  { x: 730, y: 70,   t: 'Registrar Veículo Avulso' },
    selvaga:  { x: 730, y: 180,  t: 'Selecionar Vaga Compatível' },
    desconto: { x: 730, y: 290,  t: 'Conceder Desconto' },
    calcular: { x: 730, y: 400,  t: 'Calcular Valor' },
    isencao:  { x: 730, y: 560,  t: 'Aplicar Isenção por Tolerância' },
    vplaca:   { x: 730, y: 735,  t: 'Validar Placa' },
  },
  ligacoes: [
    { de: 'operador',   para: 'entrada',  tipo: 'assoc' },
    { de: 'operador',   para: 'saida',    tipo: 'assoc' },
    { de: 'operador',   para: 'abrirOc',  tipo: 'assoc' },
    { de: 'supervisor', para: 'tratarOc', tipo: 'assoc' },
    { de: 'supervisor', para: 'ocupacao', tipo: 'assoc' },
    { de: 'supervisor', para: 'cliente',  tipo: 'assoc' },
    { de: 'supervisor', para: 'veiculo',  tipo: 'assoc' },
    { de: 'gerente',  para: 'historico',tipo: 'assoc' },
    { de: 'gerente',  para: 'cancelar', tipo: 'assoc' },
    { de: 'gerente',  para: 'vaga',     tipo: 'assoc' },
    { de: 'gerente',  para: 'tarifa',   tipo: 'assoc' },
    { de: 'supervisor', para: 'operador',   tipo: 'geral' },
    { de: 'gerente',    para: 'supervisor', tipo: 'geral' },
    { de: 'veiculo',  para: 'vplaca',   tipo: 'include' },
    { de: 'cadhora',  para: 'entrada',  tipo: 'extend' },
    { de: 'entrada',  para: 'selvaga',  tipo: 'include' },
    { de: 'desconto', para: 'saida',    tipo: 'extend' },
    { de: 'saida',    para: 'calcular', tipo: 'include' },
    { de: 'isencao',  para: 'calcular', tipo: 'extend' },
  ],
};
casoUso.gerar(uc, out('GUSTEC_Casos_de_Uso'));

// ---------------------------------------------------------------------------
// 2) CLASSES – domínio, serviços, repositório e enumerações
// ---------------------------------------------------------------------------
const cd = {
  titulo: 'GUSTEC – Diagrama de Classes',
  legenda: 'Visibilidade: - privado, + público. Linha cheia = associação; tracejada com triângulo = realização; tracejada com seta = dependência.',
  largura: 1720, altura: 1720, deslocY: 230, legendaY: 1230,
  classes: {
    Cliente: { x: 40, y: 70, w: 250, nome: 'Cliente',
      atributos: ['- id: int', '- nome: string', '- cpf: string', '- telefone: string', '- criadoEm: Date'],
      metodos: ['+ validarCpf(): boolean', '+ podeSerExcluido(): boolean', '+ getVeiculos(): Veiculo[]'] },
    Veiculo: { x: 390, y: 60, w: 280, nome: 'Veiculo',
      atributos: ['- id: int', '- clienteId: int [0..1]', '- placa: string', '- modelo: string', '- cor: string', '- tipo: TipoVeiculo', '- pcd: boolean', '- criadoEm: Date'],
      metodos: ['+ validarPlaca(): boolean', '+ ehMensalista(): boolean', '+ possuiEstadiaAberta(): boolean', '+ compativelCom(vaga: Vaga): boolean'] },
    Estadia: { x: 780, y: 60, w: 320, nome: 'Estadia',
      atributos: ['- id: int', '- veiculoId: int', '- vagaId: int', '- tarifaId: int', '- entrada: Date', '- prisma: int', '- saida: Date', '- valorCobrado: number', '- descontoPercentual: int', '- formaPagamento: FormaPagamento', '- status: StatusEstadia', '- motivoCancelamento: string'],
      metodos: ['+ duracaoMinutos(agora: Date): int', '+ fechar(saida: Date, valor: number,', '      fp: FormaPagamento): void', '+ cancelar(motivo: string): void', '+ estaAberta(): boolean'] },
    Tarifa: { x: 390, y: 420, w: 280, nome: 'Tarifa',
      atributos: ['- id: int', '- tipoVeiculo: TipoVeiculo', '- valorPrimeiraHora: number', '- valorHoraAdicional: number', '- valorDiaria: number', '- toleranciaMin: int', '- vigenteDesde: Date', '- ativa: boolean'],
      metodos: ['+ estaVigente(): boolean'] },
    Vaga: { x: 780, y: 470, w: 260, nome: 'Vaga',
      atributos: ['- id: int', '- setor: string', '- numero: int', '- tipo: TipoVaga', '- status: StatusVaga'],
      metodos: ['+ estaLivre(): boolean', '+ ocupar(): void', '+ liberar(): void'] },
    IRepositorio: { x: 40, y: 760, w: 250, nome: 'IRepositorio<T>', estereotipo: 'interface', cor: '#FFF4D6',
      atributos: [],
      metodos: ['+ listar(filtro?: object): T[]', '+ buscar(id: int): T', '+ salvar(obj: T): T', '+ excluir(id: int): void'] },
    RepositorioD1: { x: 40, y: 1000, w: 250, nome: 'RepositorioD1<T>',
      atributos: ['- db: D1Database', '- tabela: string'],
      metodos: ['+ listar(filtro?: object): T[]', '+ buscar(id: int): T', '+ salvar(obj: T): T', '+ excluir(id: int): void'] },
    ServicoEstadia: { x: 390, y: 800, w: 320, nome: 'ServicoEstadia', cor: '#DFF0E0',
      atributos: ['- estadias: IRepositorio<Estadia>', '- veiculos: IRepositorio<Veiculo>', '- vagas: IRepositorio<Vaga>', '- tarifas: IRepositorio<Tarifa>', '- calculadora: CalculadoraTarifa'],
      metodos: ['+ registrarEntrada(placa: string, vagaId: int,', '      avulso?: DadosAvulso, opc?: Opcionais): Estadia', '+ registrarEntradaRapida(placa: string,', '      avulso?: DadosAvulso, opc?: Opcionais): Estadia', '+ localizarAberta(placaOuPrisma: string): Estadia', '+ registrarSaida(id: int, fp: FormaPagamento,', '      desconto?: int, perfil?: Perfil): Estadia', '+ cancelar(id: int, motivo: string): void', '+ painelOcupacao(): ResumoOcupacao[]'] },
    CalculadoraTarifa: { x: 780, y: 810, w: 320, nome: 'CalculadoraTarifa', cor: '#DFF0E0',
      atributos: [],
      metodos: ['+ calcular(entrada: Date, saida: Date, tarifa: Tarifa): number', '- horasCobraveis(minutos: int, toleranciaMin: int): int', '- aplicarTetoDiaria(valor: number, tarifa: Tarifa): number'] },
    Ocorrencia: { x: 1210, y: 60, w: 270, nome: 'Ocorrencia',
      atributos: ['- id: int', '- estadiaId: int [0..1]', '- placa: string [0..1]', '- tipo: TipoOcorrencia', '- descricao: string', '- status: StatusOcorrencia', '- abertaEm: Date', '- resolvidaEm: Date', '- resolucao: string'],
      metodos: ['+ estaAberta(): boolean', '+ resolver(resolucao: string): void'] },
    ServicoOcorrencia: { x: 1190, y: 520, w: 300, nome: 'ServicoOcorrencia', cor: '#DFF0E0',
      atributos: ['- ocorrencias: IRepositorio<Ocorrencia>', '- estadias: IRepositorio<Estadia>'],
      metodos: ['+ abrir(tipo: TipoOcorrencia, placa?: string,', '      descricao?: string): Ocorrencia', '+ resolver(id: int, resolucao: string): void'] },
    TipoVeiculo:    { x: 1520, y: 60,  w: 180, nome: 'TipoVeiculo', estereotipo: 'enumeration', cor: '#EEE', atributos: ['CARRO', 'MOTO'], metodos: [] },
    TipoVaga:       { x: 1520, y: 190, w: 180, nome: 'TipoVaga', estereotipo: 'enumeration', cor: '#EEE', atributos: ['CARRO', 'MOTO', 'PCD'], metodos: [] },
    StatusVaga:     { x: 1520, y: 335, w: 180, nome: 'StatusVaga', estereotipo: 'enumeration', cor: '#EEE', atributos: ['LIVRE', 'OCUPADA', 'MANUTENCAO'], metodos: [] },
    StatusEstadia:  { x: 1520, y: 480, w: 180, nome: 'StatusEstadia', estereotipo: 'enumeration', cor: '#EEE', atributos: ['ABERTA', 'FECHADA', 'CANCELADA'], metodos: [] },
    TipoOcorrencia:   { x: 1520, y: 790, w: 180, nome: 'TipoOcorrencia', estereotipo: 'enumeration', cor: '#EEE', atributos: ['AVARIA', 'OBJETO', 'VAGA', 'OUTRO'], metodos: [] },
    StatusOcorrencia: { x: 1520, y: 950, w: 180, nome: 'StatusOcorrencia', estereotipo: 'enumeration', cor: '#EEE', atributos: ['ABERTA', 'RESOLVIDA'], metodos: [] },
    Perfil:           { x: 1520, y: 1080, w: 180, nome: 'Perfil', estereotipo: 'enumeration', cor: '#EEE', atributos: ['OPERADOR', 'SUPERVISOR', 'GERENTE'], metodos: [] },
    FormaPagamento: { x: 1520, y: 625, w: 180, nome: 'FormaPagamento', estereotipo: 'enumeration', cor: '#EEE', atributos: ['DINHEIRO', 'PIX', 'CARTAO_DEBITO', 'CARTAO_CREDITO'], metodos: [] },
  },
  ligacoes: [
    { de: 'Cliente', para: 'Veiculo', tipo: 'assoc', multDe: '0..1', multPara: '0..*', rotulo: 'possui' },
    { de: 'Veiculo', para: 'Estadia', tipo: 'assoc', multDe: '1', multPara: '0..*', rotulo: 'realiza' },
    { de: 'Vaga',    para: 'Estadia', tipo: 'assoc', multDe: '1', multPara: '0..*', rotulo: 'recebe' },
    { de: 'Tarifa',  para: 'Estadia', tipo: 'assoc', multDe: '1', multPara: '0..*', rotulo: 'aplica-se a' },
    { de: 'Estadia', para: 'Ocorrencia', tipo: 'assoc', multDe: '0..1', multPara: '0..*' },
    { de: 'ServicoOcorrencia', para: 'Ocorrencia', tipo: 'dep', rotulo: '«use»' },
    { de: 'RepositorioD1', para: 'IRepositorio', tipo: 'realiz' },
    { de: 'ServicoEstadia', para: 'IRepositorio', tipo: 'dep', rotulo: '«use»' },
    { de: 'ServicoEstadia', para: 'CalculadoraTarifa', tipo: 'assoc', multDe: '1', multPara: '1' },
    { de: 'CalculadoraTarifa', para: 'Tarifa', tipo: 'dep', rotulo: '«use»' },
  ],
};
classes.gerar(cd, out('GUSTEC_Classes'));
console.log('ok');
