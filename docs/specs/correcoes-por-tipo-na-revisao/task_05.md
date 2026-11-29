---
status: completed
title: Leituras de lotes, lote da vez e Em andamento
type: backend
complexity: medium
---

# Task 05: Leituras de lotes, lote da vez e Em andamento

## Visão geral
Expõe para a tela o que a task 04 grava: os lotes de cada rodada com estado e escolha, o lote da vez no passo do ciclo e o agente do lote na lista Em andamento.

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `.claude/rules/code-standards.md`) e a skill `layered-backend` antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-017 / RN-07 (dados): `rounds[].batches: ReviewBatchView[]`; estado derivado: `running` + ciclo `failed` → `failed`; `skipped` → "Não executado".
- REQ-018 / REQ-021 (dados): `step.batch = { position, total, number, label, agent } | null`.
- REQ-019: `ReviewProgress.executor` = agente do lote `running` ou, sem lote, o do Padrão.
- RN-06: leitores veem lotes e escolhas; nada de ação nova.

## Interfaces
- **Consome:** `listBatches`, `listLabels`, `runningBatch` (task 01); `resolveBatchChoice` (task 02); `ReviewCycleView` com `fixes` (task 03).
- **Produz:** `ReviewBatchView` e `ReviewCycleView.step.batch`, `ReviewCycleView.rounds[].batches` exatamente como na spec §15; `ReviewProgress.executor` atualizado.

## Mini-tarefas

- [x] **05.1 — Lotes por rodada e lote da vez na view do ciclo**
  - **Arquivos:** `packages/api/src/application/services/review/reviewCycleView.ts` (alterar), `reviewBatchView.ts` (criar, mapeamento e estado RN-07), `reviewBatchView.test.ts` (criar), `packages/api/src/infra/database/dao/review/drizzleReviewCycleView.ts` (alterar), `packages/api/test/review-fix-batches-read.test.ts` (criar)
  - **Testes:** V-12a, V-12b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/reviewBatchView.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-read.test.ts` passam
- [x] **05.2 — Agente do lote na lista Em andamento**
  - **Arquivos:** `packages/api/src/infra/database/dao/assigned-issues/reviewProgressReads.ts` (alterar), `packages/api/test/review-fix-batches-read.test.ts` (alterar)
  - **Testes:** V-12c
  - **Pronto quando:** o teste de integração acima passa; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros

## Detalhes de implementação
Os testes semeiam ciclo, labels e lotes direto pelo DAO da task 01 (não precisam rodar o motor). Mantenha a view de ciclos antigos sem lotes: `batches = []`, `step.batch = null`.

### Arquivos relevantes
- `packages/api/src/infra/database/dao/review/drizzleReviewCycleView.ts`, `packages/api/src/infra/database/dao/assigned-issues/reviewProgressReads.ts`, `workProgressReads.ts`

### Arquivos afetados
- Listados nas mini-tarefas.

### Decisões relacionadas
- DEC-03: `step.batch` vem do lote `running`, não de `execute_session_id`.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-12a: ciclo em `executing` com lote 1 `done`, 2 `running`, 3 `pending` (backend, backend, refactor) → `rounds[0].batches` com estados `done`, `running`, `pending`, tipo, complexidade, achados e escolha resolvida; `step.batch = { position: 2, total: 3, number: 2, label: "backend", agent: "claude" }`; mesmo ciclo em `failed` → lote 2 `failed`; lote `skipped` → `skipped`; ciclo antigo → `batches: []`, `step.batch: null` · DAO + Postgres
- [x] V-12b: Relatório inteiro em execução → `step.batch.number = null`, `label = "(padrão)"`, escolha = Padrão · DAO + Postgres
- [x] V-12c: Em andamento com o lote 2 (sessão Codex) em execução e Padrão Claude Code → `executor = "codex"`; sem lote → agente do Padrão · `reviewProgressReads` + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Typecheck e lint de `packages/api` e `apps/web` sem erros.

## Registro de execução

- 2026-11-28 · 05.1: `reviewBatchView.ts` (estado RN-07 e lote da vez, escolha por `resolveBatchChoice`), `ReviewCycleView.step.batch` e `rounds[].batches` em `reviewCycleView.ts`/`drizzleReviewCycleView.ts`. `vitest run src/application/services/review/reviewBatchView.test.ts` → 6 passed; `vitest run --config vitest.integration.config.ts test/review-fix-batches-read.test.ts` → 4 passed. O teste grava o Padrão Codex direto nas colunas `executor_*` porque o catálogo do Codex não está publicado no harness.
- 2026-11-28 · 05.2: `reviewProgressReads.ts` junta o lote `running` e o label `chosen = true` do tipo dele; `executor` = agente desse label ou, sem ele, o do Padrão (`executor_agent`). V-12c em `review-fix-batches-read.test.ts` → 5 passed. `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros.
- Fora dos arquivos listados (motivo: o tipo novo `step.batch`/`rounds[].batches` quebrava o typecheck da web): fixtures `apps/web/src/test/review.ts` (`batches: []`) e os literais de `step` em `reviewModel.test.ts`, `ReviewStage.test.tsx` e `ReviewStageContent.test.tsx` (`batch: null`). Nenhum oráculo mudou.
- Fechamento: `pnpm --dir apps/web lint` sem erros (`packages/api` não tem script de lint); `pnpm --dir packages/api test` → 169 arquivos, 1098 passed; `pnpm --dir packages/api test:integration` → 1174 passed, 5 skipped, 2 failed: V-10e (`review-fix-batch-dao.test.ts`, task 01) e V-04a (`review-cycle-start-fixes.test.ts`, task 03). Ambas esperam `(padrão)` antes de `backend`/`database` na ordem de `listLabels`; o Postgres descartável herda o locale da shell (`pt_BR.UTF-8`), cuja collation ignora o parêntese. Com `LANG=C LC_ALL=C` as duas passam (7/7). Não é efeito desta tarefa; fica para decisão da operadora (ordenar `listLabels` com `COLLATE "C"` ou ajustar os testes).
- 2026-11-29 · Review-001, lote 4 (M-1): movido V-12h, sem alterar o nome ou oráculo, de `review-fix-batches-read.test.ts` para `review-fix-batches-read-session.test.ts` (ambos ≤100 linhas). A integração completa após a divisão passou: 281 arquivos passaram, 2 skipped; 1180 testes passaram, 5 skipped.
- 2026-11-29 · Review-002, lote 3 (M-4): registrado o lote anterior, arquivos e resultado de verificação acima; nenhuma alteração de código nesta rodada para esta tarefa. `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/correcoes-por-tipo-na-revisao` executado após os registros.
