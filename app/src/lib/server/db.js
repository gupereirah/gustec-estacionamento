// Camada de acesso a dados (RNF04). Todas as consultas são parametrizadas (RNF03).
// RepositorioD1 implementa a interface IRepositorio<T> do diagrama de classes:
// listar, buscar, salvar, excluir. As subclasses acrescentam as consultas
// específicas que aparecem nos diagramas de sequência.

import { error } from '@sveltejs/kit';

export const TAMANHO_PAGINA = 50; // RNF02

/** Devolve o binding D1 exposto pelo Cloudflare (ou pelo proxy local em `vite dev`). */
export function obterDb(platform) {
  const db = platform?.env?.DB;
  if (!db) error(500, 'Banco D1 indisponível. Rode "npm run db:local" e confira o wrangler.toml.');
  return db;
}

export class RepositorioD1 {
  /**
   * @param {D1Database} db
   * @param {string} tabela nome fixo da tabela (nunca vem do usuário)
   * @param {string[]} colunas colunas graváveis
   */
  constructor(db, tabela, colunas) {
    this.db = db;
    this.tabela = tabela;
    this.colunas = colunas;
  }

  /** Lista registros; `filtro` é um objeto coluna → valor (igualdade). */
  async listar(filtro = {}) {
    const chaves = Object.keys(filtro).filter((k) => k === 'id' || this.colunas.includes(k));
    const onde = chaves.length ? ` WHERE ${chaves.map((k) => `${k} = ?`).join(' AND ')}` : '';
    const { results } = await this.db
      .prepare(`SELECT * FROM ${this.tabela}${onde} ORDER BY id`)
      .bind(...chaves.map((k) => filtro[k]))
      .all();
    return results;
  }

  async buscar(id) {
    return this.db.prepare(`SELECT * FROM ${this.tabela} WHERE id = ?`).bind(id).first();
  }

  /** Insere (sem id) ou atualiza (com id) e devolve o registro gravado. */
  async salvar(obj) {
    const cols = this.colunas.filter((c) => obj[c] !== undefined);
    const valores = cols.map((c) => obj[c]);
    if (obj.id) {
      await this.db
        .prepare(`UPDATE ${this.tabela} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
        .bind(...valores, obj.id)
        .run();
      return this.buscar(obj.id);
    }
    const r = await this.db
      .prepare(`INSERT INTO ${this.tabela} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`)
      .bind(...valores)
      .run();
    return this.buscar(r.meta.last_row_id);
  }

  async excluir(id) {
    const r = await this.db.prepare(`DELETE FROM ${this.tabela} WHERE id = ?`).bind(id).run();
    return r.meta.changes > 0;
  }

  async consultar(sql, params = []) {
    const { results } = await this.db.prepare(sql).bind(...params).all();
    return results;
  }
}

export class RepositorioClientes extends RepositorioD1 {
  constructor(db) {
    super(db, 'cliente', ['nome', 'cpf', 'telefone']);
  }

  listarComTotais({ busca = '', limite = TAMANHO_PAGINA, deslocamento = 0 } = {}) {
    const termo = `%${busca}%`;
    return this.consultar(
      `SELECT c.*, (SELECT COUNT(*) FROM veiculo v WHERE v.cliente_id = c.id) AS total_veiculos
         FROM cliente c
        WHERE c.nome LIKE ? OR c.cpf LIKE ?
        ORDER BY c.nome LIMIT ? OFFSET ?`,
      [termo, termo, limite + 1, deslocamento]
    );
  }

  async totalVeiculos(id) {
    const r = await this.db.prepare('SELECT COUNT(*) AS n FROM veiculo WHERE cliente_id = ?').bind(id).first();
    return r.n;
  }

  listarNomes() {
    return this.consultar('SELECT id, nome, cpf FROM cliente ORDER BY nome');
  }
}

export class RepositorioVeiculos extends RepositorioD1 {
  constructor(db) {
    super(db, 'veiculo', ['cliente_id', 'placa', 'modelo', 'cor', 'tipo', 'pcd']);
  }

  /** `vinculo`: '' (todos), 'mensalista' (com cliente) ou 'avulso' (sem cliente). */
  listarComCliente({ busca = '', clienteId = null, vinculo = '', limite = TAMANHO_PAGINA, deslocamento = 0 } = {}) {
    const termo = `%${busca}%`;
    return this.consultar(
      `SELECT v.*, c.nome AS cliente,
              EXISTS (SELECT 1 FROM estadia e WHERE e.veiculo_id = v.id AND e.status = 'aberta') AS estacionado
         FROM veiculo v LEFT JOIN cliente c ON c.id = v.cliente_id
        WHERE (v.placa LIKE ? OR COALESCE(v.modelo, '') LIKE ? OR COALESCE(c.nome, '') LIKE ?)
          AND (? IS NULL OR v.cliente_id = ?)
          AND (? = '' OR (? = 'mensalista' AND v.cliente_id IS NOT NULL) OR (? = 'avulso' AND v.cliente_id IS NULL))
        ORDER BY v.placa LIMIT ? OFFSET ?`,
      [termo, termo, termo, clienteId, clienteId, vinculo, vinculo, vinculo, limite + 1, deslocamento]
    );
  }

  /** «extend» Registrar Veículo Avulso: só placa e tipo, sem cliente. Marca e modelo são opcionais. */
  async registrarAvulso(placa, tipo, pcd, modelo = null) {
    return this.salvar({ cliente_id: null, placa, modelo, cor: null, tipo, pcd: pcd ? 1 : 0 });
  }

  /** Completa a marca e o modelo de um veículo que ainda não os tem. */
  async definirModelo(id, modelo) {
    await this.db.prepare(`UPDATE veiculo SET modelo = ? WHERE id = ? AND modelo IS NULL`).bind(modelo, id).run();
  }

  buscarPorPlaca(placa) {
    return this.db
      .prepare(
        `SELECT v.*, c.nome AS cliente FROM veiculo v LEFT JOIN cliente c ON c.id = v.cliente_id WHERE v.placa = ?`
      )
      .bind(placa)
      .first();
  }

  /** RN01 */
  async possuiEstadiaAberta(veiculoId) {
    const r = await this.db
      .prepare(`SELECT 1 AS sim FROM estadia WHERE veiculo_id = ? AND status = 'aberta'`)
      .bind(veiculoId)
      .first();
    return r !== null;
  }

  async totalEstadias(veiculoId) {
    const r = await this.db.prepare('SELECT COUNT(*) AS n FROM estadia WHERE veiculo_id = ?').bind(veiculoId).first();
    return r.n;
  }
}

export class RepositorioVagas extends RepositorioD1 {
  constructor(db) {
    super(db, 'vaga', ['setor', 'numero', 'tipo', 'status']);
  }

  listarOrdenado({ limite = TAMANHO_PAGINA, deslocamento = 0 } = {}) {
    return this.consultar('SELECT * FROM vaga ORDER BY setor, numero LIMIT ? OFFSET ?', [limite + 1, deslocamento]);
  }

  /** RN02 + RN03: vagas livres dos tipos informados (vaga PCD primeiro, para quem tem direito a ela). */
  listarLivres(tipos) {
    return this.consultar(
      `SELECT * FROM vaga WHERE status = 'livre' AND tipo IN (${tipos.map(() => '?').join(', ')})
        ORDER BY (tipo = 'pcd') DESC, setor, numero`,
      tipos
    );
  }

  /** RF07: todas as vagas com a placa de quem está nelas (mapa do pátio). */
  mapa() {
    return this.consultar(
      `SELECT g.*, e.id AS estadia_id, v.placa, v.cliente_id
         FROM vaga g
         LEFT JOIN estadia e ON e.vaga_id = g.id AND e.status = 'aberta'
         LEFT JOIN veiculo v ON v.id = e.veiculo_id
        ORDER BY g.setor, g.numero`
    );
  }

  /** RF07: totais por setor e tipo. */
  resumoOcupacao() {
    return this.consultar(
      `SELECT setor, tipo,
              SUM(status = 'livre')      AS livres,
              SUM(status = 'ocupada')    AS ocupadas,
              SUM(status = 'manutencao') AS manutencao,
              COUNT(*)                   AS total
         FROM vaga GROUP BY setor, tipo ORDER BY setor, tipo`
    );
  }

  async totalEstadias(vagaId) {
    const r = await this.db.prepare('SELECT COUNT(*) AS n FROM estadia WHERE vaga_id = ?').bind(vagaId).first();
    return r.n;
  }
}

export class RepositorioTarifas extends RepositorioD1 {
  constructor(db) {
    super(db, 'tarifa', [
      'tipo_veiculo',
      'valor_primeira_hora',
      'valor_hora_adicional',
      'valor_diaria',
      'tolerancia_min',
      'vigente_desde',
      'ativa'
    ]);
  }

  listarComUso() {
    return this.consultar(
      `SELECT t.*, (SELECT COUNT(*) FROM estadia e WHERE e.tarifa_id = t.id) AS total_estadias
         FROM tarifa t ORDER BY t.tipo_veiculo, t.vigente_desde DESC`
    );
  }

  buscarAtiva(tipoVeiculo) {
    return this.db.prepare('SELECT * FROM tarifa WHERE tipo_veiculo = ? AND ativa = 1').bind(tipoVeiculo).first();
  }

  async totalEstadias(tarifaId) {
    const r = await this.db.prepare('SELECT COUNT(*) AS n FROM estadia WHERE tarifa_id = ?').bind(tarifaId).first();
    return r.n;
  }

  /**
   * Nova versão da tarifa: desativa a vigente do mesmo tipo e grava a nova como ativa,
   * no mesmo lote (atômico). As estadias antigas continuam apontando para a versão anterior.
   */
  async criarVersao(t) {
    const [, insercao] = await this.db.batch([
      this.db.prepare('UPDATE tarifa SET ativa = 0 WHERE tipo_veiculo = ? AND ativa = 1').bind(t.tipo_veiculo),
      this.db
        .prepare(
          `INSERT INTO tarifa (tipo_veiculo, valor_primeira_hora, valor_hora_adicional, valor_diaria,
                               tolerancia_min, vigente_desde, ativa) VALUES (?, ?, ?, ?, ?, ?, 1)`
        )
        .bind(
          t.tipo_veiculo,
          t.valor_primeira_hora,
          t.valor_hora_adicional,
          t.valor_diaria,
          t.tolerancia_min,
          t.vigente_desde
        )
    ]);
    return this.buscar(insercao.meta.last_row_id);
  }
}

const SELECT_ESTADIA = `
  SELECT e.*, v.placa, v.modelo, v.tipo AS tipo_veiculo, v.pcd, v.cliente_id,
         c.nome AS cliente, g.setor, g.numero AS numero_vaga, g.tipo AS tipo_vaga
    FROM estadia e
    JOIN veiculo v      ON v.id = e.veiculo_id
    LEFT JOIN cliente c ON c.id = v.cliente_id   -- avulso não tem cliente
    JOIN vaga g         ON g.id = e.vaga_id`;

// Libera a vaga somente se, depois da alteração da estadia, não restar estadia aberta nela.
const LIBERAR_VAGA = `
  UPDATE vaga SET status = 'livre'
   WHERE id = ? AND status = 'ocupada'
     AND NOT EXISTS (SELECT 1 FROM estadia WHERE vaga_id = vaga.id AND status = 'aberta')`;

export class RepositorioEstadias extends RepositorioD1 {
  constructor(db) {
    super(db, 'estadia', ['veiculo_id', 'vaga_id', 'tarifa_id', 'entrada']);
  }

  detalhar(id) {
    return this.db.prepare(`${SELECT_ESTADIA} WHERE e.id = ?`).bind(id).first();
  }

  /** Mensagem 3 da sequência do UC06. */
  buscarAberta(placa) {
    return this.db.prepare(`${SELECT_ESTADIA} WHERE v.placa = ? AND e.status = 'aberta'`).bind(placa).first();
  }

  /** RN12: estadia aberta que está com o prisma informado. */
  buscarAbertaPorPrisma(prisma) {
    return this.db.prepare(`${SELECT_ESTADIA} WHERE e.prisma = ? AND e.status = 'aberta'`).bind(prisma).first();
  }

  listarAbertas() {
    return this.consultar(`${SELECT_ESTADIA} WHERE e.status = 'aberta' ORDER BY e.entrada`);
  }

  /** RF08: histórico por placa, cliente, período e status. Cliente vazio inclui os avulsos. */
  historico({ placa = '', cliente = '', de = null, ate = null, status = '', limite = TAMANHO_PAGINA, deslocamento = 0 } = {}) {
    return this.consultar(
      `${SELECT_ESTADIA}
        WHERE v.placa LIKE ? AND COALESCE(c.nome, '') LIKE ?
          AND (? IS NULL OR e.entrada >= ?)
          AND (? IS NULL OR e.entrada < ?)
          AND (? = '' OR e.status = ?)
        ORDER BY e.entrada DESC, e.id DESC LIMIT ? OFFSET ?`,
      [`%${placa}%`, `%${cliente}%`, de, de, ate, ate, status, status, limite + 1, deslocamento]
    );
  }

  /**
   * Mensagem 22 da sequência do UC05. Lote atômico (RNF06): cria a estadia e ocupa a vaga.
   * A estadia só é inserida se a vaga ainda estiver livre (RN02); os índices únicos
   * parciais do esquema barram a segunda estadia aberta do veículo (RN01) ou da vaga
   * e o prisma repetido no pátio (RN12).
   * @returns {Promise<number|null>} id da estadia, ou null se a vaga deixou de estar livre
   */
  async abrir(veiculoId, vagaId, tarifaId, entradaSql, prisma = null) {
    const [insercao] = await this.db.batch([
      this.db
        .prepare(
          `INSERT INTO estadia (veiculo_id, vaga_id, tarifa_id, entrada, prisma)
           SELECT ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM vaga WHERE id = ? AND status = 'livre')`
        )
        .bind(veiculoId, vagaId, tarifaId, entradaSql, prisma, vagaId),
      this.db.prepare(`UPDATE vaga SET status = 'ocupada' WHERE id = ? AND status = 'livre'`).bind(vagaId)
    ]);
    return insercao.meta.changes > 0 ? insercao.meta.last_row_id : null;
  }

  /**
   * Mensagem 17 da sequência do UC06. Lote atômico: fecha a estadia e libera a vaga.
   * @returns {Promise<boolean>} false se a estadia já não estava aberta (RN08)
   */
  async fecharEstadiaELiberarVaga(id, saidaSql, valor, formaPagamento, vagaId, descontoPercentual = 0) {
    const [fechamento] = await this.db.batch([
      this.db
        .prepare(
          `UPDATE estadia SET saida = ?, valor_cobrado = ?, desconto_percentual = ?, forma_pagamento = ?, status = 'fechada'
            WHERE id = ? AND status = 'aberta'`
        )
        .bind(saidaSql, valor, descontoPercentual, formaPagamento, id),
      this.db.prepare(LIBERAR_VAGA).bind(vagaId)
    ]);
    return fechamento.meta.changes > 0;
  }

  /** RF09: cancela sem cobrança e libera a vaga, no mesmo lote. */
  async cancelarELiberarVaga(id, motivo, vagaId) {
    const [cancelamento] = await this.db.batch([
      this.db
        .prepare(`UPDATE estadia SET status = 'cancelada', motivo_cancelamento = ? WHERE id = ? AND status = 'aberta'`)
        .bind(motivo, id),
      this.db.prepare(LIBERAR_VAGA).bind(vagaId)
    ]);
    return cancelamento.meta.changes > 0;
  }
}

export class RepositorioOcorrencias extends RepositorioD1 {
  constructor(db) {
    super(db, 'ocorrencia', ['estadia_id', 'placa', 'tipo', 'descricao', 'aberta_em']);
  }

  /** RF11: ocorrências com a vaga da estadia, as abertas primeiro. */
  listarComEstadia({ status = '', limite = TAMANHO_PAGINA, deslocamento = 0 } = {}) {
    return this.consultar(
      `SELECT o.*, g.setor, g.numero AS numero_vaga
         FROM ocorrencia o
         LEFT JOIN estadia e ON e.id = o.estadia_id
         LEFT JOIN vaga g    ON g.id = e.vaga_id
        WHERE (? = '' OR o.status = ?)
        ORDER BY (o.status = 'aberta') DESC, o.aberta_em DESC, o.id DESC LIMIT ? OFFSET ?`,
      [status, status, limite + 1, deslocamento]
    );
  }

  async totalAbertas() {
    const r = await this.db.prepare(`SELECT COUNT(*) AS n FROM ocorrencia WHERE status = 'aberta'`).first();
    return r.n;
  }

  /** RN11: só uma ocorrência aberta pode ser resolvida. */
  async resolver(id, resolucao, resolvidaEmSql) {
    const r = await this.db
      .prepare(
        `UPDATE ocorrencia SET status = 'resolvida', resolucao = ?, resolvida_em = ?
          WHERE id = ? AND status = 'aberta'`
      )
      .bind(resolucao, resolvidaEmSql, id)
      .run();
    return r.meta.changes > 0;
  }
}

/** Um repositório por entidade, todos sobre o mesmo banco. */
export function repositorios(db) {
  return {
    clientes: new RepositorioClientes(db),
    veiculos: new RepositorioVeiculos(db),
    vagas: new RepositorioVagas(db),
    tarifas: new RepositorioTarifas(db),
    estadias: new RepositorioEstadias(db),
    ocorrencias: new RepositorioOcorrencias(db)
  };
}

/** Lê ?pagina=N da URL (RNF02). */
export function paginar(url) {
  const pagina = Math.max(1, Number.parseInt(url.searchParams.get('pagina') ?? '1', 10) || 1);
  return { pagina, limite: TAMANHO_PAGINA, deslocamento: (pagina - 1) * TAMANHO_PAGINA };
}

/** As consultas trazem limite + 1 linhas: a linha extra indica que existe próxima página. */
export function fatiar(linhas, { pagina, limite }) {
  return { itens: linhas.slice(0, limite), pagina, temProxima: linhas.length > limite };
}

/** Converte erros de restrição do SQLite em mensagens para o usuário. */
export function traduzirErroBanco(e) {
  const msg = String(e?.message ?? e);
  if (msg.includes('cliente.cpf')) return 'Já existe um cliente com este CPF (RN06).';
  if (msg.includes('veiculo.placa')) return 'Já existe um veículo com esta placa (RN06).';
  if (msg.includes('vaga.setor')) return 'Já existe uma vaga com este setor e número.';
  if (msg.includes('tarifa.tipo_veiculo')) return 'Já existe uma tarifa deste tipo com a mesma data de vigência.';
  if (msg.includes('estadia.veiculo_id')) return 'Este veículo já possui uma estadia aberta (RN01).';
  if (msg.includes('estadia.prisma')) return 'Este prisma já está em outro veículo do pátio (RN12).';
  if (msg.includes('estadia.vaga_id')) return 'Esta vaga já está ocupada por outra estadia (RN02).';
  if (msg.includes('FOREIGN KEY')) return 'O registro está vinculado a outros dados e não pode ser excluído (RN07).';
  return `Erro ao gravar no banco: ${msg}`;
}
