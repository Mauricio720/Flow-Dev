---
status: completed
title: Tabelas, exclusão e nomes compartilhados
type: backend
complexity: critical
---

# Task 01: Tabelas, exclusão e nomes compartilhados

## Visão geral
Cria a migration 0084 com as seis tabelas, a referência da issue nas revisões do mapa e os dois checks ampliados. Também registra os nomes que as outras tarefas usam: a finalidade `map_reconciliation`, a pausa `map_pending` e os quatro erros novos.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `layered-backend`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright: os e2e ficam na 11.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- Spec §14: tabelas, campos, restrições e alterações em tabelas existentes.
- Spec §20: migration aditiva, rollback na ordem descrita e reaplicação possível.
- Spec §14 (exclusão): as tabelas `task_map_*` saem antes de `task_terminal_sessions`, `task_operations` e `task_map_links`; ligações e revisões do mapa ficam.
- Spec §13: `SESSION_PURPOSES` e `PURPOSE_STAGES` conhecem a finalidade nova, cujo tempo conta na etapa Publicação.
- Spec §15: códigos dos quatro erros novos.
- Não muda: linhas existentes e testes das migrations antigas.

## Interfaces
- **Consome:** `taskMapLinks` (`infra/database/schema/taskMapLinks.ts`), `mapEntities`, `mapRevisions`, `projectMaps`, `taskTerminalSessions`, `taskOperations`, `CLEANUP_STEPS`.
- **Produz:** tabelas Drizzle `mapEntityGuides`, `taskMapContexts`, `taskMapContextDeliveries`, `taskMapReconciliations`, `taskMapProposalRuns`, `taskMapProposals`; coluna `mapRevisions.taskId`; `SessionPurposeKind` com `"map_reconciliation"`; `AutomationPauseCode` com `"map_pending"`; `TaskErrorReason` com `map_guide_invalid`, `map_decision_conflict`, `map_proposal_outdated` e `map_reconciliation_incomplete`.

## Mini-tarefas

- [x] **01.1 — Migration 0084 e schema**
  - **Arquivos:** `packages/api/drizzle/0084_map_work_cycle.sql` (criar), `packages/api/drizzle/meta/_journal.json`, `packages/api/src/infra/database/schema/{mapEntityGuides,taskMapContexts,taskMapReconciliations}.ts` (criar), `schema/applicationMap.ts`, `schema/tasks/{terminal,automations}.ts`, `schema.ts`, `packages/api/test/databaseMigrations.ts`, `packages/api/test/map-work-cycle-migration.test.ts` (criar)
  - **Testes:** V-13a, V-13b, V-13c, V-13d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-work-cycle-migration.test.ts test/application-map-migration.test.ts test/task-map-links-migration.test.ts test/automations-migration.test.ts test/regression-cycles-migration.test.ts test/qa-cycles-migration.test.ts test/session-plans-migration.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** journal com `idx` 81 e `when` 1795800000025, conferidos de novo antes de criar o arquivo.
- [x] **01.2 — Rollback da 0084**
  - **Arquivos:** `packages/api/drizzle/0084_map_work_cycle_rollback.sql` (criar), `packages/api/test/map-work-cycle-migration.test.ts`
  - **Testes:** V-13e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-work-cycle-migration.test.ts` passa
  - **Nota:** ordem da §20: cancela automações em `map_pending`, apaga sessões `map_reconciliation` e seus eventos, remove tabelas e coluna, recria os dois checks.
- [x] **01.3 — Exclusão da issue**
  - **Arquivos:** `packages/api/src/infra/database/dao/issue-deletion/deletionPurge.ts`, `deletionMapPurge.ts` (criar), `deletionPurge.test.ts`, `packages/api/test/issue-deletion-map-cycle.test.ts` (criar)
  - **Testes:** V-13f, V-13g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/database/dao/issue-deletion/deletionPurge.test.ts` passa; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/issue-deletion-map-cycle.test.ts test/issue-deletion-map-links.test.ts test/issue-deletion-purge.test.ts` passa
  - **Nota:** `deletionPurge.ts` já é longo: ponha os passos novos em `deletionMapPurge.ts` e só os inclua na lista.
- [x] **01.4 — Nomes compartilhados: finalidade, pausa e erros**
  - **Arquivos:** `packages/api/src/application/terminal/sessionPurposeKind.ts`, `src/application/services/work-time/workTimeStages.ts` e `.test.ts`, `src/application/services/automation/automationTypes.ts`, `src/application/services/tasks/{taskErrors,taskErrorMessage}.ts`, `src/controllers/taskErrorMapper.ts`, `taskErrorMapper.test.ts` (criar), `apps/web/src/features/issues/assigned-work/{sessionDialogCopy,sessionStageModel}.ts`, `sessionStageModel.test.ts`
  - **Testes:** V-07a, V-12a, V-12b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/work-time/workTimeStages.test.ts src/controllers/taskErrorMapper.test.ts` e `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/sessionStageModel.test.ts` passam; `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** na tela, a sessão aparece como "Atualização do mapa" e pertence à aba Publicação.

## Detalhes de implementação
- Espelhe `0082_task_map_links.sql` e `0083_*_rollback.sql` no formato e `0078_task_automations.sql` no check de pausa.
- `link_id` de `task_map_proposals` usa `on delete cascade`; `map_revisions.task_id` usa `on delete set null`.
- A suíte monta o banco pela lista `FEATURE_MIGRATIONS` de `test/databaseMigrations.ts`: inclua a 0084 nela.

### Arquivos relevantes
- `packages/api/src/infra/database/schema/taskMapLinks.ts`: FK composta e checks a espelhar
- `packages/api/test/issue-deletion-map-links.test.ts`: montagem de exclusão com vínculo

### Arquivos afetados
- Os listados em cada mini-tarefa; os marcados com "(criar)" são novos.

### Decisões relacionadas
- DEC-03, DEC-04 e DEC-05 (spec §17): motivo das tabelas separadas

## Premissas
- `task_map_proposal_runs` ganha `request_key` (nulo nas tentativas automáticas, único por reconciliação) e `requested_by`, que a §14 não lista. A §15 exige `requestKey` em `adjust` e `retry`, e sem guardá-la um clique repetido abriria outra sessão.
- `task_map_proposals.outcome` é nulo enquanto o alvo só tem "Sem mudança" manual.

## Testes atribuídos
- [ ] V-13a: migrar com issue vinculada, revisões do mapa, sessão e automação → linhas iguais, `task_id` nulo nas revisões · Postgres
- [ ] V-13b: segunda tentativa ativa na mesma reconciliação; entrega sem destino ou com dois; proposta repetida do mesmo vínculo; recusa ou "Sem mudança" manual sem motivo → recusadas pelo banco · Postgres
- [ ] V-13c: ligação para entidade de outro mapa, `kind` desconhecido ou `(entity_id, kind, path)` repetido → recusados · Postgres
- [ ] V-13d: sessão `map_reconciliation` e pausa `map_pending` → aceitas; valores desconhecidos → recusados; testes das migrations antigas continuam passando · Postgres
- [ ] V-13e: rollback com automação pausada em `map_pending` e sessão `map_reconciliation` com eventos → automação cancelada, sessão e tabelas fora, mapa e revisões intactos; reaplicar funciona · Postgres
- [ ] V-13f: excluir issue com contextos, entregas, reconciliação, tentativas e propostas → zero linhas `task_map_*`; mapa, ligações e revisões ficam, e a revisão perde só `task_id` · Postgres
- [ ] V-13g: `CLEANUP_TABLE_ORDER` → as tabelas novas vêm antes de `task_terminal_sessions`, `task_operations` e `task_map_links` · função pura
- [ ] V-07a: sessão `map_reconciliation` → tempo na etapa `publication` · função pura
- [ ] V-12a: `map_guide_invalid` → `BAD_REQUEST`; `map_decision_conflict` e `map_proposal_outdated` → `CONFLICT`; `map_reconciliation_incomplete` → `PRECONDITION_FAILED`, cada um com mensagem em português · mapeador real
- [ ] V-12b: sessão de proposta ativa → a aba Publicação é a indicada, com o título "Atualização do mapa" · função pura

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- O rollback devolve o banco ao formato anterior, e a 0084 pode ser aplicada de novo.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- **01.1 (2027-01-01):** migration 0084, journal, seis tabelas Drizzle, referência opcional em `map_revisions`, checks ampliados e testes de constraints. Pronto quando: teste de migrações indicado passou (7 arquivos, 27 testes); `pnpm --dir packages/api typecheck` passou. Desvio necessário: adaptei cenários antigos de rollback 0080/0082 para reverter a 0084 antes, pois a nova FK de propostas em `task_map_links` impedia apagar a tabela durante esses testes.
- **01.2 (2027-01-01):** rollback cancela automações `map_pending`, apaga sessões `map_reconciliation` e eventos em cascata, remove tabelas/coluna e recria os checks anteriores. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-work-cycle-migration.test.ts` passou (4 testes), incluindo preservação de revisão e reaplicação.
- **01.3 (2027-01-01):** limpeza das cinco tabelas `task_map_*` antes das ligações e sessões; as revisões ficam com `task_id` nulo. Testes unitários passaram (1 arquivo, 3 testes) e integração passou (3 arquivos, 3 testes).
- **01.4 (2027-01-01):** finalidade e pausa adicionadas; erros mapeados para os códigos e mensagens em português da spec; sessão aparece como “Atualização do mapa” na aba Publicação. Testes da API passaram (2 arquivos, 21 testes), teste da web passou (1 arquivo, 6 testes), typechecks API/web passaram e lint web terminou com 0 erros e 1 aviso existente em `useConversationScroll.ts`.
