# GUSTEC – Catálogo de Requisitos

GUSTEC – Sistema de Gestão de Estacionamento. Versão 1.3 – 30/11/2026 (inclui cliente avulso e mensalista, três perfis, desconto, ocorrências, prisma e sugestão de marca e modelo). Fonte única para o Documento Técnico e para os diagramas; a coluna "Rastreabilidade" liga cada item aos casos de uso (UC) e às regras de negócio (RN).

## Requisitos Funcionais (RF)

| ID | Requisito | Rastreabilidade |
|---|---|---|
| RF01 | O sistema deve permitir cadastrar, consultar, alterar e excluir **clientes mensalistas**, com nome, CPF e telefone. | UC01 Manter Cliente; RN06, RN07 |
| RF02 | O sistema deve permitir cadastrar, consultar, alterar e excluir **veículos de mensalistas**, com placa, modelo, cor, tipo (carro ou moto) e indicação de PCD, vinculados a um cliente. | UC02 Manter Veículo; RN06, RN07 |
| RF03 | O sistema deve permitir cadastrar, consultar, alterar e excluir **vagas**, com número, setor, tipo (carro, moto ou PCD) e status (livre, ocupada ou em manutenção). | UC03 Manter Vaga; RN02 |
| RF04 | O sistema deve permitir manter a **tabela de tarifas** do cliente avulso por tipo de veículo, com valor da primeira hora, valor da hora adicional, teto da diária e minutos de tolerância. | UC04 Manter Tarifa; RN04, RN05 |
| RF05 | O sistema deve **registrar a entrada** de um veículo a partir da placa, criando uma estadia aberta com data e hora de entrada e alocando uma vaga livre compatível (escolhida pelo supervisor ou, na tela do operador, indicada pelo sistema). A placa de mensalista é reconhecida pelo cadastro; qualquer outra placa entra como **avulso**, informando apenas o tipo do veículo. O **número do prisma** e a **marca e modelo** podem ser informados, mas são opcionais. | UC05 Registrar Entrada; RN01, RN02, RN03, RN09, RN12 |
| RF06 | O sistema deve **registrar a saída** de um veículo e liberar a vaga. Para o avulso, calcula automaticamente o valor devido a partir da tarifa e do tempo de permanência e registra a forma de pagamento, permitindo conceder desconto até o limite do perfil; para o mensalista, a saída não gera cobrança. | UC06 Registrar Saída e Cobrar; RN04, RN05, RN08, RN09, RN10 |
| RF07 | O sistema deve exibir um **painel de ocupação** com o total de vagas livres, ocupadas e em manutenção por setor e por tipo. | UC07 Consultar Ocupação |
| RF08 | O sistema deve permitir **consultar o histórico de estadias** filtrando por placa, cliente ou período, exibindo entrada, saída, vaga e valor cobrado. | UC08 Consultar Histórico |
| RF09 | O sistema deve permitir **cancelar uma estadia aberta** registrando o motivo, sem cobrança, liberando a vaga. | UC09 Cancelar Estadia; RN08 |
| RF10 | O sistema deve permitir ao operador **abrir uma ocorrência** do pátio (avaria no veículo, objeto esquecido, problema na vaga ou outro), informando opcionalmente a placa e uma descrição. | UC10 Abrir Ocorrência; RN06, RN11 |
| RF11 | O sistema deve permitir ao supervisor **consultar as ocorrências e registrar a resolução** de cada uma. | UC11 Tratar Ocorrência; RN11 |
| RF12 | O sistema deve oferecer ao operador uma **tela simplificada**, apenas com entrada, saída e ocorrência, e restringir as demais funções aos perfis Supervisor e Gerente. | UC05, UC06, UC10; RNF01 |
| RF13 | O sistema deve **sugerir marca e modelo** enquanto o usuário digita, para carro e para moto, a partir de um catálogo gravado na aplicação (origem: Tabela FIPE). O campo é opcional na entrada, aceita texto livre e não depende de serviço externo em tempo de execução. | UC05 Registrar Entrada, UC02 Manter Veículo; RNF01 |

## Requisitos Não Funcionais (RNF)

| ID | Categoria | Requisito |
|---|---|---|
| RNF01 | Usabilidade | A interface deve ser web e responsiva, e as operações de entrada e saída de veículo devem ser concluídas em no máximo três interações (tela, preenchimento, confirmação). A tela do operador deve ser utilizável em celular, com botões grandes e sem menus. |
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
| RN04 | Saída de avulso dentro do período de tolerância definido na tarifa (padrão 15 minutos) é isenta de cobrança. | Verificação do cálculo em RF06. |
| RN05 | Após a tolerância, cobra-se a primeira hora integral; cada hora adicional iniciada é cobrada integralmente; o valor de cada período de 24 horas não ultrapassa o teto da diária. | Algoritmo central de RF06 e do diagrama de atividades. |
| RN06 | A placa do veículo é única no sistema e deve seguir o padrão Mercosul (AAA0A00) ou o padrão anterior (AAA0000); o CPF do cliente é único e deve ser válido. | Validação em RF01 e RF02. |
| RN07 | Não é permitido excluir um cliente que possua veículos cadastrados, nem excluir um veículo que possua estadia aberta. | Restringe o Delete em RF01 e RF02. |
| RN08 | Somente estadias com status "aberta" podem receber saída ou cancelamento; estadias "fechada" ou "cancelada" são imutáveis. | Condiciona RF06 e RF09. |
| RN09 | Veículo vinculado a um cliente é de **mensalista** e não paga por estadia (coberta pela mensalidade); veículo sem cliente é **avulso** e paga pela tarifa (RN04 e RN05). | Define em RF05 quem é avulso e, em RF06, se há cobrança. |
| RN10 | O desconto na saída é um percentual inteiro sobre o valor calculado, limitado pelo perfil de quem concede: Operador até 20%, Supervisor até 50% e Gerente até 100% (cortesia). O percentual concedido fica registrado na estadia. | Condiciona o valor cobrado em RF06. |
| RN11 | Toda ocorrência nasce "aberta"; somente ocorrência aberta pode ser resolvida, e a resolução exige um texto. Se a placa informada tiver estadia aberta, a ocorrência fica vinculada a ela. | Condiciona RF10 e RF11. |
| RN12 | O prisma (número colocado no veículo para localizá-lo no pátio) é opcional; quando informado, é um inteiro de 1 a 9999 e não pode estar em dois veículos do pátio ao mesmo tempo. Ao encerrar a estadia, o número volta a ficar disponível. A saída pode ser localizada pela placa ou pelo prisma. | Condiciona RF05 e a busca de RF06. |

## Casos de uso (para o diagrama)

| UC | Nome | Ator | Relações |
|---|---|---|---|
| UC01 | Manter Cliente | Supervisor | |
| UC02 | Manter Veículo | Supervisor | `<<include>>` Validar Placa |
| UC03 | Manter Vaga | Gerente | |
| UC04 | Manter Tarifa | Gerente | |
| UC05 | Registrar Entrada | Operador | `<<include>>` Selecionar Vaga Compatível; `<<extend>>` Registrar Veículo Avulso (quando a placa não tem cadastro) |
| UC06 | Registrar Saída e Cobrar | Operador | `<<include>>` Calcular Valor; `<<extend>>` Aplicar Isenção por Tolerância; `<<extend>>` Conceder Desconto |
| UC07 | Consultar Ocupação | Supervisor | |
| UC08 | Consultar Histórico | Gerente | |
| UC09 | Cancelar Estadia | Gerente | |
| UC10 | Abrir Ocorrência | Operador | |
| UC11 | Tratar Ocorrência | Supervisor | |

Atores: **Operador** (manobrista, usa a tela simplificada), **Supervisor** e **Gerente**, com generalização Gerente → Supervisor → Operador (cada um faz tudo que o anterior faz). Ator secundário: **Relógio do sistema** (fornece data/hora de entrada e saída).
