// UC03 – Manter Vaga (RF03): inclusão e alteração (perfil Gerente)
import { error, fail, redirect } from '@sveltejs/kit';
import { obterDb, repositorios, traduzirErroBanco } from '$lib/server/db.js';
import { texto } from '$lib/server/validacao.js';

export async function load({ platform, params }) {
  if (params.id === 'novo') return { vaga: null };
  const vaga = await repositorios(obterDb(platform)).vagas.buscar(Number(params.id));
  if (!vaga) error(404, 'Vaga não encontrada.');
  return { vaga };
}

export const actions = {
  default: async ({ platform, params, request }) => {
    const form = await request.formData();
    const valores = {
      setor: texto(form, 'setor').toUpperCase(),
      numero: Number(form.get('numero')),
      tipo: texto(form, 'tipo'),
      status: texto(form, 'status') || 'livre'
    };

    if (!valores.setor) return fail(400, { erro: 'Informe o setor.', valores });
    if (!Number.isInteger(valores.numero) || valores.numero < 1) {
      return fail(400, { erro: 'O número da vaga deve ser um inteiro maior que zero.', valores });
    }
    if (!['carro', 'moto', 'pcd'].includes(valores.tipo)) return fail(400, { erro: 'Selecione o tipo da vaga.', valores });
    // "ocupada" nunca é escolhido à mão: quem ocupa e libera é o registro de entrada e saída
    if (!['livre', 'manutencao'].includes(valores.status)) {
      return fail(400, { erro: 'O status só pode ser alterado entre Livre e Em manutenção.', valores });
    }

    const { vagas } = repositorios(obterDb(platform));
    const id = params.id === 'novo' ? undefined : Number(params.id);
    if (id) {
      const atual = await vagas.buscar(id);
      if (!atual) return fail(404, { erro: 'Vaga não encontrada.', valores });
      if (atual.status === 'ocupada') {
        return fail(400, { erro: 'A vaga está ocupada: registre a saída do veículo antes de alterá-la.', valores });
      }
    }

    try {
      await vagas.salvar({ id, ...valores });
    } catch (e) {
      return fail(400, { erro: traduzirErroBanco(e), valores });
    }
    redirect(303, `/vagas?ok=${encodeURIComponent('Vaga salva.')}`);
  }
};
