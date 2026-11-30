// Tela inicial do operador (manobrista): só os três botões e a lotação.
import { obterDb } from '$lib/server/db.js';
import { ServicoEstadia } from '$lib/server/estadia.js';

export async function load({ platform }) {
  const ocupacao = await new ServicoEstadia(obterDb(platform)).painelOcupacao();
  return {
    livres: ocupacao.reduce((n, l) => n + l.livres, 0),
    ocupadas: ocupacao.reduce((n, l) => n + l.ocupadas, 0)
  };
}
