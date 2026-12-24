---
status: completed
title: Interruptor da troca e migration 0071
type: backend
complexity: medium
---

# Task 01: Interruptor da troca e migration 0071

## Visão geral
Cria a migration 0071 (tabela `task_account_failover` e coluna `continues_session_id`) e o interruptor por trabalho com `getFailover`/`setFailover` no router `tasks.workAccounts`. É o contrato de dados de que todas as outras tarefas dependem.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`: arquivos ≤ 100 linhas, funções ≤ 30, sem comentários) antes de começar. Leia as skills obrigatórias citadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy`; valor esperado tirado da spec; dublês só em dependências lentas ou externas; relógio (`now`) e ids controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec (spec-conformance) acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-001: troca DESLIGADA por padrão (sem linha = desligada). (spec §6, §14)
- REQ-002: só a pessoa operadora liga/desliga; demais com acesso veem o estado (`canEdit: false`).
- REQ-003: o estado lido é sempre o atual (sem cache), para valer nas aberturas e limites seguintes.
- DEC-05: tabela própria com `version`.
- Seção 14: `task_terminal_sessions.continues_session_id uuid null → task_terminal_sessions (set null)` com índice único parcial `where continues_session_id is not null`; sem preenchimento de dados.
- Seção 20: `0071_account_failover_rollback.sql` apaga a tabela e a coluna.

## Interfaces
- **Consome:** `requireOperate`/acesso de leitura usados por `WorkAccountService` e `tasks.workAccounts.set` (`packages/api/src/routers/workAccounts.ts`).
- **Produz:**
  - `AccountFailoverDao` (`application/agent-accounts/accountFailoverDao.ts`): `find(taskId): Promise<{ enabled: boolean; version: number } | null>`, `save({ taskId, enabled, version, userId }): Promise<{ enabled; version } | "stale">`.
  - `DrizzleAccountFailoverDao` (`infra/database/dao/agent-accounts/`).
  - `AccountFailoverService.get({ taskId, userId }): FailoverState` e `.set({ taskId, userId, enabled, version }): FailoverState`, com `type FailoverState = { enabled: boolean; version: number; canEdit: boolean }`.
  - Procedimentos `tasks.workAccounts.getFailover({ taskId })` (NOT_FOUND) e `setFailover({ taskId, enabled, version })` (FORBIDDEN `not_operator` | CONFLICT `stale`).
  - Coluna Drizzle `continuesSessionId` em `terminalTables.ts`.

## Mini-tarefas

- [x] **01.1 — Migration 0071 e esquema Drizzle**
  - **Arquivos:** `packages/api/drizzle/0071_account_failover.sql` e `_rollback.sql` (criar; confira que 0071 está livre), `packages/api/drizzle/meta/` (journal), `packages/api/src/infra/database/schema/agentAccounts.ts` (tabela), `packages/api/src/infra/database/schema/tasks/terminal.ts` (coluna; `terminalTables.ts` só reexporta), `packages/api/test/account-failover-migration.test.ts` (criar)
  - **Testes:** V-02a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-failover-migration.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** registre a migration como as anteriores (ver `drizzle/MIGRATION.md` e o teste `usage-limits-migration.test.ts` como modelo).
- [x] **01.2 — DAO e serviço do interruptor**
  - **Arquivos:** `packages/api/src/application/agent-accounts/accountFailoverDao.ts` (criar), `packages/api/src/infra/database/dao/agent-accounts/drizzleAccountFailoverDao.ts` (criar), `packages/api/src/application/services/agent-accounts/accountFailoverService.ts` (criar), composição onde `WorkAccountService` é montado, `packages/api/test/account-failover-service.test.ts` (criar)
  - **Testes:** V-02b, V-02c, V-02d, V-02e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-failover-service.test.ts` passa
- [x] **01.3 — Procedimentos `getFailover`/`setFailover`**
  - **Arquivos:** `packages/api/src/routers/workAccounts.ts`, controller correspondente, `packages/api/test/account-failover-router.test.ts` (criar)
  - **Testes:** V-02f, V-02g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-failover-router.test.ts test/work-accounts-router.test.ts` passa; typecheck sem erros

## Detalhes de implementação
Espelhe `tasks.workAccounts.set` e `WorkAccountService` (mesma checagem de operadora, mesmo tratamento de versão/CONFLICT). Skills: `layered-backend`, `trpc-nextjs`.

### Arquivos relevantes
- `packages/api/src/application/services/agent-accounts/workAccountService.ts`: padrão de permissão e versão.
- `packages/api/test/work-accounts-router.test.ts`, `work-account-service.test.ts`: suporte de duas pessoas.
- `packages/api/drizzle/0069_usage_limits*.sql`: modelo de migration com rollback.

### Decisões relacionadas
- DEC-05 (spec §17).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-02a: banco migrado → existe `task_account_failover` e `continues_session_id`; inserir duas sessões com o mesmo `continues_session_id` → violação do índice único; rollback remove ambos · Postgres de teste
- [x] V-02b: trabalho sem linha → `get` devolve `{ enabled: false, version: 0 ou 1 conforme contrato, canEdit: true }` para a operadora · serviço + Postgres
- [x] V-02c: operadora `set(enabled: true)` com versão atual → `enabled: true` e versão incrementada; nova leitura confirma · serviço + Postgres
- [x] V-02d: membro leitor `get` → `canEdit: false`; `set` → erro `not_operator` e linha inalterada · serviço + Postgres, duas pessoas
- [x] V-02e: `set` com versão velha → `stale` e estado inalterado · serviço + Postgres
- [x] V-02f: router `setFailover` do leitor → `FORBIDDEN`; versão velha → `CONFLICT` · router + Postgres
- [x] V-02g: router `getFailover` de trabalho inexistente ou sem acesso → `NOT_FOUND` · router + Postgres

## Critérios de sucesso
- [x] Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- [x] Migration aplica e reverte; interruptor desligado por padrão e editável só pela operadora.
- [x] Typecheck de `packages/api` sem erros (o pacote não tem script `lint`; o `pnpm lint` da raiz roda ao fim da tarefa 06).

## Registro de execução

- 01.1 (2026-12-17): criadas `0071_account_failover.sql` e `_rollback.sql` (0071 estava livre), entrada no `_journal.json` (when 1795800000012) e em `test/databaseMigrations.ts`; tabela `taskAccountFailover` em `schema/agentAccounts.ts`; coluna `continuesSessionId` + índice único parcial em `schema/tasks/terminal.ts` (a spec cita `terminalTables.ts`, que só reexporta). `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-failover-migration.test.ts` → 1 passou (inclui o índice único e o rollback). `pnpm --dir packages/api typecheck` sem erros.
- 01.2: `AccountFailoverDao`, `DrizzleAccountFailoverDao`, `AccountFailoverService` (+ `accountFailoverErrors.ts`, `AccountFailoverController`, composição em `infra/agentAccountComposition.ts`), `isEnabled(taskId)` para as tarefas seguintes. Sem linha: `{ enabled: false, version: 0 }`; `save` com versão 0 insere a versão 1. Arquivos de suporte `test/account-failover-support.ts`. `.../test/account-failover-service.test.ts` → 4 passaram.
- 01.3: `getFailover`/`setFailover` em `routers/workAccounts.ts` (terceiro parâmetro opcional `failover`), `schemas/workAccounts.ts`, `controllers/accountFailoverErrorMapper.ts` (NOT_FOUND/FORBIDDEN/CONFLICT). `test/account-failover-router.test.ts test/work-accounts-router.test.ts` → 3 passaram; typecheck sem erros.

