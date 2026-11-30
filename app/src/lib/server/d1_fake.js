// Apoio aos testes: imita a API do Cloudflare D1 (prepare/bind/first/all/run/batch)
// sobre um SQLite em memória do próprio Node (node:sqlite). Assim os testes do
// ServicoEstadia rodam contra o banco/schema.sql real, com todas as restrições.
// Não é usado pela aplicação.

import { DatabaseSync } from 'node:sqlite';

export function criarD1Fake(sqlInicial) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(sqlInicial);

  const executar = (sql, params) => {
    const r = sqlite.prepare(sql).run(...params);
    return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  };

  const prepare = (sql, params = []) => ({
    bind: (...novos) => prepare(sql, novos),
    first: async () => sqlite.prepare(sql).get(...params) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...params) }),
    run: async () => executar(sql, params),
    executarNoLote: () => executar(sql, params)
  });

  return {
    prepare: (sql) => prepare(sql),
    // No D1, batch() é uma transação: se uma instrução falha, nada é gravado.
    batch: async (instrucoes) => {
      sqlite.exec('BEGIN');
      try {
        const resultados = instrucoes.map((i) => i.executarNoLote());
        sqlite.exec('COMMIT');
        return resultados;
      } catch (e) {
        sqlite.exec('ROLLBACK');
        throw e;
      }
    }
  };
}
