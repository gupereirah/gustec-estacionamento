// UC05 – Registrar Entrada, na versão do operador: placa e, no máximo, um toque.
// A vaga é escolhida pelo sistema («include» Selecionar Vaga Compatível).
import { fail, redirect } from '@sveltejs/kit';
import { obterDb } from '$lib/server/db.js';
import { ErroNegocio, ServicoEstadia } from '$lib/server/estadia.js';
import { compativelCom } from '$lib/regras.js';

export async function load({ platform, url }) {
  const digitada = url.searchParams.get('placa')?.trim() ?? '';
  if (!digitada) return { placa: '', consulta: null, erro: null };

  try {
    const c = await new ServicoEstadia(obterDb(platform)).prepararEntrada(digitada);
    const vaga = c.veiculo ? (c.vagas.find((v) => compativelCom(c.veiculo, v)) ?? null) : null;
    return {
      placa: c.placa,
      erro: null,
      consulta: {
        conhecido: Boolean(c.veiculo),
        mensalista: Boolean(c.veiculo?.cliente_id),
        cliente: c.veiculo?.cliente ?? null,
        modelo: c.veiculo?.modelo ?? null,
        jaEstacionado: c.jaEstacionado,
        vaga: vaga ? `${vaga.setor}-${vaga.numero}` : null,
        // placa nova: quais tipos ainda têm vaga
        temVaga: {
          carro: c.vagas.some((v) => v.tipo === 'carro'),
          moto: c.vagas.some((v) => v.tipo === 'moto'),
          pcd: c.vagas.some((v) => v.tipo === 'pcd' || v.tipo === 'carro')
        }
      }
    };
  } catch (e) {
    if (e instanceof ErroNegocio) return { placa: digitada, consulta: null, erro: e.message };
    throw e;
  }
}

export const actions = {
  default: async ({ platform, request }) => {
    const form = await request.formData();
    const tipo = String(form.get('tipo') ?? '');
    // "pcd" é um carro com direito à vaga PCD
    const avulso = tipo ? { tipo: tipo === 'pcd' ? 'carro' : tipo, pcd: tipo === 'pcd' } : null;

    let estadia;
    try {
      // prisma (RN12) e marca/modelo (RF13) são opcionais: em branco, a entrada segue igual
      estadia = await new ServicoEstadia(obterDb(platform)).registrarEntradaRapida(String(form.get('placa') ?? ''), avulso, {
        prisma: form.get('prisma'),
        modelo: form.get('modelo')
      });
    } catch (e) {
      if (e instanceof ErroNegocio) return fail(400, { erro: e.message, prisma: String(form.get('prisma') ?? ''), modelo: String(form.get('modelo') ?? '') });
      throw e;
    }
    const prisma = estadia.prisma ? ` Prisma ${estadia.prisma}.` : '';
    const msg = `${estadia.placa} entrou. Estacione na vaga ${estadia.setor}-${estadia.numero_vaga}.${prisma}`;
    redirect(303, `/operador?ok=${encodeURIComponent(msg)}`);
  }
};
