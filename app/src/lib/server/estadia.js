// ServicoEstadia – orquestra os casos de uso UC05 (entrada), UC06 (saída),
// UC07 (painel) e UC09 (cancelamento). Mesmos nomes do diagrama de classes.

import { repositorios, traduzirErroBanco } from './db.js';
import { CalculadoraTarifa } from './tarifa.js';
import { normalizarPlaca, validarPlaca } from './validacao.js';
import { FORMA_PAGAMENTO, paraData, paraSql } from '../formato.js';

/** Violação de regra de negócio: a mensagem pode ser exibida ao usuário. */
export class ErroNegocio extends Error {
  constructor(mensagem, codigo = 'REGRA') {
    super(mensagem);
    this.name = 'ErroNegocio';
    this.codigo = codigo;
  }
}

/** RN03: tipos de vaga que um veículo pode ocupar. */
export function tiposDeVagaCompativeis(veiculo) {
  if (veiculo.tipo === 'moto') return ['moto'];
  return veiculo.pcd ? ['pcd', 'carro'] : ['carro'];
}

export function compativelCom(veiculo, vaga) {
  return tiposDeVagaCompativeis(veiculo).includes(vaga.tipo);
}

export class ServicoEstadia {
  /**
   * @param {D1Database} db
   * @param {() => Date} relogio ator secundário "Relógio do sistema" (injetável nos testes)
   */
  constructor(db, relogio = () => new Date()) {
    const r = repositorios(db);
    this.estadias = r.estadias;
    this.veiculos = r.veiculos;
    this.vagas = r.vagas;
    this.tarifas = r.tarifas;
    this.calculadora = new CalculadoraTarifa();
    this.relogio = relogio;
  }

  /** Usado pela tela de entrada: veículo da placa e vagas que ele pode ocupar. */
  async prepararEntrada(placaDigitada) {
    const placa = normalizarPlaca(placaDigitada);
    if (!validarPlaca(placa)) throw new ErroNegocio('Placa inválida: use AAA0A00 ou AAA0000 (RN06).', 'PLACA');
    const veiculo = await this.veiculos.buscarPorPlaca(placa);
    if (!veiculo) return { placa, veiculo: null, vagas: [], jaEstacionado: false };
    const jaEstacionado = await this.veiculos.possuiEstadiaAberta(veiculo.id);
    const vagas = jaEstacionado ? [] : await this.vagas.listarLivres(tiposDeVagaCompativeis(veiculo));
    return { placa, veiculo, vagas, jaEstacionado };
  }

  /** UC05 – Registrar Entrada. Valida RN01, RN02 e RN03 antes de gravar. */
  async registrarEntrada(placaDigitada, vagaId) {
    const placa = normalizarPlaca(placaDigitada);
    if (!validarPlaca(placa)) throw new ErroNegocio('Placa inválida: use AAA0A00 ou AAA0000 (RN06).', 'PLACA');

    const veiculo = await this.veiculos.buscarPorPlaca(placa);
    if (!veiculo) throw new ErroNegocio(`Veículo ${placa} não cadastrado.`, 'VEICULO_NAO_CADASTRADO');

    if (await this.veiculos.possuiEstadiaAberta(veiculo.id)) {
      throw new ErroNegocio(`O veículo ${placa} já possui uma estadia aberta (RN01).`, 'RN01');
    }

    const vaga = await this.vagas.buscar(vagaId);
    if (!vaga) throw new ErroNegocio('Vaga não encontrada.', 'VAGA');
    if (vaga.status !== 'livre') throw new ErroNegocio(`A vaga ${vaga.setor}-${vaga.numero} não está livre (RN02).`, 'RN02');
    if (!compativelCom(veiculo, vaga)) {
      throw new ErroNegocio(`A vaga ${vaga.setor}-${vaga.numero} não é compatível com este veículo (RN03).`, 'RN03');
    }

    const tarifa = await this.tarifas.buscarAtiva(veiculo.tipo);
    if (!tarifa) throw new ErroNegocio(`Não há tarifa ativa para ${veiculo.tipo}. Cadastre uma em Tarifas.`, 'TARIFA');

    let id;
    try {
      id = await this.estadias.abrir(veiculo.id, vaga.id, tarifa.id, paraSql(this.relogio()));
    } catch (e) {
      // concorrência: os índices únicos parciais do banco são a última barreira
      throw new ErroNegocio(traduzirErroBanco(e), 'CONCORRENCIA');
    }
    if (id === null) throw new ErroNegocio(`A vaga ${vaga.setor}-${vaga.numero} acabou de ser ocupada (RN02).`, 'RN02');
    return this.estadias.detalhar(id);
  }

  /** Estadia aberta + valor calculado neste instante (tela de confirmação da saída). */
  async previaSaida(id) {
    const estadia = await this.estadias.detalhar(id);
    if (!estadia || estadia.status !== 'aberta') {
      throw new ErroNegocio('Somente estadias abertas podem receber saída (RN08).', 'RN08');
    }
    const tarifa = await this.tarifas.buscar(estadia.tarifa_id);
    const saida = this.relogio();
    const entrada = paraData(estadia.entrada);
    return {
      estadia,
      tarifa,
      saida,
      minutos: this.calculadora.minutosDePermanencia(entrada, saida),
      valor: this.calculadora.calcular(entrada, saida, tarifa)
    };
  }

  /** UC06 – Registrar Saída e Cobrar. */
  async registrarSaida(id, formaPagamento) {
    const { estadia, saida, valor } = await this.previaSaida(id);

    let fp = formaPagamento || null;
    if (valor > 0 && !(fp in FORMA_PAGAMENTO)) {
      throw new ErroNegocio('Informe a forma de pagamento.', 'PAGAMENTO');
    }
    if (valor === 0) fp = null; // isenção por tolerância (RN04): não há pagamento

    const ok = await this.estadias.fecharEstadiaELiberarVaga(id, paraSql(saida), valor, fp, estadia.vaga_id);
    if (!ok) throw new ErroNegocio('A estadia já foi encerrada por outra operação (RN08).', 'RN08');
    return this.estadias.detalhar(id);
  }

  /** UC09 – Cancelar Estadia: sem cobrança, com motivo obrigatório. */
  async cancelar(id, motivo) {
    const texto = String(motivo ?? '').trim();
    if (texto.length < 5) throw new ErroNegocio('Informe o motivo do cancelamento (mínimo de 5 caracteres).', 'MOTIVO');
    const estadia = await this.estadias.buscar(id);
    if (!estadia || estadia.status !== 'aberta') {
      throw new ErroNegocio('Somente estadias abertas podem ser canceladas (RN08).', 'RN08');
    }
    const ok = await this.estadias.cancelarELiberarVaga(id, texto, estadia.vaga_id);
    if (!ok) throw new ErroNegocio('A estadia já foi encerrada por outra operação (RN08).', 'RN08');
  }

  /** UC07 – Consultar Ocupação: totais por setor e tipo. */
  async painelOcupacao() {
    return this.vagas.resumoOcupacao();
  }

  /** Estadias abertas com o tempo decorrido até agora. */
  async estadiasAbertas() {
    const agora = this.relogio();
    const abertas = await this.estadias.listarAbertas();
    return abertas.map((e) => ({
      ...e,
      minutos: this.calculadora.minutosDePermanencia(paraData(e.entrada), agora)
    }));
  }
}
