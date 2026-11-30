// UC03 – Manter Vaga (RF03): listagem e exclusão (perfil Gerente)
import { fail, redirect } from '@sveltejs/kit';
import { fatiar, obterDb, paginar, repositorios, traduzirErroBanco } from '$lib/server/db.js';

export async function load({ platform, url }) {
  const { vagas } = repositorios(obterDb(platform));
  const pag = paginar(url);
  return fatiar(await vagas.listarOrdenado(pag), pag);
}

export const actions = {
  excluir: async ({ platform, request }) => {
    const { vagas } = repositorios(obterDb(platform));
    const id = Number((await request.formData()).get('id'));
    const vaga = await vagas.buscar(id);
    if (!vaga) return fail(404, { erro: 'Vaga não encontrada.' });

    if (vaga.status === 'ocupada') return fail(400, { erro: 'A vaga está ocupada e não pode ser excluída.' });
    if ((await vagas.totalEstadias(id)) > 0) {
      return fail(400, {
        erro: 'Esta vaga possui estadias no histórico e não pode ser excluída. Coloque-a em manutenção para tirá-la de uso.'
      });
    }
    try {
      await vagas.excluir(id);
    } catch (e) {
      return fail(400, { erro: traduzirErroBanco(e) });
    }
    redirect(303, `/vagas?ok=${encodeURIComponent('Vaga excluída.')}`);
  }
};
