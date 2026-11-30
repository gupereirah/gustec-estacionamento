// Perfil de acesso (atores do diagrama de casos de uso: Operador e Gerente).
// O edital não pede autenticação, então o perfil é apenas escolhido no topo da tela
// e guardado em cookie. Serve para demonstrar a separação dos casos de uso por ator;
// não é um mecanismo de segurança.

import { redirect } from '@sveltejs/kit';

// Casos de uso exclusivos do Gerente: UC03, UC04, UC08 e UC09
const SO_GERENTE = [/^\/vagas(\/|$)/, /^\/tarifas(\/|$)/, /^\/estadias\/?$/, /^\/estadias\/\d+\/cancelar\/?$/];

export async function handle({ event, resolve }) {
  const perfil = event.cookies.get('perfil') === 'gerente' ? 'gerente' : 'operador';
  event.locals.perfil = perfil;

  if (perfil !== 'gerente' && SO_GERENTE.some((rota) => rota.test(event.url.pathname))) {
    redirect(303, `/?erro=${encodeURIComponent('Esta função é exclusiva do perfil Gerente.')}`);
  }
  return resolve(event);
}
