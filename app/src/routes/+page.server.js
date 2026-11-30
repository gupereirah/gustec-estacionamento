// UC07 – Consultar Ocupação (RF07)
import { obterDb } from '$lib/server/db.js';
import { ServicoEstadia } from '$lib/server/estadia.js';

export async function load({ platform }) {
  const servico = new ServicoEstadia(obterDb(platform));
  const [ocupacao, abertas] = await Promise.all([servico.painelOcupacao(), servico.estadiasAbertas()]);

  const totais = ocupacao.reduce(
    (t, l) => ({
      livres: t.livres + l.livres,
      ocupadas: t.ocupadas + l.ocupadas,
      manutencao: t.manutencao + l.manutencao,
      total: t.total + l.total
    }),
    { livres: 0, ocupadas: 0, manutencao: 0, total: 0 }
  );

  return { ocupacao, totais, abertas };
}
