// UC01 – Manter Cliente (RF01): listagem e exclusão
import { fail, redirect } from '@sveltejs/kit';
import { fatiar, obterDb, paginar, repositorios, traduzirErroBanco } from '$lib/server/db.js';

export async function load({ platform, url }) {
  const { clientes } = repositorios(obterDb(platform));
  const busca = url.searchParams.get('busca')?.trim() ?? '';
  const pag = paginar(url);
  const linhas = await clientes.listarComTotais({ busca, ...pag });
  return { busca, ...fatiar(linhas, pag) };
}

export const actions = {
  excluir: async ({ platform, request }) => {
    const { clientes } = repositorios(obterDb(platform));
    const id = Number((await request.formData()).get('id'));

    // RN07: cliente com veículos não pode ser excluído (o banco também barra com ON DELETE RESTRICT)
    if ((await clientes.totalVeiculos(id)) > 0) {
      return fail(400, { erro: 'Este cliente possui veículos cadastrados e não pode ser excluído (RN07).' });
    }
    try {
      await clientes.excluir(id);
    } catch (e) {
      return fail(400, { erro: traduzirErroBanco(e) });
    }
    redirect(303, `/clientes?ok=${encodeURIComponent('Cliente excluído.')}`);
  }
};
