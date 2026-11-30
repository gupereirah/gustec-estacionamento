// A3 – GUSTEC: DER conceitual (notação de Chen / brModelo) e Modelo Lógico (pé-de-galinha)
// Executar: node diagramas/gera_der.js   (a partir de A3_Estacionamento/)
const path = require('path');
const { gerar } = require('../../templates/lib_er');
const out = f => path.join(__dirname, f);

// ---------------------------------------------------------------------------
// 1) DER CONCEITUAL – cardinalidade (min,max) ao lado da entidade indica em
//    quantas ocorrências do relacionamento a entidade participa (convenção Heuser)
// ---------------------------------------------------------------------------
const der = {
  titulo: 'GUSTEC – Diagrama Entidade-Relacionamento (Modelo Conceitual)',
  legenda: 'Notação de Chen (brModelo). (min,max) junto à entidade = número de ocorrências do relacionamento em que uma instância participa.',
  largura: 1560, altura: 1560, deslocY: 430, legendaY: 690,
  nos: {
    cliente: { x: 40,  y: 160, tipo: 'entidade', titulo: 'CLIENTE',
      linhas: ['id', 'nome', 'cpf', 'telefone', 'criado_em'] },
    possui:  { x: 290, y: 190, tipo: 'relacao', titulo: 'possui' },
    veiculo: { x: 460, y: 140, tipo: 'entidade', titulo: 'VEÍCULO',
      linhas: ['id', 'placa', 'modelo', 'cor', 'tipo (carro | moto)', 'pcd', 'criado_em'] },
    realiza: { x: 710, y: 190, tipo: 'relacao', titulo: 'realiza' },
    estadia: { x: 880, y: 110, tipo: 'entidade', titulo: 'ESTADIA',
      linhas: ['id', 'entrada', 'prisma', 'saida', 'valor_cobrado', 'desconto_percentual', 'forma_pagamento', 'status (aberta | fechada |', '   cancelada)', 'motivo_cancelamento'] },
    gera:    { x: 1160, y: 190, tipo: 'relacao', titulo: 'gera' },
    ocorrencia: { x: 1320, y: 110, tipo: 'entidade', titulo: 'OCORRÊNCIA', w: 210,
      linhas: ['id', 'placa', 'tipo (avaria | objeto |', '   vaga | outro)', 'descricao', 'status (aberta | resolvida)', 'aberta_em', 'resolvida_em', 'resolucao'] },
    ocupa:   { x: 920, y: 400, tipo: 'relacao', titulo: 'ocupa' },
    vaga:    { x: 880, y: 500, tipo: 'entidade', titulo: 'VAGA', w: 200,
      linhas: ['id', 'setor', 'numero', 'tipo (carro | moto | pcd)', 'status (livre | ocupada |', '   manutencao)'] },
    aplica:  { x: 640, y: 400, tipo: 'relacao', titulo: 'aplica' },
    tarifa:  { x: 380, y: 470, tipo: 'entidade', titulo: 'TARIFA', w: 220,
      linhas: ['id', 'tipo_veiculo', 'valor_primeira_hora', 'valor_hora_adicional', 'valor_diaria', 'tolerancia_min', 'vigente_desde', 'ativa'] },
  },
  ligacoes: [
    { de: 'cliente', para: 'possui',  rotDe: '(0,n)' },
    { de: 'possui',  para: 'veiculo', rotPara: '(0,1)' },   // veículo avulso não tem cliente
    { de: 'veiculo', para: 'realiza', rotDe: '(0,n)' },
    { de: 'realiza', para: 'estadia', rotPara: '(1,1)' },
    { de: 'estadia', para: 'gera',    rotDe: '(0,n)' },
    { de: 'gera',    para: 'ocorrencia', rotPara: '(0,1)' },   // ocorrência do pátio não tem estadia
    { de: 'estadia', para: 'ocupa',   rotDe: '(1,1)' },
    { de: 'ocupa',   para: 'vaga',    rotPara: '(0,n)' },
    { de: 'estadia', para: 'aplica',  rotDe: '(1,1)' },
    { de: 'aplica',  para: 'tarifa',  rotPara: '(0,n)' },
  ],
};
gerar(der, out('GUSTEC_DER_Conceitual'));

// ---------------------------------------------------------------------------
// 2) MODELO LÓGICO – tabelas, PK, FK e cardinalidades em pé-de-galinha
// ---------------------------------------------------------------------------
const logico = {
  titulo: 'GUSTEC – Modelo Lógico Relacional (3FN)',
  legenda: 'PK sublinhada; FK em itálico. Notação pé-de-galinha: | um, ⟨ muitos. cliente_id NULL = veículo avulso; estadia_id NULL = ocorrência do pátio.',
  largura: 1340, altura: 1340, deslocY: 340, legendaY: 640,
  nos: {
    cliente: { x: 40, y: 120, tipo: 'tabela', titulo: 'cliente', w: 210,
      linhas: ['[PK] id : INTEGER', 'nome : TEXT', 'cpf : TEXT  UNIQUE', 'telefone : TEXT', 'criado_em : TEXT'] },
    veiculo: { x: 330, y: 100, tipo: 'tabela', titulo: 'veiculo', w: 230,
      linhas: ['[PK] id : INTEGER', '[FK] cliente_id : INTEGER  NULL', 'placa : TEXT  UNIQUE', 'modelo : TEXT  NULL', 'cor : TEXT', 'tipo : TEXT  (carro|moto)', 'pcd : INTEGER (0|1)', 'criado_em : TEXT'] },
    estadia: { x: 660, y: 70, tipo: 'tabela', titulo: 'estadia', w: 260,
      linhas: ['[PK] id : INTEGER', '[FK] veiculo_id : INTEGER', '[FK] vaga_id : INTEGER', '[FK] tarifa_id : INTEGER', 'entrada : TEXT', 'prisma : INTEGER  NULL', 'saida : TEXT  NULL', 'valor_cobrado : REAL  NULL', 'desconto_percentual : INTEGER', 'forma_pagamento : TEXT  NULL', 'status : TEXT', 'motivo_cancelamento : TEXT  NULL'] },
    ocorrencia: { x: 1040, y: 90, tipo: 'tabela', titulo: 'ocorrencia', w: 260,
      linhas: ['[PK] id : INTEGER', '[FK] estadia_id : INTEGER  NULL', 'placa : TEXT  NULL', 'tipo : TEXT', 'descricao : TEXT  NULL', 'status : TEXT  (aberta|resolvida)', 'aberta_em : TEXT', 'resolvida_em : TEXT  NULL', 'resolucao : TEXT  NULL'] },
    vaga: { x: 660, y: 420, tipo: 'tabela', titulo: 'vaga', w: 230,
      linhas: ['[PK] id : INTEGER', 'setor : TEXT', 'numero : INTEGER', 'tipo : TEXT  (carro|moto|pcd)', 'status : TEXT', 'UNIQUE (setor, numero)'] },
    tarifa: { x: 330, y: 380, tipo: 'tabela', titulo: 'tarifa', w: 250,
      linhas: ['[PK] id : INTEGER', 'tipo_veiculo : TEXT  (carro|moto)', 'valor_primeira_hora : REAL', 'valor_hora_adicional : REAL', 'valor_diaria : REAL', 'tolerancia_min : INTEGER', 'vigente_desde : TEXT', 'ativa : INTEGER (0|1)'] },
  },
  ligacoes: [
    { de: 'cliente', para: 'veiculo', cfDe: 'um', cfPara: 'muitos', rotDe: '0..1', rotPara: 'N' },
    { de: 'veiculo', para: 'estadia', cfDe: 'um', cfPara: 'muitos', rotDe: '1', rotPara: 'N' },
    { de: 'vaga',    para: 'estadia', cfDe: 'um', cfPara: 'muitos', rotDe: '1', rotPara: 'N' },
    { de: 'tarifa',  para: 'estadia', cfDe: 'um', cfPara: 'muitos', rotDe: '1', rotPara: 'N' },
    { de: 'estadia', para: 'ocorrencia', cfDe: 'um', cfPara: 'muitos', rotDe: '0..1', rotPara: 'N' },
  ],
};
gerar(logico, out('GUSTEC_Modelo_Logico'));
console.log('ok');
