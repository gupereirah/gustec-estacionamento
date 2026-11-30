import { describe, expect, it } from 'vitest';
import { normalizarPlaca, numero, validarCpf, validarPlaca } from './validacao.js';

describe('placa (RN06)', () => {
  it('normaliza separadores e caixa', () => {
    expect(normalizarPlaca(' abc-1d23 ')).toBe('ABC1D23');
  });
  it('aceita Mercosul e padrão anterior', () => {
    expect(validarPlaca('ABC1D23')).toBe(true);
    expect(validarPlaca('ABC1234')).toBe(true);
  });
  it('recusa formatos inválidos', () => {
    for (const p of ['AB12345', 'ABCD123', 'ABC12D3', 'ABC123', 'ABC12345', '']) {
      expect(validarPlaca(p)).toBe(false);
    }
  });
});

describe('CPF (RN06)', () => {
  it('aceita CPF com dígitos verificadores corretos', () => {
    expect(validarCpf('12345678909')).toBe(true);
    expect(validarCpf('52998224725')).toBe(true);
  });
  it('recusa dígito errado, repetição e tamanho errado', () => {
    expect(validarCpf('12345678901')).toBe(false);
    expect(validarCpf('11111111111')).toBe(false);
    expect(validarCpf('1234567890')).toBe(false);
  });
});

describe('numero', () => {
  const form = (v) => new Map([['x', v]]);
  it('aceita vírgula ou ponto decimal', () => {
    expect(numero(form('12,50'), 'x')).toBe(12.5);
    expect(numero(form('12.50'), 'x')).toBe(12.5);
    expect(numero(form('1.250,00'), 'x')).toBe(1250);
  });
  it('vazio ou texto vira NaN', () => {
    expect(numero(form(''), 'x')).toBeNaN();
    expect(numero(form('abc'), 'x')).toBeNaN();
  });
});

describe('normalizarPrisma e normalizarModelo (opcionais da entrada)', () => {
  it('prisma vazio é nulo, válido vira número e inválido vira NaN', async () => {
    const { normalizarPrisma } = await import('./validacao.js');
    expect(normalizarPrisma('')).toBeNull();
    expect(normalizarPrisma(null)).toBeNull();
    expect(normalizarPrisma(' 42 ')).toBe(42);
    expect(normalizarPrisma('0')).toBeNaN();
    expect(normalizarPrisma('1a')).toBeNaN();
    expect(normalizarPrisma('10000')).toBeNaN();
  });

  it('modelo vazio é nulo; espaços são reduzidos e o texto é limitado a 60 caracteres', async () => {
    const { normalizarModelo } = await import('./validacao.js');
    expect(normalizarModelo('   ')).toBeNull();
    expect(normalizarModelo(' Fiat   Argo ')).toBe('Fiat Argo');
    expect(normalizarModelo('x'.repeat(80))).toHaveLength(60);
  });
});
