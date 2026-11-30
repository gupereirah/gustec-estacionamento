// UC06 – Registrar Saída e Cobrar (RF06): confirmação com o valor calculado
// «include» Calcular Valor; «extend» Aplicar Isenção por Tolerância e Conceder Desconto (RN10).
import { fail, redirect } from '@sveltejs/kit';
import { obterDb } from '$lib/server/db.js';
import { ErroNegocio, ServicoEstadia } from '$lib/server/estadia.js';
import { formatarMoeda, paraSql } from '$lib/formato.js';
import { opcoesDeDesconto } from '$lib/regras.js';

export async function load({ platform, params, locals }) {
  const servico = new ServicoEstadia(obterDb(platform));
  try {
    const { estadia, tarifa, saida, minutos, valor, mensalista } = await servico.previaSaida(Number(params.id));
    return { estadia, tarifa, saida: paraSql(saida), minutos, valor, mensalista, descontos: opcoesDeDesconto(locals.perfil) };
  } catch (e) {
    if (e instanceof ErroNegocio) redirect(303, `/?erro=${encodeURIComponent(e.message)}`);
    throw e;
  }
}

export const actions = {
  default: async ({ platform, params, request, locals }) => {
    const form = await request.formData();
    const servico = new ServicoEstadia(obterDb(platform));
    let estadia;
    try {
      estadia = await servico.registrarSaida(Number(params.id), String(form.get('forma_pagamento') ?? ''), {
        desconto: Number(form.get('desconto') ?? 0),
        perfil: locals.perfil
      });
    } catch (e) {
      if (e instanceof ErroNegocio) return fail(400, { erro: e.message });
      throw e;
    }
    const cobranca = estadia.cliente_id
      ? 'mensalista, sem cobrança'
      : estadia.valor_cobrado > 0
        ? `valor cobrado ${formatarMoeda(estadia.valor_cobrado)}${estadia.desconto_percentual ? ` (desconto de ${estadia.desconto_percentual}%)` : ''}`
        : estadia.desconto_percentual
          ? 'cortesia (desconto de 100%)'
          : 'isenta por tolerância';
    const msg = `Saída registrada: ${estadia.placa}, ${cobranca}. Vaga ${estadia.setor}-${estadia.numero_vaga} liberada.`;
    redirect(303, `/?ok=${encodeURIComponent(msg)}`);
  }
};
