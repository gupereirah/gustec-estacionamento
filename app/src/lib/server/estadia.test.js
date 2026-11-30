import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarD1Fake } from './d1_fake.js';
import { repositorios } from './db.js';
import { ServicoEstadia } from './estadia.js';

// Roda contra o script real do banco (DDL + carga inicial).
const schema = readFileSync(resolve(process.cwd(), '../banco/schema.sql'), 'utf8');

// Carga inicial: veículos 1 (ABC1D23, carro) e 2 (DEF4E56, moto) estão estacionados
// nas vagas 1 e 5; GHI7F89 (carro), JKL0G12 (carro PCD) e MNO3H45 (moto) estão fora.
// Vagas livres: 2, 3 e 8 (carro), 4 (PCD), 6 (moto). Vaga 7 (moto) em manutenção.

let db, repos, agora, servico;

beforeEach(() => {
  db = criarD1Fake(schema);
  repos = repositorios(db);
  agora = new Date('2026-11-30T12:00:00Z');
  servico = new ServicoEstadia(db, () => agora);
});

const rejeita = (promessa, codigo) => expect(promessa).rejects.toMatchObject({ name: 'ErroNegocio', codigo });

describe('ServicoEstadia.registrarEntrada (UC05)', () => {
  it('abre a estadia com a tarifa ativa e ocupa a vaga', async () => {
    const e = await servico.registrarEntrada('ghi-7f89', 2);
    expect(e).toMatchObject({ placa: 'GHI7F89', vaga_id: 2, tarifa_id: 2, status: 'aberta', entrada: '2026-11-30 12:00:00' });
    expect((await repos.vagas.buscar(2)).status).toBe('ocupada');
  });

  it('placa inválida e veículo não cadastrado', async () => {
    await rejeita(servico.registrarEntrada('XX', 2), 'PLACA');
    await rejeita(servico.registrarEntrada('ZZZ9Z99', 2), 'VEICULO_NAO_CADASTRADO');
  });

  it('RN01: veículo com estadia aberta não entra de novo', async () => {
    await rejeita(servico.registrarEntrada('ABC1D23', 2), 'RN01');
  });

  it('RN02: vaga ocupada ou em manutenção é recusada', async () => {
    await rejeita(servico.registrarEntrada('GHI7F89', 1), 'RN02');
    await rejeita(servico.registrarEntrada('MNO3H45', 7), 'RN02');
  });

  it('RN03: tipo da vaga deve ser compatível com o veículo', async () => {
    await rejeita(servico.registrarEntrada('MNO3H45', 2), 'RN03'); // moto em vaga de carro
    await rejeita(servico.registrarEntrada('GHI7F89', 6), 'RN03'); // carro em vaga de moto
    await rejeita(servico.registrarEntrada('GHI7F89', 4), 'RN03'); // carro comum em vaga PCD
    const e = await servico.registrarEntrada('JKL0G12', 4); // carro PCD em vaga PCD
    expect(e.tipo_vaga).toBe('pcd');
  });

  it('sem tarifa ativa para o tipo não há entrada', async () => {
    await db.prepare('UPDATE tarifa SET ativa = 0 WHERE tipo_veiculo = ?').bind('moto').run();
    await rejeita(servico.registrarEntrada('MNO3H45', 6), 'TARIFA');
  });

  it('prepararEntrada lista só vagas livres e compatíveis', async () => {
    const comum = await servico.prepararEntrada('GHI7F89');
    expect(comum.vagas.map((v) => v.id)).toEqual([2, 3, 8]);
    const pcd = await servico.prepararEntrada('JKL0G12');
    expect(pcd.vagas.map((v) => v.id)).toEqual([4, 2, 3, 8]); // vaga PCD primeiro
    const estacionado = await servico.prepararEntrada('ABC1D23');
    expect(estacionado).toMatchObject({ jaEstacionado: true, vagas: [] });
    expect((await servico.prepararEntrada('ZZZ9Z99')).veiculo).toBeNull();
  });
});

describe('ServicoEstadia.registrarSaida (UC06)', () => {
  it('calcula o valor, fecha a estadia e libera a vaga', async () => {
    const aberta = await servico.registrarEntrada('GHI7F89', 2);
    agora = new Date('2026-11-30T14:10:00Z'); // 2h10 depois
    const fechada = await servico.registrarSaida(aberta.id, 'pix');
    expect(fechada).toMatchObject({ status: 'fechada', valor_cobrado: 24, forma_pagamento: 'pix', saida: '2026-11-30 14:10:00' });
    expect((await repos.vagas.buscar(2)).status).toBe('livre');
  });

  it('RN04: dentro da tolerância sai com valor zero e sem forma de pagamento', async () => {
    const aberta = await servico.registrarEntrada('GHI7F89', 2);
    agora = new Date('2026-11-30T12:10:00Z');
    const fechada = await servico.registrarSaida(aberta.id, '');
    expect(fechada).toMatchObject({ status: 'fechada', valor_cobrado: 0, forma_pagamento: null });
  });

  it('exige forma de pagamento válida quando há valor a cobrar', async () => {
    const aberta = await servico.registrarEntrada('GHI7F89', 2);
    agora = new Date('2026-11-30T13:00:00Z');
    await rejeita(servico.registrarSaida(aberta.id, ''), 'PAGAMENTO');
    await rejeita(servico.registrarSaida(aberta.id, 'cheque'), 'PAGAMENTO');
    expect((await repos.estadias.buscar(aberta.id)).status).toBe('aberta');
  });

  it('usa a tarifa gravada na entrada, mesmo que outra versão passe a valer depois', async () => {
    const aberta = await servico.registrarEntrada('GHI7F89', 2);
    await repos.tarifas.criarVersao({
      tipo_veiculo: 'carro', valor_primeira_hora: 100, valor_hora_adicional: 50,
      valor_diaria: 500, tolerancia_min: 0, vigente_desde: '2026-11-30'
    });
    agora = new Date('2026-11-30T13:00:00Z');
    expect((await servico.registrarSaida(aberta.id, 'dinheiro')).valor_cobrado).toBe(12);
  });

  it('RN08: estadia fechada, cancelada ou inexistente não recebe saída', async () => {
    await rejeita(servico.registrarSaida(1, 'pix'), 'RN08');
    await rejeita(servico.registrarSaida(4, 'pix'), 'RN08');
    await rejeita(servico.registrarSaida(999, 'pix'), 'RN08');
  });
});

describe('ServicoEstadia.cancelar (UC09)', () => {
  it('cancela sem cobrança, grava o motivo e libera a vaga', async () => {
    await servico.cancelar(5, 'Placa registrada incorretamente');
    expect(await repos.estadias.buscar(5)).toMatchObject({
      status: 'cancelada', valor_cobrado: null, motivo_cancelamento: 'Placa registrada incorretamente'
    });
    expect((await repos.vagas.buscar(1)).status).toBe('livre');
  });

  it('motivo é obrigatório e só estadia aberta pode ser cancelada (RN08)', async () => {
    await rejeita(servico.cancelar(5, '  '), 'MOTIVO');
    await rejeita(servico.cancelar(1, 'Teste de cancelamento'), 'RN08');
  });
});

describe('ServicoEstadia.painelOcupacao (UC07)', () => {
  it('totaliza por setor e tipo', async () => {
    const painel = await servico.painelOcupacao();
    expect(painel).toContainEqual({ setor: 'A', tipo: 'carro', livres: 2, ocupadas: 1, manutencao: 0, total: 3 });
    expect(painel).toContainEqual({ setor: 'B', tipo: 'moto', livres: 1, ocupadas: 1, manutencao: 1, total: 3 });
  });
});

describe('restrições do esquema (última barreira)', () => {
  it('RN01: índice único parcial impede duas estadias abertas do mesmo veículo', async () => {
    await expect(repos.estadias.abrir(1, 2, 2, '2026-11-30 12:00:00')).rejects.toThrow(/UNIQUE/);
    expect((await repos.vagas.buscar(2)).status).toBe('livre'); // lote desfeito por inteiro
  });

  it('RN07: cliente com veículos e veículo com estadias não podem ser excluídos', async () => {
    await expect(repos.clientes.excluir(1)).rejects.toThrow(/FOREIGN KEY/);
    await expect(repos.veiculos.excluir(1)).rejects.toThrow(/FOREIGN KEY/);
  });
});

describe('RepositorioD1 (CRUD genérico)', () => {
  it('salvar insere e atualiza; listar filtra; excluir remove', async () => {
    const novo = await repos.clientes.salvar({ nome: 'Eva Teste', cpf: '52998224725', telefone: null });
    expect(novo.id).toBeGreaterThan(4);
    const alterado = await repos.clientes.salvar({ id: novo.id, nome: 'Eva Alterada', cpf: novo.cpf, telefone: '11999990000' });
    expect(alterado).toMatchObject({ nome: 'Eva Alterada', telefone: '11999990000' });
    expect(await repos.clientes.listar({ cpf: '52998224725' })).toHaveLength(1);
    expect(await repos.clientes.excluir(novo.id)).toBe(true);
    expect(await repos.clientes.buscar(novo.id)).toBeNull();
  });
});
