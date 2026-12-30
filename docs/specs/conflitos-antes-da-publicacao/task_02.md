---
status: completed
title: Registro das integrações
type: backend
complexity: medium
---

# Task 02: Registro das integrações

## Visão geral

Cria a tabela, a migration e o acesso a dados que guardam cada integração e conferência, e aceita o papel `integrate` no ciclo. Sem isso não há retomada depois de reinício nem histórico para a tela.

<critical>
- LEIA a spec e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md` ao mexer na web, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados.
- NÃO RODE a suíte completa nem e2e nesta tarefa. Rode os testes citados, os que cobrem os arquivos alterados, o typecheck e o lint do pacote alterado. A suíte completa é da etapa de Regressão; os e2e ficam na 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só com todas as mini-tarefas marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
- Não faça commit, push nem PR.
</critical>

**Skills obrigatórias:** `layered-backend`, `software-testing`.

**Caminhos:** `application/`, `infra/` e `controllers/` ficam em `packages/api/src/`; `cycleProfiles/` fica em `packages/api/src/application/services/review/`. Os demais partem da raiz do repositório.

## Requisitos

- REQ-022 (estrutura) — spec §6
- §14: tabela `task_base_integrations`, índice único parcial e papel `integrate`
- §19: eventos sem conteúdo
- §20: migration 0079 e rollback que encerra ciclos em `integrate`
- Não muda: trabalhos existentes ficam sem registro.

## Interfaces

**Consome:**

- `taskReviewCycles` (`infra/database/schema/tasks/reviewCycles.ts`), `CycleStepRole` (`application/services/review/reviewCycleTypes.ts`)

**Produz:**

```ts
// application/database/dao/baseIntegrationDao.ts
export type BaseIntegrationMoment = "start" | "regression" | "publication" | "opened";
export type BaseIntegrationResult = "current" | "integrated" | "resolving" | "resolved" | "failed" | "conflict" | "kept_local" | "unavailable";
export type BaseFileDecision = "trabalho" | "base" | "combinado";
export type BaseIntegrationFile = { path: string; decision: BaseFileDecision | null; reason: string | null };
export type ConflictingPullRequest = { number: number; title: string; files: string[] };
export type BaseIntegrationRecord = {
  id: string; taskId: string; cycleId: string | null; round: number | null; publicationId: string | null;
  moment: BaseIntegrationMoment; baseBranch: string; baseSha: string | null; result: BaseIntegrationResult;
  files: BaseIntegrationFile[]; extraFiles: string[]; pullRequests: ConflictingPullRequest[] | null;
  backupRef: string | null; mergedTree: string | null; failure: string | null; createdAt: Date; finishedAt: Date | null;
};
export interface BaseIntegrationDao {
  insert(input: NewBaseIntegration): Promise<BaseIntegrationRecord | "already_resolving">;
  finish(input: FinishBaseIntegration): Promise<BaseIntegrationRecord | null>;
  setFiles(input: { id: string; files: BaseIntegrationFile[] }): Promise<void>;
  setPullRequests(input: { id: string; pullRequests: ConflictingPullRequest[] | null }): Promise<void>;
  openForTask(taskId: string): Promise<BaseIntegrationRecord | null>;
  latest(input: { taskId: string; moment: BaseIntegrationMoment }): Promise<BaseIntegrationRecord | null>;
  listForCycle(cycleId: string): Promise<BaseIntegrationRecord[]>;
  idsForTask(taskId: string): Promise<string[]>;
}
```

`finish` só altera um registro que ainda está em `resolving`; nos demais devolve `null`. `CycleStepRole` ganha `"integrate"`. `BaseIntegrationLog` tem `started`, `finished` e `checked`.

## Mini-tarefas

- [x] **02.1 — A migration 0079 aplica e reverte**
  - **Arquivos:** `packages/api/drizzle/0079_base_integrations.sql` e `0079_base_integrations_rollback.sql` (criar), `packages/api/drizzle/meta/_journal.json` (alterar), `infra/database/schema/tasks/baseIntegrations.ts` (criar), `infra/database/schema/tasks/reviewCycles.ts` e `infra/database/schema.ts` (alterar), `application/services/review/reviewCycleTypes.ts` (alterar), `packages/api/test/base-integrations-migration.test.ts` (criar)
  - **Testes:** V-10a, V-10b, V-10c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrations-migration.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** o novo valor em `CycleStepRole` pode quebrar mapas exaustivos. Corrija só o tipo aqui; o comportamento é das tasks 04 e 05.
- [x] **02.2 — O DAO grava, encerra e lê os registros**
  - **Arquivos:** `application/database/dao/baseIntegrationDao.ts` (criar), `infra/database/dao/worktrees/drizzleBaseIntegrationDao.ts` (criar), `packages/api/test/base-integration-dao.test.ts` (criar)
  - **Testes:** V-10d, V-10e, V-10k
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integration-dao.test.ts` passa
- [x] **02.3 — Os eventos saem sem conteúdo**
  - **Arquivos:** `application/services/worktrees/baseIntegrationLog.ts` e `baseIntegrationLog.test.ts` (criar)
  - **Testes:** V-10l
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/worktrees/baseIntegrationLog.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação

- Use `0078_task_automations` e `automations-migration.test.ts` como modelo de migration, rollback e teste.
- O `when` da 0079 no journal precisa ser maior que `1795800000019`. Antes de escolher o número, confira se a `main` já não ganhou outra 0079.
- O rollback encerra ciclos em `integrate` como `stopped`, com `ended_at` e motivo, e troca `step_role` por um valor aceito **antes** de recriar a restrição antiga.
- Não aplique a migration no banco do `.env.local`: ele é a VPS, e o hook da `main` cuida disso depois do merge.

### Arquivos relevantes

- `packages/api/drizzle/0078_task_automations.sql` e o rollback: formato
- `packages/api/test/automations-migration.test.ts`: modelo do teste
- `packages/api/src/application/services/automation/automationLog.ts`: modelo de evento

### Arquivos afetados

- `packages/api/src/infra/database/schema/tasks/reviewCycles.ts`: `task_review_cycles_step_role_check` aceita `integrate`
- `packages/api/src/application/services/review/reviewCycleTypes.ts`: `CycleStepRole`

### Decisões relacionadas

- DEC-01 (spec §17): o papel novo reaproveita o estado `executing` e a finalidade `regression_execute`, que já existe na restrição das sessões

## Premissas

- O §14 não tem valor para "a base avançou sem conflito e só foi conferida" (`mergeable`). Seguimos com `current`, que nesse caso significa "sem conflito".
- Em `kept_local`, `failure` guarda `ahead`, `diverged` ou `missing`, para a tela saber quando avisar.

## Testes atribuídos

- [x] V-10a: migration aplicada sobre um banco com ciclos existentes → ciclos intactos, `integrate` aceito e tabela vazia · Postgres
- [x] V-10b: rollback com um ciclo gravado em `executing`/`integrate` → ciclo `stopped`, tabela removida e restrição antiga recusando `integrate` · Postgres
- [x] V-10c: journal → a 0079 tem `when` maior que o da 0078 · arquivo real
- [x] V-10d: segundo registro `resolving` para o mesmo trabalho → `already_resolving`; em outro trabalho, é aceito · Postgres
- [x] V-10e: trabalho excluído → os registros dele somem · Postgres
- [x] V-10k: `finish` chamado duas vezes → a segunda devolve `null` e o primeiro resultado permanece · Postgres
- [x] V-10l: evento de término com 2 arquivos → traz trabalho, momento, resultado, quantidade 2 e duração, sem caminho nem motivo · regra pura

## Critérios de sucesso

- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api typecheck` sem erros.

## Registro de execução

<!-- Uma linha por mini-tarefa: data · mini-tarefa · o que foi feito · comando → resultado · desvios -->
- 2026-12-29 · 02.2 · DAO tipado para insert, finish único, atualização e leituras; testes cobrem exclusão e índice parcial · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integration-dao.test.ts` → 3 testes passaram.
- 2026-12-29 · 02.3 · Eventos de início, término e conferência com quantidade e duração, sem conteúdo · `pnpm --dir packages/api exec vitest run src/application/services/worktrees/baseIntegrationLog.test.ts && pnpm --dir packages/api typecheck` → 1 teste e typecheck passaram.
- 2026-12-29 · 02.1 · Migration 0079, schema, role `integrate`, journal, teste de ciclos existentes e rollback · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrations-migration.test.ts && pnpm --dir packages/api typecheck` → 3 testes e typecheck passaram · incluído 0079 na lista de migrations de banco descartável.
