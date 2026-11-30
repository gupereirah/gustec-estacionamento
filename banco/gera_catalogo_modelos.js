// Gera o catálogo de marcas e modelos usado na sugestão do campo "Marca e modelo".
// Fonte: Tabela FIPE, pela API pública Parallelum (sem chave): https://parallelum.com.br/fipe/api/v1
// O resultado fica gravado no projeto; a aplicação NÃO consulta a API em tempo de execução,
// então a entrada de veículos não depende de um serviço externo.
//
// Uso:  node banco/gera_catalogo_modelos.js
// Saída: app/src/lib/server/catalogo_modelos.json  →  { carro: { Marca: [modelos] }, moto: { ... } }

import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = 'https://parallelum.com.br/fipe/api/v1';
const DESTINO = resolve(dirname(fileURLToPath(import.meta.url)), '../app/src/lib/server/catalogo_modelos.json');
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function buscar(caminho, tentativa = 1) {
  const r = await fetch(`${API}/${caminho}`);
  if (r.ok) return r.json();
  if (tentativa < 4) {
    await pausa(1500 * tentativa);
    return buscar(caminho, tentativa + 1);
  }
  throw new Error(`${caminho}: HTTP ${r.status}`);
}

const capitalizar = (p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();

/** "GM - Chevrolet" → "Chevrolet"; "YAMAHA" → "Yamaha"; "BMW" continua "BMW". */
export function nomeDaMarca(nome) {
  let n = nome.includes(' - ') ? nome.split(' - ').pop() : nome;
  n = n.split('/')[0].trim();
  if (n === 'VolksWagen') n = 'Volkswagen';
  if (n === 'Kia Motors') n = 'Kia';
  if (n === n.toUpperCase() && n.length > 3) n = n.split(' ').map(capitalizar).join(' ');
  return n;
}

// Modelos de carro cujo nome usual tem duas palavras ("Grand Siena", "Santa Fe", "Range Rover").
const PREFIXOS = new Set(['grand', 'gran', 'santa', 'range', 'land', 'new', 'novo', 'nova', 'série', 'serie', 'classe', 'monte', 'town', 'cross']);

/**
 * A FIPE lista cada versão ("Argo 1.0 6V Flex.", "CG 160 FAN"). Para a sugestão basta o modelo.
 * Carro: a primeira palavra (duas, se a primeira for um prefixo conhecido).
 * Moto: a cilindrada faz parte do nome usual ("CG 160"), então vai até o primeiro número.
 */
export function modeloBase(nome, tipo) {
  const palavras = nome.replace(/[.,]+$/, '').split(/\s+/).map((p) => p.replace(/\/+$/, '')).filter(Boolean);
  const base = [palavras[0]];
  if (tipo === 'carro') {
    if (PREFIXOS.has(palavras[0].toLowerCase()) && palavras[1] && !/[()/]/.test(palavras[1])) base.push(palavras[1]);
  } else {
    for (const p of palavras.slice(1)) {
      if (/[()/]/.test(p)) break;
      base.push(p);
      if (/\d/.test(p) || base.length === 3) break;
    }
  }
  return base
    .map((p) => (/^[A-ZÀ-Ú]{4,}$/.test(p) ? capitalizar(p) : p))
    .join(' ');
}

/** Ordena e tira repetidos sem diferenciar maiúsculas ("Uno" e "UNO" viram um só). */
export function semRepetir(nomes) {
  const vistos = new Map();
  for (const n of nomes) if (n.length > 1 && !vistos.has(n.toLowerCase())) vistos.set(n.toLowerCase(), n);
  return [...vistos.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

async function catalogo(tipo, recurso) {
  const marcas = await buscar(`${recurso}/marcas`);
  const saida = {};
  for (const m of marcas) {
    const { modelos } = await buscar(`${recurso}/marcas/${m.codigo}/modelos`);
    const nomes = semRepetir(modelos.map((x) => modeloBase(x.nome, tipo)));
    const marca = nomeDaMarca(m.nome);
    saida[marca] = semRepetir([...(saida[marca] ?? []), ...nomes]);
    process.stdout.write(`${tipo} ${marca}: ${nomes.length}\n`);
    await pausa(120);
  }
  return saida;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dados = { carro: await catalogo('carro', 'carros'), moto: await catalogo('moto', 'motos') };
  writeFileSync(DESTINO, JSON.stringify(dados));
  const total = (t) => Object.values(dados[t]).reduce((s, l) => s + l.length, 0);
  console.log(`Gravado ${DESTINO}: ${total('carro')} modelos de carro, ${total('moto')} de moto.`);
}
