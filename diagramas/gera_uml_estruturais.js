// A3 – SGE: Diagrama de Casos de Uso e Diagrama de Classes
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
  largura: 1250, altura: 1250, deslocY: 20,
  sistema: { x: 250, y: 30, w: 740, h: 1170, nome: 'GUSTEC – Sistema de Gestão de Estacionamento' },
  atores: {
    operador: { x: 60, y: 330, nome: 'Operador' },
    gerente:  { x: 60, y: 870, nome: 'Gerente' },
  },
  ucs: {
    cliente:  { x: 290, y: 80,   t: 'Manter Cliente' },
    veiculo:  { x: 290, y: 190,  t: 'Manter Veículo' },
    entrada:  { x: 290, y: 330,  t: 'Registrar Entrada' },
    saida:    { x: 290, y: 480,  t: 'Registrar Saída e Cobrar' },
    ocupacao: { x: 290, y: 620,  t: 'Consultar Ocupação' },
    historico:{ x: 290, y: 760,  t: 'Consultar Histórico' },
    cancelar: { x: 290, y: 880,  t: 'Cancelar Estadia' },
    vaga:     { x: 290, y: 1000, t: 'Manter Vaga' },
    tarifa:   { x: 290, y: 1110, t: 'Manter Tarifa' },
    vplaca:   { x: 730, y: 135,  t: 'Validar Placa' },
    cadhora:  { x: 730, y: 260,  t: 'Registrar Veículo Avulso' },
    selvaga:  { x: 730, y: 385,  t: 'Selecionar Vaga Compatível' },
    calcular: { x: 730, y: 500,  t: 'Calcular Valor' },
    isencao:  { x: 730, y: 620,  t: 'Aplicar Isenção por Tolerância' },
  },
  ligacoes: [
    { de: 'operador', para: 'cliente',  tipo: 'assoc' },
    { de: 'operador', para: 'veiculo',  tipo: 'assoc' },
    { de: 'operador', para: 'entrada',  tipo: 'assoc' },
    { de: 'operador', para: 'saida',    tipo: 'assoc' },
    { de: 'operador', para: 'ocupacao', tipo: 'assoc' },
    { de: 'gerente',  para: 'historico',tipo: 'assoc' },
    { de: 'gerente',  para: 'cancelar', tipo: 'assoc' },
    { de: 'gerente',  para: 'vaga',     tipo: 'assoc' },
    { de: 'gerente',  para: 'tarifa',   tipo: 'assoc' },
    { de: 'gerente',  para: 'operador', tipo: 'geral' },
    { de: 'veiculo',  para: 'vplaca',   tipo: 'include' },
    { de: 'cadhora',  para: 'vplaca',   tipo: 'include' },
    { de: 'cadhora',  para: 'entrada',  tipo: 'extend' },
    { de: 'entrada',  para: 'selvaga',  tipo: 'include' },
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
  largura: 1360, altura: 1360, deslocY: 60, legendaY: 1230,
  classes: {
    Cliente: { x: 40, y: 70, w: 250, nome: 'Cliente',
      atributos: ['- id: int', '- nome: string', '- cpf: string', '- telefone: string', '- criadoEm: Date'],
      metodos: ['+ validarCpf(): boolean', '+ podeSerExcluido(): boolean', '+ getVeiculos(): Veiculo[]'] },
    Veiculo: { x: 390, y: 60, w: 280, nome: 'Veiculo',
      atributos: ['- id: int', '- clienteId: int [0..1]', '- placa: string', '- modelo: string', '- cor: string', '- tipo: TipoVeiculo', '- pcd: boolean', '- criadoEm: Date'],
      metodos: ['+ validarPlaca(): boolean', '+ ehMensalista(): boolean', '+ possuiEstadiaAberta(): boolean', '+ compativelCom(vaga: Vaga): boolean'] },
    Estadia: { x: 780, y: 60, w: 320, nome: 'Estadia',
      atributos: ['- id: int', '- veiculoId: int', '- vagaId: int', '- tarifaId: int', '- entrada: Date', '- saida: Date', '- valorCobrado: number', '- formaPagamento: FormaPagamento', '- status: StatusEstadia', '- motivoCancelamento: string'],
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
      metodos: ['+ registrarEntrada(placa: string, vagaId: int,', '      avulso?: DadosAvulso): Estadia', '+ registrarSaida(id: int, fp: FormaPagamento): Estadia', '+ cancelar(id: int, motivo: string): void', '+ painelOcupacao(): ResumoOcupacao[]'] },
    CalculadoraTarifa: { x: 780, y: 810, w: 320, nome: 'CalculadoraTarifa', cor: '#DFF0E0',
      atributos: [],
      metodos: ['+ calcular(entrada: Date, saida: Date, tarifa: Tarifa): number', '- horasCobraveis(minutos: int, toleranciaMin: int): int', '- aplicarTetoDiaria(valor: number, tarifa: Tarifa): number'] },
    TipoVeiculo:    { x: 1150, y: 60,  w: 180, nome: 'TipoVeiculo', estereotipo: 'enumeration', cor: '#EEE', atributos: ['CARRO', 'MOTO'], metodos: [] },
    TipoVaga:       { x: 1150, y: 190, w: 180, nome: 'TipoVaga', estereotipo: 'enumeration', cor: '#EEE', atributos: ['CARRO', 'MOTO', 'PCD'], metodos: [] },
    StatusVaga:     { x: 1150, y: 335, w: 180, nome: 'StatusVaga', estereotipo: 'enumeration', cor: '#EEE', atributos: ['LIVRE', 'OCUPADA', 'MANUTENCAO'], metodos: [] },
    StatusEstadia:  { x: 1150, y: 480, w: 180, nome: 'StatusEstadia', estereotipo: 'enumeration', cor: '#EEE', atributos: ['ABERTA', 'FECHADA', 'CANCELADA'], metodos: [] },
    FormaPagamento: { x: 1150, y: 625, w: 180, nome: 'FormaPagamento', estereotipo: 'enumeration', cor: '#EEE', atributos: ['DINHEIRO', 'PIX', 'CARTAO_DEBITO', 'CARTAO_CREDITO'], metodos: [] },
  },
  ligacoes: [
    { de: 'Cliente', para: 'Veiculo', tipo: 'assoc', multDe: '0..1', multPara: '0..*', rotulo: 'possui' },
    { de: 'Veiculo', para: 'Estadia', tipo: 'assoc', multDe: '1', multPara: '0..*', rotulo: 'realiza' },
    { de: 'Vaga',    para: 'Estadia', tipo: 'assoc', multDe: '1', multPara: '0..*', rotulo: 'recebe' },
    { de: 'Tarifa',  para: 'Estadia', tipo: 'assoc', multDe: '1', multPara: '0..*', rotulo: 'aplica-se a' },
    { de: 'RepositorioD1', para: 'IRepositorio', tipo: 'realiz' },
    { de: 'ServicoEstadia', para: 'IRepositorio', tipo: 'dep', rotulo: '«use»' },
    { de: 'ServicoEstadia', para: 'CalculadoraTarifa', tipo: 'assoc', multDe: '1', multPara: '1' },
    { de: 'CalculadoraTarifa', para: 'Tarifa', tipo: 'dep', rotulo: '«use»' },
  ],
};
classes.gerar(cd, out('GUSTEC_Classes'));
console.log('ok');
