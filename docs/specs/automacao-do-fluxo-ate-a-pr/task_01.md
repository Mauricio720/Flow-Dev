---
status: completed
title: Base da automação — banco, contratos e DAO
type: backend
complexity: medium
---

# Task 01: Base da automação — banco, contratos e DAO

## Visão geral
Cria o que todas as outras tarefas consomem: a migration 0078, os tipos e o esquema da configuração, os erros novos e o DAO da automação, com a leitura do limite de rodadas. Nada muda para a operadora ainda.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- NÃO RODE A SUÍTE COMPLETA nem e2e fora da mini-tarefa 09.3. Rode só os testes citados, o typecheck e, em `apps/web`, o lint. A suíte completa é da etapa de Regressão.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- BR-02 (forma e limites da configuração), §14 (modelo de dados), §15 (contratos e erros).
- DEC-03: `config` em jsonb validado por zod na escrita e na leitura; `stage_rules` guarda a cópia que vale para a etapa.
- DEC-05: eventos da automação em tabela própria.
- Não muda: nenhuma linha existente; o código atual roda com a 0078 aplicada (§20).

## Interfaces
- **Consome:** `agentChoiceSchema` (`schemas/plan.ts`), `fixChoicesSchema` (`schemas/review.ts`), `requestKeyOf` (`S/review/reviewRequestKeys.ts`), `PlanRunPauseCode` (`S/plan-run/planRunSelection.ts`), `TaskErrorReason` (`S/tasks/taskErrors.ts`).
- **Produz:**
  - `S/automation/automationTypes.ts`:
    - `AutomationState = "running" | "paused" | "completed" | "cancelled"`
    - `AutomationStage = "execution" | "review" | "qa" | "regression" | "publication"`
    - `AutomationPauseCode = "operator" | "caveats" | "round_limit" | "criteria_blocked" | "stage_failed" | "usage_limit" | "stage_stopped" | "plan_waiting" | "work_changed"` (P-1 a P-9, nesta ordem)
    - `AutomationEventKind = "accepted" | "fix_requested" | "retried" | "paused" | "resumed" | "config_changed"`
    - `AutomationStageRules = { roundLimit: number; acceptCaveats: boolean }`
    - `AutomationConfig`, inferido do esquema (forma exata no §15)
  - `schemas/automation.ts`: `automationConfigSchema` e as entradas `automationGetInputSchema`, `automationStartInputSchema`, `automationChangeInputSchema` (`revision`), `automationUpdateInputSchema`
  - `S/automation/automationRequestKeys.ts`: `automationRequestKey(input: { automationId: string; sequence: number }): string`
  - `application/database/dao/automationDao.ts`: `AutomationRecord`, `AutomationEventRecord` e a interface
    - `create(input: NewAutomation): Promise<AutomationRecord>`
    - `findActive(taskId)`, `findLatest(taskId)`, `findByRequestKey(userId, requestKey)`
    - `listForHost(hostId): Promise<AutomationRecord[]>` (em andamento e pausadas)
    - `transition(input: { id: string; revision: number; next: AutomationNext; event?: NewAutomationEvent }): Promise<AutomationRecord | null>`
    - `events(automationId): Promise<AutomationEventRecord[]>`
    - `roundLimitFor(taskId): Promise<number | null>`
  - `I/database/dao/automation/drizzleAutomationDao.ts`: `DrizzleAutomationDao`
  - `TaskErrorReason` ganha `automation_unavailable`, `automation_active`, `automation_changed`, `automation_stage_started`, `automation_config_invalid` e `automation_running`

## Mini-tarefas

- [x] **01.1 — Migration 0078 com rollback**
  - **Arquivos:** `packages/api/drizzle/0078_task_automations.sql` e `0078_task_automations_rollback.sql` (criar), `packages/api/drizzle/meta/_journal.json`, `packages/api/test/databaseMigrations.ts` (`FEATURE_MIGRATIONS`), `I/database/schema/tasks/automations.ts` (criar), `I/database/schema/tasks/{reviewCycles,sessionPlanRuns}.ts`, `I/database/schema.ts`, `packages/api/test/automations-migration.test.ts` (criar)
  - **Testes:** V-13a, V-13b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automations-migration.test.ts test/migrations.test.ts` passa
  - **Nota:** o `when` do journal precisa ser maior que o da 0077 (`1795800000018`); `when` menor faz o `db:migrate` pular a migration.
- [x] **01.2 — Tipos, esquema da configuração, chave e erros**
  - **Arquivos:** `S/automation/{automationTypes,automationRequestKeys,automationErrorCatalog}.ts` e `schemas/automation.ts` (criar), `S/tasks/{taskErrors,taskErrorMessage}.ts`, `controllers/taskErrorMapper.ts`, `schemas/automation.test.ts` e `S/automation/automationErrorCatalog.test.ts` (criar)
  - **Testes:** V-02a, V-02b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/schemas/automation.test.ts src/application/services/automation/automationErrorCatalog.test.ts` passa
- [x] **01.3 — DAO com revisão esperada, eventos e limite**
  - **Arquivos:** `application/database/dao/automationDao.ts` e `I/database/dao/automation/drizzleAutomationDao.ts` (criar), `packages/api/test/automation-dao.test.ts` e `packages/api/test/automation-support.ts` (criar)
  - **Testes:** V-13c, V-13d, V-13e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-dao.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
S = `packages/api/src/application/services`, I = `packages/api/src/infra`. Caminhos sem prefixo são relativos a `packages/api/src`. Skill: `layered-backend`.

- As tabelas, colunas e índices estão no §14. Acrescente `check` para `state`, `stage`, `pause_code`, `kind`, `revision >= 1`, `stage_retries >= 0`, `sequence >= 0` e `detail` até 500 caracteres.
- `publication_id` aponta para `task_publications` com `ON DELETE SET NULL`; `started_by` com `RESTRICT`, como em `task_publications`.
- `transition` grava o evento na mesma transação e incrementa `revision`. Com revisão antiga, devolve `null` e não grava evento.
- `roundLimitFor` lê `stage_rules.roundLimit` da automação `running` ou `paused`; nos demais casos, `null` (§15, "Porta do limite").
- `automation-support.ts` semeia uma automação em qualquer estado, com `stage_rules`; as tasks 03, 04, 05 e 06 o reutilizam.

Mensagens dos erros (texto exato da spec, onde ela o dá):
- `automation_changed`: "A automação mudou. Veja o estado atual." · CONFLICT
- `automation_stage_started`: "Esta etapa já começou." · CONFLICT
- `automation_running`: "A automação está conduzindo este trabalho. Pause ou cancele para agir à mão." · CONFLICT
- `automation_active`: já existe automação ativa · CONFLICT
- `automation_unavailable`: a mensagem é o motivo recebido em `fieldErrors.message` · PRECONDITION_FAILED
- `automation_config_invalid`: motivo em `fieldErrors.message` e campo em `fieldErrors.field` · BAD_REQUEST

### Arquivos relevantes
- `packages/api/drizzle/0073_regression_cycles.sql` e `packages/api/test/regression-cycles-migration.test.ts`: molde de migration com rollback testado.
- `I/database/schema/tasks/publications.ts`: molde de tabela com `request_key`, estado e índice único parcial.
- `S/machines/machineErrorCatalog.ts`: molde de catálogo de erros por domínio.

### Arquivos afetados
- `S/tasks/taskErrors.ts`, `S/tasks/taskErrorMessage.ts`, `controllers/taskErrorMapper.ts`, `I/database/schema.ts`.

### Decisões relacionadas
- DEC-03 e DEC-05 (§17).

## Premissas
- `automation_running` não está na lista de erros do §15; a recusa de REQ-027 tem mensagem própria e precisa de um motivo próprio.
- A 0078 está livre hoje. Confira de novo na `main` antes de criar.

## Testes atribuídos
- [ ] V-13a: banco com ciclos, plano em execução e publicação existentes → a 0078 mantém todas as linhas, com `failure_code` e `pause_code` nulos; o rollback remove as duas tabelas e as duas colunas e mantém as linhas · Postgres
- [ ] V-13b: segunda automação `running` ou `paused` no mesmo trabalho → recusada pelo índice; com a primeira `completed` ou `cancelled` → aceita; apagar o trabalho apaga automação e eventos · Postgres
- [ ] V-02a: `roundLimit` 0 e 11 → inválidos; 1 e 10 → válidos; `qa` nulo e `review` nulo → aceitos pelo esquema; tipo de correção repetido → inválido · esquema zod
- [ ] V-02b: cada motivo novo → código HTTP e mensagem exata da lista acima; `automation_config_invalid` devolve o campo · catálogo e mapeador
- [ ] V-13c: `roundLimitFor` → valor de `stage_rules` com a automação `running` e com ela `paused`; `null` sem automação, `completed` ou `cancelled`; editar só `config.roundLimit` não muda o valor · Postgres
- [ ] V-13d: `transition` com revisão antiga → `null`, sem alterar a linha nem gravar evento; com a revisão certa → revisão + 1 e o evento na mesma transação · Postgres
- [ ] V-13e: dois `create` simultâneos com chaves diferentes → uma só automação; `config` gravado fora do esquema → a leitura falha com erro identificável, não com objeto parcial · Postgres

## Critérios de sucesso
- As 3 mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e os 7 testes passando.
- 0078 registrada no journal e em `FEATURE_MIGRATIONS`, com rollback testado.
- Typecheck de `packages/api` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
- 01.1 — `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automations-migration.test.ts test/migrations.test.ts` — passou (2 arquivos, 4 testes).
- 01.2 — `pnpm --dir packages/api exec vitest run src/schemas/automation.test.ts src/application/services/automation/automationErrorCatalog.test.ts` — passou (2 arquivos, 9 testes).
- 01.3 — `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-dao.test.ts` — passou (1 arquivo, 3 testes); `pnpm --dir packages/api typecheck` — passou.
