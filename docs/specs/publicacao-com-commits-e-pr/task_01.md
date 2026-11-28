---
status: completed
title: Banco e finalidade publish da publicação
type: backend
complexity: high
---

# Task 01: Banco e finalidade publish da publicação

## Visão geral
Cria a base de dados da publicação: a migration 0059 com `task_publications`, as colunas de remoção em `task_worktree_choices` e a finalidade `publish` nas sessões, mais o `PublicationDao` com a transição condicionada. Todas as outras tarefas de backend consomem esses contratos.

<critical>
- LEIA a spec (§12–§16 e §20) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar. Leia a skill `layered-backend`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`.agents/skills/software-testing/SKILL.md`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- DEC-02: DEVE criar a tabela nova `task_publications`; a legada `task_execution_actions` e o kind `open_pull_request` NÃO mudam (spec §14, §17).
- §14: colunas, checks e índices de `task_publications` exatamente como na spec, incluindo o índice único parcial em `(task_id) WHERE state = 'publishing'` (REQ-010) e o índice em `(host_id, state)`.
- §14: o check de `task_terminal_sessions.purpose` DEVE aceitar `publish`; `task_worktree_choices` ganha `removed_at` e `removed_by` (FK users, set null), nulos e sem backfill.
- §20: o rollback DEVE apagar ou trocar a finalidade das sessões `publish` antes de restaurar o check, e remover `task_publications` e as colunas `removed_*`.
- DEC-01: `publish` DEVE entrar em `SESSION_PURPOSES` e no tipo de abertura de sessão (`OpenPurpose`).

## Interfaces
- **Consome:** `SESSION_PURPOSES` (`application/terminal/sessionPurposeKind.ts`), `OpenPurpose` (`application/services/terminal/sessionPurpose.ts`), `WorktreeChoiceDao` (`application/database/dao/worktreeChoiceDao.ts`), `AgentChoice` (o mesmo tipo usado pelo ciclo de revisão).
- **Produz:**
  - `PublicationState = "publishing" | "opened" | "blocked"`, `IssueReference = "closes" | "refs"`;
  - `PublicationRecord` (todas as colunas de §14, `revision: number`);
  - `PublicationDao` em `application/database/dao/publicationDao.ts`:
    - `insertPublishing(input: NewPublication): Promise<PublicationRecord | "conflict">` (índice parcial violado → `"conflict"`);
    - `findByRequestKey(input: { startedBy: string; requestKey: string }): Promise<PublicationRecord | null>`;
    - `latestForTask(taskId: string): Promise<PublicationRecord | null>`;
    - `lastOpenedForTask(taskId: string): Promise<PublicationRecord | null>`;
    - `listPublishingForHost(hostId: string): Promise<PublicationRecord[]>`;
    - `attachSession(input: { id: string; sessionId: string; revision: number }): Promise<boolean>`;
    - `finish(input: { id: string; revision: number; state: "opened" | "blocked"; prUrl: string | null; reason: string | null; report: string | null; at: Date }): Promise<boolean>` (só grava se `state = 'publishing'` e `revision` bater; incrementa `revision`);
  - `WorktreeChoiceDao.state` passa a trazer `removedAt: Date | null` e `removedBy: string | null`, e ganha `markRemoved(input: { taskId: string; actorId: string; at: Date }): Promise<boolean>`.

## Mini-tarefas

- [x] **01.1 — Migration 0059, rollback e schema Drizzle**
  - **Arquivos:** `packages/api/drizzle/0059_task_publications.sql` (criar), `packages/api/drizzle/0059_task_publications_rollback.sql` (criar), `packages/api/drizzle/meta/_journal.json`, `packages/api/test/databaseMigrations.ts`, `packages/api/src/infra/database/schema/tasks/publications.ts` (criar), índice do schema de tasks, `packages/api/src/infra/database/schema/tasks/terminal.ts` (check de `purpose`), schema de `task_worktree_choices`, `packages/api/test/task-publications-migration.test.ts` (criar)
  - **Testes:** DP-01
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/task-publications-migration.test.ts test/migrations.test.ts` passa
  - **Nota:** espelhe `0056_worktree_choices*.sql` e `test/worktree-choices-migration.test.ts`.
- [x] **01.2 — `PublicationDao` com Drizzle e transição condicionada**
  - **Arquivos:** `packages/api/src/application/database/dao/publicationDao.ts` (criar), `packages/api/src/infra/database/dao/publication/drizzlePublicationDao.ts` (criar; divida em leitura/escrita se passar de 100 linhas), `packages/api/test/publication-dao.test.ts` (criar)
  - **Testes:** V-03b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-dao.test.ts` passa
  - **Nota:** espelhe `infra/database/dao/review/drizzleReviewCycleDao.ts`. Teste também, além do V-03b: `finish` com `revision` velha devolve `false` e não muda a linha; `listPublishingForHost` só traz `publishing` do host.
- [x] **01.3 — Finalidade `publish` e campos de remoção na escolha de worktree**
  - **Arquivos:** `packages/api/src/application/terminal/sessionPurposeKind.ts`, `packages/api/src/application/services/terminal/sessionPurpose.ts`, `packages/api/src/application/terminal/sessionPurposeInput.ts` (se o tipo exigir), `packages/api/src/application/database/dao/worktreeChoiceDao.ts`, `packages/api/src/infra/database/dao/worktrees/drizzleWorktreeChoiceDao.ts`, `packages/api/test/worktree-choice.test.ts` (estender)
  - **Testes:** (sem ID da matriz; prova de contrato) `markRemoved` grava `removed_at`/`removed_by` uma vez e devolve `false` na segunda chamada; `state` devolve os dois campos
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-choice.test.ts test/terminal-open-purpose.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** não crie aqui o prompt nem a abertura da sessão `publish` (tasks 02 e 04). Só o tipo e os pontos em que o compilador exigir um ramo para a nova finalidade.

## Detalhes de implementação
Espelhe o ciclo de revisão: schema em `infra/database/schema/tasks/reviewCycles.ts`, migration `0053_review_cycles.sql`, DAO `drizzleReviewCycleDao.ts`. O conflito do índice parcial deve virar o valor `"conflict"` dentro do DAO, sem vazar o erro do Postgres.

### Arquivos relevantes
- `packages/api/drizzle/0053_review_cycles.sql` e `0056_worktree_choices.sql`: padrão de tabela, checks e rollback.
- `packages/api/src/infra/database/schema/tasks/reviewCycles.ts`: padrão de índice parcial e de `revision`.
- `packages/api/test/databaseMigrations.ts` e `drizzle/meta/_journal.json`: onde a migration é registrada.
- `packages/api/src/infra/database/schema/tasks/boundaries.ts`: contém `task_publication_attempts` (outra feature; não altere).

### Arquivos afetados
- Ver a lista de cada mini-tarefa.

### Decisões relacionadas
- DEC-02 (spec §17): tabela nova, nada na legada.
- DEC-05 (spec §17): `removed_at` na escolha de worktree é o único marcador de trabalho encerrado.

## Premissas
- Número 0059 conferido em 2026-11-28 (0058 no main; 0060 reservado pela Issue #22).

## Testes atribuídos
- [ ] DP-01: banco migrado até 0058 → aplicar 0059 cria `task_publications` com os checks de §14, aceita `purpose = 'publish'` e as colunas `removed_*` nulas; aplicar o rollback com uma sessão `publish` existente → volta ao esquema 0058 sem erro · Postgres de teste.
- [ ] V-03b: duas chamadas concorrentes de `insertPublishing` para o mesmo `task_id` → exatamente uma devolve o registro e a outra `"conflict"`; existe uma linha `publishing` · DAO + Postgres de teste.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` passam uma vez no fim da tarefa.
- `pnpm --dir packages/api typecheck` e `pnpm lint` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
- 01.1: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/task-publications-migration.test.ts test/migrations.test.ts` → passou (2 arquivos, 3 testes).
- 01.2: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-dao.test.ts` → passou (1 arquivo, 2 testes).
- 01.3: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-choice.test.ts test/terminal-open-purpose.test.ts` → passou (2 arquivos, 13 testes); `pnpm --dir packages/api typecheck` → passou.
- 01.3 ampliou `packages/api/src/application/services/worktrees/worktreeRules.test.ts` porque o typecheck passou a exigir os novos campos da interface `WorktreeChoiceState` nos exemplos existentes.
- Fechamento: `pnpm --dir packages/api test` → passou (158 arquivos, 990 testes); `pnpm --dir packages/api test:integration` → passou (239 arquivos, 1.014 testes; 2 arquivos e 5 testes pulados pela suíte); `pnpm --dir packages/api typecheck` → passou; `pnpm lint` → passou.
