---
status: completed
title: Publicação, QA, Revisão completa e teste manual no fluxo novo
type: backend
complexity: high
---

# Task 06: Publicação, QA, Revisão completa e teste manual no fluxo novo

## Visão geral
Dá às regras de etapa um ramo "fluxo novo", decidido pela última sessão de execução do trabalho (`findLatestForTask`): Publicação liberada pela revisão da execução, início de ciclo de review recusado, QA só depois da revisão aprovada/aceita e gatilho do teste manual uma vez. O fluxo antigo e as rotas PRD/Tech Spec ficam como estão.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-018: fluxo novo → recusa ao iniciar ciclo de review com `TaskError("review_direct_in_execution")` = "A rota direta revisa na própria execução.".
- REQ-019: fluxo novo → `PublicationBlockReason` `execution_review_pending` ("Publique depois da revisão da execução aprovada ou das pendências aceitas.") até `approved`/`accepted`; liberada sem "Aceitar".
- REQ-020: fluxo novo → `qaStartChecks`/`qaCycleService` exigem revisão `approved`/`accepted`.
- REQ-022: fluxo novo → `drizzleManualTestTriggerDao` pede a geração uma vez por sessão quando a revisão fica `approved`/`accepted`; nunca em `fixing`.
- REQ-026 / §9 / B-06: sem registro na última sessão de execução → regras atuais; rotas PRD/Tech Spec intactas; QA com correção continua pedindo teste manual de novo.

## Interfaces
- **Consome:** `ExecutionReviewDao.findLatestForTask` (task 01).
- **Produz:** `PublicationBlockReason` com `execution_review_pending`; `TaskError("review_direct_in_execution")`; leitura de etapa usada pela web (o loader da Publicação já devolve o motivo).

## Mini-tarefas

- [x] **06.1 — Publicação no fluxo novo**
  - **Arquivos:** `packages/api/src/application/services/publication/publicationRules.ts`, `publicationRules.test.ts`, `PublicationStageLoader` (mesma pasta), `packages/api/test/publication-stage-execution-review.test.ts` (criar)
  - **Testes:** V-09a, V-09b, V-10b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationRules.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-stage-execution-review.test.ts test/publication-stage.test.ts` passam
- [x] **06.2 — Início de ciclo de review recusado no fluxo novo**
  - **Arquivos:** `packages/api/src/application/services/review/reviewCycleService.ts`, erro em `TaskError` (onde os códigos vivem), `packages/api/test/review-cycle-start-execution-review.test.ts` (criar)
  - **Testes:** V-09c, V-10c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-cycle-start-execution-review.test.ts test/review-cycle-start.test.ts` passa
- [x] **06.3 — QA e gatilho do teste manual no fluxo novo**
  - **Arquivos:** `packages/api/src/application/services/review/qaStartChecks.ts`, `qaCycleService.ts`, `packages/api/src/infra/database/dao/drizzleManualTestTriggerDao.ts`, `packages/api/test/qa-start-execution-review.test.ts` (criar), `packages/api/test/manual-test-trigger-execution-review.test.ts` (criar)
  - **Testes:** V-09d, V-09e, V-10d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-start-execution-review.test.ts test/manual-test-trigger-execution-review.test.ts test/manual-test-trigger-step.test.ts test/qa-cycle-actions.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Skill: `layered-backend`. Mantenha o ramo novo numa função nomeada (ex.: `executionReviewGate`) em vez de aumentar os `if`s existentes (máx. 3 encadeados). Use `publication-support.ts`, `qa-cycle-start-support.ts` e `manual-test-trigger-test-support.ts` para os seeds.

### Arquivos relevantes
- `publicationRules.ts`, `qaStartChecks.ts`, `reviewCycleService.ts`, `drizzleManualTestTriggerDao.ts`, `manualTestTriggerCutoff.ts` (schema).

### Arquivos afetados
- Os listados nas mini-tarefas.

### Decisões relacionadas
- DEC-04 (§17): a última sessão de execução decide o fluxo.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-09a: fluxo novo com revisão em `implementing`, `reviewing`, `fixing` e `blocked` → Publicação bloqueada com `execution_review_pending` e o texto de REQ-019 (US-04 cen. 1)
- [x] V-09b: revisão `approved` ou `accepted`, sem ciclo de review → Publicação liberada (US-04 cen. 2–3)
- [x] V-10b: trabalho direto antigo (sessão sem registro) sem review aceita → bloqueada pela regra atual; rota Tech Spec com review aceita → liberada como hoje
- [x] V-09c: fluxo novo, pedido de início de ciclo de review → "A rota direta revisa na própria execução.", nenhum ciclo criado
- [x] V-10c: trabalho com ciclo de review antigo + sessão de execução nova com registro → início recusado e Publicação segue a revisão da execução (B-06); trabalho só com sessão antiga → início permitido (US-06 cen. 1)
- [x] V-09d: fluxo novo, iniciar QA com revisão `fixing` → recusado; com `approved` ou `accepted` → ciclo de QA criado (US-05 cen. 1–2)
- [x] V-09e: revisão passa a `approved` → um pedido de geração do teste manual; ticks seguintes não pedem de novo; em `fixing` → nenhum pedido (US-05 cen. 2–3)
- [x] V-10d: fluxo antigo → gatilhos de QA e teste manual atuais inalterados; QA com correção no fluxo novo → teste manual pedido de novo (§9)

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando; testes existentes de publicação, review-cycle-start, QA e teste manual verdes.
- Typecheck e lint do pacote sem erros.

## Registro de execução

- 2026-12-16 — Tarefa 06 concluída. Ramo "fluxo novo" decidido pela última sessão de execução (`ExecutionReviewDao.findLatestForTask`): `publicationRules` (`reviewBlockReason` + `execution_review_pending`), `PublicationStageLoader` (dep `executionReviews`), `reviewCycleService.start` recusa com `review_direct_in_execution` (`requireNoExecutionReview`), `QaCycleService` (`qaGateReason`, `resolveQaBase` em `qaStartBase.ts`) e `drizzleManualTestTriggerDao.directExecutionFinished`.
- Decisões: (1) no fluxo novo a QA nasce com `basis: "criteria"`, `criteriaId` e `tasksFolder` da pasta do `criterios.md` aprovado (via `ReviewPlanningSource`), porque não existe ciclo de review de onde herdá-los; `QaCycleService` ganhou as deps `executionReviews` e `planning`. (2) O gate da QA no fluxo novo devolve o motivo `review_not_approved` (o mesmo texto do fluxo antigo; a web esconde a aba, task 07). (3) Gatilho do teste manual: sessão com revisão só conta como "direta terminada" com a revisão `approved`/`accepted` (mesmo com a sessão ainda não `ended`); sessão encerrada com revisão em outro estado não pede nada; sessão sem registro segue a regra antiga. (4) Mensagens novas em `taskErrorMessage.ts`; `review_direct_in_execution` mapeado para PRECONDITION_FAILED.
- Fora dos arquivos listados (necessário): `taskErrors.ts`, `taskErrorMessage.ts`, `taskErrorMapper.ts`, `reviewStartChecks.ts`, `qaStartChecks.ts`, `qaStartBase.ts` (novo), `publicationStageComposition.ts`, `reviewComposition.ts`, `qaComposition.ts`, `test/publication-support.ts`, `test/qa-cycle-support.ts`, `test/review-cycle-support.ts`, `test/execution-review-support.ts` (`setState` aceita `accepted`), `test/execution-review-flow-support.ts` (novo).
- 06.1: `vitest run src/application/services/publication/publicationRules.test.ts` → 27 passaram; `test/publication-stage-execution-review.test.ts test/publication-stage.test.ts` (integração) → 15 passaram.
- 06.2: `test/review-cycle-start-execution-review.test.ts test/review-cycle-start.test.ts` → 14 passaram.
- 06.3: `test/qa-start-execution-review.test.ts test/manual-test-trigger-execution-review.test.ts test/manual-test-trigger-step.test.ts test/qa-cycle-actions.test.ts` → verdes (com `manual-test-trigger-cycles.test.ts`, 29 testes); `pnpm --dir packages/api typecheck` sem erros.
- Regressão: integração `test/qa- test/review-cycle test/manual-test test/publication test/direct-execution test/worktree` → 71 arquivos / 283 testes; unitários `src/application/services/{review,publication,tasks}` → 54 arquivos / 383 testes. `packages/api` não tem script `lint`.
