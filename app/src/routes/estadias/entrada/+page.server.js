// UC05 – Registrar Entrada (RF05)
// «include» Selecionar Vaga Compatível; «extend» Registrar Veículo Avulso.
import { fail, redirect } from '@sveltejs/kit';
import { obterDb } from '$lib/server/db.js';
import { ErroNegocio, ServicoEstadia } from '$lib/server/estadia.js';

export async function load({ platform, url }) {
  const digitada = url.searchParams.get('placa')?.trim() ?? '';
  if (!digitada) return { placa: '', consulta: null, erro: null };

  const servico = new ServicoEstadia(obterDb(platform));
  try {
    const consulta = await servico.prepararEntrada(digitada);
    return { placa: consulta.placa, consulta, erro: null };
  } catch (e) {
    if (e instanceof ErroNegocio) return { placa: digitada, consulta: null, erro: e.message };
    throw e;
  }
}

export const actions = {
  default: async ({ platform, request }) => {
    const form = await request.formData();
    const placa = String(form.get('placa') ?? '');
    const vagaId = Number(form.get('vaga_id'));
    if (!vagaId) return fail(400, { erro: 'Selecione a vaga.' });

    // tipo e PCD só são usados quando a placa não tem cadastro (avulso de primeira vez)
    const avulso = form.get('tipo') ? { tipo: String(form.get('tipo')), pcd: Boolean(form.get('pcd')) } : null;

    const servico = new ServicoEstadia(obterDb(platform));
    let estadia;
    try {
      // prisma (RN12) e marca/modelo (RF13) são opcionais
      estadia = await servico.registrarEntrada(placa, vagaId, avulso, { prisma: form.get('prisma'), modelo: form.get('modelo') });
    } catch (e) {
      if (e instanceof ErroNegocio) return fail(400, { erro: e.message });
      throw e;
    }
    const quem = estadia.cliente_id ? 'mensalista' : 'avulso';
    const prisma = estadia.prisma ? `, prisma ${estadia.prisma}` : '';
    const msg = `Entrada registrada: ${estadia.placa} (${quem}) na vaga ${estadia.setor}-${estadia.numero_vaga}${prisma}.`;
    redirect(303, `/?ok=${encodeURIComponent(msg)}`);
  }
};
