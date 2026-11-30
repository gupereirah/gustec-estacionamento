// UC06 – Registrar Saída e Cobrar: localizar a estadia aberta pela placa
// (mensagem 3 da sequência: buscarEstadiaAberta) e seguir para a confirmação.
import { redirect } from '@sveltejs/kit';
import { obterDb, repositorios } from '$lib/server/db.js';
import { ServicoEstadia } from '$lib/server/estadia.js';
import { normalizarPlaca, validarPlaca } from '$lib/server/validacao.js';

export async function load({ platform, url }) {
  const db = obterDb(platform);
  const digitada = url.searchParams.get('placa')?.trim() ?? '';
  const abertas = await new ServicoEstadia(db).estadiasAbertas();
  if (!digitada) return { placa: '', erro: null, abertas };

  const placa = normalizarPlaca(digitada);
  if (!validarPlaca(placa)) return { placa: digitada, erro: 'Placa inválida: use AAA0A00 ou AAA0000 (RN06).', abertas };

  const estadia = await repositorios(db).estadias.buscarAberta(placa);
  if (!estadia) return { placa, erro: `O veículo ${placa} não possui estadia aberta (RN08).`, abertas };

  redirect(303, `/estadias/${estadia.id}/saida`);
}
