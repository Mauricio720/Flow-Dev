---
status: completed
title: Publicação e automação esperam a reconciliação
type: backend
complexity: high
---

# Task 08: Publicação e automação esperam a reconciliação

## Visão geral
Impede a publicação enquanto o mapa não foi reconciliado, por qualquer caminho. A automação espera a proposta, pausa com o motivo e retoma sozinha depois da conclusão.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `layered-backend`; `nextjs-folder-structure` para a tela.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright: os e2e ficam na 11.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-023, REQ-026 e REQ-027 (spec §6).
- US-04 cen. 2: a tela diz quantas propostas faltam.
- Não muda (§9): motivo da Regressão vem antes do motivo do mapa; issue sem vínculo publica e automatiza como hoje.

## Interfaces
- **Consome:** `MapReconciliationReader.situation` e `MapReconciliationSituation` (05 e 06); `publicationBlockReason`, `PublicationStageLoader`, `PublicationService`, `decidePublication`, `decidePausedAutomation`, `AutomationSituationReader`.
- **Produz:** `PublicationBlockReason` com `map_preparing`, `map_pending` e `map_failed`; `PublicationStage.mapPendingTargets: number`; `AutomationSituation.mapReconciliation: MapReconciliationSituation`.

## Mini-tarefas

- [x] **08.1 — Três motivos de bloqueio**
  - **Arquivos:** `packages/api/src/application/services/publication/{publicationRules,publicationStageLoader,publicationTypes}.ts`, `publicationRules.test.ts`, `src/application/services/tasks/taskErrorMessage.ts`, `src/infra/publicationStageComposition.ts`, `apps/web/src/features/issues/assigned-work/{publicationCopy,publicationModel,publicationBarModel}.ts` e `{publicationModel,publicationBarModel}.test.ts`, `apps/web/src/test/publication.ts`
  - **Testes:** V-10a, V-10b, V-10c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationRules.test.ts` e `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/publicationModel.test.ts src/features/issues/assigned-work/publicationBarModel.test.ts` passam; `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** API e textos da tela mudam juntos, porque a tela exige um texto para cada motivo.
- [x] **08.2 — Recusa no servidor**
  - **Arquivos:** `packages/api/test/publication-map-reconciliation.test.ts` (criar), `packages/api/test/publication-support.ts`, `packages/api/src/application/services/publication/publicationStageLoader.ts`
  - **Testes:** V-10d, V-10e, V-10f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/publication-map-reconciliation.test.ts test/publication-stage.test.ts test/publication-start.test.ts test/publication-regression.test.ts test/publication-router.test.ts` passa
- [x] **08.3 — Decisões da automação**
  - **Arquivos:** `packages/api/src/application/services/automation/{automationPublicationDecision,automationPausedDecision,automationPauseReasons,automationSituationTypes}.ts`, `automationPausedDecision.test.ts`, `automationMapDecision.test.ts` (criar), `__fixtures__/automationSituations.ts`
  - **Testes:** V-11a, V-11b, V-11c, V-11d, V-11e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/automation/automationMapDecision.test.ts src/application/services/automation/automationPausedDecision.test.ts src/application/services/automation/automationDecision.test.ts src/application/services/automation/automationStageDecision.test.ts src/application/services/automation/automationSessionStopDecision.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **08.4 — Pausa e retomada no worker**
  - **Arquivos:** `packages/api/src/application/services/automation/automationSituation.ts`, `src/infra/{automationComposition,automationStepComposition}.ts`, `packages/api/test/automation-map-reconciliation.test.ts` (criar), `packages/api/test/automation-step-support.ts`
  - **Testes:** V-11f, V-11g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-map-reconciliation.test.ts test/automation-situation.test.ts test/automation-step.test.ts test/automation-pauses.test.ts test/automation-retry-publication.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** `automationSituation.ts` lê a situação pelo mesmo leitor da publicação.

## Detalhes de implementação
- Ordem em `publicationBlockReason`: revisão, Regressão, mapa, `session_busy`.
- Em `AutomationStepApply.fail`, um `TaskError` vira pausa `work_changed`, que não retoma sozinha. Por isso a decisão tem de conferir o mapa antes de iniciar, e não depender da recusa do servidor.

### Arquivos relevantes
- `packages/api/src/application/services/automation/automationStepApply.ts`
- `packages/api/test/publication-regression-support.ts` e `automation-publication-support.ts`

### Arquivos afetados
- Os listados em cada mini-tarefa; os marcados com "(criar)" são novos.

### Decisões relacionadas
- DEC-05 (spec §17); diagrama e "Automação" na §16

## Premissas
- `mapPendingTargets` é campo a mais em relação à §15, necessário para dizer quantas faltam.

## Testes atribuídos
- [x] V-10a: `preparing` → `map_preparing`; `pending` → `map_pending`; `failed` → `map_failed`; `settled` e `not_required` → sem bloqueio · função pura
- [x] V-10b: Regressão pendente, desatualizada ou desconhecida com mapa pendente → motivo da Regressão; sessão de proposta ativa → `map_preparing`, não `session_busy` · função pura
- [x] V-10c: dois alvos sem decisão → barra com "Publicar" indisponível e "Falta reconciliar o mapa: 2 alvos sem decisão"; um alvo → texto no singular · modelo da tela
- [x] V-10d: cada situação gravada no banco → `stage` com o motivo e a contagem certos · serviço + Postgres
- [x] V-10e: `publication.start` chamado direto com o mapa pendente → `publication_unavailable`, nenhuma publicação nem sessão criada · router + Postgres
- [x] V-10f: issue sem vínculo, e PR aberto sem Regressão nova → publica como hoje · router + Postgres
- [x] V-11a: `preparing` antes da Publicação → espera, sem pausar nem iniciar · função pura
- [x] V-11b: 2 alvos pendentes → pausa `map_pending` na Publicação com "Falta reconciliar o mapa: 2 alvos sem decisão" · função pura
- [x] V-11c: `failed` → pausa `map_pending` com o motivo da falha; repetir publicação bloqueada com mapa pendente → também pausa · função pura
- [x] V-11d: pausada em `map_pending`: `settled` ou `not_required` → retoma; `pending`, `failed` ou `preparing` → continua pausada · função pura
- [x] V-11e: pausa feita pela pessoa, com mapa concluído → não retoma; sem vínculo → mesmas decisões de hoje · função pura
- [x] V-11f: worker com alvos pendentes → uma pausa registrada, sem publicação; depois da conclusão → retoma e inicia a Publicação uma vez · passo + Postgres; sessão roteirizada
- [x] V-11g: `preparing` no primeiro ciclo e propostas no seguinte → nenhuma pausa antes da proposta · passo + Postgres; sessão roteirizada

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- Nenhum caminho publica um trabalho com reconciliação exigida e não concluída.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2027-01-01 — 08.1: motivos `map_preparing`, `map_pending`, `map_failed` e `mapPendingTargets` na API e na tela. `publicationRules.test.ts`, `publicationModel.test.ts`, `publicationBarModel.test.ts` → passaram; typecheck API/web e lint web → sem erros (1 warning antigo em `useConversationScroll.ts`).
- 2027-01-01 — 08.2: recusa no servidor. `publication-map-reconciliation.test.ts` e os quatro testes de publicação listados → passaram.
- 2027-01-01 — 08.3: portão do mapa antes da Publicação (`automationMapDecision.ts`), pausa e retomada. Testes unitários listados → 95 passaram junto com os de 08.1; typecheck → passou.
- 2027-01-01 — 08.4: worker lê a situação por `mapSituationComposition.ts`. `automation-map-reconciliation.test.ts` e os testes de automação listados → passaram; typecheck → passou.
- Desvios: (1) `MapReconciliationReader` devolvia `not_required` quando ainda não havia reconciliação; passou a calcular a exigência (BR-02) e a devolver `preparing`, e `map-reconciliation-dao.test.ts` foi ajustado. (2) `reconciliationSituation` devolvia `settled` com tudo decidido e sem concluir; passou a `pending` com 0 (REQ-023). (3) `finishMapProposalRun` não encerrava tentativa `queued`, que ficava presa; passou a encerrar. (4) `automationPublicationDecision.ts` não mudou: o portão fica em `automationDecision.ts`, que cobre também a entrada na etapa e a repetição.
- (5) `map-proposal-trigger.test.ts` (tarefa 06) já falhava antes desta tarefa: o dublê de `attachSession` não mudava o estado. Ajustado o dublê.
