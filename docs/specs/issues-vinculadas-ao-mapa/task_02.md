---
status: completed
title: Origem da conversa e alvos salvos com segurança
type: backend
complexity: high
---

# Task 02: Origem da conversa e alvos salvos com segurança

## Visão geral
No início da conversa, o servidor guarda o item de origem e decide se a issue vai exigir alvo. Ao salvar o rascunho, ele completa os dados de cada alvo e impede que o cliente declare entidades.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `layered-backend` e `trpc-nextjs`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright aqui: os e2e ficam na mini-tarefa 09.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-013: QUANDO a conversa começar pelo mapa, o sistema DEVE guardar o item de origem. A entrega ao Issue Author é da tarefa 03.
- BR-03 (operação inicial) e BR-06 (revisão base).
- B-01: sem item selecionado, não há origem.
- Spec §15: regras de `saveDraft`.
- Apoia REQ-003 e REQ-011, cujas telas são da tarefa 07.
- Não muda: começar pela tela de Issues usa o mesmo envio (spec §9).

## Interfaces
- **Consome:** `MapTarget`, `mapTargetsSchema`, colunas e erros da tarefa 01; `readMapSnapshot`, `MapSnapshot`; `TaskDao.start`, `saveDraft`, `resolveRefinement`.
- **Produz:** `MapOrigin = { kind; itemId; operation; baseRevision }`; `initialOperation(item)`; `findMapItem(snapshot, kind, itemId)`; `hasActiveItems(snapshot)`; `normalizeSavedTargets({ snapshot, current, next })`; entrada `mapOrigin?: { kind, itemId }` em `tasks.start`; `TaskRecord.requiresMapTarget` e `TaskRecord.mapOrigin`; `requiresMapTarget: boolean` na tarefa devolvida por `tasks.byId`.

## Mini-tarefas

- [x] **02.1 — `start` grava a exigência e a origem**
  - **Arquivos:** `packages/api/src/application/services/map-links/mapItemRules.ts` e `mapItemRules.test.ts` (criar), `packages/api/src/application/services/map-links/conversationOrigin.ts` (criar), `packages/api/src/schemas/tasks.ts`, `packages/api/src/controllers/tasksController.ts`, `packages/api/src/application/database/dao/taskDao.ts`, `packages/api/src/infra/database/dao/tasks/{drizzleTaskCommandDao,taskDaoMapping}.ts`, `packages/api/src/controllers/mappers/taskWorkspaceDtoMapper.ts`, `packages/api/src/infra/composition.ts`, `packages/api/test/map-origin-start.test.ts` (criar)
  - **Testes:** V-02a a V-02f, V-03i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/map-links/mapItemRules.test.ts src/controllers/tasksController.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-origin-start.test.ts test/task-api-commands.test.ts` passam; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** `drizzleTaskCommandDao.ts` tem 99 linhas: extraia uma função para outro arquivo antes de acrescentar.
- [x] **02.2 — `saveDraft` completa e confere os alvos**
  - **Arquivos:** `packages/api/src/application/services/map-links/savedTargets.ts` e `savedTargets.test.ts` (criar), `packages/api/src/controllers/tasksController.ts`, `packages/api/test/map-targets-draft.test.ts` (criar)
  - **Testes:** V-03a a V-03f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/map-links/savedTargets.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-targets-draft.test.ts test/task-api-drafts.test.ts` passam
- [x] **02.3 — Refinamento aplica ou descarta `mapTargets`**
  - **Arquivos:** `packages/api/src/infra/database/dao/tasks/drizzleTaskDraftDao.ts` (só se necessário), `packages/api/test/map-targets-refinement.test.ts` (criar)
  - **Testes:** V-03g, V-03h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-targets-refinement.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
- Ordem no `start`: leitura e administração, leitura do mapa, cálculo da origem, gravação. Um item inválido ou removido é recusado com `map_target_invalid`, sem criar tarefa.
- O hash da requisição só inclui a origem quando ela existe. Repetições de antes da mudança continuam válidas.
- `requires_map_target` é verdadeiro quando há ao menos uma entidade não removida, mesmo sem origem.
- Em `saveDraft`, compare os alvos recebidos com os da revisão atual: o que já existia mantém `baseRevision`, `name` e `type`; o que é novo recebe esses valores do mapa. O que o cliente mandar nesses campos é ignorado.

### Arquivos relevantes
- `packages/api/src/controllers/tasksController.ts` (94 linhas): ponto de entrada; ponha a lógica nova em `map-links/`
- `packages/api/src/infra/database/dao/tasks/taskCommandHelpers.ts`: `payloadHash` e recibos
- `packages/api/test/task-api-support.ts`: fixture das tarefas

### Decisões relacionadas
- DEC-01, DEC-05
- P-01: conversa iniciada com mapa vazio nunca passa a exigir alvo

## Premissas
- `requiresMapTarget` não está na lista de contratos da spec, mas a tela precisa dele para dizer que falta alvo (REQ-016). Ele é só informativo; a regra fica no servidor.

## Testes atribuídos
- [ ] V-02a: mapa com "Pedidos" (Identificado), `start` com essa origem → exigência verdadeira, origem com `change` e a revisão atual do mapa · router + Postgres
- [ ] V-02b: origem "Cupons" (Planejado) → operação `create` · router + Postgres
- [ ] V-02c: origem conexão "API → Banco" → `kind` `connection` e operação `change` · router + Postgres
- [ ] V-02d: origem removida ou de outro projeto → `map_target_invalid`, nenhuma tarefa criada · router + Postgres
- [ ] V-02e: mapa vazio → exigência falsa; mapa com itens e sem origem → exigência verdadeira e origem nula · router + Postgres
- [ ] V-02f: repetir a mesma `requestKey` → mesma tarefa; mesma chave com outra origem → `request_key_reused`; envio sem origem mantém o hash atual · router + Postgres
- [ ] V-03a: alvo novo com nome, tipo e revisão forjados → salvo com os valores do mapa · router + Postgres
- [ ] V-03b: item de outro projeto → `map_target_invalid`, revisão inalterada · router + Postgres
- [ ] V-03c: item novo já removido → recusado; alvo mantido cujo item foi removido depois → salvo · router + Postgres
- [ ] V-03d: proposta inventada ou alterada pelo cliente → `map_target_invalid` · router + Postgres
- [ ] V-03e: mudar operação e intenção depois de o mapa avançar → `baseRevision` não muda · router + Postgres
- [ ] V-03f: tirar um alvo → nova revisão sem ele e com `mapTargets` entre os caminhos editados · router + Postgres
- [ ] V-03g: aplicar os 8 campos gerados do refinamento → alvos da proposta valem · router + Postgres
- [ ] V-03h: aplicar só o título, ou descartar → alvos atuais intactos · router + Postgres
- [ ] V-03i: `tasks.byId` → `requiresMapTarget` igual ao gravado · router + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- `pnpm --dir packages/api typecheck` sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2026-12-31 — 02.3: refinamento aplica alvos selecionados e mantém os atuais ao aplicar outro campo; integração passou (2 testes); typecheck API passou.
- 2026-12-31 — 02.1: origem e exigência calculadas no start e persistidas; unitários passaram (10 testes), integração passou (16 testes) e typecheck da API passou.
- 2026-12-31 — 02.2: alvos novos recebem metadados do mapa; alvos existentes preservam revisão/nome/tipo; unitário passou (5 testes), integração passou (10 testes).
