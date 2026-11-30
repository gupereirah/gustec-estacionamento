// UC06 – Registrar Saída e Cobrar: localizar a estadia aberta pela placa
// (mensagem 3 da sequência: buscarEstadiaAberta) e seguir para a confirmação.
import { redirect } from '@sveltejs/kit';
import { obterDb, repositorios } from '$lib/server/db.js';
import { normalizarPlaca, validarPlaca } from '$lib/server/validacao.js';

export async function load({ platform, url }) {
  const digitada = url.searchParams.get('placa')?.trim() ?? '';
  if (!digitada) return { placa: '', erro: null };

  const placa = normalizarPlaca(digitada);
  if (!validarPlaca(placa)) return { placa: digitada, erro: 'Placa inválida: use AAA0A00 ou AAA0000 (RN06).' };

  const estadia = await repositorios(obterDb(platform)).estadias.buscarAberta(placa);
  if (!estadia) return { placa, erro: `O veículo ${placa} não possui estadia aberta (RN08).` };

  redirect(303, `/estadias/${estadia.id}/saida`);
}
