---
status: completed
title: Migration 0075 e pasta do projeto por máquina
type: backend
complexity: high
---

# Task 01: Migration 0075 e pasta do projeto por máquina

## Visão geral
Cria as tabelas e colunas de que toda a feature depende e faz cada máquina guardar a própria pasta do projeto. Ao final, duas instâncias no mesmo banco configuram caminhos diferentes sem se sobrescrever, e as composições aceitam `hostId` por parâmetro, o que permite aos testes simular duas máquinas.

<critical>
- LEIA a spec (`spec.md`, nesta pasta), `AGENTS.md`, `.claude/rules/code-standards.md` e as skills indicadas em "Detalhes de implementação" antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados; concorrência sincronizada por transação, nunca por espera fixa.
- NÃO rode a suíte completa nem o e2e completo: isso é da etapa de Regressão. Rode só os testes citados aqui, os que cobrem diretamente os arquivos que você alterou, e o typecheck e o lint dos pacotes alterados (`packages/api` não tem script de lint). Não aumente `testTimeout` nem defina `TEST_DATABASE_URL`.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-023: o sistema DEVE guardar a pasta de cada projeto por pessoa e por máquina.
- REQ-028: na atualização, DEVE definir como dona a máquina da última sessão aberta com sucesso; sem sessão com máquina registrada, sem dona.
- REQ-029: na atualização, DEVE manter válidas as pastas já configuradas na máquina que as usava.
- B-09: a pasta só conta como ocupada pelas sessões da própria máquina.

## Interfaces
- **Consome:** `machineIdentity()` (`src/infra/terminal/machineIdentity.ts`), `LocalCheckoutDao`, `LocalCheckoutService.verify`.
- **Produz:**
  - tabela Drizzle `taskMachines` (`task_machines`: `taskId`, `hostId`, `version`, `assignedBy`, `assignedAt`);
  - colunas `projectLocalCheckouts.hostId` e `terminalSessionHosts.lastSeenAt`;
  - `new DrizzleLocalCheckoutDao(database, hostId)`; `find`, `save` e `remove` mantêm a assinatura e filtram por essa máquina;
  - `LocalCheckoutDao.findUnassigned(userId, projectId)` e `LocalCheckoutDao.adopt({ userId, projectId }): Promise<boolean>`;
  - `TerminalSessionDao.hasActiveSessionAtPath({ path, hostId }): Promise<boolean>`;
  - `hostId?: string` nos parâmetros de `createQaController`, `createRegressionController`, `createPublicationController`, `createRouteSwitchChoiceValidation`, `createPlanController`, `createLocalCheckoutService`, `stageTaskReader`, `createPublicationStageLoader`, `createWorktreeRemovalService` e `createWorkCodeService`, com `machineIdentity()` como padrão;
  - `test/two-machines-support.ts`: constantes `CASA = "casa:ana"` e `NOTEBOOK = "notebook:ana"` e a montagem de duas composições sobre o mesmo banco, com clones em pastas diferentes.

## Mini-tarefas

- [x] **01.1 — Migration com preenchimento e rollback**
  - **Arquivos:** `packages/api/drizzle/0075_work_machines.sql` e `0075_work_machines_rollback.sql` (criar), `drizzle/meta/_journal.json`, `drizzle/MIGRATION.md`, `src/infra/database/schema/tasks/machines.ts` (criar), `schema/tasks/terminalTables.ts`, `schema/tasks/sessionInteraction.ts`, `schema/projectLocalCheckouts.ts`, `test/databaseMigrations.ts`, `test/task-schema-invariants.test.ts`, `test/work-machines-migration.test.ts` (criar)
  - **Testes:** V-10a a V-10g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machines-migration.test.ts test/task-schema-invariants.test.ts test/migrations.test.ts` passa
  - **Nota:** no journal, `when` precisa ser maior que `1795800000015` (0074), senão a migration é ignorada no banco dev. Declarar `host_id` da pasta com default `''` no schema Drizzle mantém o DAO atual compilando até a 01.3. `MIGRATION.md` recebe a 0075 e a ordem da seção 20. Não aplicar no banco dev.
- [x] **01.2 — Composições aceitam `hostId` e a pasta ocupada é por máquina**
  - **Arquivos:** `packages/api/src/infra/{qaComposition,regressionComposition,publicationComposition,publicationStageComposition,routeSwitchChoiceComposition,planComposition,workCodeComposition,worktreeComposition,localCheckoutComposition,planRunComposition,reviewComposition}.ts`, `src/application/database/dao/terminalSessionDao.ts`, `src/infra/database/dao/terminal/drizzleTerminalSessionDao.ts`, `test/two-machines-support.ts` (criar), `test/local-checkout-machines.test.ts` (criar)
  - **Testes:** V-08c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/local-checkout-machines.test.ts test/publication-start-checkout.test.ts test/publication-start.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** só repasse de parâmetro; em produção o valor continua sendo `machineIdentity()`.
- [x] **01.3 — DAO da pasta por máquina e adoção da linha antiga**
  - **Arquivos:** `src/infra/database/dao/projects/drizzleLocalCheckoutDao.ts`, `src/application/database/dao/localCheckoutDao.ts`, `src/application/services/projects/localCheckoutService.ts`, `src/application/services/terminal/terminalOpenGuard.ts`, as composições da 01.2 e `terminalComposition.ts` que instanciam o DAO, os suportes `test/{review-cycle,local-checkout,regression-api,qa-cycle,terminal,terminal-event}-support.ts`, `apps/web/e2e/fixtures/qaCycleSeed.ts`, `test/local-checkout-machines.test.ts`
  - **Testes:** V-08a, V-08b, V-10h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/local-checkout-machines.test.ts test/local-checkout.test.ts test/terminal-open-guards.test.ts test/terminal-schema.test.ts test/plan-run-start.test.ts` e `pnpm --dir packages/api exec vitest run src/application/services/projects` passam; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros
  - **Nota:** adotar só depois de validar a pasta, com `UPDATE … WHERE host_id = ''`. Pasta que não valida nesta máquina não é adotada e a tela age como "sem pasta".

## Detalhes de implementação
Skills: `layered-backend`. Espelhe a 0074 (`drizzle/0074_account_failover*.sql`, `test/account-failover-migration.test.ts`) no formato da migration e do teste. Esquema, preenchimento e rollback: spec §14.

### Arquivos relevantes
- `packages/api/src/infra/reviewComposition.ts` e `planRunComposition.ts`: já aceitam `overrides.hostId`; é o padrão a copiar.
- `packages/api/test/databaseMigrations.ts`: lista `FEATURE_MIGRATIONS`, usada pela integração e pelo `e2e:prepare`.

### Arquivos afetados
- Testes que gravam `project_local_checkouts` direto: `plan-run-start`, `artifact-capture-history`, `plan-run-step`, `review-cycle-start`, `notification-points-review-plan-publication`, `terminal-schema`. Ajuste o `host_id` e rode os que mudar.

### Decisões relacionadas
- DEC-05 (spec §17): `last_seen_at` nasce aqui, mas só é gravado na task 06.

## Premissas
- P-01 (spec §11): a identidade é `hostname:usuário`, sem mudança.

## Testes atribuídos
Fronteira real: migrations e DAOs no Postgres de teste; git real nos clones.
- [ ] V-10a: trabalho com sessões abertas em `casa` e depois em `notebook` → dona `notebook`, versão 1, `assigned_by` nulo
- [ ] V-10b: a sessão mais recente tem `launch_failed_at` → vale a última aberta com sucesso
- [ ] V-10c: só sessões que falharam, sem sessão, ou sessões sem `host_id` → trabalho sem linha em `task_machines`
- [ ] V-10d: pasta de quem tem sessão no projeto → `host_id` da última sessão dessa pessoa
- [ ] V-10e: pessoa sem sessão no projeto → máquina com o `heartbeat_at` mais recente
- [ ] V-10f: sem sessão e sem máquina registrada → `host_id = ''`
- [ ] V-10g: rollback com duas pastas da mesma pessoa e projeto → sobra a de `updated_at` mais recente, a PK antiga volta e tabela e colunas novas somem; reaplicar funciona
- [ ] V-10h: linha com `''` lida em `notebook` com pasta válida → passa a ser de `notebook`; depois disso `casa` lê "sem pasta"; com pasta inválida a linha continua `''`
- [ ] V-08a: `/home/ana/shop` salvo em `casa` e `/work/shop` em `notebook` → cada máquina relê a sua
- [ ] V-08b: remover a pasta em `notebook` → a de `casa` continua, com a mesma versão
- [ ] V-08c: sessão de `casa` aberta no mesmo caminho do clone de `notebook` → `notebook` não vê a pasta ocupada; sessão da própria `notebook` nesse caminho → vê

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Nenhuma composição de produção chama `machineIdentity()` sem oferecer `hostId` por parâmetro.
- Typecheck dos pacotes alterados (e lint de `apps/web`, se alterado) sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com resultado, desvios. -->
- 01.1 (2026-12-24): criada a migration 0075, schema Drizzle, rollback, journal e documentação. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machines-migration.test.ts test/task-schema-invariants.test.ts test/migrations.test.ts` — passou (3 arquivos, 5 testes).
- 01.2 (2026-12-24): `hostId` repassado nas composições e sessão ativa no caminho filtrada por máquina. Testes direcionados — passou (3 arquivos, 15 testes); `pnpm --dir packages/api typecheck` — passou.
- 01.3 (2026-12-24): DAO isolado por host, adoção condicionada à validação e cenários de máquinas distintas. Testes de task — passou (5 arquivos, 29 testes); `pnpm --dir packages/api exec vitest run src/application/services/projects` — passou (8 arquivos, 63 testes); typecheck de `packages/api` e `apps/web` — passou.
- 01.1 (2026-12-24): criada a migration 0075, schema Drizzle, rollback, journal e documentação. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machines-migration.test.ts test/task-schema-invariants.test.ts test/migrations.test.ts` — passou (3 arquivos, 5 testes).
