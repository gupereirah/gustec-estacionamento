// UC01 – Manter Cliente (RF01): inclusão (/clientes/novo) e alteração (/clientes/:id)
import { error, fail, redirect } from '@sveltejs/kit';
import { obterDb, repositorios, traduzirErroBanco } from '$lib/server/db.js';
import { somenteDigitos, texto, validarCpf } from '$lib/server/validacao.js';

export async function load({ platform, params }) {
  if (params.id === 'novo') return { cliente: null };
  const cliente = await repositorios(obterDb(platform)).clientes.buscar(Number(params.id));
  if (!cliente) error(404, 'Cliente não encontrado.');
  return { cliente };
}

export const actions = {
  default: async ({ platform, params, request }) => {
    const form = await request.formData();
    const valores = {
      nome: texto(form, 'nome'),
      cpf: somenteDigitos(form.get('cpf')),
      telefone: somenteDigitos(form.get('telefone'))
    };

    if (valores.nome.length < 3) return fail(400, { erro: 'Informe o nome completo do cliente.', valores });
    if (!validarCpf(valores.cpf)) return fail(400, { erro: 'CPF inválido (RN06).', valores });
    if (valores.telefone && ![10, 11].includes(valores.telefone.length)) {
      return fail(400, { erro: 'Telefone deve ter DDD + número (10 ou 11 dígitos).', valores });
    }

    const { clientes } = repositorios(obterDb(platform));
    try {
      await clientes.salvar({
        id: params.id === 'novo' ? undefined : Number(params.id),
        ...valores,
        telefone: valores.telefone || null
      });
    } catch (e) {
      return fail(400, { erro: traduzirErroBanco(e), valores });
    }
    redirect(303, `/clientes?ok=${encodeURIComponent('Cliente salvo.')}`);
  }
};
