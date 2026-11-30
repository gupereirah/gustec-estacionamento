-- ============================================================================
-- GUSTEC – Sistema de Gestão de Estacionamento
-- Script de banco de dados (DDL + DML)  |  SGBD: Cloudflare D1 (SQLite)
-- Autor: Gustavo Pereira (RA 826212235) – USJT – Modelagem de Software – A3
-- Versão: 1.3 – 30/11/2026 (veículo avulso, desconto na saída, ocorrências e prisma)
--
-- Execução local:   wrangler d1 execute gustec --local --file=banco/schema.sql
-- Execução remota:  wrangler d1 execute gustec --remote --file=banco/schema.sql
-- Teste rápido:     sqlite3 gustec.db < banco/schema.sql
-- ============================================================================

PRAGMA foreign_keys = ON;

-- ----------------------------------------------------------------------------
-- DDL – remoção em ordem inversa de dependência (permite reexecução)
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS ocorrencia;
DROP TABLE IF EXISTS estadia;
DROP TABLE IF EXISTS tarifa;
DROP TABLE IF EXISTS vaga;
DROP TABLE IF EXISTS veiculo;
DROP TABLE IF EXISTS cliente;

-- ----------------------------------------------------------------------------
-- CLIENTE – mensalista, proprietário de veículos cadastrados
-- ----------------------------------------------------------------------------
CREATE TABLE cliente (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    nome        TEXT    NOT NULL,
    cpf         TEXT    NOT NULL UNIQUE CHECK (length(cpf) = 11),      -- RN06
    telefone    TEXT,
    criado_em   TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- ----------------------------------------------------------------------------
-- VEICULO – de um cliente mensalista ou avulso (sem cliente)
-- ----------------------------------------------------------------------------
CREATE TABLE veiculo (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id  INTEGER,                                               -- NULL = veículo avulso
    placa       TEXT    NOT NULL UNIQUE CHECK (length(placa) = 7),     -- RN06
    modelo      TEXT,                                                  -- marca e modelo; opcional no avulso
    cor         TEXT,
    tipo        TEXT    NOT NULL CHECK (tipo IN ('carro', 'moto')),
    pcd         INTEGER NOT NULL DEFAULT 0 CHECK (pcd IN (0, 1)),
    criado_em   TEXT    NOT NULL DEFAULT (datetime('now')),
    -- RN07: cliente com veículos não pode ser excluído
    FOREIGN KEY (cliente_id) REFERENCES cliente (id) ON DELETE RESTRICT
);

CREATE INDEX idx_veiculo_cliente ON veiculo (cliente_id);

-- ----------------------------------------------------------------------------
-- VAGA – posição física do estacionamento
-- ----------------------------------------------------------------------------
CREATE TABLE vaga (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    setor       TEXT    NOT NULL,
    numero      INTEGER NOT NULL,
    tipo        TEXT    NOT NULL CHECK (tipo IN ('carro', 'moto', 'pcd')),           -- RN03
    status      TEXT    NOT NULL DEFAULT 'livre'
                        CHECK (status IN ('livre', 'ocupada', 'manutencao')),       -- RN02
    UNIQUE (setor, numero)
);

CREATE INDEX idx_vaga_status_tipo ON vaga (status, tipo);

-- ----------------------------------------------------------------------------
-- TARIFA – tabela de preços por tipo de veículo, com vigência
-- ----------------------------------------------------------------------------
CREATE TABLE tarifa (
    id                      INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo_veiculo            TEXT    NOT NULL CHECK (tipo_veiculo IN ('carro', 'moto')),
    valor_primeira_hora     REAL    NOT NULL CHECK (valor_primeira_hora >= 0),      -- RN05
    valor_hora_adicional    REAL    NOT NULL CHECK (valor_hora_adicional >= 0),     -- RN05
    valor_diaria            REAL    NOT NULL CHECK (valor_diaria >= 0),             -- RN05
    tolerancia_min          INTEGER NOT NULL DEFAULT 15 CHECK (tolerancia_min >= 0),-- RN04
    vigente_desde           TEXT    NOT NULL,
    ativa                   INTEGER NOT NULL DEFAULT 1 CHECK (ativa IN (0, 1)),
    UNIQUE (tipo_veiculo, vigente_desde)
);

-- Garante no máximo uma tarifa ativa por tipo de veículo
CREATE UNIQUE INDEX idx_tarifa_ativa ON tarifa (tipo_veiculo) WHERE ativa = 1;

-- ----------------------------------------------------------------------------
-- ESTADIA – permanência de um veículo em uma vaga, cobrada por uma tarifa
-- ----------------------------------------------------------------------------
CREATE TABLE estadia (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    veiculo_id          INTEGER NOT NULL,
    vaga_id             INTEGER NOT NULL,
    tarifa_id           INTEGER NOT NULL,
    entrada             TEXT    NOT NULL DEFAULT (datetime('now')),
    -- RN12: número do prisma colocado no veículo; opcional
    prisma              INTEGER CHECK (prisma IS NULL OR prisma BETWEEN 1 AND 9999),
    saida               TEXT,
    valor_cobrado       REAL    CHECK (valor_cobrado IS NULL OR valor_cobrado >= 0),
    -- RN10: desconto concedido na saída, em % sobre o valor calculado
    desconto_percentual INTEGER NOT NULL DEFAULT 0 CHECK (desconto_percentual BETWEEN 0 AND 100),
    forma_pagamento     TEXT    CHECK (forma_pagamento IS NULL OR forma_pagamento IN
                                ('dinheiro', 'pix', 'cartao_debito', 'cartao_credito')),
    status              TEXT    NOT NULL DEFAULT 'aberta'
                                CHECK (status IN ('aberta', 'fechada', 'cancelada')),  -- RN08
    motivo_cancelamento TEXT,
    -- RN07: veículo com estadia não pode ser excluído
    FOREIGN KEY (veiculo_id) REFERENCES veiculo (id) ON DELETE RESTRICT,
    FOREIGN KEY (vaga_id)    REFERENCES vaga (id)    ON DELETE RESTRICT,
    FOREIGN KEY (tarifa_id)  REFERENCES tarifa (id)  ON DELETE RESTRICT,
    -- Consistência entre status e campos de fechamento
    CHECK (status <> 'fechada'   OR (saida IS NOT NULL AND valor_cobrado IS NOT NULL)),
    CHECK (status <> 'cancelada' OR motivo_cancelamento IS NOT NULL),
    CHECK (status <> 'aberta'    OR (saida IS NULL AND valor_cobrado IS NULL))
);

-- RN01: um veículo só pode ter uma estadia aberta
CREATE UNIQUE INDEX idx_estadia_veiculo_aberta ON estadia (veiculo_id) WHERE status = 'aberta';
-- RN02: uma vaga só pode ter uma estadia aberta
CREATE UNIQUE INDEX idx_estadia_vaga_aberta    ON estadia (vaga_id)    WHERE status = 'aberta';
-- RN12: um prisma só pode estar em um veículo do pátio por vez
CREATE UNIQUE INDEX idx_estadia_prisma_aberta  ON estadia (prisma)     WHERE status = 'aberta' AND prisma IS NOT NULL;
-- Consultas de histórico (RF08) e painel (RF07)
CREATE INDEX idx_estadia_entrada ON estadia (entrada);
CREATE INDEX idx_estadia_status  ON estadia (status);

-- ----------------------------------------------------------------------------
-- OCORRENCIA – fato anormal registrado no pátio (avaria, objeto esquecido etc.)
-- Aberta pelo operador; tratada pelo supervisor (RN11).
-- ----------------------------------------------------------------------------
CREATE TABLE ocorrencia (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    estadia_id    INTEGER,                                             -- NULL = não ligada a uma estadia
    placa         TEXT    CHECK (placa IS NULL OR length(placa) = 7),
    tipo          TEXT    NOT NULL CHECK (tipo IN ('avaria', 'objeto', 'vaga', 'outro')),
    descricao     TEXT,
    status        TEXT    NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta', 'resolvida')),
    aberta_em     TEXT    NOT NULL DEFAULT (datetime('now')),
    resolvida_em  TEXT,
    resolucao     TEXT,
    FOREIGN KEY (estadia_id) REFERENCES estadia (id) ON DELETE RESTRICT,
    -- RN11: ocorrência resolvida tem data e texto de resolução
    CHECK (status <> 'resolvida' OR (resolvida_em IS NOT NULL AND resolucao IS NOT NULL)),
    CHECK (status <> 'aberta'    OR (resolvida_em IS NULL AND resolucao IS NULL))
);

CREATE INDEX idx_ocorrencia_status ON ocorrencia (status, aberta_em);

-- ============================================================================
-- DML – carga inicial de teste (mínimo 3 registros por entidade)
-- Datas e horas em UTC (padrão do SQLite/D1); a aplicação exibe em horário de Brasília.
-- ============================================================================

INSERT INTO cliente (id, nome, cpf, telefone) VALUES
    (1, 'Ana Paula Souza',     '12345678909', '11987650001'),
    (2, 'Bruno Lima Ferreira', '23456789092', '11987650002'),
    (3, 'Carla Mendes Rocha',  '34567890175', '11987650003'),
    (4, 'Diego Santos Alves',  '45678901249', NULL);

-- Veículos 1 a 5 são de mensalistas; 6 a 8 são avulsos (entraram só com placa e tipo;
-- o operador informou a marca e o modelo do 6, que são opcionais)
INSERT INTO veiculo (id, cliente_id, placa, modelo, cor, tipo, pcd) VALUES
    (1, 1,    'ABC1D23', 'Fiat Argo',        'Prata',    'carro', 0),
    (2, 1,    'DEF4E56', 'Honda CG 160',     'Preta',    'moto',  0),
    (3, 2,    'GHI7F89', 'Toyota Corolla',   'Branco',   'carro', 0),
    (4, 3,    'JKL0G12', 'Chevrolet Onix',   'Azul',     'carro', 1),
    (5, 4,    'MNO3H45', 'Yamaha Fazer 250', 'Vermelha', 'moto',  0),
    (6, NULL, 'PQR6I78', 'Hyundai HB20',    NULL,       'carro', 0),
    (7, NULL, 'STU9J01', NULL,               NULL,       'carro', 0),
    (8, NULL, 'VWX2K34', NULL,               NULL,       'moto',  0);

INSERT INTO vaga (id, setor, numero, tipo, status) VALUES
    (1, 'A', 1, 'carro', 'ocupada'),
    (2, 'A', 2, 'carro', 'livre'),
    (3, 'A', 3, 'carro', 'livre'),
    (4, 'A', 4, 'pcd',   'livre'),
    (5, 'B', 1, 'moto',  'ocupada'),
    (6, 'B', 2, 'moto',  'livre'),
    (7, 'B', 3, 'moto',  'manutencao'),
    (8, 'C', 1, 'carro', 'livre');

INSERT INTO tarifa (id, tipo_veiculo, valor_primeira_hora, valor_hora_adicional, valor_diaria,
                    tolerancia_min, vigente_desde, ativa) VALUES
    (1, 'carro', 10.00, 5.00, 40.00, 15, '2026-01-01', 0),   -- tarifa antiga (histórico)
    (2, 'carro', 12.00, 6.00, 45.00, 15, '2026-07-01', 1),
    (3, 'moto',   6.00, 3.00, 20.00, 15, '2026-07-01', 1);

INSERT INTO estadia (id, veiculo_id, vaga_id, tarifa_id, entrada, saida, valor_cobrado,
                     desconto_percentual, forma_pagamento, status, motivo_cancelamento) VALUES
    -- avulso, 2h10 (08:00 às 10:10 em Brasília) → 1ª hora 12 + 2 adicionais 12 = 24
    (1, 6, 2, 2, '2026-11-20 11:00:00', '2026-11-20 13:10:00', 24.00,  0, 'pix',            'fechada',   NULL),
    -- avulso, 10 min, dentro da tolerância → isenta (RN04)
    (2, 7, 3, 2, '2026-11-21 17:00:00', '2026-11-21 17:10:00',  0.00,  0, NULL,             'fechada',   NULL),
    -- avulso, 26h → 1 diária (45) + 2h (12 + 6) = 63, limitada pela diária por período de 24h
    (3, 7, 8, 2, '2026-11-22 12:00:00', '2026-11-23 14:00:00', 63.00,  0, 'cartao_credito', 'fechada',   NULL),
    -- cancelada: operador registrou a placa errada
    (4, 8, 6, 3, '2026-11-25 21:30:00', NULL, NULL,                    0, NULL,             'cancelada', 'Placa registrada incorretamente'),
    -- mensalista, 3h → sem cobrança por estadia (RN09)
    (5, 3, 2, 2, '2026-11-26 12:00:00', '2026-11-26 15:00:00',  0.00,  0, NULL,             'fechada',   NULL),
    -- avulso, 1h30 → 12 + 6 = 18, com 10% de desconto (RN10) → 16,20
    (8, 6, 3, 2, '2026-11-27 13:00:00', '2026-11-27 14:30:00', 16.20, 10, 'dinheiro',       'fechada',   NULL);

-- Estadias abertas, com entrada relativa ao momento da carga (coerentes com as vagas 1 e 5 ocupadas)
INSERT INTO estadia (id, veiculo_id, vaga_id, tarifa_id, entrada, prisma, status) VALUES
    (6, 1, 1, 2, datetime('now', '-3 hours', '-20 minutes'), 12,   'aberta'),   -- mensalista, prisma 12
    (7, 8, 5, 3, datetime('now', '-2 hours', '-10 minutes'), NULL, 'aberta');   -- avulso (moto), sem prisma

INSERT INTO ocorrencia (id, estadia_id, placa, tipo, descricao, status, aberta_em, resolvida_em, resolucao) VALUES
    (1, 3,    'STU9J01', 'objeto', 'Guarda-chuva esquecido no banco traseiro',
        'resolvida', '2026-11-23 14:05:00', '2026-11-24 12:00:00', 'Objeto devolvido ao cliente'),
    (2, NULL, NULL,      'vaga',   'Vaga B-3 com vazamento de óleo no piso',
        'resolvida', '2026-11-24 13:00:00', '2026-11-24 13:30:00', 'Vaga colocada em manutenção'),
    (3, 6,    'ABC1D23', 'avaria', 'Risco na porta dianteira esquerda, já existente na entrada',
        'aberta',    datetime('now', '-3 hours'), NULL, NULL);

-- ============================================================================
-- Consultas de verificação (opcionais)
-- ============================================================================
-- SELECT v.placa, c.nome, s.setor || '-' || s.numero AS vaga, e.entrada
--   FROM estadia e JOIN veiculo v ON v.id = e.veiculo_id
--   LEFT JOIN cliente c ON c.id = v.cliente_id JOIN vaga s ON s.id = e.vaga_id
--  WHERE e.status = 'aberta';
-- SELECT setor, tipo, status, COUNT(*) FROM vaga GROUP BY setor, tipo, status;
