// Perfil de acesso (atores do diagrama de casos de uso: Operador, Supervisor e Gerente).
// O edital não pede autenticação, então o perfil é apenas escolhido na tela e guardado
// em cookie. Serve para demonstrar a separação dos casos de uso por ator; não é um
// mecanismo de segurança.

import { redirect } from '@sveltejs/kit';
import { PERFIS } from '$lib/regras.js';

// Operador (manobrista): só a tela simplificada – UC05, UC06 e UC10
const DO_OPERADOR = /^\/(operador|perfil)(\/|$)/;
// Casos de uso exclusivos do Gerente: UC03, UC04, UC08 e UC09
const SO_GERENTE = [/^\/vagas(\/|$)/, /^\/tarifas(\/|$)/, /^\/estadias\/?$/, /^\/estadias\/\d+\/cancelar\/?$/];

export async function handle({ event, resolve }) {
  const cookie = event.cookies.get('perfil');
  const perfil = PERFIS.includes(cookie) ? cookie : 'operador';
  event.locals.perfil = perfil;
  const caminho = event.url.pathname;

  if (perfil === 'operador' && !DO_OPERADOR.test(caminho) && !caminho.startsWith('/_app')) {
    redirect(303, '/operador');
  }
  if (perfil !== 'gerente' && SO_GERENTE.some((rota) => rota.test(caminho))) {
    redirect(303, `/?erro=${encodeURIComponent('Esta função é exclusiva do perfil Gerente.')}`);
  }
  return resolve(event);
}
