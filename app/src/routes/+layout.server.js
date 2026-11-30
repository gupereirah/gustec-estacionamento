import { obterDb, repositorios } from '$lib/server/db.js';

export async function load({ locals, platform }) {
  // o selo de ocorrências abertas aparece no menu do Supervisor e do Gerente
  const ocorrenciasAbertas =
    locals.perfil === 'operador' ? 0 : await repositorios(obterDb(platform)).ocorrencias.totalAbertas();
  return { perfil: locals.perfil, ocorrenciasAbertas };
}
