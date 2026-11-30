// Catálogo de marcas e modelos para a sugestão do campo "Marca e modelo" (RF13).
// Os dados vêm da Tabela FIPE e ficam gravados no projeto (catalogo_modelos.json,
// gerado por banco/gera_catalogo_modelos.js): a busca não chama serviço externo.
// É só uma ajuda de digitação — o campo aceita qualquer texto e é opcional.

import catalogo from './catalogo_modelos.json';

const semAcento = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

let indice = null;

/** Lista plana { rotulo: 'Fiat Argo', tipo, marca, modelo } montada no primeiro uso. */
function montarIndice() {
  const itens = [];
  for (const tipo of ['carro', 'moto']) {
    for (const [marca, modelos] of Object.entries(catalogo[tipo] ?? {})) {
      for (const modelo of modelos) {
        itens.push({ rotulo: `${marca} ${modelo}`, tipo, marca: semAcento(marca), modelo: semAcento(modelo) });
      }
    }
  }
  return itens;
}

/**
 * Sugestões para o texto digitado ("arg" → Fiat Argo; "honda cg" → Honda CG 160).
 * Cada palavra digitada precisa iniciar alguma palavra da marca ou do modelo.
 * @param {string} texto
 * @param {{tipo?: 'carro'|'moto'|null, limite?: number}} opcoes
 * @returns {{rotulo: string, tipo: string}[]}
 */
export function sugerirModelos(texto, { tipo = null, limite = 6 } = {}) {
  const termos = semAcento(String(texto ?? '')).split(/\s+/).filter(Boolean);
  if (termos.join('').length < 2) return [];
  indice ??= montarIndice();

  const achados = [];
  for (const item of indice) {
    if (tipo && item.tipo !== tipo) continue;
    const palavras = `${item.marca} ${item.modelo}`.split(/[\s-]+/);
    if (!termos.every((t) => palavras.some((p) => p.startsWith(t)))) continue;
    // primeiro quem começa o modelo pelo que foi digitado, depois a marca; carro antes de moto
    // (é o mais comum no pátio) e nomes curtos antes
    const peso = item.modelo.startsWith(termos[0]) ? 0 : item.marca.startsWith(termos[0]) ? 1 : 2;
    achados.push({ item, peso });
  }
  achados.sort((a, b) => a.peso - b.peso || a.item.tipo.localeCompare(b.item.tipo) || a.item.rotulo.length - b.item.rotulo.length || a.item.rotulo.localeCompare(b.item.rotulo));
  return achados.slice(0, limite).map(({ item }) => ({ rotulo: item.rotulo, tipo: item.tipo }));
}
