// UC04 – Manter Tarifa (RF04): listagem e exclusão (perfil Gerente)
import { fail, redirect } from '@sveltejs/kit';
import { obterDb, repositorios, traduzirErroBanco } from '$lib/server/db.js';

export async function load({ platform }) {
  return { tarifas: await repositorios(obterDb(platform)).tarifas.listarComUso() };
}

export const actions = {
  excluir: async ({ platform, request }) => {
    const { tarifas } = repositorios(obterDb(platform));
    const id = Number((await request.formData()).get('id'));

    if ((await tarifas.totalEstadias(id)) > 0) {
      return fail(400, { erro: 'Esta tarifa já foi usada em estadias e faz parte do histórico: não pode ser excluída.' });
    }
    try {
      await tarifas.excluir(id);
    } catch (e) {
      return fail(400, { erro: traduzirErroBanco(e) });
    }
    redirect(303, `/tarifas?ok=${encodeURIComponent('Tarifa excluída.')}`);
  }
};
