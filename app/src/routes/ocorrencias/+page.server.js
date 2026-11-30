// UC11 – Tratar Ocorrência (RF11), perfis Supervisor e Gerente
import { fail, redirect } from '@sveltejs/kit';
import { fatiar, obterDb, paginar, repositorios } from '$lib/server/db.js';
import { ErroNegocio } from '$lib/server/estadia.js';
import { ServicoOcorrencia } from '$lib/server/ocorrencia.js';

export async function load({ platform, url }) {
  const status = ['aberta', 'resolvida'].includes(url.searchParams.get('status')) ? url.searchParams.get('status') : '';
  const pag = paginar(url);
  const linhas = await repositorios(obterDb(platform)).ocorrencias.listarComEstadia({ status, ...pag });
  return { status, ...fatiar(linhas, pag) };
}

export const actions = {
  resolver: async ({ platform, request }) => {
    const form = await request.formData();
    const id = Number(form.get('id'));
    try {
      await new ServicoOcorrencia(obterDb(platform)).resolver(id, String(form.get('resolucao') ?? ''));
    } catch (e) {
      if (e instanceof ErroNegocio) return fail(400, { erro: e.message, id });
      throw e;
    }
    redirect(303, `/ocorrencias?ok=${encodeURIComponent('Ocorrência resolvida.')}`);
  }
};
