---
status: completed
title: Aceitar a parte nova proposta
type: backend
complexity: high
---

# Task 05: Aceitar a parte nova proposta

## Visão geral
Um clique da autora grava a entidade proposta no mapa como Planejado e troca a proposta por um alvo, em uma só transação. Se o mapa recusar, nada muda.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `layered-backend` e `trpc-nextjs`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright aqui: os e2e ficam na mini-tarefa 09.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-007: QUANDO a autora aceitar, o sistema DEVE gravar a entidade como Planejado e trocar a proposta por um alvo "Criar", em um só passo.
- REQ-008: SE o mapa recusar ou o rascunho tiver mudado, ENTÃO DEVE manter os dois como estavam e mostrar o motivo.
- REQ-009: QUANDO a autora recusar, DEVE tirar a proposta sem alterar o mapa.
- BR-09; B-05 e B-06.
- Permissão de §7: só a autora, administradora, que também edita o mapa.

## Interfaces
- **Consome:** `ProposedEntity`, `LinkedTarget` (tarefa 01); `saveDraft` normalizado (02); `planMapChanges`, `writeChanges`, `placeEntities`, `insertRevisions`, `readMapSnapshot`; `findReceipt` e `saveReceipt`.
- **Produz:** `tasks.acceptMapEntity({ projectId, taskId, requestKey, expectedVersion, baseRevisionId, proposalId })` → `{ revision, version, entityId }`.

## Mini-tarefas

- [x] **05.1 — Transação do aceite**
  - **Arquivos:** `packages/api/src/infra/database/dao/map-links/drizzleMapEntityAcceptanceDao.ts` (criar), `packages/api/src/application/database/dao/mapEntityAcceptanceDao.ts` (criar), `packages/api/src/infra/database/dao/application-map/mapRevisionWriter.ts`, `packages/api/src/infra/database/dao/tasks/draftRevisionWriter.ts` (extrair de `drizzleTaskDraftDao.ts`), `packages/api/test/map-entity-acceptance.test.ts` (criar)
  - **Testes:** V-06a, V-06b, V-06d, V-06e, V-06f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-entity-acceptance.test.ts test/task-api-drafts.test.ts test/application-map-apply.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** `insertRevisions` passa a aceitar `requestId` nulo; a coluna já permite.
- [x] **05.2 — Serviço, permissão e procedimento**
  - **Arquivos:** `packages/api/src/application/services/map-links/mapEntityAcceptanceService.ts` (criar), `packages/api/src/schemas/tasks.ts`, `packages/api/src/controllers/tasksController.ts` ou controller próprio, `packages/api/src/routers/tasks.ts`, `packages/api/src/infra/mapLinksAcceptanceComposition.ts` (criar), `packages/api/test/map-entity-acceptance-router.test.ts` (criar)
  - **Testes:** V-06g, V-06h, V-08a, V-08b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-entity-acceptance-router.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** `routers/tasks.ts` tem 98 linhas: mova parte dele para outro arquivo antes de acrescentar.
- [x] **05.3 — Aceites simultâneos**
  - **Arquivos:** `packages/api/test/map-entity-acceptance-race.test.ts` (criar)
  - **Testes:** V-06c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-entity-acceptance-race.test.ts` passa em 5 execuções seguidas

## Detalhes de implementação
- Ordem fixa das travas: linha da tarefa, depois `project_maps`. O chat do mapa não trava tarefa, então não há ciclo.
- Dentro da transação: recibo, versão, revisão, operação ativa, refinamento pendente, exclusão em andamento e proposta. Só depois o plano do mapa.
- Monte uma operação `create_entity` com `state: "planned"` e o pai como referência. Se `refused` tiver algo, lance `map_entity_refused` com o motivo do mapa, o que desfaz tudo.
- `baseRevision` do alvo novo é a revisão do mapa já com a entidade gravada.
- Os limites e as recusas são os de `planMapChanges`; não os reescreva.

### Arquivos relevantes
- `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts` (`apply`): sequência de escrita a espelhar
- `packages/api/src/infra/database/dao/tasks/taskDraftReceipt.ts`: recibos do rascunho
- `packages/api/src/application/application-map/planEntityOperations.ts`: motivos de recusa

### Decisões relacionadas
- DEC-03: aceite usa as mesmas regras e a mesma escrita do chat

## Premissas
- Recusar não tem procedimento próprio: a tela salva o rascunho sem a proposta, o que `saveDraft` já aceita.

## Testes atribuídos
- [ ] V-06a: aceite → entidade Planejada com posição, revisão do mapa com autoria da pessoa e alvo `create` no lugar da proposta · serviço + Postgres
- [ ] V-06b: repetir com a mesma `requestKey` → mesmo resultado e uma só entidade · serviço + Postgres
- [ ] V-06c: dois aceites simultâneos com chaves diferentes → uma entidade; o outro recebe `revision_conflict` · transações simultâneas + Postgres
- [ ] V-06d: entidade pai removida → `map_entity_refused` com o motivo; mapa e rascunho iguais · serviço + Postgres
- [ ] V-06e: mapa com 300 entidades → recusa citando o limite; nada gravado · serviço + Postgres
- [ ] V-06f: versão ou revisão antiga → `revision_conflict`; nada gravado · serviço + Postgres
- [ ] V-06g: salvar o rascunho sem a proposta → ela some e o mapa não muda · router + Postgres
- [ ] V-06h: aceitar e depois tirar o alvo → entidade continua Planejada no mapa · router + Postgres
- [ ] V-08a: outra administradora → `author_required`; autora que deixou de ser administradora → `admin_required` · router + Postgres
- [ ] V-08b: autora em repositório arquivado → `repository_archived`; proposta e mapa iguais · router + Postgres, GitHub falso

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- `pnpm --dir packages/api typecheck` sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2026-12-31 — 05.1: implementada a transação com ordem de trava tarefa → mapa, aceite/recibo idempotente, plano e escrita pelo mesmo fluxo do mapa, revisão do rascunho e vínculo no lugar da proposta. Extraída a escrita de revisão em `draftRevisionWriter.ts`. Alteração fora da lista: migration 0083 e `databaseMigrations.ts` para permitir a chave de recibo `acceptMapEntity`, necessária pelo constraint atual. Integração `test/map-entity-acceptance.test.ts test/task-api-drafts.test.ts test/application-map-apply.test.ts` passou (26); `pnpm --dir packages/api typecheck` passou.
- 2026-12-31 — 05.2: adicionados service, controller com autorização do autor/admin e `requireWrite`, schema/procedimento `tasks.acceptMapEntity`, composição e extração da rota para `taskMapEntityAcceptance.ts` devido ao tamanho do router. Integração `test/map-entity-acceptance-router.test.ts` passou (5); `pnpm --dir packages/api typecheck` passou.
- 2026-12-31 — 05.3: teste concorrente com duas chaves demonstra uma criação e `revision_conflict` para a segunda transação. Integração `test/map-entity-acceptance-race.test.ts` passou em 5 execuções sequenciais; `pnpm --dir packages/api typecheck` passou.
