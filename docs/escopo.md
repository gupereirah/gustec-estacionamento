# A3 – Modelagem de Software – Decisões de escopo

Registro das decisões tomadas em 28/09/2026 para o Trabalho Final (A3) da disciplina Modelagem de Software (prof. Claudio Boghi). Fonte do enunciado: `A3_Modelagem_de_Software_20260928181205.pdf`.

## Decisões fechadas

| Item | Decisão |
|---|---|
| Modalidade | **Individual** (exige solicitação formal e anuência do professor, conforme seção 5 do edital) |
| Tema | **GUSTEC – Sistema de Gestão de Estacionamento** (até 30/11/2026 chamado SGE) |
| Abordagem de dados | **Relacional**, normalizado até 3FN |
| SGBD | **Cloudflare D1** (compatível com SQLite) |
| Linguagem / framework | **JavaScript com SvelteKit** + `adapter-cloudflare` |
| Interface | Web, servida pelo próprio Worker |
| Deploy | Cloudflare (Workers/Pages) na conta pessoal do Gustavo; plano B local com `wrangler dev` |
| Repositório | GitHub pessoal do Gustavo, público, criado mais adiante |
| Diagrama complementar | Diagrama de **Implantação** (navegador → Worker SvelteKit → D1 na borda) |
| Vídeo bônus | **Dispensado** pelo professor |
| Arguição oral | Roteiro gerado ao final do projeto |
| Turma (nome do arquivo PDF) | A definir |

## Entidades (5)

| Entidade | Papel |
|---|---|
| Cliente | Mensalista, proprietário de um ou mais veículos cadastrados |
| Veículo | Placa única, tipo (carro, moto), flag PCD; pertence a um Cliente (mensalista) ou a nenhum (avulso) |
| Vaga | Número, setor, tipo (carro, moto, PCD), status (livre, ocupada, manutenção) |
| Tarifa | Por tipo de veículo: valor da 1ª hora, hora adicional, teto de diária, tolerância |
| Estadia | Veículo × Vaga × Tarifa; entrada, saída, valor cobrado, forma de pagamento, status |

CRUD completo demonstrado em **Cliente** e **Veículo** (entidades principais). Vaga e Tarifa também terão CRUD. Estadia tem o fluxo operacional de entrada, saída e cancelamento.

## Caso de uso mais crítico

**Registrar saída e cobrar** – vira o diagrama de sequência obrigatório e o diagrama de atividades (fork/join: calcular valor pela tarifa em paralelo à liberação da vaga).

## Cronograma do edital

| Data | Marco |
|---|---|
| 07/11/2026 | Enviar proposta de tema ao professor (`A3_Proposta_de_Tema_SGE.docx`) |
| 14/11/2026 | Checkpoint opcional: diagramas e requisitos |
| 28/11/2026 23h59 | Entrega final: PDF, código-fonte e script SQL |
| Semana de 30/11/2026 | Arguição oral em laboratório |

## Formatação exigida para o PDF final

Difere do padrão das atividades anteriores (Calibri 11): **Arial 12, espaçamento 1,5, margens 2,5 cm**, folha de rosto com instituição, disciplina, professor, semestre, título do sistema e aluno com RA. Nome do arquivo: `entrega/A3_ModelagemSoftware_GustavoPereira_GUSTEC_Estacionamento.pdf`. Seção obrigatória "Ferramentas e Tecnologias Empregadas" declarando o uso de IA generativa (apoio na organização do trabalho).
