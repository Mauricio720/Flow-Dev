---
status: completed
title: Situação do trabalho e regra de decisão
type: backend
complexity: high
---

# Task 02: Situação do trabalho e regra de decisão

## Visão geral
Escreve a função pura que decide o que a automação faz a cada volta e o leitor que monta a entrada dela a partir das tabelas das etapas, nas duas rotas. É o coração da feature: ordem, aceite, limite, nova tentativa e pausa ficam aqui, sem efeito colateral.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- NÃO RODE A SUÍTE COMPLETA nem e2e fora da mini-tarefa 09.3. Rode só os testes citados, o typecheck e, em `apps/web`, o lint. A suíte completa é da etapa de Regressão.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- BR-03 (ordem e etapa cumprida), BR-04 (causas de pausa e textos), BR-05 (estados).
- B-03: com o código mudado depois da Regressão aprovada, ela roda de novo uma vez; na segunda mudança, pausa por P-5.
- B-06: troca automática de conta no meio da etapa não conta como falha.
- Quebras da Regressão e critérios pendentes ou bloqueados nunca são aceitos pela automação (BR-02).
- Apoia REQ-009 a REQ-012, REQ-014, REQ-017, REQ-018 e REQ-020 a REQ-022, que a task 06 aplica.

## Interfaces
- **Consome (task 01):** `AutomationConfig`, `AutomationStageRules`, `AutomationStage`, `AutomationPauseCode`; coluna `task_session_plan_runs.pause_code`. Do código atual: `isUsageLimitNote`, `effectiveRoute` (`S/tasks/routeSwitchRules.ts`), `regressionCodeSituation` (`S/review`), `WorkCodeService.current`.
- **Produz:**
  - `S/automation/automationSituationTypes.ts`:
    - `AutomationSituation = { route: "plan" | "direct"; busy: boolean; needsAnswer: boolean; sessionId: string | null; execution: ExecutionSituation; review: CycleSituation | null; qa: CycleSituation | null; regression: RegressionSituation | null; publication: PublicationSituation | null }`
    - `CycleSituation` com `state`, `round`, `revision`, `pending`, `partial`, `failure`, `failureCode`, `usageLimited`, `endedByOperator`, `startedAt` e `endedAt`; `RegressionSituation` acrescenta `code: "current" | "changed" | "unknown"`
  - `S/automation/automationDecision.ts`: `decideAutomation(input: DecisionInput): AutomationDecision`
    - `DecisionInput = { config: AutomationConfig; stage: AutomationStage; rules: AutomationStageRules; retries: number; regressionReruns: number; situation: AutomationSituation }`
    - `AutomationDecision = { kind: "wait" } | { kind: "start"; stage: AutomationStage } | { kind: "request"; stage: AutomationStage; action: "accept" | "fix" | "retry" } | { kind: "pause"; stage: AutomationStage; code: AutomationPauseCode; reason: string } | { kind: "complete" }`
  - `S/automation/automationPausedDecision.ts`: `decidePausedAutomation(input: DecisionInput & { pauseCode: AutomationPauseCode }): { kind: "wait" } | { kind: "resume" } | { kind: "complete" }`
  - `S/automation/automationProgress.ts`: `firstPendingStage(input: { config: AutomationConfig; situation: AutomationSituation }): AutomationStage | null`
  - `S/automation/automationSituation.ts`: `AutomationSituationReader.read(input: { taskId: string; projectId: string }): Promise<AutomationSituation>`

## Mini-tarefas

- [x] **02.1 — Ordem das etapas e etapa cumprida**
  - **Arquivos:** `S/automation/{automationSituationTypes,automationProgress,automationDecision}.ts` (criar), `S/automation/automationProgress.test.ts` e `S/automation/__fixtures__/automationSituations.ts` (criar)
  - **Testes:** V-01a, V-01b, V-01c, V-01d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/automation/automationProgress.test.ts` passa
- [x] **02.2 — Ressalvas, quebras, limite e nova tentativa**
  - **Arquivos:** `S/automation/automationDecision.ts`, `S/automation/automationPauseReasons.ts` (criar), `S/automation/automationDecision.test.ts` (criar)
  - **Testes:** V-01e, V-01f, V-01g, V-01h, V-01i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/automation/automationDecision.test.ts` passa
- [x] **02.3 — Pausas da Execução, parada pela operadora e volta sozinha**
  - **Arquivos:** `S/automation/{automationExecutionDecision,automationPausedDecision}.ts` (criar), `S/automation/{automationExecutionDecision,automationPausedDecision}.test.ts` (criar)
  - **Testes:** V-01j, V-01k, V-01l, V-01m, V-01n
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/automation` passa
- [x] **02.4 — Código da pausa do plano gravado**
  - **Arquivos:** `S/plan-run/{planRunPauser,planRunService,pausedPlanRunStep}.ts`, `application/database/dao/planRunDao.ts`, `I/database/dao/plans/drizzlePlanRunDao.ts`, `packages/api/test/plan-run-pause-code.test.ts` (criar)
  - **Testes:** V-13f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/plan-run-pause-code.test.ts test/plan-run-step.test.ts test/plan-run-resume.test.ts test/plan-run-dao.test.ts` passa
- [x] **02.5 — Leitor da situação nas duas rotas**
  - **Arquivos:** `S/automation/automationSituation.ts`, `application/database/dao/automationSituationDao.ts` e `I/database/dao/automation/drizzleAutomationSituationDao.ts` (criar), `packages/api/test/automation-situation.test.ts` (criar)
  - **Testes:** V-01o, V-01p
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-situation.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
S = `packages/api/src/application/services`, I = `packages/api/src/infra`. Caminhos sem prefixo são relativos a `packages/api/src`. Skill: `layered-backend`.

- `busy` reúne: agente trabalhando (mesma regra de `PlanRunWorkerDao.agentWorking`), ação pendente no ciclo, mensagem na fila e instruções de teste manual em `queued` ou `generating`. Com `busy`, a decisão é sempre `wait`.
- Pergunta e permissão abertas dão `needsAnswer: true` e `wait`; não são pausa (REQ-019).
- A Revisão `approved` não está cumprida: falta o aceite, que a decisão pede com `request accept` (REQ-010).
- O QA só conta se começou depois do fim da etapa anterior. Na rota direta, o fim da etapa anterior é o da revisão da execução.
- `regressionReruns` conta só repetições por código mudado; `retries` conta falhas. São contadores separados porque `stage_retries` zera na troca de etapa, e B-03 vai de Publicação para Regressão. A task 06 deriva `regressionReruns` dos eventos `retried` da etapa `regression` com o detalhe "O código mudou depois da Regressão" desde a última retomada.
- A situação do código `unknown` recebe o mesmo tratamento de `changed`.
- Ciclo `stopped` com `ended_by` preenchido é P-7; `stopped` com `stop_reason` das guardas (posse, planejamento, tarefas) é P-9.
- Plano: `session_launch_failed` e `launch_refused` → `request retry`; sessão atual `interrupted` → `request retry`; `session_unfinished` nos demais casos e `nothing_to_start` → P-8, com o motivo do plano; `claim_lost`, `planning_not_approved`, `task_set_unreadable`, `folder_changed` e `session_empty` → P-9.
- Execução direta em `blocked`: último veredito `blocked` → P-4; último veredito `pending` → P-3.
- Os textos de pausa são os da tabela BR-04. O nome da etapa vem de um mapa único (Execução, Revisão, QA, Regressão, Publicação), com concordância: "A Revisão terminou com ressalvas", "O QA terminou com ressalvas".
- `pause_code` do plano volta a nulo ao retomar, e fica nulo quando a operadora pausa.

### Arquivos relevantes
- `S/plan-run/planRunSelection.ts` e `planRunSelection.test.ts`: molde de decisão pura e do teste dela.
- `S/publication/publicationStageLoader.ts`: já reúne revisão, revisão da execução, Regressão e código atual.
- `I/database/dao/review/drizzleReviewCycleWorkerDao.ts` (`sessionTurn`, `usageLimitNote`): nota de limite da sessão.

### Arquivos afetados
- `S/plan-run/planRunPauser.ts`, `S/plan-run/planRunService.ts`, `S/plan-run/pausedPlanRunStep.ts`, `I/database/dao/plans/drizzlePlanRunDao.ts`.

### Decisões relacionadas
- DEC-01 (§17): a regra só decide; quem age são os serviços das etapas.

## Premissas
- P-1 e P-9 só saem com "Retomar" (tabela BR-04), mesmo que a etapa volte a andar. As demais pausas do sistema saem sozinhas (PR-01).
- PR aberta à mão conclui a automação pausada por qualquer causa, inclusive P-1 (BR-05).

## Testes atribuídos
- [ ] V-01a: rota com plano e QA ligado, cada etapa cumprida em sequência → Execução leva a `start review`, Revisão aceita a `start qa`, QA aprovado a `start regression`, Regressão válida a `start publication`, PR aberta a `complete` · função pura
- [ ] V-01b: QA desligado → Revisão aceita leva a `start regression`; rota direta com revisão da execução `approved` ou `accepted` → nunca `start review` · função pura
- [ ] V-01c: ciclo da etapa aberto em qualquer rodada, `busy` ou `needsAnswer` → `wait`; ciclo cuja sessão foi trocada por limite de conta (B-06) → `wait`, sem nova tentativa · função pura
- [ ] V-01d: tarefas concluídas e Revisão aceita, com QA → a primeira etapa pendente é o QA; Revisão parcial aceita → Revisão; QA terminado antes do fim da Revisão atual → QA de novo; Execução com uma sessão ainda rodando → Execução · função pura
- [ ] V-01e: Revisão `approved` → `request accept`; Revisão e QA `caveats` com a opção desligada → pausa `caveats` com "A Revisão terminou com ressalvas" e "O QA terminou com ressalvas"; com ela ligada → `request accept` · função pura
- [ ] V-01f: Regressão com quebra na rodada 1 de 3 → `request fix`; na rodada 3 de 3 → pausa `round_limit`; com "Aceitar ressalvas sozinha" ligado, nunca `accept` · função pura
- [ ] V-01g: falha com 0 tentativas → `request retry`; com 1 → pausa `stage_failed` com o motivo da etapa; depois de retomar (0 tentativas) → `request retry` de novo; publicação `blocked` segue a mesma regra · função pura
- [ ] V-01h: falha com nota de limite de uso → pausa `usage_limit` direto, com o horário no motivo; falha `round_limit` do QA com limite 3 → pausa com "O QA chegou ao limite de 3 rodadas sem aprovação", sem nova tentativa · função pura
- [ ] V-01i: Regressão aprovada e código `changed` com 0 repetições → `start regression`; com 1 → pausa `stage_failed`; `unknown` → igual a `changed` · função pura
- [ ] V-01j: plano pausado por `session_launch_failed`, `launch_refused` ou sessão `interrupted` → `request retry`; por `session_unfinished` ou pergunta em texto → pausa `plan_waiting` com o motivo do plano, sem tentativa; por `folder_changed` → pausa `work_changed` · função pura
- [ ] V-01k: execução direta `blocked` com veredito `blocked` → pausa `criteria_blocked` com "A revisão da execução encontrou bloqueio"; com veredito `pending` → pausa `round_limit`; sessão direta `interrupted` → `request retry` · função pura
- [ ] V-01l: ciclo parado pela operadora, sessão da etapa encerrada por ela e plano pausado por ela → pausa `stage_stopped` com "Você parou a Revisão" (e o nome de cada etapa); ciclo parado pelas guardas → `work_changed` · função pura
- [ ] V-01m: pausada por `caveats`, `round_limit`, `stage_failed`, `usage_limit`, `criteria_blocked` ou `plan_waiting` → `resume` quando a etapa volta a andar ou é cumprida, `wait` enquanto nada mudou · função pura
- [ ] V-01n: pausada por `operator` ou `work_changed` com a etapa cumprida → `wait`; com PR aberta à mão → `complete` em qualquer causa · função pura
- [ ] V-13f: o plano pausa por sessão com tarefa aberta e por falha ao abrir → `pause_code` igual ao código e `pause_reason` como hoje; retomar limpa os dois; pausa da operadora → `pause_code` nulo · Postgres
- [ ] V-01o: trabalho PRD com plano, ciclos das três etapas e publicação semeados → a situação traz estado, rodada, parcialidade, limite de uso, código atual e PR certos; guia de teste manual `queued` → `busy` · Postgres
- [ ] V-01p: rota direta, e rota PRD trocada para execução direta e confirmada → `route: "direct"`, com a revisão da execução da última sessão; pergunta aberta → `needsAnswer` e a sessão certa · Postgres

## Critérios de sucesso
- As 5 mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e os 17 testes passando.
- `automationDecision` não importa DAO, relógio nem serviço.
- Typecheck de `packages/api` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
- 02.1 — `pnpm --dir packages/api exec vitest run src/application/services/automation/automationProgress.test.ts` — passou (1 arquivo, 4 testes).
- 02.2 — `pnpm --dir packages/api exec vitest run src/application/services/automation/automationDecision.test.ts` — passou (1 arquivo, 5 testes).
- 02.3 — `pnpm --dir packages/api exec vitest run src/application/services/automation` — passou (5 arquivos, 29 testes).
- 02.4 — `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/plan-run-pause-code.test.ts test/plan-run-step.test.ts test/plan-run-resume.test.ts test/plan-run-dao.test.ts` — passou (4 arquivos, 13 testes).
- 02.5 — `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-situation.test.ts` — passou (1 arquivo, 2 testes); `pnpm --dir packages/api typecheck` — passou.
- Arquivo adicional: `infra/database/dao/plans/drizzlePlanRunWorkerDao.ts` adapta `pauseCode` no registro lido pelo worker, necessário porque o contrato `PlanRunRecord` passou a exigir esse campo.
