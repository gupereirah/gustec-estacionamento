# GUSTEC – Engenharia de Banco de Dados

Fonte para a seção "Engenharia de Dados" do Documento Técnico. Script físico em `banco/schema.sql`; diagramas em `diagramas/GUSTEC_DER_Conceitual.*` e `diagramas/GUSTEC_Modelo_Logico.*`.

## 1. Justificativa do SGBD

| Critério | Decisão |
|---|---|
| Abordagem | Relacional. O domínio tem relações claras (Estadia liga Veículo, Vaga e Tarifa) e exige integridade transacional na entrada e na saída. |
| SGBD | **Cloudflare D1**, banco relacional gerenciado baseado em **SQLite**. Aceita DDL padrão SQL com chaves primárias, estrangeiras, `CHECK`, índices parciais e transações. |
| Por que D1 | Integra-se nativamente ao SvelteKit publicado no Cloudflare Workers (binding `platform.env.DB`), sem servidor de banco para instalar. O mesmo script roda localmente com `wrangler dev` e no `sqlite3`, o que garante a demonstração em laboratório sem internet. |
| Limitação conhecida | D1 não possui `BEGIN/COMMIT` explícito na API; a atomicidade de entrada e saída é obtida com `db.batch([...])`, que executa as instruções em uma transação implícita. |

## 2. Modelo conceitual (DER)

Entidades e relacionamentos, com cardinalidade (min,max) na convenção de Heuser/brModelo (o par ao lado da entidade indica em quantas ocorrências do relacionamento uma instância participa):

| Entidade A | (min,max) | Relacionamento | (min,max) | Entidade B | Leitura |
|---|---|---|---|---|---|
| CLIENTE | (0,n) | possui | (0,1) | VEÍCULO | Um cliente (mensalista) possui zero ou muitos veículos; um veículo pertence a no máximo um cliente. Veículo sem cliente é avulso. |
| VEÍCULO | (0,n) | realiza | (1,1) | ESTADIA | Um veículo realiza zero ou muitas estadias; uma estadia é de exatamente um veículo. |
| VAGA | (0,n) | recebe (ocupa) | (1,1) | ESTADIA | Uma vaga recebe zero ou muitas estadias ao longo do tempo; uma estadia ocupa exatamente uma vaga. |
| TARIFA | (0,n) | aplica-se | (1,1) | ESTADIA | Uma tarifa aplica-se a zero ou muitas estadias; uma estadia usa exatamente uma tarifa (a vigente no momento da entrada). |
| ESTADIA | (0,n) | gera | (0,1) | OCORRÊNCIA | Uma estadia gera zero ou muitas ocorrências; uma ocorrência refere-se a no máximo uma estadia (a do pátio, sem veículo, não tem estadia). |

Atributos por entidade estão no diagrama e no modelo lógico abaixo.

## 3. Modelo lógico

| Tabela | Colunas (PK sublinhada no diagrama, FK em itálico) |
|---|---|
| cliente | **id**, nome, cpf (único), telefone, criado_em |
| veiculo | **id**, *cliente_id* → cliente (opcional: nulo = avulso), placa (única), modelo (marca e modelo; opcional no avulso), cor, tipo {carro, moto}, pcd {0,1}, criado_em |
| vaga | **id**, setor, numero, tipo {carro, moto, pcd}, status {livre, ocupada, manutencao}; único (setor, numero) |
| tarifa | **id**, tipo_veiculo {carro, moto}, valor_primeira_hora, valor_hora_adicional, valor_diaria, tolerancia_min, vigente_desde, ativa {0,1}; único (tipo_veiculo, vigente_desde) |
| estadia | **id**, *veiculo_id* → veiculo, *vaga_id* → vaga, *tarifa_id* → tarifa, entrada, prisma (opcional, RN12), saida, valor_cobrado, desconto_percentual (RN10), forma_pagamento, status {aberta, fechada, cancelada}, motivo_cancelamento |
| ocorrencia | **id**, *estadia_id* → estadia (opcional), placa (opcional, a informada pelo operador), tipo {avaria, objeto, vaga, outro}, descricao, status {aberta, resolvida}, aberta_em, resolvida_em, resolucao |

Todas as FKs usam `ON DELETE RESTRICT`, implementando a RN07 no próprio banco.

## 4. Comprovação de normalização

**1FN.** Todas as colunas são atômicas. Não há grupos repetitivos: os veículos de um cliente não ficam em colunas `veiculo1`, `veiculo2`, mas em linhas da tabela `veiculo`; as estadias de um veículo ficam em linhas de `estadia`. Cada tabela tem chave primária.

**2FN.** Todas as chaves primárias são simples (`id`), logo não existe dependência parcial de chave composta. Os únicos identificadores compostos são restrições `UNIQUE` (`vaga(setor, numero)` e `tarifa(tipo_veiculo, vigente_desde)`), e nenhum atributo depende de apenas parte deles.

**3FN.** Não há dependência transitiva entre atributos não chave. Os pontos em que ela poderia surgir e como foram evitados:

| Risco de transitividade | Solução adotada |
|---|---|
| Guardar `nome_cliente` em `veiculo` (dependeria de `cliente_id`, não de `veiculo.id`). | `veiculo` guarda apenas `cliente_id`; o nome é obtido por junção. |
| Guardar `placa` ou `tipo_veiculo` em `estadia`. | `estadia` guarda apenas `veiculo_id`. |
| Guardar `setor` e `numero` da vaga em `estadia`. | `estadia` guarda apenas `vaga_id`. |
| Guardar `valor_primeira_hora`, `valor_hora_adicional` e `tolerancia_min` em `estadia` para "congelar" o preço usado. | `estadia` guarda `tarifa_id`; a tabela `tarifa` tem versionamento por `vigente_desde` e `ativa`, então a tarifa antiga permanece íntegra e o valor histórico é reproduzível sem copiar colunas. |
| `valor_cobrado` em `estadia` é derivável de entrada, saída e tarifa. | É mantido como **atributo derivado persistido** deliberadamente: o valor efetivamente pago é um fato do negócio (pode receber desconto ou correção manual futura) e precisa constar no recibo e no histórico sem recálculo. Esta é uma exceção documentada, prática comum em sistemas financeiros. |

**Chaves e índices.** Chaves estrangeiras com `RESTRICT`; índices em todas as FKs de `estadia` e `veiculo`; índices parciais únicos em `estadia(veiculo_id) WHERE status = 'aberta'` e `estadia(vaga_id) WHERE status = 'aberta'` garantem no banco as regras RN01 e RN02; índice parcial `tarifa(tipo_veiculo) WHERE ativa = 1` garante uma única tarifa vigente por tipo.

## 5. Regras de negócio implementadas no esquema

| RN | Mecanismo no `schema.sql` |
|---|---|
| RN01 | Índice único parcial `idx_estadia_veiculo_aberta` |
| RN02 | Índice único parcial `idx_estadia_vaga_aberta` + `CHECK` do status da vaga |
| RN03 | `CHECK` dos domínios de `vaga.tipo` e `veiculo.tipo`; compatibilidade validada na aplicação |
| RN04, RN05 | Colunas `tolerancia_min`, `valor_primeira_hora`, `valor_hora_adicional`, `valor_diaria` com `CHECK >= 0`; cálculo na aplicação (`src/lib/server/tarifa.js`) |
| RN06 | `UNIQUE` + `CHECK(length)` em `cpf` e `placa`; formato validado na aplicação |
| RN07 | `FOREIGN KEY ... ON DELETE RESTRICT` |
| RN08 | `CHECK` que amarra `status` aos campos `saida`, `valor_cobrado` e `motivo_cancelamento` |
| RN09 | `veiculo.cliente_id` opcional: preenchido = mensalista, nulo = avulso; a isenção é aplicada na aplicação (`src/lib/server/estadia.js`) |

## 6. Carga inicial (DML)

| Tabela | Registros | Observação |
|---|---|---|
| cliente | 4 | um sem telefone |
| veiculo | 8 | 5 de mensalistas (carros, motos e um PCD) e 3 avulsos |
| vaga | 8 | setores A, B e C; vagas livres, ocupadas e uma em manutenção |
| tarifa | 3 | uma antiga inativa (histórico) e duas vigentes (carro e moto) |
| estadia | 7 | 4 fechadas (avulso normal, avulso isento por tolerância, avulso com diária, mensalista sem cobrança), 1 cancelada, 2 abertas |

Verificado em 28/09/2026 com `sqlite3`: script executa sem erros, `PRAGMA foreign_key_check` vazio, e os testes de violação de RN01, RN07 e tarifa duplicada são rejeitados pelo banco.
