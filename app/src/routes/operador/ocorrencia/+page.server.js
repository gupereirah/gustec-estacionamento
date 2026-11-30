// UC10 – Abrir Ocorrência (operador). Quem trata é o supervisor (UC11).
import { fail, redirect } from '@sveltejs/kit';
import { obterDb } from '$lib/server/db.js';
import { ErroNegocio } from '$lib/server/estadia.js';
import { ServicoOcorrencia } from '$lib/server/ocorrencia.js';

export const actions = {
  default: async ({ platform, request }) => {
    const form = await request.formData();
    const valores = {
      tipo: String(form.get('tipo') ?? ''),
      placa: String(form.get('placa') ?? ''),
      descricao: String(form.get('descricao') ?? '')
    };
    try {
      await new ServicoOcorrencia(obterDb(platform)).abrir(valores);
    } catch (e) {
      if (e instanceof ErroNegocio) return fail(400, { erro: e.message, valores });
      throw e;
    }
    redirect(303, `/operador?ok=${encodeURIComponent('Ocorrência aberta. O supervisor foi avisado.')}`);
  }
};
