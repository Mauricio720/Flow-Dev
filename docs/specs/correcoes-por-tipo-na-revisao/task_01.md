---
status: completed
title: Tabelas de labels e lotes com os DAOs
type: backend
complexity: high
---

# Task 01: Tabelas de labels e lotes com os DAOs

## Visão geral
Cria a base de dados da feature: `task_review_fix_labels` e `task_review_fix_batches` (spec §14), a migration com rollback e os métodos de DAO que o worker e o início do ciclo vão usar (spec §15). Nenhum comportamento visível muda ainda.

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §14: `task_review_fix_labels` (id, cycle_id cascade, label 1–32, agent/model/effort com os mesmos CHECKs de `executor_*`, chosen, session_id set null, created_at; `UNIQUE(cycle_id, label)`).
- §14: `task_review_fix_batches` (id, cycle_id cascade, round ≥ 1, position ≥ 1, number null, label, complexity null com CHECK nos 4 valores, findings ≤ 200, state `pending|running|done|skipped`, session_id set null, started_at, finished_at; `UNIQUE(cycle_id, round, position)`; índice parcial único em `cycle_id` com `state = 'running'`).
- §14: `task_review_cycles` sem coluna nova; sem backfill. Migration com rollback, registrada no journal (spec §24).
- NFR-04 (garantia no banco): nunca dois lotes `running` no mesmo ciclo.
- §9/§14: excluir a Issue apaga labels e lotes em cascata.

## Interfaces
- **Consome:** `task_review_cycles` e `task_terminal_sessions` em `src/infra/database/schema/tasks/reviewCycles.ts`; padrão de `ReviewCycleWorkerDao` (`src/application/database/dao/reviewCycleWorkerDao.ts`) e da implementação `drizzleReviewCycleWorkerDao.ts`.
- **Produz** (contratos em `src/application/database/dao/`, implementações em `src/infra/database/dao/review/`):
  - `ReviewFixLabelRow = { label: string; agent; model; effort; chosen: boolean; sessionId: string | null }`
  - `ReviewFixBatchRow = { id; round; position; number: number | null; label; complexity: string | null; findings; state: "pending"|"running"|"done"|"skipped"; sessionId: string | null; startedAt; finishedAt }`
  - `saveChosenLabels(tx, { cycleId, labels: { label; choice }[] })` (usado no início, mesma transação do ciclo)
  - `saveBatches({ cycleId, round, batches })` idempotente por `(cycle, round)`
  - `fixLabel({ cycleId, label })` → `ReviewFixLabelRow | null`; `ensureLabel({ cycleId, label, choice })` cria `chosen = false` se não existir
  - `setLabelSession({ cycleId, label, sessionId })`
  - `startBatch({ cycleId, batchId, sessionId, at })` (marca `running`)
  - `advanceBatch({ cycleId, revision, finished, next, stepStartedAt })`: transação com a trava de `revision`; `finished` → `done`, `next` → `running`, troca `execute_session_id`; devolve `false` se a revisão não bater
  - `finishBatch({ cycleId, batchId, at })` (último lote)
  - `skipPending(cycleId)` → `pending`/`running` viram `skipped`
  - `listLabels(cycleId)`, `listBatches(cycleId)`, `runningBatch(cycleId)`

## Mini-tarefas

- [x] **01.1 — Schema Drizzle e migration com rollback**
  - **Arquivos:** `packages/api/src/infra/database/schema/tasks/reviewFixBatches.ts` (criar; exportar no índice do schema que exporta `reviewCycles.ts`), `packages/api/drizzle/NNNN_review_fix_batches.sql` e `NNNN_review_fix_batches_rollback.sql` (criar), `packages/api/drizzle/meta/_journal.json` (alterar), `packages/api/test/review-fix-batches-migration.test.ts` (criar)
  - **Testes:** V-10b, V-05f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-migration.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** NNNN é a próxima livre após 0060 pulando 0061 e 0062, reservadas pelas specs #16 e #25 (P-03). Siga `drizzle/MIGRATION.md` e o padrão de `test/review-cycles-migration.test.ts`.
- [x] **01.2 — DAO de labels e lotes (gravação e leitura)**
  - **Arquivos:** `packages/api/src/application/database/dao/reviewFixBatchDao.ts` (criar), `packages/api/src/infra/database/dao/review/drizzleReviewFixBatchDao.ts` (criar), `packages/api/test/review-fix-batch-dao.test.ts` (criar)
  - **Testes:** V-10c, V-10d, V-10e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batch-dao.test.ts` passa
- [x] **01.3 — Troca de lote sob a trava de revisão, `skipPending` e cascata**
  - **Arquivos:** `drizzleReviewFixBatchDao.ts` (alterar) ou `drizzleReviewFixBatchAdvance.ts` (criar, se passar de 100 linhas), `packages/api/test/review-fix-batch-dao.test.ts` (alterar), `packages/api/test/review-cycle-deletion.test.ts` (alterar)
  - **Testes:** V-10a, V-10f, V-10g
  - **Pronto quando:** os dois arquivos de teste acima passam com `vitest.integration.config.ts`; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Espelhe as tabelas `task_review_cycles`/`task_review_rounds` em `reviewCycles.ts` (CHECKs de agente/modelo/esforço) e a transação com trava de `revision` de `drizzleReviewCycleWorkerDao.ts`. Registre a migration como as anteriores (memória: `flow-dev-api-integration-tests`); rode a integração sem `TEST_DATABASE_URL`.

### Arquivos relevantes
- `packages/api/src/infra/database/schema/tasks/reviewCycles.ts`: CHECKs e FKs a copiar.
- `packages/api/src/infra/database/dao/review/drizzleReviewCycleWorkerDao.ts`: trava de `revision`.
- `packages/api/test/review-cycle-deletion.test.ts`: exclusão da Issue com ciclo.
- `packages/api/drizzle/MIGRATION.md`: convenção de migration e rollback.

### Arquivos afetados
- Os criados acima; `_journal.json`; índice do schema.

### Decisões relacionadas
- DEC-01: Padrão em `executor_*`, escolhas e sessões por label na tabela nova; `(padrão)` é o label reservado do Relatório inteiro.
- DEC-03 / DEC-05: `execute_session_id` troca a cada lote; índice parcial garante sequência.

## Premissas
- O número da migration é definido na implementação (P-03); registre-o no Registro de execução e no `_tasks.md`.

## Testes atribuídos
- [ ] V-05f: inserir dois lotes `running` no mesmo ciclo → o segundo é recusado pelo índice parcial único · Postgres de teste
- [ ] V-10a: excluir a Issue de um ciclo com 2 labels e 3 lotes → as duas tabelas ficam sem linhas daquele ciclo · DAO de exclusão + Postgres
- [ ] V-10b: migration sobe e o rollback remove `task_review_fix_labels` e `task_review_fix_batches` sem tocar `task_review_cycles` · Postgres
- [ ] V-10c: `saveBatches` chamado duas vezes para o mesmo `(cycle, round)` → 3 lotes, não 6 · DAO + Postgres
- [ ] V-10d: label com 33 caracteres ou complexidade `huge` → recusado pelo CHECK · Postgres
- [ ] V-10e: `ensureLabel` para tipo sem escolha → cria `chosen = false` com a escolha passada; chamado de novo → não duplica nem altera · DAO + Postgres
- [ ] V-10f: `advanceBatch` com `revision` desatualizada → devolve `false` e nada muda; com a correta → lote 1 `done` com `finished_at`, lote 2 `running`, `execute_session_id` = sessão do lote 2 · Postgres
- [ ] V-10g: `skipPending` com lotes `done`, `running` e `pending` → `done` intacto, os outros `skipped` · Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Migration e rollback registrados; ciclos existentes intactos.
- Typecheck e lint do pacote sem erros; nenhum arquivo `.ts` acima de 100 linhas.

## Registro de execução
- Migration atribuída: `0063_review_fix_batches` (rollback `0063_review_fix_batches_rollback`).
- 01.3: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batch-dao.test.ts test/review-cycle-deletion.test.ts` (9 testes) e `pnpm --dir packages/api typecheck` passaram.
- Qualidade do pacote: `pnpm lint` passou.
- 01.2: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batch-dao.test.ts` e `pnpm --dir packages/api typecheck` passaram. Alterado `packages/api/test/databaseMigrations.ts` para incluir a migration 0063 porque o banco descartável não a aplicava sem essa lista.
- 01.1: migration `0063_review_fix_batches`; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-migration.test.ts` e `pnpm --dir packages/api typecheck` passaram.
- 2026-11-29 · Review-001, lote 1 (B-1/M-5): `drizzleReviewFixBatchDao.listLabels` passou a usar `COLLATE "C"`; `reviewFixChoices.ts` agora devolve `byType` na ordem de `FIX_TYPES`. Arquivos: DAO, helper e `reviewFixChoices.test.ts`. `vitest run src/application/services/review/reviewFixChoices.test.ts` → 6 passed; testes de integração de DAO/início/defaults/leitura → 14 passed; `pnpm --dir packages/api typecheck` passou. A consulta direta do V-04a ainda foi identificada na review-002 e registrada na task 03.
- 2026-11-29 · Review-002, lote 3 (M-4): registrado o lote 1 da review-001, seus arquivos e comandos; nenhum código alterado nesta tarefa nesta rodada. O verificador `tasks_status.py` foi executado após atualizar os registros.
