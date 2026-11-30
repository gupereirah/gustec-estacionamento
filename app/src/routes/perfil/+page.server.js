// Troca o perfil (Operador/Supervisor/Gerente) pelo alternador.
import { redirect } from '@sveltejs/kit';
import { PERFIS } from '$lib/regras.js';

export function load() {
  redirect(303, '/');
}

export const actions = {
  default: async ({ request, cookies }) => {
    const form = await request.formData();
    const pedido = String(form.get('perfil'));
    const perfil = PERFIS.includes(pedido) ? pedido : 'operador';
    cookies.set('perfil', perfil, { path: '/', maxAge: 60 * 60 * 24 * 30 });
    redirect(303, perfil === 'operador' ? '/operador' : '/');
  }
};
