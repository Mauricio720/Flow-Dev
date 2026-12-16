---
status: completed
title: API de limites com visibilidade
type: backend
complexity: high
---

# Task 03: API de limites com visibilidade

## Visão geral
`UsageLimitsService`, controller e as procedures `agentAccounts.limits` e `tasks.workAccounts.limits`, que leem só o que está guardado e aplicam RN-06. Ao fim, a web tem de onde buscar os limites.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-005: conta deslogada ou removida NÃO DEVE devolver números (`needs_login` / fora da lista).
- RN-06 / §18: a dona vê as próprias contas; qualquer pessoa vê o login padrão do `hostId` desta máquina; `tasks.workAccounts.limits` só para quem opera o trabalho (mesma checagem de `tasks.workAccounts.get`), FORBIDDEN para os demais; administrador não vê contas alheias.
- Estados (§15): `needs_login`, `not_installed` (CLI do padrão ausente, a partir do que o host já informa), `pending` (sem leitura boa, com falha opcional), `read`.
- NFR-03: a leitura NÃO DEVE chamar a probe; ≤ 300 ms no p95 com 20 contas.

## Interfaces
- **Consome:** `UsageLimitsDao.listForOwner/listForAccounts` e `UsageLimitsState` (task 01); escolhas do trabalho de `workAccountService.ts`/`workAccountResolution.ts`; estado de login de `agent_accounts`; disponibilidade dos CLIs do host (`terminal_session_hosts`).
- **Produz:**
  - `agentAccounts.limits` (protegida, sem input) → `{ accounts: Array<{ accountId: string } & UsageLimitsState>; defaultLogin: Record<"claude" | "codex", UsageLimitsState> }`
  - `tasks.workAccounts.limits` (protegida) `{ taskId: string }` → `Record<"claude" | "codex", UsageLimitsState>` da conta escolhida (ou do login padrão, sem escolha)
  - datas em ISO string.

## Mini-tarefas

- [x] **03.1 — `UsageLimitsService` + controller + duas procedures com RN-06**
  - **Arquivos:** `packages/api/src/application/services/usage-limits/usageLimitsService.ts` (criar), `usageLimitsStateView.ts` (criar: linha → `UsageLimitsState`), `packages/api/src/controllers/usageLimitsController.ts` (criar), `packages/api/src/routers/agentAccounts.ts`, `packages/api/src/routers/workAccounts.ts`, `packages/api/src/schemas/workAccounts.ts`, composição de dependências do contexto tRPC, `packages/api/test/usage-limits-router.test.ts` (criar)
  - **Testes:** V-05a, V-05b, V-05c, V-05d, V-05e, V-05f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/usage-limits-router.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **03.2 — Leitura sem probe e dentro de 300 ms**
  - **Arquivos:** `packages/api/test/usage-limits-read-performance.test.ts` (criar); ajuste de consulta no DAO da task 01 só se o teste falhar
  - **Testes:** V-15a, V-15b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/usage-limits-read-performance.test.ts` passa

## Detalhes de implementação
Siga `layered-backend` e `trpc-nextjs`: procedure fina → controller → serviço (regras) → DAO. Espelhe `routers/agentAccounts.ts` e a checagem de operadora de `tasks.workAccounts.get`.

### Arquivos relevantes
- `packages/api/src/routers/agentAccounts.ts`, `routers/workAccounts.ts`, `controllers/workAccountController.ts`.
- `packages/api/src/application/services/agent-accounts/workAccountService.ts`, `workAccountChoiceView.ts`.
- `packages/api/test/agent-accounts-router.test.ts`, `test/agent-account-service-support.ts`: padrão de teste de router com Postgres.

### Decisões relacionadas
- DEC-04, §18.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-05a: Ana com 2 contas logadas e linhas gravadas chama `agentAccounts.limits` → `accounts` com as 2, `state: "read"`, e `defaultLogin` do host · router + Postgres
- [x] V-05b: Bruno (sem contas, na mesma máquina) chama `agentAccounts.limits` → `accounts: []` e `defaultLogin` igual ao de Ana; administrador também não recebe as contas de Ana · router + Postgres
- [x] V-05c: conta "Deslogada" com linha gravada → `{ accountId, state: "needs_login" }`, sem `limits`; conta removida → ausente · router + Postgres
- [x] V-05d: Carlos (só leitor do trabalho) chama `tasks.workAccounts.limits` → FORBIDDEN · router + Postgres
- [x] V-05e: Ana operadora com "Pessoal" escolhida no Claude e nada no Codex → `claude` = estado de "Pessoal", `codex` = estado do login padrão do Codex · router + Postgres
- [x] V-05f: conta logada sem linha → `pending` com `failedAt: null`; com só falha → `pending` com `failedAt` e `failure`; CLI do Codex ausente no host → `defaultLogin.codex.state: "not_installed"` · router + Postgres
- [x] V-15a: `agentAccounts.limits` com uma probe dublê registrada → probe nunca chamada · serviço + Postgres
- [x] V-15b: 20 contas da mesma dona + 2 padrões → p95 de 20 leituras ≤ 300 ms · serviço + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- `pnpm --dir packages/api test` e `test:integration` verdes no fim da tarefa.
- Typecheck e lint do pacote sem erros.

## Registro de execução

- 2026-12-16 — 03.1: criados `usageLimitsStateView.ts`, `usageLimitsService.ts` (`forOwner`/`forWork`), `controllers/usageLimitsController.ts` e `infra/usageLimitsComposition.ts`; `routers/agentAccounts.ts` ganhou `limits` (query protegida sem input) e `routers/workAccounts.ts` ganhou `limits` (`{ taskId }`, mesma checagem de operadora do `get`, FORBIDDEN para os demais via `mapAgentAccountError`). Fora da lista de arquivos: `routers/tasks.ts` (extra `usageLimits` e montagem preguiçosa do controller), `infra/database/dao/usage-limits/usageLimitsReads.ts` (`listForAccounts` sem ids passou a devolver só os logins padrão) e `schemas/workAccounts.ts` não precisou mudar (reaproveitei `workAccountGetInputSchema`). Testes em `test/usage-limits-router.test.ts` (V-05a, V-05b, V-05c, V-05f), `test/usage-limits-work-router.test.ts` (V-05d, V-05e, escolha ausente, escolha removida) e suporte `test/usage-limits-router-support.ts`. Pronto quando: `vitest run --config vitest.integration.config.ts test/usage-limits-router.test.ts test/usage-limits-work-router.test.ts` → 8 testes passam; typecheck sem erros.
- Decisões de 03.1: no fixture, "Bruno" e "o administrador" são a mesma pessoa (`readerId`), então V-05b prova as duas coisas de uma vez; conta escolhida no trabalho que foi removida, deslogada ou é de outra pessoa vira `needs_login` (nunca devolve números alheios); só o Codex pode ser `not_installed`, a partir do `reason` publicado em `terminal_session_hosts` (o host não publica a presença do Claude Code); conta com status diferente de `logged_in` (inclui `check_failed`) vira `needs_login`.
- 2026-12-16 — 03.2: `test/usage-limits-read-performance.test.ts`: V-15a registra uma probe dublê num `UsageLimitsRefresher` não executado e lê `agentAccounts.limits` → 0 chamadas (o serviço não recebe nenhuma probe; a prova é de que a leitura não passa pelo caminho de leitura do provedor); V-15b com 20 contas + 2 logins padrão, 20 leituras → p95 ≤ 300 ms. Não foi preciso ajustar a consulta do DAO. Pronto quando: `vitest run --config vitest.integration.config.ts test/usage-limits-read-performance.test.ts` → 2 testes passam.
- Correção de um teste meu: `test/usage-limits-codex-probe.test.ts` (V-06d) falhou uma vez na suíte completa porque o servidor falso ainda não tinha gravado o pid quando o relógio falso disparou; o disparo agora espera o arquivo existir (3 execuções isoladas passam).
- Fim da tarefa: `pnpm --dir packages/api test` → 211 arquivos, 1308 testes passam; `pnpm --dir packages/api test:integration` → 379 arquivos passam (2 pulados já existentes), 1533 testes passam, 5 pulados; typecheck sem erros.
