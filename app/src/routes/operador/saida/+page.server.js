// UC06 – Registrar Saída, na versão do operador: placa, prisma ou toque no veículo do pátio.
import { redirect } from '@sveltejs/kit';
import { obterDb } from '$lib/server/db.js';
import { ErroNegocio, ServicoEstadia } from '$lib/server/estadia.js';

export async function load({ platform, url }) {
  const servico = new ServicoEstadia(obterDb(platform));
  const digitada = url.searchParams.get('placa')?.trim() ?? '';
  const abertas = (await servico.estadiasAbertas()).map((e) => ({
    id: e.id,
    placa: e.placa,
    vaga: `${e.setor}-${e.numero_vaga}`,
    prisma: e.prisma,
    modelo: e.modelo
  }));
  if (!digitada) return { placa: '', erro: null, abertas };

  let estadia;
  try {
    estadia = await servico.localizarAberta(digitada);
  } catch (e) {
    if (e instanceof ErroNegocio) return { placa: digitada, erro: e.message.replace(/ \(RN\d+\)/, ''), abertas };
    throw e;
  }
  redirect(303, `/operador/saida/${estadia.id}`);
}
