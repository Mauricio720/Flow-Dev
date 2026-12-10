---
status: completed
title: Resumo e bugs na leitura do QA
type: backend
complexity: high
---

# Task 03: Resumo e bugs na leitura do QA

## Visão geral
`tasks.qa.content` passa a devolver `summary` e `bugs` da rodada, e o novo `tasks.qa.bugs` devolve todos os bugs do ciclo com detalhes, capturas e a ordem de REQ-010, numa leitura só (NFR-02). Skills: `layered-backend` e `trpc-nextjs`.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar; aplique as skills obrigatórias indicadas abaixo.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`. Asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-001 (dados): `bugs` da rodada com situação para contar total, abertos (`open`) e por impacto.
- REQ-004 (dados): rodada sem bug citado → `bugs: []`.
- REQ-006 (dados): relatório `missing`/`too_large` → `bugs: []` e `summary` nulo.
- REQ-008: cada bug citado por rodadas com veredito do ciclo, uma vez, com os dados da versão da última rodada que o citou; `foundInRound` = primeira rodada que o cita.
- REQ-010: ordem situação (Aberto, Corrigido, Verificado, Não será corrigido, Inválido, desconhecida) → impacto (Impede concluir, Perda de dados, Abala a confiança, Atrito, Cosmético, desconhecido) → ID; comparação ignora maiúsculas e espaços.
- REQ-012: bug sem documento capturado → `available: false`, `details: null`, título = ID, ordenado como desconhecido.
- B-02 (título = ID), B-08 (rodada sem veredito fora das contagens e de `lastRound`).
- §18: `qa.bugs` usa a mesma `requireReadTask` e filtra o ciclo por `taskId`, `projectId` e `kind = 'qa'`.

## Interfaces
- **Consome:** `citedBugIds`, `reportSummary`, `parseBugDocument` (task_01); `QaContentDao.bugVersionsAt` (task_02).
- **Produz:** contrato da spec §15: `QaBugBrief`, `QaImageView`, `QaContent.summary`, `QaContent.bugs`, `QaBug`, `QaBugs`; procedimento `tasks.qa.bugs` com entrada `{ projectId, taskId, cycleId }`; novo método `QaContentDao.verdictRoundsOfCycle(cycleId)` (rodadas com veredito, número, `reviewed_at` e relatório).

## Mini-tarefas

- [x] **03.1 — `content` com `summary` e `bugs`**
  - **Arquivos:** `packages/api/src/application/services/review/qaContentService.ts` (alterar), `packages/api/src/application/services/review/qaRoundBugs.ts` (criar: briefs a partir de IDs + versões), `packages/api/test/qa-content.test.ts` (alterar)
  - **Testes:** V-06a, V-06b, V-06c, V-06d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-content.test.ts` passa
- [x] **03.2 — Bugs do ciclo: junção entre rodadas e ordenação**
  - **Arquivos:** `packages/api/src/application/services/review/qaCycleBugs.ts` (criar), `packages/api/src/application/services/review/qaBugOrder.ts` (criar), `packages/api/src/application/services/review/qaBugOrder.test.ts` (criar), `packages/api/src/application/database/dao/qaContentDao.ts` e `drizzleQaContentDao.ts` (alterar: `verdictRoundsOfCycle`), `packages/api/test/qa-bugs.test.ts` (criar)
  - **Testes:** V-07a, V-07b, V-07c, V-07d, V-07e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run packages/api/src/application/services/review/qaBugOrder.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-bugs.test.ts` passam
- [x] **03.3 — Procedimento `qa.bugs` com checagem de leitura**
  - **Arquivos:** `packages/api/src/controllers/qaCycleController.ts` (alterar), `packages/api/src/routers/qa.ts` (alterar), `packages/api/src/schemas/qa.ts` (alterar), `packages/api/test/qa-bugs.test.ts` (alterar)
  - **Testes:** V-08a, V-08b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-bugs.test.ts test/qa-content.test.ts` passam; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Fluxos §16.2 e §16.3. Espelhe `content`/`plan` no controller e no router. As imagens de cada bug são as linhas de `task_qa_images` da última rodada que o cita, filtradas pelos caminhos das imagens do documento (resolvidos como na task_02); imagem citada sem linha (rodada antiga, B-06) não entra em `images`. Textos de seção vão em Markdown cru.

### Arquivos relevantes
- `packages/api/test/qa-content.test.ts`: seeds de rodada, versões e imagens.
- `packages/api/src/application/services/review/qaContentService.ts`: leitura atual do relatório e limite de 1 MB.

### Decisões relacionadas
- DEC-01, DEC-02, DEC-04 (spec §17).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-06a: rodada reprovada cujo relatório tem as duas seções e cita 2 bugs (Blocks-Completion open, Friction open) → `summary` com os dois textos e `bugs` com 2 briefs de título, impacto e situação corretos · serviço + Postgres real
- [x] V-06b: versão nova de um bug com `captured_at` depois do `reviewed_at` → `content` usa a versão anterior · serviço + Postgres real
- [x] V-06c: relatório acima de 1 MB → `report.unavailable = "too_large"`, `bugs: []`, `summary` com ambos nulos · serviço + Postgres real
- [x] V-06d: bug citado sem documento capturado → brief com `available: false` e `title` = ID · serviço + Postgres real
- [x] V-07a: bug `open` na rodada 1 e `verified` na rodada 2 → um item, `status: "verified"`, `foundInRound: 1`, `lastRound: 2` · serviço + Postgres real
- [x] V-07b: 3 bugs (Friction open, Blocks-Completion open, Cosmetic verified) → ordem Blocks-Completion open, Friction open, Cosmetic verified · função pura
- [x] V-07c: valores fora da tabela ("Urgent", " OPEN ") → "OPEN" reconhecido como open; "Urgent" mantido e ordenado como desconhecido · função pura
- [x] V-07d: rodada 3 sem veredito que cita o bug → `lastRound` continua 2 (B-08) · serviço + Postgres real
- [x] V-07e: ciclo com rodadas sem bugs citados → `bugs: []`; bug sem documento → `available: false`, `details: null` no fim da ordem · serviço + Postgres real
- [x] V-08a: leitor sem acesso ao repositório chama `qa.bugs` → `access_revoked` · controller + Postgres real
- [x] V-08b: `cycleId` de outro trabalho → `task_unavailable` · controller + Postgres real

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando; testes atuais de `qa-content.test.ts` verdes.
- `qa.bugs` faz uma consulta de rodadas e uma de versões por ciclo, sem laço de consultas por bug (NFR-02).
- Typecheck e lint de `packages/api` sem erros.

## Registro de execução

- 2026-12-09 — Início após Task 02 concluída. Skills `layered-backend`, `trpc-nextjs` e `software-testing` lidas; spec e regras globais conferidas.
- 2026-12-09 — 03.1 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-content.test.ts`: 1 arquivo, 8 testes aprovados com Postgres; `pnpm --dir packages/api typecheck`: sem erros. Acrescentados `reviewedAt` ao resultado de `roundContent` e `qa-content-bugs.test.ts` importado pelo teste prescrito: o instante não existia no contrato do DAO e a cobertura separada mantém os arquivos abaixo de 100 linhas. Um caso inicial deixou os IDs dentro da seção “O que depende de você”; o fixture foi corrigido com um próximo título, conforme a regra de fim de seção.
- 2026-12-09 — 03.2 concluída. `pnpm --dir packages/api exec vitest run src/application/services/review/qaBugOrder.test.ts`: 1 arquivo, 2 testes aprovados; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-bugs.test.ts`: 1 arquivo, 3 testes aprovados com Postgres. A leitura do ciclo filtra a rodada sem veredito e consulta as versões uma vez com timestamps por caminho. `QaContentService.bugs` foi acrescentado para expor o fluxo ao controller da próxima mini-tarefa.
- 2026-12-09 — 03.3 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-bugs.test.ts test/qa-content.test.ts`: 2 arquivos, 13 testes aprovados; `pnpm --dir packages/api typecheck`: sem erros. A extensão para `qa-bugs-permissions.test.ts` mantém o teste dentro do limite de 100 linhas; as alterações em `qa-cycle-actions.test.ts` e `qa-cycle-rounds.test.ts` atualizam expectativas quebradas pelo novo texto do prompt e pelo contrato expandido de `QaContent`. `QaContentDao`/`DrizzleQaContentDao` também foram ampliados para disponibilizar `reviewedAt` e o ciclo com capturas em uma consulta.
- 2026-12-09 — Gates finais: `pnpm --dir packages/api test` passou (193 arquivos, 1.206 testes); `pnpm --dir packages/api test:integration` passou (355 arquivos, 1.452 testes, 2 arquivos e 5 testes skipped); `pnpm run typecheck` passou para API e web; `pnpm run lint` passou. Atualizados os fixtures consumidores em `apps/web/src/test/qa.ts` e `QaDocuments.test.tsx` para o contrato `summary`/`bugs`; `QaDocuments.test.tsx` passou (9 testes). A primeira integração completa acusou expectativas antigas nos dois testes de ciclo QA e uma falha transitória em `codex-runtime-account.test.ts`; os contratos foram atualizados, o teste de runtime passou isoladamente (4/4) e a integração completa seguinte passou.
