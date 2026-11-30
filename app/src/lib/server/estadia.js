// ServicoEstadia – orquestra os casos de uso UC05 (entrada), UC06 (saída),
// UC07 (painel) e UC09 (cancelamento). Mesmos nomes do diagrama de classes.

import { repositorios, traduzirErroBanco } from './db.js';
import { CalculadoraTarifa } from './tarifa.js';
import { normalizarModelo, normalizarPlaca, normalizarPrisma, validarPlaca } from './validacao.js';
import { LIMITE_DESCONTO, aplicarDesconto, compativelCom, ehMensalista, tiposDeVagaCompativeis } from '../regras.js';
import { FORMA_PAGAMENTO, paraData, paraSql } from '../formato.js';

export { compativelCom, ehMensalista, tiposDeVagaCompativeis };

/** Violação de regra de negócio: a mensagem pode ser exibida ao usuário. */
export class ErroNegocio extends Error {
  constructor(mensagem, codigo = 'REGRA') {
    super(mensagem);
    this.name = 'ErroNegocio';
    this.codigo = codigo;
  }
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

  /**
   * Usado pela tela de entrada. Devolve o veículo da placa (ou null, se for a primeira
   * vez de um avulso) e todas as vagas livres; a tela filtra as compatíveis (RN03).
   */
  async prepararEntrada(placaDigitada) {
    const placa = normalizarPlaca(placaDigitada);
    if (!validarPlaca(placa)) throw new ErroNegocio('Placa inválida: use AAA0A00 ou AAA0000 (RN06).', 'PLACA');
    const veiculo = await this.veiculos.buscarPorPlaca(placa);
    const jaEstacionado = veiculo ? await this.veiculos.possuiEstadiaAberta(veiculo.id) : false;
    const vagas = jaEstacionado ? [] : await this.vagas.listarLivres(['carro', 'moto', 'pcd']);
    return { placa, veiculo, vagas, jaEstacionado };
  }

  /**
   * UC05 – Registrar Entrada. Valida RN01, RN02 e RN03 antes de gravar.
   * Se a placa não tem cadastro, `avulso` informa o tipo e o veículo é registrado
   * na hora, sem cliente («extend» Registrar Veículo Avulso).
   * @param {string} placaDigitada
   * @param {number} vagaId
   * @param {{tipo: 'carro'|'moto', pcd?: boolean}|null} avulso
   * @param {{prisma?: string|number|null, modelo?: string|null}} opcionais número do prisma (RN12)
   *        e marca/modelo; nenhum dos dois é exigido para a entrada
   */
  async registrarEntrada(placaDigitada, vagaId, avulso = null, opcionais = {}) {
    const placa = normalizarPlaca(placaDigitada);
    if (!validarPlaca(placa)) throw new ErroNegocio('Placa inválida: use AAA0A00 ou AAA0000 (RN06).', 'PLACA');

    const modelo = normalizarModelo(opcionais.modelo);
    const prisma = normalizarPrisma(opcionais.prisma);
    if (Number.isNaN(prisma)) throw new ErroNegocio('Prisma inválido: use um número de 1 a 9999 (RN12).', 'RN12');
    if (prisma !== null) {
      const emUso = await this.estadias.buscarAbertaPorPrisma(prisma);
      if (emUso) throw new ErroNegocio(`O prisma ${prisma} já está no veículo ${emUso.placa} (RN12).`, 'RN12');
    }

    let veiculo = await this.veiculos.buscarPorPlaca(placa);
    const novoAvulso = !veiculo;
    if (novoAvulso) {
      if (!avulso || !['carro', 'moto'].includes(avulso.tipo)) {
        throw new ErroNegocio(`Placa ${placa} sem cadastro: informe se é carro ou moto para entrar como avulso.`, 'TIPO_AVULSO');
      }
      veiculo = { id: null, cliente_id: null, placa, tipo: avulso.tipo, pcd: avulso.tipo === 'carro' && avulso.pcd ? 1 : 0 };
    } else if (await this.veiculos.possuiEstadiaAberta(veiculo.id)) {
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
      // só depois de todas as validações o avulso é gravado
      if (novoAvulso) veiculo = await this.veiculos.registrarAvulso(placa, veiculo.tipo, veiculo.pcd, modelo);
      else if (modelo && !veiculo.modelo) await this.veiculos.definirModelo(veiculo.id, modelo);
      id = await this.estadias.abrir(veiculo.id, vaga.id, tarifa.id, paraSql(this.relogio()), prisma);
    } catch (e) {
      // concorrência: os índices únicos do banco são a última barreira
      throw new ErroNegocio(traduzirErroBanco(e), 'CONCORRENCIA');
    }
    if (id === null) throw new ErroNegocio(`A vaga ${vaga.setor}-${vaga.numero} acabou de ser ocupada (RN02).`, 'RN02');
    return this.estadias.detalhar(id);
  }

  /**
   * Entrada do operador (manobrista): ele só informa a placa (e o tipo, se for a primeira
   * vez de um avulso) e o sistema escolhe a primeira vaga livre compatível (RN02 e RN03).
   */
  async registrarEntradaRapida(placaDigitada, avulso = null, opcionais = {}) {
    const { placa, veiculo, vagas, jaEstacionado } = await this.prepararEntrada(placaDigitada);
    if (jaEstacionado) throw new ErroNegocio(`O veículo ${placa} já possui uma estadia aberta (RN01).`, 'RN01');
    if (!veiculo && (!avulso || !['carro', 'moto'].includes(avulso.tipo))) {
      throw new ErroNegocio(`Placa ${placa} sem cadastro: informe se é carro ou moto.`, 'TIPO_AVULSO');
    }
    const perfilVeiculo = veiculo ?? { tipo: avulso.tipo, pcd: avulso.tipo === 'carro' && avulso.pcd };
    const vaga = vagas.find((v) => compativelCom(perfilVeiculo, v));
    if (!vaga) throw new ErroNegocio('Não há vaga livre compatível com este veículo (RN02 e RN03).', 'SEM_VAGA');
    return this.registrarEntrada(placa, vaga.id, avulso, opcionais);
  }

  /**
   * Localiza a estadia aberta para a saída. Aceita a placa ou o número do prisma (RN12):
   * só algarismos é prisma, pois toda placa começa por letras.
   */
  async localizarAberta(texto) {
    const digitado = String(texto ?? '').trim();
    if (/^\d{1,4}$/.test(digitado)) {
      const estadia = await this.estadias.buscarAbertaPorPrisma(Number(digitado));
      if (!estadia) throw new ErroNegocio(`Nenhum veículo do pátio está com o prisma ${Number(digitado)}.`, 'RN08');
      return estadia;
    }
    const placa = normalizarPlaca(digitado);
    if (!validarPlaca(placa)) throw new ErroNegocio('Placa inválida: use AAA0A00 ou AAA0000 (RN06).', 'PLACA');
    const estadia = await this.estadias.buscarAberta(placa);
    if (!estadia) throw new ErroNegocio(`O veículo ${placa} não possui estadia aberta (RN08).`, 'RN08');
    return estadia;
  }

  /** Estadia aberta + valor calculado neste instante (tela de confirmação da saída). */
  async previaSaida(id, descontoPercentual = 0, perfil = 'gerente') {
    const estadia = await this.estadias.detalhar(id);
    if (!estadia || estadia.status !== 'aberta') {
      throw new ErroNegocio('Somente estadias abertas podem receber saída (RN08).', 'RN08');
    }
    const tarifa = await this.tarifas.buscar(estadia.tarifa_id);
    const saida = this.relogio();
    const entrada = paraData(estadia.entrada);
    const mensalista = ehMensalista(estadia);
    // RN09: a estadia do mensalista é coberta pela mensalidade
    const valorCalculado = mensalista ? 0 : this.calculadora.calcular(entrada, saida, tarifa);

    // RN10: desconto inteiro de 0 a 100 %, limitado pelo perfil de quem concede
    const desconto = valorCalculado > 0 ? Number(descontoPercentual) || 0 : 0;
    const limite = LIMITE_DESCONTO[perfil] ?? 0;
    if (!Number.isInteger(desconto) || desconto < 0 || desconto > 100) {
      throw new ErroNegocio('Desconto inválido: informe um percentual inteiro de 0 a 100 (RN10).', 'RN10');
    }
    if (desconto > limite) {
      throw new ErroNegocio(`O perfil ${perfil} pode conceder no máximo ${limite}% de desconto (RN10).`, 'RN10');
    }
    return {
      estadia,
      tarifa,
      saida,
      mensalista,
      minutos: this.calculadora.minutosDePermanencia(entrada, saida),
      valorCalculado,
      desconto,
      valor: aplicarDesconto(valorCalculado, desconto)
    };
  }

  /**
   * UC06 – Registrar Saída e Cobrar.
   * @param {{desconto?: number, perfil?: string}} opcoes «extend» Conceder Desconto (RN10)
   */
  async registrarSaida(id, formaPagamento, opcoes = {}) {
    const { estadia, saida, valor, desconto } = await this.previaSaida(id, opcoes.desconto ?? 0, opcoes.perfil ?? 'gerente');

    let fp = formaPagamento || null;
    if (valor > 0 && !(fp in FORMA_PAGAMENTO)) {
      throw new ErroNegocio('Informe a forma de pagamento.', 'PAGAMENTO');
    }
    if (valor === 0) fp = null; // mensalista (RN09), tolerância (RN04) ou desconto de 100%: não há pagamento

    const ok = await this.estadias.fecharEstadiaELiberarVaga(id, paraSql(saida), valor, fp, estadia.vaga_id, desconto);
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
