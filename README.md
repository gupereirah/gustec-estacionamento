# SGE – Sistema de Gestão de Estacionamento

Trabalho final (A3) de Modelagem de Software – USJT – 2026/2 – prof. Claudio Boghi.
Aluno: Gustavo Pereira (RA 826212235). Trabalho individual.

Aplicação web que registra a entrada e a saída de veículos em um estacionamento, aloca vagas
compatíveis, calcula o valor pela tabela de tarifas e mantém o histórico de estadias.

**Aplicação publicada:** https://a3-estacionamento-gustavo.gustec.workers.dev (Cloudflare Workers + D1)

## Conteúdo

| Pasta ou arquivo | O que é |
|---|---|
| `app/` | Código-fonte: SvelteKit (JavaScript) para Cloudflare Workers |
| `banco/schema.sql` | Script do banco: DDL + DML de carga inicial (Cloudflare D1 / SQLite) |
| `diagramas/` | Diagramas UML e de dados em `.drawio`, `.svg` e `.png` |
| `docs/requisitos.md` | Catálogo de requisitos (RF, RNF, RN) e casos de uso |
| `docs/modelo_dados.md` | Justificativa do SGBD, modelo lógico e prova de 3FN |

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

O perfil é escolhido no canto superior direito (não há login; ver limitações no documento técnico).

| Perfil | Funções |
|---|---|
| Operador | Painel de ocupação, registrar entrada e saída, clientes, veículos |
| Gerente | Tudo do Operador, mais vagas, tarifas, histórico e cancelamento de estadia |

Placas da carga inicial para testar: `GHI7F89` (carro), `JKL0G12` (carro PCD), `MNO3H45` (moto)
estão fora do pátio; `ABC1D23` e `DEF4E56` estão estacionados.

## Organização do código (`app/src`)

| Arquivo | Papel |
|---|---|
| `lib/server/tarifa.js` | `CalculadoraTarifa`: regra de cobrança (RN04, RN05) |
| `lib/server/estadia.js` | `ServicoEstadia`: entrada, saída, cancelamento e painel (RN01, RN02, RN03, RN08) |
| `lib/server/db.js` | `RepositorioD1` e repositórios por entidade; SQL parametrizado e lotes atômicos |
| `lib/server/validacao.js` | Validação de placa e CPF (RN06) |
| `lib/server/*.test.js` | Testes (Vitest); `d1_fake.js` imita o D1 com o SQLite do Node |
| `routes/` | Páginas e form actions: `clientes`, `veiculos`, `vagas`, `tarifas`, `estadias` |
| `hooks.server.js` | Perfil Operador/Gerente e bloqueio das rotas do Gerente |
