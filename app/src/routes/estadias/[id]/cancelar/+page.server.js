// UC09 – Cancelar Estadia (RF09), perfil Gerente
import { fail, redirect } from '@sveltejs/kit';
import { obterDb, repositorios } from '$lib/server/db.js';
import { ErroNegocio, ServicoEstadia } from '$lib/server/estadia.js';

export async function load({ platform, params }) {
  const estadia = await repositorios(obterDb(platform)).estadias.detalhar(Number(params.id));
  if (!estadia || estadia.status !== 'aberta') {
    redirect(303, `/?erro=${encodeURIComponent('Somente estadias abertas podem ser canceladas (RN08).')}`);
  }
  return { estadia };
}

export const actions = {
  default: async ({ platform, params, request }) => {
    const motivo = String((await request.formData()).get('motivo') ?? '');
    const servico = new ServicoEstadia(obterDb(platform));
    try {
      await servico.cancelar(Number(params.id), motivo);
    } catch (e) {
      if (e instanceof ErroNegocio) return fail(400, { erro: e.message, motivo });
      throw e;
    }
    redirect(303, `/?ok=${encodeURIComponent('Estadia cancelada sem cobrança. Vaga liberada.')}`);
  }
};
