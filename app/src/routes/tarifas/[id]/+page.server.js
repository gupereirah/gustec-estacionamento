// UC04 – Manter Tarifa (RF04): nova versão (/tarifas/novo) e correção de tarifa ainda não usada
import { error, fail, redirect } from '@sveltejs/kit';
import { obterDb, repositorios, traduzirErroBanco } from '$lib/server/db.js';
import { numero, texto } from '$lib/server/validacao.js';
import { paraSql } from '$lib/formato.js';

/** Data de hoje no horário de Brasília, no formato AAAA-MM-DD */
const hoje = () => paraSql(new Date(Date.now() - 3 * 60 * 60 * 1000)).slice(0, 10);

export async function load({ platform, params }) {
  if (params.id === 'novo') return { tarifa: null, hoje: hoje(), emUso: false };
  const { tarifas } = repositorios(obterDb(platform));
  const tarifa = await tarifas.buscar(Number(params.id));
  if (!tarifa) error(404, 'Tarifa não encontrada.');
  return { tarifa, hoje: hoje(), emUso: (await tarifas.totalEstadias(tarifa.id)) > 0 };
}

export const actions = {
  default: async ({ platform, params, request }) => {
    const form = await request.formData();
    const valores = {
      tipo_veiculo: texto(form, 'tipo_veiculo'),
      valor_primeira_hora: numero(form, 'valor_primeira_hora'),
      valor_hora_adicional: numero(form, 'valor_hora_adicional'),
      valor_diaria: numero(form, 'valor_diaria'),
      tolerancia_min: Number(form.get('tolerancia_min')),
      vigente_desde: texto(form, 'vigente_desde')
    };

    if (!['carro', 'moto'].includes(valores.tipo_veiculo)) {
      return fail(400, { erro: 'Selecione o tipo de veículo.', valores });
    }
    for (const campo of ['valor_primeira_hora', 'valor_hora_adicional', 'valor_diaria']) {
      if (!Number.isFinite(valores[campo]) || valores[campo] < 0) {
        return fail(400, { erro: 'Os valores devem ser números maiores ou iguais a zero.', valores });
      }
    }
    if (valores.valor_diaria < valores.valor_primeira_hora) {
      return fail(400, { erro: 'O teto da diária não pode ser menor que o valor da primeira hora.', valores });
    }
    if (!Number.isInteger(valores.tolerancia_min) || valores.tolerancia_min < 0 || valores.tolerancia_min > 120) {
      return fail(400, { erro: 'A tolerância deve ser um número inteiro de minutos entre 0 e 120.', valores });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valores.vigente_desde)) {
      return fail(400, { erro: 'Informe a data de início de vigência.', valores });
    }

    const { tarifas } = repositorios(obterDb(platform));
    try {
      if (params.id === 'novo') {
        await tarifas.criarVersao(valores);
      } else {
        const id = Number(params.id);
        const atual = await tarifas.buscar(id);
        if (!atual) return fail(404, { erro: 'Tarifa não encontrada.', valores });
        if ((await tarifas.totalEstadias(id)) > 0) {
          return fail(400, { erro: 'Tarifa já usada em estadias: cadastre uma nova tarifa em vez de alterar esta.', valores });
        }
        // o tipo de veículo não muda na edição
        await tarifas.salvar({ id, ...valores, tipo_veiculo: atual.tipo_veiculo });
      }
    } catch (e) {
      return fail(400, { erro: traduzirErroBanco(e), valores });
    }
    redirect(303, `/tarifas?ok=${encodeURIComponent('Tarifa salva.')}`);
  }
};
