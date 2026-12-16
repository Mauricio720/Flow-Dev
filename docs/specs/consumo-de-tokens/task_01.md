---
status: completed
title: Dados de limites e tokens (migration 0069)
type: backend
complexity: medium
---

# Task 01: Dados de limites e tokens (migration 0069)

## Visão geral
Cria a migration `0069_usage_limits` (tabela `agent_usage_limits` e colunas de tokens em `task_terminal_sessions`), o schema Drizzle e o `UsageLimitsDao`. É o contrato de dados de que as tarefas 02, 03 e 04 dependem.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §14 / DEC-04: tabela `agent_usage_limits` com as colunas, o check de `provider`, o cascade de `account_id` e os dois índices únicos parciais; colunas `tokens_input`, `tokens_cache_read`, `tokens_cache_write`, `tokens_output` (`bigint` null), `tokens_base` (jsonb null) e `tokens_at` (timestamptz null) em `task_terminal_sessions`; `_rollback` apaga tudo isso.
- REQ-002: QUANDO uma leitura der certo, o sistema DEVE guardar `limits` e `read_at`, substituindo a anterior e limpando `failed_at`/`failure`.
- REQ-003 (parte de dados): uma falha grava `failed_at` e `failure` sem tocar em `limits` e `read_at`.
- §9: gravar limites NÃO DEVE alterar a `version` da conta.
- B-11, B-12.

## Interfaces
- **Consome:** `agent_accounts` (`infra/database/schema/agentAccounts.ts`), `task_terminal_sessions` (`infra/database/schema/tasks/terminal.ts`).
- **Produz:**
  - tipos `UsageWindow`, `ExtraUsage`, `UsageLimitsView`, `UsageLimitsState` (§15) em `packages/api/src/application/usage-limits/usageLimitsTypes.ts`;
  - porta `UsageLimitsDao` em `packages/api/src/application/usage-limits/usageLimitsDao.ts`:
    - `saveRead(input: { hostId: string; provider: "claude" | "codex"; accountId: string | null; limits: UsageLimitsView; at: Date }): Promise<void>`
    - `saveFailure(input: { hostId; provider; accountId; failure: string; at: Date }): Promise<void>`
    - `listForOwner(input: { ownerId: string; hostId: string }): Promise<UsageLimitsRow[]>` (contas da dona + linhas de login padrão do host), onde `UsageLimitsRow = { accountId: string | null; provider; limits: UsageLimitsView | null; readAt: Date | null; failedAt: Date | null; failure: string | null }`
    - `listForAccounts(input: { accountIds: string[]; hostId: string }): Promise<UsageLimitsRow[]>`
  - implementação `DrizzleUsageLimitsDao` em `packages/api/src/infra/database/dao/usage-limits/`;
  - colunas de tokens no schema Drizzle (usadas pela task 04).

## Mini-tarefas

- [x] **01.1 — Migration 0069 e schema Drizzle**
  - **Arquivos:** `packages/api/drizzle/0069_usage_limits.sql` (criar), `packages/api/drizzle/0069_usage_limits_rollback.sql` (criar), `packages/api/drizzle/meta/_journal.json`, `packages/api/test/databaseMigrations.ts` (registrar), `packages/api/src/infra/database/schema/usageLimits.ts` (criar), `packages/api/src/infra/database/schema/tasks/terminal.ts`, índice de schemas, `packages/api/test/usage-limits-migration.test.ts` (criar)
  - **Testes:** —
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/usage-limits-migration.test.ts` passa (a tabela e as colunas existem; um `insert` de `provider = 'gemini'` é recusado); `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** espelhe `0068_notification_alerts` e `test/agent-accounts-migration.test.ts`. Depois, aplique no banco dev e rode `pnpm --dir apps/web e2e:prepare` antes de qualquer Playwright.
- [x] **01.2 — Tipos, porta e `DrizzleUsageLimitsDao`**
  - **Arquivos:** `packages/api/src/application/usage-limits/usageLimitsTypes.ts` (criar), `packages/api/src/application/usage-limits/usageLimitsDao.ts` (criar), `packages/api/src/infra/database/dao/usage-limits/drizzleUsageLimitsDao.ts` (criar, dividir em leitura/escrita se passar de 100 linhas), `packages/api/test/usage-limits-dao.test.ts` (criar)
  - **Testes:** V-04a, V-04b, V-04c, V-04d, V-04e, V-04f, V-16a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/usage-limits-dao.test.ts` passa; typecheck sem erros

## Detalhes de implementação
Gravação por `insert … on conflict do update`; o alvo do conflito muda conforme `account_id` seja nulo (índice parcial `(host_id, provider) where account_id is null`) ou não (`(account_id) where account_id is not null`). `listForOwner` junta com `agent_accounts` filtrando dona e contas ativas (não removidas).

### Arquivos relevantes
- `packages/api/src/infra/database/dao/agent-accounts/agentAccountReads.ts` / `agentAccountWrites.ts`: padrão de DAO e o controle de `version`.
- `packages/api/test/notification-alerts-dao.test.ts`, `test/agent-account-dao.test.ts`: padrão de teste de DAO contra Postgres.
- `packages/api/test/databaseMigrations.ts`: lista de migrations do teste de integração.

### Decisões relacionadas
- DEC-04 (spec §17): tabela própria, nunca coluna em `agent_accounts`.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-04a: `saveRead` de uma conta → uma linha com `limits` e `read_at`; segundo `saveRead` → continua uma linha, com os valores novos · DAO + Postgres de teste
- [x] V-04b: `saveRead` duas vezes para o login padrão `(host-1, claude)` → uma linha só; `(host-1, codex)` e `(host-2, claude)` geram linhas próprias · Postgres
- [x] V-04c: `saveRead` às 16:02 e `saveFailure` às 16:04 → `limits` e `read_at` de 16:02 mantidos, `failed_at` 16:04 e `failure` gravados · Postgres
- [x] V-04d: depois de V-04c, `saveRead` às 16:06 → `failed_at` e `failure` nulos · Postgres
- [x] V-04e: apagar a linha de `agent_accounts` → a linha de limites some (cascade) · Postgres
- [x] V-04f: renomear a conta (B-11) e duas contas na mesma assinatura (B-01) → cada conta lê a própria linha, ligada ao id, com o nome novo em `listForOwner` · Postgres
- [x] V-16a: `saveRead` de uma conta → `agent_accounts.version` igual ao valor anterior · Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- 0069 registrada e `pnpm --dir packages/api test:integration` verde no fim da tarefa.
- Typecheck e lint do pacote sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução

- 2026-12-16 — 01.1: criadas `0069_usage_limits.sql` e `_rollback.sql`, entrada no `_journal.json` (idx 66, `when` 1795800000010), registro em `test/databaseMigrations.ts`, schema `usageLimits.ts` (exportado em `schema.ts`) e colunas `tokens_*` em `schema/tasks/terminal.ts`. Pronto quando: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/usage-limits-migration.test.ts` (1 teste passou: tabela e colunas existem, `provider = 'gemini'` recusado, rollback apaga tudo e reaplica) e `pnpm --dir packages/api typecheck` sem erros.
- 2026-12-16 — 01.2: criados `application/usage-limits/usageLimitsTypes.ts` (antecipado para 01.1, porque o schema tipa `limits` com `UsageLimitsView`), `usageLimitsDao.ts` (porta, com `UsageLimitsTarget` e `UsageLimitsRow`) e, em `infra/database/dao/usage-limits/`, `drizzleUsageLimitsDao.ts`, `usageLimitsReads.ts` e `usageLimitsWrites.ts` (divisão para respeitar 100 linhas). `test/usage-limits-dao.test.ts`: 8 testes (V-04a a V-04f, V-16a e um de filtro de dona/host/conta removida) passam; typecheck sem erros.
- Observação V-04f: `UsageLimitsRow` não carrega o nome da conta (contrato da tarefa); o teste prova que, depois de renomear, `listForOwner` continua devolvendo a linha ligada ao id.
- Fim da tarefa: `pnpm --dir packages/api test:integration` → 373 arquivos passaram (2 pulados já existentes), 1515 testes passaram, 5 pulados. `packages/api` não tem script `lint`; typecheck sem erros.
- 2026-12-16 — Nota da 01.1: 0069 aplicada no banco dev local com `pnpm --dir packages/api db:migrate` (era a única pendente; depois, 68 registradas e nenhuma pendente). `pnpm --dir apps/web e2e:prepare` continua pendente para antes do primeiro Playwright (tarefas 05/06).
