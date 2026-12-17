---
status: completed
title: Banco e DAO da revisão da execução
type: backend
complexity: high
---

# Task 01: Banco e DAO da revisão da execução

## Visão geral
Cria a migration 0070 (tabelas `task_execution_reviews` e `task_execution_review_rounds`, purpose `execution_review`) e o `ExecutionReviewDao` com Drizzle. É o contrato de dados que o laço (task 04), as ações (task 05), a escolha do revisor (task 03) e as regras de etapa (task 06) consomem.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- Modelo de dados da spec §14, inteiro: colunas, CHECKs (`reviewer_*` nulos em `same`; decisão no molde de `task_acceptance_criteria`; `guidance` 1–2.000; contagens ≥ 0; `round` ≥ 0), `execution_session_id` único com cascade, índice único (`review_id`, `round`).
- `task_terminal_sessions.purpose` ganha `execution_review` no CHECK e em `SESSION_PURPOSES`.
- REQ-005 (parte de dados): consulta das revisões elegíveis — sessão de execução com critérios aprovados, turno terminado, sem pergunta pendente, sem mensagem na fila, revisão em `implementing` ou `fixing`. Mesma regra do encerramento automático de hoje (P-02).
- DEC-04: o fluxo novo de um trabalho é decidido pela **última** sessão de execução (`purpose = route`, rota efetiva direta) ter registro. O DAO expõe essa leitura.
- Dados existentes: nenhuma linha criada para sessões antigas (§14).
- P-04: confirme que 0070 continua livre antes de criar; se não, use o próximo número e registre.

## Interfaces
- **Consome:** `acceptanceCriteria` (`packages/api/src/infra/database/schema/tasks/acceptanceCriteria.ts`), `terminal.ts` (sessões), `SESSION_PURPOSES` (`packages/api/src/application/terminal/sessionPurposeKind.ts`), `DirectExecutionFinishDao` como molde da condição elegível.
- **Produz** (`packages/api/src/application/database/dao/executionReviewDao.ts`):
  - tipos `ExecutionReviewState = "implementing" | "reviewing" | "fixing" | "blocked" | "approved" | "accepted"`, `ExecutionReviewVerdict = "approved" | "pending" | "blocked"`, `ReviewerChoiceRecord = { mode: "same" } | { mode: "other"; agent: string; model: string; effort: string | null }`, `ExecutionReviewRecord`, `ExecutionReviewRoundRecord`;
  - `create(tx, { taskId, executionSessionId, reviewer })` (estado `implementing`, rodada 0);
  - `findBySession(sessionId)`, `findLatestForTask(taskId)` (devolve `null` no fluxo antigo, DEC-04), `listRounds(reviewId)`;
  - `listEligibleForRound()`, `listReviewing()`;
  - `startRound(tx, reviewId)` (→ `reviewing`, rodada + 1), `recordRound(tx, input)` (grava rodada e muda estado), `setReviewerSession(tx, reviewId, sessionId)`, `decide(tx, input)` (aceita/orienta, com `requestKey`).

## Mini-tarefas

- [x] **01.1 — Migration 0070 e schema Drizzle**
  - **Arquivos:** `packages/api/drizzle/0070_execution_reviews.sql` (criar), `packages/api/drizzle/0070_execution_reviews_rollback.sql` (criar), `packages/api/drizzle/meta/_journal.json` (registrar), `packages/api/src/infra/database/schema/tasks/executionReviews.ts` (criar), `packages/api/src/infra/database/schema/tasks/terminal.ts` (CHECK do purpose), `packages/api/src/application/terminal/sessionPurposeKind.ts`, `packages/api/test/execution-reviews-migration.test.ts` (criar)
  - **Testes:** V-01e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-reviews-migration.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** siga o par `0061_qa_cycles.sql`/`_rollback.sql` e o teste `route-switch-migration.test.ts` como molde; veja a memória de registro de migration em `databaseMigrations.ts`.
- [x] **01.2 — DAO: criar, ler e gravar rodadas e decisões**
  - **Arquivos:** `packages/api/src/application/database/dao/executionReviewDao.ts` (criar), `packages/api/src/infra/database/dao/execution-review/drizzleExecutionReviewDao.ts` (criar; divida em `executionReviewReads.ts`/`executionReviewWrites.ts` se passar de 100 linhas), `packages/api/test/execution-review-dao.test.ts` (criar)
  - **Testes:** V-01f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-dao.test.ts` passa
- [x] **01.3 — Consulta das revisões elegíveis e do fluxo do trabalho**
  - **Arquivos:** `packages/api/src/infra/database/dao/execution-review/executionReviewEligibility.ts` (criar), `packages/api/test/execution-review-eligible.test.ts` (criar)
  - **Testes:** V-05a, V-05b, V-05c, V-05d, V-05e, V-05f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-eligible.test.ts` passa; typecheck do pacote sem erros

## Detalhes de implementação
Skills: `layered-backend` (contrato em `application/`, implementação em `infra/`). Espelhe `criteriaDao.ts` + `drizzleCriteriaDao.ts`/`criteriaDecision.ts` (decisão idempotente com `requestKey`) e `drizzleDirectExecutionFinishDao.ts` (condição de turno terminado).

### Arquivos relevantes
- `packages/api/src/infra/database/dao/terminal/drizzleDirectExecutionFinishDao.ts`: condição elegível a reaproveitar (REQ-005, P-02).
- `packages/api/src/infra/database/schema/tasks/acceptanceCriteria.ts`: molde do CHECK de decisão.
- `packages/api/test/databaseMigrations.ts`: onde as migrations são aplicadas na suíte.

### Arquivos afetados
- Os listados nas mini-tarefas.

### Decisões relacionadas
- DEC-01 (§17): tabelas próprias, sem `task_review_cycles`.
- DEC-04 (§17): ausência do registro = fluxo antigo.

## Premissas
- P-04: migration 0070 (confirmado livre em 2026-12-16; última é 0069).

## Testes atribuídos
- [x] V-01e: aplicar a 0070 → tabelas existem; inserir `reviewer_mode = same` com `reviewer_model` preenchido falha no CHECK; `guidance` com 2.001 caracteres falha; rodada duplicada (`review_id`, `round`) falha; segunda revisão para a mesma `execution_session_id` falha; sessão com purpose `execution_review` é aceita; apagar a sessão apaga a revisão e as rodadas (cascade); o rollback remove as tabelas · Postgres de teste
- [x] V-01f: `create` grava `implementing`/rodada 0 com a escolha; `startRound` → `reviewing`/rodada 1; `recordRound` grava contagens e veredito e muda o estado; `decide` com a mesma chave devolve a decisão original sem nova escrita · Postgres de teste
- [x] V-05a: critérios ainda pendentes de aprovação e turno terminado → não elegível (US-01 cen. 3)
- [x] V-05b: critérios aprovados, turno terminado com pergunta pendente → não elegível
- [x] V-05c: critérios aprovados, turno terminado com mensagem na fila → não elegível
- [x] V-05d: revisão em `reviewing` e turno terminado (mensagem da operadora, B-03) → não elegível
- [x] V-05e: critérios aprovados, turno terminado, revisão `implementing` ou `fixing` → elegível; sessão encerrada → não elegível (B-02)
- [x] V-05f: `findLatestForTask`: trabalho com sessão antiga sem registro → `null`; mesma tarefa com sessão de execução mais nova com registro → devolve o registro (US-06 cen. 2, B-06)

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- A 0070 está no journal e é aplicada pela suíte de integração.
- Typecheck e lint do pacote sem erros; nenhum arquivo `.ts` acima de 100 linhas.

## Registro de execução

- 2026-12-16 — migration `0070_execution_reviews` (+ `_rollback`) criada, registrada no journal (idx 67) e em `test/databaseMigrations.ts`; schema Drizzle `schema/tasks/executionReviews.ts` exportado em `schema.ts`; `SESSION_PURPOSES` e o CHECK do `terminal.ts` ganharam `execution_review` (e `manual_test` no schema TS, que estava defasado do SQL).
- Desvios registrados: (1) as FKs `criteria_id` e `report_artifact_id` das rodadas são `ON DELETE CASCADE` em vez de `RESTRICT`: com `RESTRICT`/`NO ACTION`, apagar a sessão falhava porque a exclusão do critério (cascata da sessão) rodava antes da exclusão das rodadas; o teste V-01e pegou isso. (2) `test/manual-test-guides-migration.test.ts` passa a ignorar `execution_review` ao percorrer `SESSION_PURPOSES`, porque o rollback da 0066 recria o CHECK sem esse purpose. (3) O DAO não expõe `startRound(tx, …)` solto: `startRound`, `recordRound` e `decide` fazem a transação inteira (estado + rodada + mensagens + pedido de encerramento via `ReviewEffects`), no molde de `criteriaDecision`; só `create` recebe a transação (`DaoTransaction`), porque a abertura da sessão (task 03) a compartilha. `listEligibleForRound` e `listReviewing` recebem `hostId`, como `DirectExecutionFinishDao`. (4) A condição de "turno terminado" saiu de `drizzleDirectExecutionFinishDao.ts` para `directExecutionFinishConditions.ts`, reaproveitada pelas duas consultas.
- 01.1: `vitest run --config vitest.integration.config.ts test/execution-reviews-migration.test.ts test/manual-test-guides-migration.test.ts` → 4 passaram; `pnpm --dir packages/api typecheck` sem erros.
- 01.2: `test/execution-review-dao.test.ts` → 6 passaram.
- 01.3: `test/execution-review-eligible.test.ts` → 6 passaram; `test/direct-execution-finish.test.ts` → 4 passaram (refatoração sem regressão); typecheck do pacote sem erros. O pacote `api` não tem script `lint`; maior arquivo novo tem 88 linhas.
