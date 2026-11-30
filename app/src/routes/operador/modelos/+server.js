// RF13 – sugestão de marca e modelo enquanto o usuário digita. Só leitura.
import { json } from '@sveltejs/kit';
import { sugerirModelos } from '$lib/server/catalogo.js';

export function GET({ url }) {
  const tipo = url.searchParams.get('tipo');
  const itens = sugerirModelos(url.searchParams.get('q') ?? '', { tipo: tipo === 'carro' || tipo === 'moto' ? tipo : null });
  return json(itens, { headers: { 'cache-control': 'public, max-age=3600' } });
}
