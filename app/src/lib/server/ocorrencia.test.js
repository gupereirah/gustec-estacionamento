import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarD1Fake } from './d1_fake.js';
import { repositorios } from './db.js';
import { ServicoEstadia } from './estadia.js';
import { ServicoOcorrencia } from './ocorrencia.js';

const schema = readFileSync(resolve(process.cwd(), '../banco/schema.sql'), 'utf8');
// Carga inicial: ocorrências 1 e 2 resolvidas, 3 aberta (ABC1D23, estadia 6).

let db, repos, servico;
const agora = new Date('2026-11-30T12:00:00Z');
const rejeita = (promessa, codigo) => expect(promessa).rejects.toMatchObject({ name: 'ErroNegocio', codigo });

beforeEach(() => {
  db = criarD1Fake(schema);
  repos = repositorios(db);
  servico = new ServicoOcorrencia(db, () => agora);
});

describe('ServicoOcorrencia.abrir (UC10)', () => {
  it('liga a ocorrência à estadia aberta do veículo', async () => {
    const o = await servico.abrir({ tipo: 'avaria', placa: 'vwx-2k34', descricao: ' Retrovisor quebrado ' });
    expect(o).toMatchObject({ estadia_id: 7, placa: 'VWX2K34', tipo: 'avaria', descricao: 'Retrovisor quebrado', status: 'aberta', aberta_em: '2026-11-30 12:00:00' });
  });

  it('aceita ocorrência do pátio, sem placa', async () => {
    const o = await servico.abrir({ tipo: 'vaga' });
    expect(o).toMatchObject({ estadia_id: null, placa: null, descricao: null, status: 'aberta' });
  });

  it('veículo fora do pátio: guarda a placa, sem estadia', async () => {
    const o = await servico.abrir({ tipo: 'objeto', placa: 'PQR6I78' });
    expect(o).toMatchObject({ estadia_id: null, placa: 'PQR6I78' });
  });

  it('recusa tipo desconhecido, placa inválida e "outro" sem descrição', async () => {
    await rejeita(servico.abrir({ tipo: 'incendio' }), 'TIPO');
    await rejeita(servico.abrir({ tipo: 'avaria', placa: '123' }), 'PLACA');
    await rejeita(servico.abrir({ tipo: 'outro', descricao: '  ' }), 'DESCRICAO');
  });
});

describe('ServicoOcorrencia.resolver (UC11, RN11)', () => {
  it('resolve a ocorrência aberta com texto e data', async () => {
    await servico.resolver(3, 'Cliente ciente, sem reclamação');
    expect(await repos.ocorrencias.buscar(3)).toMatchObject({ status: 'resolvida', resolucao: 'Cliente ciente, sem reclamação', resolvida_em: '2026-11-30 12:00:00' });
    expect(await repos.ocorrencias.totalAbertas()).toBe(0);
  });

  it('exige o texto da resolução', async () => {
    await rejeita(servico.resolver(3, 'ok'), 'RESOLUCAO');
  });

  it('não resolve duas vezes', async () => {
    await rejeita(servico.resolver(1, 'Resolvida de novo'), 'RN11');
  });

  it('lista as abertas primeiro', async () => {
    const lista = await repos.ocorrencias.listarComEstadia();
    expect(lista.map((o) => o.id)).toEqual([3, 2, 1]);
    expect(lista[0]).toMatchObject({ setor: 'A', numero_vaga: 1 });
  });
});

describe('Entrada rápida do operador e desconto (RN10)', () => {
  let estadias;
  beforeEach(() => {
    // relógio real: as estadias abertas da carga têm entrada relativa ao momento da carga
    estadias = new ServicoEstadia(db);
  });

  it('escolhe sozinha a primeira vaga livre compatível', async () => {
    const carro = await estadias.registrarEntradaRapida('GHI7F89');
    expect(carro).toMatchObject({ setor: 'A', numero_vaga: 2, status: 'aberta' });
    const moto = await estadias.registrarEntradaRapida('ZZZ9Z99', { tipo: 'moto' });
    expect(moto).toMatchObject({ setor: 'B', numero_vaga: 2, cliente_id: null });
    const pcd = await estadias.registrarEntradaRapida('JKL0G12');
    expect(pcd.tipo_vaga).toBe('pcd');
  });

  it('recusa placa nova sem tipo, veículo já estacionado e pátio sem vaga', async () => {
    await rejeita(estadias.registrarEntradaRapida('ZZZ9Z99'), 'TIPO_AVULSO');
    await rejeita(estadias.registrarEntradaRapida('ABC1D23'), 'RN01');
    await estadias.registrarEntradaRapida('DEF4E56'); // ocupa a única vaga de moto livre
    await rejeita(estadias.registrarEntradaRapida('MNO3H45'), 'SEM_VAGA');
  });

  it('operador concede até 20%; acima disso é recusado', async () => {
    // estadia 7: moto avulsa, entrada 2h10 antes do instante da carga
    const bruto = (await estadias.previaSaida(7)).valor;
    expect(bruto).toBeGreaterThan(0);
    await rejeita(estadias.registrarSaida(7, 'pix', { desconto: 50, perfil: 'operador' }), 'RN10');
    const e = await estadias.registrarSaida(7, 'pix', { desconto: 20, perfil: 'operador' });
    expect(e.desconto_percentual).toBe(20);
    expect(e.valor_cobrado).toBeCloseTo(bruto * 0.8, 2);
  });

  it('desconto de 100% (gerente) dispensa a forma de pagamento', async () => {
    const e = await estadias.registrarSaida(7, '', { desconto: 100, perfil: 'gerente' });
    expect(e).toMatchObject({ valor_cobrado: 0, desconto_percentual: 100, forma_pagamento: null, status: 'fechada' });
  });

  it('mensalista não recebe desconto: o valor já é zero', async () => {
    const e = await estadias.registrarSaida(6, '', { desconto: 20, perfil: 'operador' });
    expect(e).toMatchObject({ valor_cobrado: 0, desconto_percentual: 0 });
  });

  it('recusa percentual fora de 0 a 100 ou fracionado', async () => {
    await rejeita(estadias.previaSaida(7, 150, 'gerente'), 'RN10');
    await rejeita(estadias.previaSaida(7, 12.5, 'gerente'), 'RN10');
  });
});
