// UC02 – Manter Veículo (RF02): listagem e exclusão
import { fail, redirect } from '@sveltejs/kit';
import { fatiar, obterDb, paginar, repositorios, traduzirErroBanco } from '$lib/server/db.js';

export async function load({ platform, url }) {
  const { veiculos, clientes } = repositorios(obterDb(platform));
  const busca = url.searchParams.get('busca')?.trim() ?? '';
  const clienteId = Number(url.searchParams.get('cliente')) || null;
  const vinculo = ['mensalista', 'avulso'].includes(url.searchParams.get('vinculo')) ? url.searchParams.get('vinculo') : '';
  const pag = paginar(url);
  const [linhas, cliente] = await Promise.all([
    veiculos.listarComCliente({ busca, clienteId, vinculo, ...pag }),
    clienteId ? clientes.buscar(clienteId) : null
  ]);
  return { busca, vinculo, cliente, ...fatiar(linhas, pag) };
}

export const actions = {
  excluir: async ({ platform, request }) => {
    const { veiculos } = repositorios(obterDb(platform));
    const id = Number((await request.formData()).get('id'));

    // RN07: veículo com estadia aberta não pode ser excluído
    if (await veiculos.possuiEstadiaAberta(id)) {
      return fail(400, { erro: 'Este veículo está com uma estadia aberta e não pode ser excluído (RN07).' });
    }
    // O histórico de estadias é preservado pela chave estrangeira (ON DELETE RESTRICT)
    if ((await veiculos.totalEstadias(id)) > 0) {
      return fail(400, { erro: 'Este veículo possui estadias no histórico e não pode ser excluído.' });
    }
    try {
      await veiculos.excluir(id);
    } catch (e) {
      return fail(400, { erro: traduzirErroBanco(e) });
    }
    redirect(303, `/veiculos?ok=${encodeURIComponent('Veículo excluído.')}`);
  }
};
