// UC06 – Registrar Saída e Cobrar, na versão do operador.
// «extend» Conceder Desconto: o operador concede até o limite do perfil (RN10).
import { fail, redirect } from '@sveltejs/kit';
import { obterDb } from '$lib/server/db.js';
import { ErroNegocio, ServicoEstadia } from '$lib/server/estadia.js';
import { formatarMoeda } from '$lib/formato.js';
import { opcoesDeDesconto } from '$lib/regras.js';

export async function load({ platform, params, url, locals }) {
  const servico = new ServicoEstadia(obterDb(platform));
  const pedido = Number(url.searchParams.get('desconto') ?? 0);
  const opcoes = opcoesDeDesconto(locals.perfil);
  const desconto = opcoes.includes(pedido) ? pedido : 0;
  try {
    const p = await servico.previaSaida(Number(params.id), desconto, locals.perfil);
    return {
      placa: p.estadia.placa,
      vaga: `${p.estadia.setor}-${p.estadia.numero_vaga}`,
      prisma: p.estadia.prisma,
      modelo: p.estadia.modelo,
      mensalista: p.mensalista,
      minutos: p.minutos,
      valorCalculado: p.valorCalculado,
      desconto: p.desconto,
      valor: p.valor,
      opcoes
    };
  } catch (e) {
    if (e instanceof ErroNegocio) redirect(303, `/operador?erro=${encodeURIComponent(e.message)}`);
    throw e;
  }
}

export const actions = {
  default: async ({ platform, params, request, locals }) => {
    const form = await request.formData();
    let estadia;
    try {
      estadia = await new ServicoEstadia(obterDb(platform)).registrarSaida(
        Number(params.id),
        String(form.get('forma_pagamento') ?? ''),
        { desconto: Number(form.get('desconto') ?? 0), perfil: locals.perfil }
      );
    } catch (e) {
      if (e instanceof ErroNegocio) return fail(400, { erro: e.message });
      throw e;
    }
    const cobranca = estadia.valor_cobrado > 0 ? `Recebido ${formatarMoeda(estadia.valor_cobrado)}.` : 'Sem cobrança.';
    redirect(303, `/operador?ok=${encodeURIComponent(`${estadia.placa} saiu. ${cobranca}`)}`);
  }
};
