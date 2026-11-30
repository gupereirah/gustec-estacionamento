# GUSTEC – Sistema de Gestão de Estacionamento

Trabalho final (A3) de Modelagem de Software – USJT – 2026/2 – prof. Claudio Boghi.
Aluno: Gustavo Pereira (RA 826212235). Trabalho individual.

Aplicação web que registra a entrada e a saída de veículos em um estacionamento, aloca vagas
compatíveis, calcula o valor pela tabela de tarifas e mantém o histórico de estadias.

- **Avulso:** entra só com a placa (informando se é carro ou moto) e paga pela tarifa na saída.
- **Mensalista:** tem cadastro de cliente e de veículos e não paga por estadia.

**Aplicação publicada:** https://a3-estacionamento-gustavo.gustec.workers.dev (Cloudflare Workers + D1)

## Conteúdo

| Pasta ou arquivo | O que é |
|---|---|
| `app/` | Código-fonte: SvelteKit (JavaScript) para Cloudflare Workers |
| `banco/schema.sql` | Script do banco: DDL + DML de carga inicial (Cloudflare D1 / SQLite) |
| `banco/gera_catalogo_modelos.js` | Importa marcas e modelos da Tabela FIPE (API pública) para o catálogo da aplicação; só precisa ser rodado para atualizar o catálogo |
| `diagramas/` | Diagramas UML e de dados em `.drawio`, `.svg` e `.png` |
| `docs/requisitos.md` | Catálogo de requisitos (RF, RNF, RN) e casos de uso |
| `docs/modelo_dados.md` | Justificativa do SGBD, modelo lógico e prova de 3FN |
| `entrega/` | Os arquivos enviados na A3: Documento Técnico (PDF) e cópia do script SQL |

## Como executar

Requisitos: Node.js 22 ou superior. Não é preciso instalar banco de dados nem ter conta no
Cloudflare: o `wrangler` cria um D1 local em arquivo SQLite.

```bash
cd app
npm install
npm run db:local   # executa ../banco/schema.sql no D1 local (tabelas + carga inicial)
npm run dev        # abre em http://localhost:5173
```

Para simular o ambiente do Cloudflare Workers: `npm run build && npx wrangler dev`.
Para voltar o banco ao estado inicial, rode `npm run db:local` de novo.

Testes automatizados (cálculo da tarifa, validações e regras de entrada e saída):

```bash
npm test
```

## Como usar

O sistema abre no perfil Operador. O perfil é trocado no alternador (no topo da tela do operador ou no rodapé do menu lateral). Não há login; ver limitações no documento técnico.

| Perfil | Funções |
|---|---|
| Operador | Manobrista. Tela simplificada (`/operador`): entrada, saída com desconto de até 20% e abertura de ocorrência |
| Supervisor | Tudo do Operador, mais painel de ocupação, clientes mensalistas e seus veículos, e tratamento das ocorrências |
| Gerente | Tudo do Supervisor, mais vagas, tarifas, histórico e cancelamento de estadia |

Placas da carga inicial para testar:

- Mensalistas: `ABC1D23` (no pátio), `DEF4E56` (moto), `GHI7F89`, `JKL0G12` (carro PCD), `MNO3H45` (moto).
- Avulsos que já passaram: `PQR6I78`, `STU9J01` e `VWX2K34` (moto, no pátio).
- Qualquer outra placa válida, como `QQQ1A11`, entra como avulso novo.

## Organização do código (`app/src`)

| Arquivo | Papel |
|---|---|
| `lib/server/tarifa.js` | `CalculadoraTarifa`: regra de cobrança (RN04, RN05) |
| `lib/server/estadia.js` | `ServicoEstadia`: entrada, saída com desconto, cancelamento e painel (RN01, RN02, RN03, RN08, RN09, RN10) |
| `lib/server/ocorrencia.js` | `ServicoOcorrencia`: abrir e resolver ocorrências (RN11) |
| `routes/operador/` | Tela simplificada do manobrista: entrada, saída e ocorrência |
| `lib/server/catalogo.js` | Sugestão de marca e modelo (RF13) a partir de `catalogo_modelos.json`, gerado da Tabela FIPE por `banco/gera_catalogo_modelos.js` |
| `lib/regras.js` | Compatibilidade de vaga (RN03) e mensalista ou avulso (RN09), usadas no servidor e na tela |
| `lib/server/db.js` | `RepositorioD1` e repositórios por entidade; SQL parametrizado e lotes atômicos |
| `lib/server/validacao.js` | Validação de placa e CPF (RN06) |
| `lib/server/*.test.js` | Testes (Vitest); `d1_fake.js` imita o D1 com o SQLite do Node |
| `routes/` | Páginas e form actions: `clientes`, `veiculos`, `vagas`, `tarifas`, `estadias` |
| `lib/components/` | Ícones, placa, paginação e confirmação de exclusão |
| `app.css` | Sistema visual próprio, sem biblioteca de componentes |
| `hooks.server.js` | Perfil Operador/Supervisor/Gerente e bloqueio das rotas por perfil |
