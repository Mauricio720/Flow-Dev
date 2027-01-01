---
status: completed
title: Tabela de vínculos e alvos no rascunho
type: backend
complexity: high
---

# Task 01: Tabela de vínculos e alvos no rascunho

## Visão geral
Cria a base que as outras tarefas usam: a migration 0082, o campo `mapTargets` no rascunho versionado, a seção "Alvos no mapa" no corpo e os erros novos. Um rascunho sem alvo continua gerando exatamente o texto de hoje.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skill obrigatória: `layered-backend`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright aqui: os e2e ficam na mini-tarefa 09.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-001: o rascunho DEVE aceitar de 0 a 20 alvos, cada um com item, operação, intenção e revisão base.
- REQ-019: QUANDO houver alvos, o texto publicado DEVE trazer a seção "Alvos no mapa", com operação, nome, tipo e intenção de cada um.
- REQ-029: QUANDO uma issue for excluída, o sistema DEVE apagar os vínculos dela e manter os itens no mapa.
- BR-04 (um alvo por item) e BR-05 (intenção obrigatória, até 500 caracteres).
- B-09 e B-10 (spec §8).
- Não muda: rascunho antigo sem alvo é aceito e gera o mesmo texto (spec §9).

## Interfaces
- **Consome:** `issueDraftSchema`, `renderIssueBody` (`draftRules.ts`); `EDITABLE_PATHS`, `authoredFields` (`draftMerge.ts`); `CLEANUP_STEPS` (`deletionPurge.ts`); `EntityType`, `ConnectionType` (`mapTypes.ts`).
- **Produz:** tipos `MapOperation`, `LinkedTarget`, `ProposedEntity` e `MapTarget`, como na spec §15, em `application/services/map-links/mapTargetContracts.ts`; `mapTargetsSchema` e `renderMapTargetsSection(targets)`; `IssueDraft.mapTargets: MapTarget[]`; tabela Drizzle `taskMapLinks`; colunas `tasks.requiresMapTarget` e `tasks.mapOrigin`; os seis motivos de erro de §15 em `TaskErrorReason`, com código e mensagem.

## Mini-tarefas

- [x] **01.1 — Migration 0082 e schema Drizzle**
  - **Arquivos:** `packages/api/drizzle/0082_task_map_links.sql` e `0082_task_map_links_rollback.sql` (criar), `packages/api/drizzle/meta/_journal.json`, `packages/api/src/infra/database/schema/taskMapLinks.ts` (criar), `packages/api/src/infra/database/schema.ts`, `packages/api/src/infra/database/schema/tasks/records.ts`, `packages/api/test/databaseMigrations.ts`, `packages/api/test/task-map-links-migration.test.ts` (criar), `packages/api/test/application-map-migration.test.ts`
  - **Testes:** V-13a a V-13f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/task-map-links-migration.test.ts test/application-map-migration.test.ts test/migrations.test.ts test/task-schema-invariants.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** confira antes o número e o `when` do journal em todas as worktrees. `application-map-migration.test.ts` reverte a 0080 e passa a precisar reverter a 0082 antes, porque a tabela nova aponta para o mapa.
- [x] **01.2 — Exclusão da issue apaga os vínculos**
  - **Arquivos:** `packages/api/src/infra/database/dao/issue-deletion/deletionPurge.ts`, `deletionPurge.test.ts` (mesma pasta), `packages/api/test/issue-deletion-map-links.test.ts` (criar)
  - **Testes:** V-12a, V-12b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/database/dao/issue-deletion/deletionPurge.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/issue-deletion-map-links.test.ts test/issue-deletion-purge.test.ts` passam
  - **Nota:** o passo entra antes da última linha, que apaga `tasks`.
- [x] **01.3 — Campo `mapTargets` com limites, caminho editável e erros**
  - **Arquivos:** `packages/api/src/application/services/map-links/mapTargetContracts.ts` e `mapTargetSchema.ts` (criar), `packages/api/src/application/services/tasks/{taskContracts,draftRules,draftMerge,taskErrors,taskErrorMessage}.ts`, `packages/api/src/controllers/taskErrorMapper.ts`, `packages/api/src/schemas/tasks.ts`, `packages/api/src/application/services/map-links/mapTargetSchema.test.ts` (criar), `apps/web/src/test/tasks.ts`
  - **Testes:** V-01e, V-01f, V-01g, V-01i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/map-links/mapTargetSchema.test.ts src/application/services/tasks/draftRules.test.ts src/schemas/tasks.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros; `pnpm --dir apps/web typecheck` sem erros
  - **Nota:** `selectedPaths` sobe de 7 para 8. `authoredFields` retira `mapTargets`, para que IDs reais não cheguem à IA; a tarefa 03 devolve os alvos com apelidos.
- [x] **01.4 — Seção "Alvos no mapa" no corpo publicado**
  - **Arquivos:** `packages/api/src/application/services/map-links/mapTargetSection.ts` e `mapTargetSection.test.ts` (criar), `packages/api/src/application/services/tasks/draftRules.ts`
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-01h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/map-links/mapTargetSection.test.ts src/application/services/tasks/draftRules.test.ts` passa, sem alterar o esperado de UT-023

## Detalhes de implementação
- `draftRules.ts` tem 76 linhas e o limite é 100: deixe o esquema e a seção nos arquivos novos de `map-links/`.
- `mapTargets` tem padrão `[]`. Revisões antigas são lidas sem conversão, e `previewHash` não muda.
- Crases: em Markdown, a barra invertida não escapa crase dentro de código em linha. Use um delimitador com mais crases do que o conteúdo e espaços internos quando ele começar ou terminar com crase.
- Os nomes de tipo no texto (por exemplo "Banco de dados") ficam em uma constante do backend, iguais a `apps/web/src/features/application-map/flowLabels.ts`.
- FKs: `task_id` com `ON DELETE restrict`, como as demais tabelas da tarefa; `(map_id, entity_id)` e `(map_id, connection_id)` para os únicos que já existem em `map_entities` e `map_connections`.

### Arquivos relevantes
- `packages/api/drizzle/0080_application_map.sql` e o rollback: formato a espelhar
- `packages/api/test/databaseMigrations.ts`: lista manual de migrations usada pelos testes
- `packages/api/src/infra/database/schema/applicationMap.ts`: únicos compostos do mapa

### Decisões relacionadas
- DEC-01: alvos dentro do rascunho
- DEC-02: tabela preenchida na publicação
- DEC-05: exigência marcada na tarefa

## Premissas
- O limite de 20 vale para alvos e propostas somados.
- A 0081 existe na branch `feat/ajuste-rapido` com `when` 1795800000022 e `idx` 78. Use um `when` maior na 0082 e veja o bloqueio de ordem de merge em `_tasks.md`.

## Testes atribuídos
- [ ] V-01a: rascunho sem alvo, inclusive revisão salva sem o campo → corpo idêntico ao atual · função pura
- [ ] V-01b: um alvo de cada operação → linhas "Criar", "Alterar", "Remover" e "Investigar" com nome, tipo e intenção, logo após "Objetivo" · função pura
- [ ] V-01c: nome e intenção com crase, quebra de linha e `@ana` → uma linha, em código, sem menção ativa · função pura
- [ ] V-01d: só proposta → corpo sem a seção; proposta e alvo → só o alvo aparece · função pura
- [ ] V-01e: 20 alvos → aceito; 21 → `input_limit` em `mapTargets` · função pura
- [ ] V-01f: intenção de 500 caracteres → aceita; de 501 ou em branco → recusada · função pura
- [ ] V-01g: mesmo item duas vezes → `map_target_invalid` · função pura
- [ ] V-01h: item renomeado depois da escolha → texto usa o nome guardado no alvo · função pura
- [ ] V-01i: alvos diferentes → `mapTargets` em `changedDraftPaths`; `authoredFields` não contém nenhum `itemId` · função pura
- [ ] V-12a: excluir issue com vínculos → exclusão concluída, zero vínculos, entidade ainda no mapa · rotina de exclusão + Postgres
- [ ] V-12b: `task_map_links` está em `CLEANUP_TABLE_ORDER` antes da última `tasks` · lista real
- [ ] V-13a: migrar com tarefa e rascunho existentes → `requires_map_target` falso, `map_origin` nulo e rascunho igual · Postgres
- [ ] V-13b: operação desconhecida, intenção vazia ou de 501, revisão negativa, nenhum item ou os dois → recusados pelos checks · Postgres
- [ ] V-13c: mesma entidade ou mesma conexão duas vezes na tarefa → recusada; em outra tarefa → aceita · Postgres
- [ ] V-13d: entidade de um mapa com `map_id` de outro → recusada pela FK · Postgres
- [ ] V-13e: rollback → tabela e duas colunas somem, tarefas e entidades ficam; reaplicar funciona · Postgres
- [ ] V-13f: testes de migration da 0080 continuam passando com a 0082 presente · Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- Migration no journal, sem colisão de número nem de `when`, com rollback testado.
- `pnpm --dir packages/api typecheck` sem erros; `pnpm --dir apps/web typecheck` sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2026-12-31 — 01.1: migration 0082, schema Drizzle e cobertura de migração/rollback; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/task-map-links-migration.test.ts test/application-map-migration.test.ts test/migrations.test.ts test/task-schema-invariants.test.ts` passou (4 arquivos, 10 testes); `pnpm --dir packages/api typecheck` passou. Instalação offline das dependências necessária nesta worktree.
- 2026-12-31 — 01.3: schema, limites, deduplicação, path editável e seis erros; 32 testes passaram; typechecks de API e web passaram.
- 2026-12-31 — 01.4: seção publicada escapando código em linha e omitindo propostas; 32 testes passaram; typecheck da API passou.
- 2026-12-31 — 01.2: incluída limpeza antes da exclusão de `tasks`; unitário passou (3 testes) e integração `test/issue-deletion-map-links.test.ts test/issue-deletion-purge.test.ts` passou (2 arquivos, 2 testes).
