// UC08 – Consultar Histórico (RF08), perfil Gerente
import { fatiar, obterDb, paginar, repositorios } from '$lib/server/db.js';
import { inicioDoDia, paraSql } from '$lib/formato.js';

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const UM_DIA_MS = 24 * 60 * 60 * 1000;

export async function load({ platform, url }) {
  const q = url.searchParams;
  const filtros = {
    placa: (q.get('placa') ?? '').trim().toUpperCase(),
    cliente: (q.get('cliente') ?? '').trim(),
    de: DATA.test(q.get('de') ?? '') ? q.get('de') : '',
    ate: DATA.test(q.get('ate') ?? '') ? q.get('ate') : '',
    status: ['aberta', 'fechada', 'cancelada'].includes(q.get('status')) ? q.get('status') : ''
  };

  const pag = paginar(url);
  const linhas = await repositorios(obterDb(platform)).estadias.historico({
    placa: filtros.placa,
    cliente: filtros.cliente,
    status: filtros.status,
    // o período é informado em dias de Brasília; o banco guarda UTC
    de: filtros.de ? paraSql(inicioDoDia(filtros.de)) : null,
    ate: filtros.ate ? paraSql(new Date(inicioDoDia(filtros.ate).getTime() + UM_DIA_MS)) : null,
    ...pag
  });

  const pagina = fatiar(linhas, pag);
  const totalCobrado = pagina.itens.reduce((soma, e) => soma + (e.valor_cobrado ?? 0), 0);
  return { filtros, totalCobrado, ...pagina };
}
