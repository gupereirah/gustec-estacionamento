// UC07 – Consultar Ocupação (RF07)
import { obterDb, repositorios } from '$lib/server/db.js';
import { ServicoEstadia } from '$lib/server/estadia.js';

export async function load({ platform }) {
  const db = obterDb(platform);
  const servico = new ServicoEstadia(db);
  const [ocupacao, abertas, mapa] = await Promise.all([
    servico.painelOcupacao(),
    servico.estadiasAbertas(),
    repositorios(db).vagas.mapa()
  ]);

  const totais = ocupacao.reduce(
    (t, l) => ({
      livres: t.livres + l.livres,
      ocupadas: t.ocupadas + l.ocupadas,
      manutencao: t.manutencao + l.manutencao,
      total: t.total + l.total
    }),
    { livres: 0, ocupadas: 0, manutencao: 0, total: 0 }
  );

  // agrupa o mapa por setor, com os totais de cada um
  const setores = [];
  for (const vaga of mapa) {
    let setor = setores.find((s) => s.nome === vaga.setor);
    if (!setor) setores.push((setor = { nome: vaga.setor, vagas: [], livres: 0, ocupadas: 0, manutencao: 0 }));
    setor.vagas.push(vaga);
    setor[vaga.status === 'livre' ? 'livres' : vaga.status === 'ocupada' ? 'ocupadas' : 'manutencao']++;
  }

  const utilizaveis = totais.total - totais.manutencao;
  const taxa = utilizaveis > 0 ? Math.round((totais.ocupadas / utilizaveis) * 100) : 0;

  return { ocupacao, totais, abertas, setores, taxa };
}
