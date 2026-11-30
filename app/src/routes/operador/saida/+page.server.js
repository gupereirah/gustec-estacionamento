// UC06 – Registrar Saída, na versão do operador: placa ou toque no veículo do pátio.
import { redirect } from '@sveltejs/kit';
import { obterDb, repositorios } from '$lib/server/db.js';
import { normalizarPlaca, validarPlaca } from '$lib/server/validacao.js';

export async function load({ platform, url }) {
  const estadias = repositorios(obterDb(platform)).estadias;
  const digitada = url.searchParams.get('placa')?.trim() ?? '';
  const abertas = (await estadias.listarAbertas()).map((e) => ({ id: e.id, placa: e.placa, vaga: `${e.setor}-${e.numero_vaga}` }));
  if (!digitada) return { placa: '', erro: null, abertas };

  const placa = normalizarPlaca(digitada);
  if (!validarPlaca(placa)) return { placa: digitada, erro: 'Placa inválida.', abertas };
  const estadia = await estadias.buscarAberta(placa);
  if (!estadia) return { placa, erro: `${placa} não está no pátio.`, abertas };
  redirect(303, `/operador/saida/${estadia.id}`);
}
