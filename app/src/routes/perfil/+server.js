import { redirect } from '@sveltejs/kit';

/** Troca o perfil (Operador/Gerente) escolhido no topo da página. */
export async function POST({ request, cookies }) {
  const form = await request.formData();
  const perfil = form.get('perfil') === 'gerente' ? 'gerente' : 'operador';
  cookies.set('perfil', perfil, { path: '/', maxAge: 60 * 60 * 24 * 30 });
  redirect(303, '/');
}
