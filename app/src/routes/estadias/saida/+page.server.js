// UC06 – Registrar Saída e Cobrar: localizar a estadia aberta pela placa ou pelo prisma
// (mensagem 3 da sequência: buscarEstadiaAberta) e seguir para a confirmação.
import { redirect } from '@sveltejs/kit';
import { obterDb } from '$lib/server/db.js';
import { ErroNegocio, ServicoEstadia } from '$lib/server/estadia.js';

export async function load({ platform, url }) {
  const servico = new ServicoEstadia(obterDb(platform));
  const digitada = url.searchParams.get('placa')?.trim() ?? '';
  const abertas = await servico.estadiasAbertas();
  if (!digitada) return { placa: '', erro: null, abertas };

  let estadia;
  try {
    estadia = await servico.localizarAberta(digitada);
  } catch (e) {
    if (e instanceof ErroNegocio) return { placa: digitada, erro: e.message, abertas };
    throw e;
  }
  redirect(303, `/estadias/${estadia.id}/saida`);
}
