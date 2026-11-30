import { describe, expect, it } from 'vitest';
import { sugerirModelos } from './catalogo.js';

const rotulos = (texto, opcoes) => sugerirModelos(texto, opcoes).map((s) => s.rotulo);

describe('sugerirModelos (RF13) – catálogo da Tabela FIPE gravado no projeto', () => {
  it('encontra o modelo pelo começo do nome', () => {
    expect(rotulos('arg')).toContain('Fiat Argo');
    expect(sugerirModelos('arg').find((s) => s.rotulo === 'Fiat Argo').tipo).toBe('carro');
  });

  it('aceita marca e modelo juntos, sem diferenciar maiúsculas e acentos', () => {
    expect(rotulos('HONDA cg')[0]).toMatch(/^Honda CG/);
    expect(rotulos('toyota cor')).toContain('Toyota Corolla');
  });

  it('pode restringir a carro ou a moto', () => {
    expect(sugerirModelos('honda', { tipo: 'moto' }).every((s) => s.tipo === 'moto')).toBe(true);
    expect(sugerirModelos('honda', { tipo: 'carro' }).every((s) => s.tipo === 'carro')).toBe(true);
  });

  it('não sugere nada com menos de duas letras nem para texto desconhecido', () => {
    expect(rotulos('a')).toEqual([]);
    expect(rotulos('xyzqw')).toEqual([]);
  });

  it('respeita o limite de sugestões', () => {
    expect(rotulos('fi', { limite: 4 }).length).toBeLessThanOrEqual(4);
  });
});
