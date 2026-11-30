// UC02 – Manter Veículo (RF02): inclusão e alteração, com «include» Validar Placa.
// O cadastro é do veículo de mensalista, por isso exige o cliente. Editar um veículo
// avulso e escolher um cliente transforma-o em veículo de mensalista.
// Quando chega de /estadias/entrada (?retorno=entrada&placa=...), volta para a entrada depois de salvar.
import { error, fail, redirect } from '@sveltejs/kit';
import { obterDb, repositorios, traduzirErroBanco } from '$lib/server/db.js';
import { normalizarPlaca, texto, validarPlaca } from '$lib/server/validacao.js';

export async function load({ platform, params, url }) {
  const { veiculos, clientes } = repositorios(obterDb(platform));
  const listaClientes = await clientes.listarNomes();
  const retorno = url.searchParams.get('retorno') === 'entrada' ? 'entrada' : '';

  if (params.id === 'novo') {
    return {
      veiculo: null,
      clientes: listaClientes,
      retorno,
      inicial: {
        placa: normalizarPlaca(url.searchParams.get('placa')),
        cliente_id: Number(url.searchParams.get('cliente')) || null
      }
    };
  }
  const veiculo = await veiculos.buscar(Number(params.id));
  if (!veiculo) error(404, 'Veículo não encontrado.');
  return { veiculo, clientes: listaClientes, retorno, inicial: {} };
}

export const actions = {
  default: async ({ platform, params, request }) => {
    const form = await request.formData();
    const valores = {
      cliente_id: Number(form.get('cliente_id')) || null,
      placa: normalizarPlaca(form.get('placa')),
      modelo: texto(form, 'modelo'),
      cor: texto(form, 'cor'),
      tipo: texto(form, 'tipo'),
      pcd: form.get('pcd') ? 1 : 0
    };
    const retorno = form.get('retorno') === 'entrada';

    const { veiculos, clientes } = repositorios(obterDb(platform));
    if (!valores.cliente_id || !(await clientes.buscar(valores.cliente_id))) {
      return fail(400, { erro: 'Selecione o cliente mensalista dono do veículo.', valores });
    }
    if (!validarPlaca(valores.placa)) {
      return fail(400, { erro: 'Placa inválida: use o padrão Mercosul (AAA0A00) ou o anterior (AAA0000) (RN06).', valores });
    }
    if (valores.modelo.length < 2) return fail(400, { erro: 'Informe o modelo do veículo.', valores });
    if (!['carro', 'moto'].includes(valores.tipo)) return fail(400, { erro: 'Selecione o tipo do veículo.', valores });

    const id = params.id === 'novo' ? undefined : Number(params.id);
    if (id && (await veiculos.possuiEstadiaAberta(id))) {
      const atual = await veiculos.buscar(id);
      const mudou = ['tipo', 'pcd', 'placa', 'cliente_id'].some((campo) => atual[campo] !== valores[campo]);
      if (mudou) {
        return fail(400, {
          erro: 'O veículo está no pátio: placa, tipo, PCD e cliente só podem ser alterados depois da saída.',
          valores
        });
      }
    }

    try {
      await veiculos.salvar({ id, ...valores, cor: valores.cor || null });
    } catch (e) {
      return fail(400, { erro: traduzirErroBanco(e), valores });
    }

    if (retorno) redirect(303, `/estadias/entrada?placa=${valores.placa}`);
    redirect(303, `/veiculos?ok=${encodeURIComponent('Veículo salvo.')}`);
  }
};
