import { describe, expect, it } from 'vitest';
import { CalculadoraTarifa } from './tarifa.js';

// Tarifas da carga inicial (banco/schema.sql)
const carro = { valor_primeira_hora: 12, valor_hora_adicional: 6, valor_diaria: 45, tolerancia_min: 15 };
const moto = { valor_primeira_hora: 6, valor_hora_adicional: 3, valor_diaria: 20, tolerancia_min: 15 };

const calc = new CalculadoraTarifa();
const entrada = new Date('2026-09-20T08:00:00Z');
const apos = (minutos, segundos = 0) => new Date(entrada.getTime() + (minutos * 60 + segundos) * 1000);

describe('CalculadoraTarifa.calcular', () => {
  it('estadia 1 da carga: 2h10 de carro = 12 + 2 × 6 = 24,00', () => {
    expect(calc.calcular(entrada, apos(130), carro)).toBe(24);
  });

  it('estadia 2 da carga: 10 min fica dentro da tolerância = 0,00 (RN04)', () => {
    expect(calc.calcular(entrada, apos(10), carro)).toBe(0);
  });

  it('estadia 3 da carga: 26h de carro = 1 diária (45) + 2h (18) = 63,00', () => {
    expect(calc.calcular(entrada, apos(26 * 60), carro)).toBe(63);
  });

  it('limite da tolerância: 15 min exatos é isento, 15 min e 1 s já cobra a 1ª hora', () => {
    expect(calc.calcular(entrada, apos(15), carro)).toBe(0);
    expect(calc.calcular(entrada, apos(15, 1), carro)).toBe(12);
  });

  it('hora adicional iniciada é cobrada inteira (RN05)', () => {
    expect(calc.calcular(entrada, apos(60), carro)).toBe(12);
    expect(calc.calcular(entrada, apos(61), carro)).toBe(18);
  });

  it('teto da diária dentro de um período de 24 h (RN05)', () => {
    // 7h = 12 + 6 × 6 = 48 → limitado a 45
    expect(calc.calcular(entrada, apos(7 * 60), carro)).toBe(45);
    expect(calc.calcular(entrada, apos(24 * 60), carro)).toBe(45);
  });

  it('teto também vale para o período parcial depois de dias completos', () => {
    // 2 dias + 10h: 2 × 45 + min(12 + 9 × 6, 45) = 135
    expect(calc.calcular(entrada, apos(58 * 60), carro)).toBe(135);
  });

  it('usa os valores da tarifa de moto', () => {
    expect(calc.calcular(entrada, apos(130), moto)).toBe(12);
    expect(calc.calcular(entrada, apos(10 * 60), moto)).toBe(20);
  });

  it('saída anterior à entrada não gera valor negativo', () => {
    expect(calc.calcular(entrada, apos(-30), carro)).toBe(0);
  });
});

describe('CalculadoraTarifa – métodos auxiliares', () => {
  it('horasCobraveis', () => {
    expect(calc.horasCobraveis(0, 15)).toBe(0);
    expect(calc.horasCobraveis(15, 15)).toBe(0);
    expect(calc.horasCobraveis(16, 15)).toBe(1);
    expect(calc.horasCobraveis(130, 15)).toBe(3);
    expect(calc.horasCobraveis(5, 0)).toBe(1);
  });

  it('aplicarTetoDiaria', () => {
    expect(calc.aplicarTetoDiaria(30, carro)).toBe(30);
    expect(calc.aplicarTetoDiaria(48, carro)).toBe(45);
  });
});
