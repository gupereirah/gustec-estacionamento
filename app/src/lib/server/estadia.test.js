import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarD1Fake } from './d1_fake.js';
import { repositorios } from './db.js';
import { ServicoEstadia } from './estadia.js';

// Roda contra o script real do banco (DDL + carga inicial).
const schema = readFileSync(resolve(process.cwd(), '../banco/schema.sql'), 'utf8');

// Carga inicial (banco/schema.sql):
// - Mensalistas: ABC1D23 (carro, no pátio, vaga 1), DEF4E56 (moto), GHI7F89 (carro),
//   JKL0G12 (carro PCD), MNO3H45 (moto).
// - Avulsos: PQR6I78 e STU9J01 (carros, fora), VWX2K34 (moto, no pátio, vaga 5).
// - Vagas livres: 2, 3 e 8 (carro), 4 (PCD), 6 (moto). Vaga 7 (moto) em manutenção.
// - Estadias abertas: 6 (ABC1D23) e 7 (VWX2K34).

let db, repos, agora, servico;

beforeEach(() => {
  db = criarD1Fake(schema);
  repos = repositorios(db);
  agora = new Date('2026-11-30T12:00:00Z');
  servico = new ServicoEstadia(db, () => agora);
});

const rejeita = (promessa, codigo) => expect(promessa).rejects.toMatchObject({ name: 'ErroNegocio', codigo });

describe('ServicoEstadia.registrarEntrada (UC05)', () => {
  it('mensalista: abre a estadia com a tarifa ativa e ocupa a vaga', async () => {
    const e = await servico.registrarEntrada('ghi-7f89', 2);
    expect(e).toMatchObject({ placa: 'GHI7F89', vaga_id: 2, tarifa_id: 2, status: 'aberta', entrada: '2026-11-30 12:00:00' });
    expect(e.cliente).toBe('Bruno Lima Ferreira');
    expect((await repos.vagas.buscar(2)).status).toBe('ocupada');
  });

  it('avulso novo: registra o veículo só com placa e tipo, sem cliente', async () => {
    const e = await servico.registrarEntrada('zzz9z99', 6, { tipo: 'moto' });
    expect(e).toMatchObject({ placa: 'ZZZ9Z99', tipo_veiculo: 'moto', cliente_id: null, cliente: null, tarifa_id: 3 });
    expect(await repos.veiculos.buscarPorPlaca('ZZZ9Z99')).toMatchObject({ cliente_id: null, modelo: null, tipo: 'moto', pcd: 0 });
  });

  it('avulso que volta: a placa já existe e entra sem informar o tipo', async () => {
    const e = await servico.registrarEntrada('PQR6I78', 3);
    expect(e).toMatchObject({ placa: 'PQR6I78', cliente_id: null, status: 'aberta' });
  });

  it('avulso novo sem tipo é recusado e nada é gravado', async () => {
    await rejeita(servico.registrarEntrada('ZZZ9Z99', 2), 'TIPO_AVULSO');
    await rejeita(servico.registrarEntrada('ZZZ9Z99', 2, { tipo: 'caminhao' }), 'TIPO_AVULSO');
    expect(await repos.veiculos.buscarPorPlaca('ZZZ9Z99')).toBeNull();
  });

  it('avulso novo em vaga incompatível não deixa veículo órfão', async () => {
    await rejeita(servico.registrarEntrada('ZZZ9Z99', 6, { tipo: 'carro' }), 'RN03'); // carro em vaga de moto
    await rejeita(servico.registrarEntrada('ZZZ9Z99', 4, { tipo: 'carro' }), 'RN03'); // carro comum em vaga PCD
    expect(await repos.veiculos.buscarPorPlaca('ZZZ9Z99')).toBeNull();
    const e = await servico.registrarEntrada('ZZZ9Z99', 4, { tipo: 'carro', pcd: true });
    expect(e.tipo_vaga).toBe('pcd');
  });

  it('placa inválida', async () => {
    await rejeita(servico.registrarEntrada('XX', 2), 'PLACA');
  });

  it('RN01: veículo com estadia aberta não entra de novo (mensalista ou avulso)', async () => {
    await rejeita(servico.registrarEntrada('ABC1D23', 2), 'RN01');
    await rejeita(servico.registrarEntrada('VWX2K34', 6), 'RN01');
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

  it('prepararEntrada devolve o veículo (ou null) e as vagas livres', async () => {
    const mensalista = await servico.prepararEntrada('GHI7F89');
    expect(mensalista.veiculo.cliente).toBe('Bruno Lima Ferreira');
    expect(mensalista.vagas.map((v) => v.id)).toEqual([4, 2, 3, 6, 8]); // PCD primeiro
    const estacionado = await servico.prepararEntrada('ABC1D23');
    expect(estacionado).toMatchObject({ jaEstacionado: true, vagas: [] });
    const novo = await servico.prepararEntrada('ZZZ9Z99');
    expect(novo.veiculo).toBeNull();
    expect(novo.vagas).toHaveLength(5);
  });
});

describe('ServicoEstadia.registrarSaida (UC06)', () => {
  it('avulso: calcula o valor, fecha a estadia e libera a vaga', async () => {
    const aberta = await servico.registrarEntrada('PQR6I78', 2);
    agora = new Date('2026-11-30T14:10:00Z'); // 2h10 depois
    const fechada = await servico.registrarSaida(aberta.id, 'pix');
    expect(fechada).toMatchObject({ status: 'fechada', valor_cobrado: 24, forma_pagamento: 'pix', saida: '2026-11-30 14:10:00' });
    expect((await repos.vagas.buscar(2)).status).toBe('livre');
  });

  it('RN09: mensalista sai sem cobrança, qualquer que seja a permanência', async () => {
    const aberta = await servico.registrarEntrada('GHI7F89', 2);
    agora = new Date('2026-12-01T18:00:00Z'); // 30 horas depois
    const previa = await servico.previaSaida(aberta.id);
    expect(previa).toMatchObject({ mensalista: true, valor: 0, minutos: 1800 });
    const fechada = await servico.registrarSaida(aberta.id, 'pix');
    expect(fechada).toMatchObject({ status: 'fechada', valor_cobrado: 0, forma_pagamento: null });
  });

  it('RN04: avulso dentro da tolerância sai com valor zero e sem forma de pagamento', async () => {
    const aberta = await servico.registrarEntrada('PQR6I78', 2);
    agora = new Date('2026-11-30T12:10:00Z');
    const fechada = await servico.registrarSaida(aberta.id, '');
    expect(fechada).toMatchObject({ status: 'fechada', valor_cobrado: 0, forma_pagamento: null });
  });

  it('avulso: exige forma de pagamento válida quando há valor a cobrar', async () => {
    const aberta = await servico.registrarEntrada('PQR6I78', 2);
    agora = new Date('2026-11-30T13:00:00Z');
    await rejeita(servico.registrarSaida(aberta.id, ''), 'PAGAMENTO');
    await rejeita(servico.registrarSaida(aberta.id, 'cheque'), 'PAGAMENTO');
    expect((await repos.estadias.buscar(aberta.id)).status).toBe('aberta');
  });

  it('usa a tarifa gravada na entrada, mesmo que outra versão passe a valer depois', async () => {
    const aberta = await servico.registrarEntrada('PQR6I78', 2);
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
    await servico.cancelar(6, 'Placa registrada incorretamente');
    expect(await repos.estadias.buscar(6)).toMatchObject({
      status: 'cancelada', valor_cobrado: null, motivo_cancelamento: 'Placa registrada incorretamente'
    });
    expect((await repos.vagas.buscar(1)).status).toBe('livre');
  });

  it('motivo é obrigatório e só estadia aberta pode ser cancelada (RN08)', async () => {
    await rejeita(servico.cancelar(6, '  '), 'MOTIVO');
    await rejeita(servico.cancelar(1, 'Teste de cancelamento'), 'RN08');
  });
});

describe('ServicoEstadia.painelOcupacao (UC07)', () => {
  it('totaliza por setor e tipo', async () => {
    const painel = await servico.painelOcupacao();
    expect(painel).toContainEqual({ setor: 'A', tipo: 'carro', livres: 2, ocupadas: 1, manutencao: 0, total: 3 });
    expect(painel).toContainEqual({ setor: 'B', tipo: 'moto', livres: 1, ocupadas: 1, manutencao: 1, total: 3 });
  });

  it('mapa traz a placa de quem ocupa cada vaga', async () => {
    const mapa = await repos.vagas.mapa();
    expect(mapa).toHaveLength(8);
    expect(mapa.find((v) => v.id === 1)).toMatchObject({ status: 'ocupada', placa: 'ABC1D23', estadia_id: 6 });
    expect(mapa.find((v) => v.id === 2)).toMatchObject({ status: 'livre', placa: null });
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
    await expect(repos.veiculos.excluir(6)).rejects.toThrow(/FOREIGN KEY/); // avulso com histórico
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

describe('Prisma e marca/modelo na entrada (RN12 e RF13) – ambos opcionais', () => {
  it('sem prisma e sem modelo a entrada segue normalmente', async () => {
    const e = await servico.registrarEntrada('zzz9z99', 2, { tipo: 'carro' });
    expect(e).toMatchObject({ prisma: null, modelo: null, status: 'aberta' });
  });

  it('grava o prisma na estadia e a marca/modelo no veículo avulso novo', async () => {
    const e = await servico.registrarEntrada('zzz9z99', 2, { tipo: 'carro' }, { prisma: '37', modelo: '  Volkswagen   Gol ' });
    expect(e).toMatchObject({ prisma: 37, modelo: 'Volkswagen Gol' });
  });

  it('RN12: recusa prisma que já está em outro veículo do pátio', async () => {
    // carga inicial: o prisma 12 está no ABC1D23
    await rejeita(servico.registrarEntrada('ghi7f89', 2, null, { prisma: 12 }), 'RN12');
    expect((await repos.vagas.buscar(2)).status).toBe('livre');
  });

  it('RN12: recusa prisma que não é um número de 1 a 9999', async () => {
    await rejeita(servico.registrarEntrada('ghi7f89', 2, null, { prisma: 'A1' }), 'RN12');
    await rejeita(servico.registrarEntrada('ghi7f89', 2, null, { prisma: '0' }), 'RN12');
    await rejeita(servico.registrarEntrada('ghi7f89', 2, null, { prisma: '12345' }), 'RN12');
  });

  it('RN12: o prisma volta a ficar disponível depois da saída', async () => {
    await servico.registrarSaida(6, null); // mensalista com o prisma 12 sai
    const e = await servico.registrarEntrada('ghi7f89', 2, null, { prisma: 12 });
    expect(e.prisma).toBe(12);
  });

  it('RN12: o índice único do banco barra o prisma repetido mesmo sem passar pelo serviço', async () => {
    await expect(repos.estadias.abrir(3, 2, 2, '2026-11-30 12:00:00', 12)).rejects.toThrow(/estadia\.prisma/);
  });

  it('completa o modelo do avulso que ainda não tem, sem sobrescrever o de quem já tem', async () => {
    await servico.registrarEntrada('stu9j01', 2, null, { modelo: 'Renault Kwid' });
    expect((await repos.veiculos.buscarPorPlaca('STU9J01')).modelo).toBe('Renault Kwid');
    await servico.registrarEntrada('ghi7f89', 3, null, { modelo: 'Outro Modelo' });
    expect((await repos.veiculos.buscarPorPlaca('GHI7F89')).modelo).toBe('Toyota Corolla');
  });

  it('entrada rápida do operador repassa prisma e modelo', async () => {
    const e = await servico.registrarEntradaRapida('zzz9z99', { tipo: 'moto' }, { prisma: 5, modelo: 'Honda Biz 125' });
    expect(e).toMatchObject({ prisma: 5, modelo: 'Honda Biz 125', tipo_veiculo: 'moto' });
  });

  it('a saída localiza o veículo pela placa ou pelo número do prisma', async () => {
    expect((await servico.localizarAberta('12')).placa).toBe('ABC1D23');
    expect((await servico.localizarAberta('vwx-2k34')).id).toBe(7);
    await rejeita(servico.localizarAberta('99'), 'RN08');
    await rejeita(servico.localizarAberta('GHI7F89'), 'RN08');
    await rejeita(servico.localizarAberta('xx'), 'PLACA');
  });
});
