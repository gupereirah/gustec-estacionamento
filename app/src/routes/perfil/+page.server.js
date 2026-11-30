// Troca o perfil (Operador/Gerente) pelo alternador da barra lateral.
import { redirect } from '@sveltejs/kit';

export function load() {
  redirect(303, '/');
}

export const actions = {
  default: async ({ request, cookies }) => {
    const form = await request.formData();
    const perfil = form.get('perfil') === 'gerente' ? 'gerente' : 'operador';
    cookies.set('perfil', perfil, { path: '/', maxAge: 60 * 60 * 24 * 30 });
    redirect(303, '/');
  }
};
