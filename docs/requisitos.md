# SGE – Catálogo de Requisitos

Sistema de Gestão de Estacionamento (SGE). Versão 1.0 – 28/09/2026. Fonte única para o Documento Técnico e para os diagramas; a coluna "Rastreabilidade" liga cada item aos casos de uso (UC) e às regras de negócio (RN).

## Requisitos Funcionais (RF)

| ID | Requisito | Rastreabilidade |
|---|---|---|
| RF01 | O sistema deve permitir cadastrar, consultar, alterar e excluir **clientes**, com nome, CPF e telefone. | UC01 Manter Cliente; RN06 |
| RF02 | O sistema deve permitir cadastrar, consultar, alterar e excluir **veículos**, com placa, modelo, cor, tipo (carro ou moto) e indicação de PCD, sempre vinculados a um cliente. | UC02 Manter Veículo; RN06, RN07 |
| RF03 | O sistema deve permitir cadastrar, consultar, alterar e excluir **vagas**, com número, setor, tipo (carro, moto ou PCD) e status (livre, ocupada ou em manutenção). | UC03 Manter Vaga; RN02 |
| RF04 | O sistema deve permitir manter a **tabela de tarifas** por tipo de veículo, com valor da primeira hora, valor da hora adicional, teto da diária e minutos de tolerância. | UC04 Manter Tarifa; RN04, RN05 |
| RF05 | O sistema deve **registrar a entrada** de um veículo, criando uma estadia aberta com data e hora de entrada e alocando uma vaga livre compatível com o tipo do veículo. | UC05 Registrar Entrada; RN01, RN02, RN03 |
| RF06 | O sistema deve **registrar a saída** de um veículo, calculando automaticamente o valor devido a partir da tarifa vigente e do tempo de permanência, registrando a forma de pagamento e liberando a vaga. | UC06 Registrar Saída e Cobrar; RN04, RN05, RN08 |
| RF07 | O sistema deve exibir um **painel de ocupação** com o total de vagas livres, ocupadas e em manutenção por setor e por tipo. | UC07 Consultar Ocupação |
| RF08 | O sistema deve permitir **consultar o histórico de estadias** filtrando por placa, cliente ou período, exibindo entrada, saída, vaga e valor cobrado. | UC08 Consultar Histórico |
| RF09 | O sistema deve permitir **cancelar uma estadia aberta** registrando o motivo, sem cobrança, liberando a vaga. | UC09 Cancelar Estadia; RN08 |

## Requisitos Não Funcionais (RNF)

| ID | Categoria | Requisito |
|---|---|---|
| RNF01 | Usabilidade | A interface deve ser web e responsiva, e as operações de entrada e saída de veículo devem ser concluídas em no máximo três interações (tela, preenchimento, confirmação). |
| RNF02 | Desempenho | O registro de entrada ou de saída deve ser confirmado em até 2 segundos em condições normais de rede, e as listagens devem ser paginadas a cada 50 registros. |
| RNF03 | Segurança | Toda validação de dados deve ocorrer no servidor; o acesso ao banco deve usar exclusivamente consultas parametrizadas (prepared statements); o tráfego deve ser servido apenas por HTTPS. |
| RNF04 | Manutenibilidade | O código deve separar rotas de interface (`src/routes`), acesso a dados (`src/lib/server/db`) e regras de negócio (`src/lib/server/tarifa`); o cálculo de cobrança deve possuir testes automatizados. |
| RNF05 | Plataforma / Portabilidade | A aplicação deve executar no Cloudflare Workers com banco Cloudflare D1 e também localmente com `wrangler dev`, usando o mesmo script SQL de criação e carga. |
| RNF06 | Integridade | O esquema deve aplicar chaves estrangeiras e restrições de unicidade no banco, e as operações de entrada e saída devem ser atômicas (transação ou lote D1). |

## Regras de Negócio (RN)

| ID | Regra | Impacto no fluxo |
|---|---|---|
| RN01 | Um veículo não pode ter mais de uma estadia com status "aberta" ao mesmo tempo. | Bloqueia RF05 se já houver estadia aberta para a placa. |
| RN02 | Somente vagas com status "livre" podem receber um veículo; vagas "ocupada" ou "em manutenção" são recusadas. | Filtra as vagas oferecidas em RF05. |
| RN03 | O tipo da vaga deve ser compatível com o veículo: moto só em vaga de moto, carro em vaga de carro, e vaga PCD somente para veículo marcado como PCD. | Filtra as vagas oferecidas em RF05. |
| RN04 | Saída dentro do período de tolerância definido na tarifa (padrão 15 minutos) é isenta de cobrança. | Primeira verificação do cálculo em RF06. |
| RN05 | Após a tolerância, cobra-se a primeira hora integral; cada hora adicional iniciada é cobrada integralmente; o valor de cada período de 24 horas não ultrapassa o teto da diária. | Algoritmo central de RF06 e do diagrama de atividades. |
| RN06 | A placa do veículo é única no sistema e deve seguir o padrão Mercosul (AAA0A00) ou o padrão anterior (AAA0000); o CPF do cliente é único e deve ser válido. | Validação em RF01 e RF02. |
| RN07 | Não é permitido excluir um cliente que possua veículos cadastrados, nem excluir um veículo que possua estadia aberta. | Restringe o Delete em RF01 e RF02. |
| RN08 | Somente estadias com status "aberta" podem receber saída ou cancelamento; estadias "fechada" ou "cancelada" são imutáveis. | Condiciona RF06 e RF09. |

## Casos de uso (para o diagrama)

| UC | Nome | Ator | Relações |
|---|---|---|---|
| UC01 | Manter Cliente | Operador | |
| UC02 | Manter Veículo | Operador | `<<include>>` Validar Placa |
| UC03 | Manter Vaga | Gerente | |
| UC04 | Manter Tarifa | Gerente | |
| UC05 | Registrar Entrada | Operador | `<<include>>` Selecionar Vaga Compatível; `<<extend>>` Cadastrar Veículo na Hora (quando a placa não existe) |
| UC06 | Registrar Saída e Cobrar | Operador | `<<include>>` Calcular Valor; `<<extend>>` Aplicar Isenção por Tolerância |
| UC07 | Consultar Ocupação | Operador, Gerente | |
| UC08 | Consultar Histórico | Gerente | |
| UC09 | Cancelar Estadia | Gerente | |

Atores: **Operador** (portaria) e **Gerente**, com generalização Gerente → Operador (o gerente faz tudo que o operador faz). Ator secundário: **Relógio do sistema** (fornece data/hora de entrada e saída).
