---
status: completed
title: Automação diante de conflito com a base
type: backend
complexity: high
---

# Task 07: Automação diante de conflito com a base

## Visão geral

Quando a automação encontra conflito ao publicar, ela roda a Regressão de novo uma vez, o que integra a base e resolve o conflito. Se houver outro conflito, pausa com o motivo.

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

- REQ-018 (US-03, cenário 4) — spec §6
- REQ-016 na automação: base não conferida pausa com o motivo
- DEC-01: a leitura da automação reconhece `integrate`
- Não muda: o limite atual de uma repetição da Regressão; as demais pausas (§9).

## Interfaces

**Consome:**

- Task 05: ciclo em `executing`/`integrate` e falha de integração
- Task 06: registro `publication` com `conflict`, erros `publication_base_conflict` e `publication_base_unavailable`
- `decideAutomation`, `AutomationStepApply`, `automationHistory`, `REGRESSION_RERUN_DETAIL`

**Produz:**

```ts
// AutomationSituation ganha
baseConflict?: { files: string[]; at: Date } | null   // só se for mais novo que o fim da última Regressão
```

## Mini-tarefas

- [x] **07.1 — A decisão trata o conflito como motivo para repetir a Regressão**
  - **Arquivos:** `application/services/automation/{automationSituationTypes,automationProgress,automationRegressionDecision,automationStageState,automationPauseReasons}.ts` (alterar), `application/services/automation/automationBaseConflict.test.ts` (criar)
  - **Testes:** V-08a, V-08b, V-08c, V-08e, V-08g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/automation` passa
- [x] **07.2 — O passo da automação aplica a decisão com dados reais**
  - **Arquivos:** `application/services/automation/{automationSituation,automationStepApply,automationHistory}.ts` (alterar), `application/database/dao/automationSituationDao.ts` e `infra/database/dao/automation/drizzleAutomationSituationDao.ts` (alterar), `packages/api/test/automation-base-conflict.test.ts` (criar)
  - **Testes:** V-08d, V-08f, V-08h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-base-conflict.test.ts test/automation-step.test.ts test/automation-step-failures.test.ts test/automation-situation.test.ts test/automation-retry-publication.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** hoje qualquer `TaskError` ao iniciar uma etapa pausa a automação em `AutomationStepApply.fail`. O conflito precisa sair desse caminho e ser decidido na volta seguinte.

## Detalhes de implementação

- `firstPendingStage` devolve `regression` quando há `baseConflict`, mesmo com a Regressão aprovada e o código igual.
- A repetição conta no limite atual: o evento `retried` com `REGRESSION_RERUN_DETAIL` é o que `automationHistory` soma. `isRegressionRerun` hoje só olha se o código mudou; inclua o conflito.
- Esgotado o limite, pause com um motivo que cite os arquivos, e não "O código mudou de novo".
- `executing` já conta como etapa em andamento, então a automação espera durante a integração. O teste confirma.
- Falha de integração segue `decideFailedCycle`: uma nova tentativa e depois pausa. Confira que ela nunca pede `accept`.

### Arquivos relevantes

- `packages/api/src/application/services/automation/automationDecision.ts`: ordem da decisão
- `packages/api/test/automation-live-support.ts`: mundo com automação e git reais

### Arquivos afetados

- `packages/api/src/application/services/automation/__fixtures__/`: situações usadas nos testes

### Decisões relacionadas

- DEC-01 (spec §17): a etapa continua sendo a Regressão, sem estado novo para a automação

## Premissas

- Base não conferida ao publicar pausa a automação com o motivo, sem gastar a repetição da Regressão. A spec só define o caso de conflito.

## Testes atribuídos

- [x] V-08a: Regressão aprovada, código igual e conflito ao publicar → decide iniciar a Regressão · regra de decisão
- [x] V-08b: segundo conflito depois da repetição → pausa citando os arquivos · regra de decisão
- [x] V-08c: ciclo em `executing`/`integrate` → espera · regra de decisão
- [x] V-08e: integração falhou → uma nova tentativa; falhou de novo → pausa com o motivo, sem aceite · regra de decisão
- [x] V-08g: conflito registrado antes do fim da última Regressão → ignorado, e a publicação é iniciada · regra de decisão
- [x] V-08d: GitHub fora do ar ao publicar → pausa com "Não foi possível conferir a base. Tente de novo." e nenhuma Regressão nova · worker, Postgres e git
- [x] V-08f: base avança sem conflito → a automação publica sem repetir a Regressão · worker, Postgres e git
- [x] V-08h: conflito ao publicar → a automação continua `running`, abre uma Regressão nova e registra um evento `retried` · worker, Postgres e git

## Critérios de sucesso

- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api typecheck` sem erros.

## Registro de execução

2026-12-29 · 07.1 · conflito novo exige Regressão; conflito mais antigo é ignorado; segunda colisão pausa citando arquivos · `pnpm --dir packages/api exec vitest run src/application/services/automation` → 13 arquivos, 95 testes passaram · sem desvios
2026-12-29 · 07.2 · situação carrega conflito da publicação mais novo que a Regressão; início da publicação recusado volta à decisão sem gastar retry · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-base-conflict.test.ts test/automation-step.test.ts test/automation-step-failures.test.ts test/automation-situation.test.ts test/automation-retry-publication.test.ts` → 5 arquivos, 18 testes passaram; `pnpm --dir packages/api typecheck` → sem erros · sem desvios
