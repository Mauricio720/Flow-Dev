---
title: "Revisão de conformidade 002: Automação do fluxo até a publicação da PR"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 3
---

# Revisão de conformidade 002: Automação do fluxo até a publicação da PR

> **Data:** 2026-12-26 · **Escopo:** feature inteira depois das correções da review-001 (mudanças não commitadas) · **Intervalo:** `e7a9295...árvore de trabalho`
> **Spec:** `docs/specs/automacao-do-fluxo-ate-a-pr/spec.md` · **Registro conferido:** `reviews/correcoes-001.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `code-standards.md`, `e2e-testing.md`, skills `layered-backend` e `software-testing`

## Veredito: REPROVADO

Os 19 achados da review-001 estão corrigidos. Restam dois defeitos de condução, que o próprio registro de correções aponta como abertos: encerrar a sessão de uma etapa faz a automação repeti-la em vez de pausar, e a etapa seguinte começa junto com as instruções de teste manual, com dois agentes na mesma pasta. Além disso, dois testes de integração falham por causa desta feature.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 4 | 1 | 1 | 5 |

## Verificação executada

`I` = `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts`.

| Comando | Saída | Resultado |
|---|---|---|
| `I` com os arquivos novos ou alterados e os que cobrem os arquivos alterados | exit 1 · 74 arquivos; 335 passaram, 2 falharam, 3 falhas esperadas (`it.fails`) | ❌ B-3 e B-4 |
| `I` com as Conferências de integração da review-001 | exit 0 · 16 arquivos, 100 testes | ✅ |
| Unitários da API: `automation`, `review`, `execution-review`, `plan-run`, `publication`, `notifications`, esquema e exclusão | exit 0 · 63 arquivos, 372 testes | ✅ |
| Componentes da web: arquivos alterados e as barras e cartões afetados | exit 0 · 185 testes | ✅ |
| `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` | exit 0 nos dois | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 1 aviso em arquivo não alterado (`useConversationScroll.ts:10`) | ✅ |
| `git diff --check` | exit 0 | ✅ |
| `scan_diff.py --worktree --max-lines 100` | um arquivo novo acima do limite (M-1) | — |
| Sondagem temporária, fora do repositório, com worker, serviços e Postgres reais | exit 0 · confirmou B-1 em cinco sessões e B-2 na rota direta | — |
| `e2e:prepare` e 7 arquivos e2e dos fluxos que as correções tocaram, num só comando | exit 1 · 4 passaram, 3 falharam por elemento que não apareceu ou não sumiu a tempo | ⚠️ |
| Os 3 que falharam, repetidos uma vez, sem os outros (`--workers=1`) | exit 0 · 3 passaram | ✅ instáveis em lote |

**E2e**
- Rodaram: `automation`, `automation-direct`, `review-fix-batches`, `qa-cycle`, `regression-cycle`, `publication` e `work-transfer`.
- Instáveis em lote: `automation` V-14 e `qa-cycle` V-11b, já classificados na review-001, e `automation-direct` V-15, novo nesta lista. Na V-15, o formulário não fechou em 5 s com o lote rodando; sozinha, ela levou 11,8 s.
- Não repetidos: `plan-run`, `direct-execution-review` e `work-stage-layout`. Passaram na rodada da review-001 (os dois primeiros, sozinhos) e as correções não mudaram a tela nem os serviços próprios desses fluxos.
- Nenhum spec foi pulado.

`packages/api` não tem script de lint. A suíte completa não rodou: ela é da etapa de Regressão.

## Conferência dos achados da review-001

| Achado | Situação | Evidência desta rodada |
|---|---|---|
| B-1 | corrigido | `automationCriteriaStart.ts:18` valida antes de aprovar; `automation-criteria-start` 7/7 |
| B-2 | corrigido | `automationComposition.ts` usa `createMachineBoundAuthorization`; `automation-router` 6/6 |
| B-3 | corrigido | `automationGuards.ts:26`; `automation-step-guards` 4/4 e `automation-step-work` |
| B-4 | corrigido | `automationReadiness.ts`, `automationConfigChecks.ts`; `automation-start` 21/21, `automation-eligibility` 12/12, `automation-controls` 8/8 |
| B-5 | corrigido | `automationStepActions.ts` continua a sessão ou o plano; `automation-retry-execution` 5/5 |
| B-6 | corrigido | `automationRegressionDecision.ts:16`; `automationDecision.test.ts` |
| B-7 | corrigido | `automationHistory.ts` conta as repetições; `automation-retry-publication` 5/5 |
| B-8 | corrigido | `automation-pauses` 2/2 e `automation-controls-flow` 3/3, com o motor real |
| B-9 | corrigido | `automation-direct-journey` 4/4, com o serviço real da revisão da execução |
| B-10 | corrigido | `automationStepComposition.ts:23`; aviso relevante e com motivo em `automation-pauses` |
| B-11 | corrigido | `automationStepApply.ts` grava `publicationId`; `automation-worktree` 6/6 |
| B-12 | corrigido | o `grep` do achado não devolve nada e todos os IDs têm caso; V-03d e V-05g ainda têm partes em `it.fails` (B-1 e B-2 abaixo) |
| I-1 a I-4 | corrigidos | `stageAlreadyOpen`, `automationPlanProblem`, `automationLogEntry`, `automationCauseCode`; unitários e `automation-journey-records` 2/2 |
| M-1 a M-3 | corrigidos | `awk` e `grep` dos achados sem saída; `automation-transfer` 12/12; `automation_running` em `spec.md:364` |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 | 🟡 | O botão também aparece com critérios pendentes, quando só pode ser recusado (I-1) |
| REQ-002 a REQ-008, BR-01, BR-02 | ✅ | `automation-defaults`, `automation-start`, `automation-eligibility`, `automation-criteria-start` |
| REQ-009 | ❌ | A etapa seguinte começa com o agente das instruções ainda por rodar (B-2) |
| REQ-010 a REQ-013 | ✅ | `automation-plan-journey`, `automation-direct-journey`, V-14 |
| REQ-014 a REQ-016, B-07, B-08 | ✅ | `automation-pauses-journey` V-04i e V-04j; testes de limite |
| REQ-017 | 🟡 | Falhas técnicas repetem uma vez; a sessão encerrada pela operadora também é repetida (B-1) |
| REQ-018, BR-04 | ❌ | P-7 não acontece quando ela encerra a sessão (B-1); as demais causas atendem |
| REQ-019 a REQ-026 | ✅ | `automation-retry-journey` V-05e, `automation-controls-journey` V-06i a V-06k, `automation-router` V-06f |
| REQ-027 | ✅ | `automation-manual-start` com os controllers reais |
| REQ-028 a REQ-030 | ✅ | componentes da faixa; `automation-pauses-journey` V-09f; `automation-notification-hold` |
| REQ-031 | ✅ | `automation-worktree` |
| REQ-032, B-04 | ✅ | `automation-router` V-02i, `automation-step-work` |
| BR-03, BR-05, DEC-01 a DEC-05 | ✅ | `automationProgress.ts`, `automation-crash`, `automations-migration` |
| B-01, B-03, B-05, B-06, B-09, B-10, NFR-01 a NFR-04 | ✅ | `automation-crash`, `automation-retry-publication`, `automation-transfer`, `automation-journey-records`; B-06 conferido por leitura (`successionOwnerRelinks.ts`) |
| B-02 | ❌ | Reproduzido nas duas rotas (B-2) |
| §9, não muda | ✅ | testes das etapas sem automação e e2e dos fluxos manuais |
| §19 | ✅ | nove eventos em `automation-journey-records` |
| Fora de escopo | ✅ | nada excluído foi encontrado |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máximo de 100 linhas por `.ts` (`code-standards.md`, File Size) | ❌ | `automation-start.test.ts` tem 130 (M-1) |
| Sem comentários; sem segredos | ✅ | scanner e leitura |
| Camadas (`layered-backend`) | ✅ | composição em `infra`, regras em `services/automation` |
| Testes que distinguem implementação defeituosa (`software-testing`) | ✅ | a condução roda com serviços e Postgres reais; os `it.fails` declaram defeitos conhecidos |

## Achados

### B-1 (Bloqueante) — Encerrar a sessão de uma etapa faz a automação repeti-la
- **Onde:**
  - `packages/api/src/application/services/automation/automationCycleDecision.ts:37` — `if (input.retries === 0) return retryRequest(stage)`
  - `packages/api/src/application/services/automation/automationPublicationDecision.ts:11` — mesma regra na Publicação
  - `packages/api/src/infra/database/dao/automation/automationCycleSituation.ts:16` — `endedByOperator: row.endedBy !== null`; não olha a sessão
  - `packages/api/src/infra/database/dao/automation/automationPublicationSituation.ts:14` — não informa que a sessão foi encerrada
  - `packages/api/test/automation-halts-journey.test.ts:37` — `it.fails` do defeito
- **Contra:** BR-04 P-7, REQ-018, V-05g (task_06 · 06.4)
- **Problema:** quando a operadora encerra a sessão, o ciclo vira `failed` e a publicação vira `blocked`. A automação trata isso como falha técnica e abre outra sessão, contra a vontade dela. A sondagem reproduziu na Revisão, na correção da Revisão, no QA e na Publicação; o `it.fails` cobre a Revisão e a Regressão. Na Publicação, um agente que faz push volta a rodar logo depois de ser encerrado.
- **Correção esperada:** sessão da etapa encerrada pela operadora enquanto a etapa trabalhava → pausa `stage_stopped` com "Você parou <etapa>", sem nova tentativa. "Retomar" inicia a etapa de novo. Limite de uso, queda, falha ao abrir e troca de conta mantêm o comportamento atual. Atenção: o sistema também encerra sessões de etapas já concluídas; isso não pode virar pausa.
- **Teste de regressão:** trocar o `it.fails` por `it` e incluir `qa`, `review_execute` e `publish`, com a volta depois de "Retomar".
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-halts-journey.test.ts test/automation-retry-journey.test.ts test/automation-retry-publication.test.ts` → passa; `grep -n "it.fails" packages/api/test/automation-halts-journey.test.ts` → nenhuma saída

### B-2 (Bloqueante) — A etapa seguinte começa junto com as instruções de teste manual
- **Onde:**
  - `packages/api/src/infra/sessionWorkerComposition.ts:46` — `buildManualTestTriggerStep` roda antes do plano, da revisão da execução e da automação
  - `packages/api/src/application/services/automation/automationStep.ts:39` — decide na mesma volta em que a etapa termina
  - `packages/api/src/infra/database/dao/automation/drizzleAutomationSituationDao.ts:27` — `busy` só vê guias já na fila
  - `packages/api/test/automation-guide-journey.test.ts:47` — `it.fails` do defeito
- **Contra:** B-02, REQ-009, V-03d; task_06, "Instruções de teste manual": "se começar, espere uma volta depois do fim da etapa"
- **Problema:** a Execução termina e a etapa seguinte começa na mesma volta. O guia só entra na fila na volta seguinte, e dois agentes trabalham na mesma pasta. Na rota direta a sondagem mostrou o mesmo: Regressão em `reviewing` e guia `direct_finished` em `generating`.
- **Correção esperada:** nenhuma etapa começa antes de o gatilho das instruções ter tido uma volta para enfileirar depois do fim da etapa anterior; com guia na fila ou em escrita, a automação espera. Vale para `tasks_completed`, `direct_finished`, `review_fixed` e `qa_fixed`. O início continua em até 10 s quando não há guia (REQ-009), e um reinício do serviço nesse intervalo não perde a espera nem trava o fluxo.
- **Teste de regressão:** trocar o `it.fails` por `it`; acrescentar o caso da rota direta e o de Revisão ou QA com correção.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-guide-journey.test.ts test/automation-plan-journey.test.ts test/automation-direct-journey.test.ts test/automation-crash.test.ts` → passa; `grep -n "it.fails" packages/api/test/automation-guide-journey.test.ts` → nenhuma saída

### B-3 (Bloqueante) — O teste de rollback da 0059 falha por causa da 0078
- **Onde:**
  - `packages/api/test/task-publications-migration.test.ts:16` — aplica só `0059_task_publications_rollback`
  - `packages/api/drizzle/0078_task_automations.sql` — `"publication_id" uuid REFERENCES "task_publications"("id")`
- **Contra:** Definição de pronto da spec; `AGENTS.md`, "Na Regressão, antes da publicação"
- **Problema:** `task_automations` depende de `task_publications`, e o `DROP TABLE` é recusado. A suíte de integração não passa na Regressão.
- **Correção esperada:** o teste desfaz as migrations na ordem inversa, primeiro a 0078 e depois a 0059, e as reaplica no fim. É o padrão de `acceptance-criteria-migration.test.ts:49`. Não alterar o SQL da 0059 nem usar `CASCADE`.
- **Teste de regressão:** o próprio arquivo.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/task-publications-migration.test.ts test/automations-migration.test.ts` → passa

### B-4 (Bloqueante) — O teste do router da revisão da execução não conhece `roundLimit`
- **Onde:**
  - `packages/api/test/execution-review-router.test.ts:56` — `expected` sem `roundLimit`
- **Contra:** task_03, `ExecutionReviewView.roundLimit: number | null`; V-08c
- **Problema:** a leitura passou a devolver `roundLimit: null` num bloqueio comum, como a tarefa pede. O teste compara o objeto inteiro e falha.
- **Correção esperada:** o esperado inclui `roundLimit: null`, para a operadora e para o leitor. Manter a comparação exata.
- **Teste de regressão:** o próprio caso V-08g do arquivo.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-router.test.ts` → passa

### I-1 (Importante) — "Automatizar até a PR" aparece quando só pode ser recusado
- **Onde:**
  - `packages/api/src/application/services/automation/automationService.ts:20` — `automationEligibility(situation, work, { approvingCriteria: true })`
  - `apps/web/src/features/issues/assigned-work/components/AutomationArea.tsx:30` — usa o mesmo sinal do cartão de critérios
  - `apps/web/src/features/issues/assigned-work/components/CriteriaAutomationAction.tsx:12`
- **Contra:** REQ-001, REQ-007, BR-01
- **Problema:** na Execução direta com critérios pendentes, a operadora preenche o formulário do botão geral e recebe "Aprove os critérios de aceite antes de automatizar.". Só "Aprovar e automatizar", no cartão, funciona nesse momento.
- **Correção esperada:** com critérios pendentes, a tela oferece só "Aprovar e automatizar", no cartão. Com critérios aprovados, o botão geral volta. A leitura precisa distinguir os dois casos sem mudar as recusas de `start`.
- **Teste de regressão:** `automation-eligibility.test.ts`, com critérios pendentes e aprovados; `OperatorStagesAutomation.test.tsx`, sem o botão geral com critérios pendentes; `CriteriaCardAutomation.test.tsx`, com a ação do cartão mantida.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-eligibility.test.ts test/automation-criteria-start.test.ts` e `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/OperatorStagesAutomation.test.tsx src/features/issues/assigned-work/components/CriteriaCardAutomation.test.tsx` → passam

### M-1 (Menor) — Arquivo de teste novo acima de 100 linhas
- **Onde:**
  - `packages/api/test/automation-start.test.ts:101` — 130 linhas
- **Contra:** `code-standards.md`, File Size
- **Problema:** o arquivo foi criado nesta feature e passou do limite nas correções.
- **Correção esperada:** dividir sem perder nem mudar casos; por exemplo, as recusas V-02e e V-02f em outro arquivo.
- **Teste de regressão:** não se aplica.
- **Conferência:** `awk 'FNR==101{print FILENAME}' packages/api/test/automation-*.ts` → nenhuma saída; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-start` → 21 testes passam

## O que depende de você
- **Decisão:** as cinco escolhas do §11 (PR-01 a PR-05) ainda esperam confirmação. Opções: confirmar todas ou mudar alguma. Recomendação: confirmar, porque o código e as tarefas já as seguem.
- **Decisão:** na troca forçada de máquina com a automação em andamento, a automação pausa por P-9. Opções: manter ou cancelar a automação. Recomendação: manter, porque preserva a configuração.
- **Decisão:** na Execução direta, depois de a operadora encerrar a sessão, "Retomar" pausa de novo com "Você parou a Execução" até existir uma sessão nova. P-7 diz que "Retomar inicia a etapa de novo". Opções: manter e registrar a exceção na spec, com o motivo pedindo para abrir outra sessão; ou fazer a automação abrir a sessão. Recomendação: manter, porque uma sessão nova exige outra proposta de critérios e outra aprovação.
- **Decisão:** se o modelo de uma etapa sai do catálogo quando ela chega, a etapa já conta como iniciada e não pode ser alterada (REQ-024). A saída é cancelar e ligar de novo. Opções: manter ou permitir trocar o modelo de uma etapa que não chegou a abrir. Recomendação: manter agora, por ser raro.
- **Verificação manual, depois das correções:** push e PR num repositório real, limite de uso real e troca entre duas máquinas reais (§22, "Sem prova automática").

## Falhas preexistentes
Nenhuma. B-3 e B-4 vêm desta feature.

## Divergências entre o relatório do implementador e a evidência
- Nenhuma alegação de correção foi desmentida. O registro declara B-02, P-7, o rollback da 0059 e o V-08g do router como abertos, e os quatro foram confirmados.
- P-7 é mais amplo do que o registro diz: também ocorre no QA, na correção da Revisão e na Publicação.
- B-02 na rota direta estava como "não conferido"; a sondagem o reproduziu.
- Algumas contagens do registro mudaram porque o lote 3 reorganizou os arquivos; por exemplo, `automation-step-guards` foi dividido.
- task_06 · 06.2 e 06.4 estão marcadas como feitas, mas V-03d e V-05g ainda têm partes que só passam como falha esperada.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-1, B-2 | task_06 (06.2, 06.4) | — |
| 2 | frontend | medium | I-1 | task_05 (05.2), task_07, task_08 | — |
| 3 | test | low | B-3, B-4, M-1 | task_01, task_03, task_05 | — |

**Podem rodar em paralelo:** os três, porque os arquivos de código são disjuntos. Os e2e dos lotes 1 e 2 não podem rodar ao mesmo tempo, e cada lote acrescenta a própria seção em `correcoes-002.md`.

### Lote 1 — Sessão encerrada e espera das instruções · backend · critical

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/automacao-do-fluxo-ate-a-pr/reviews/review-002.md` (achados B-1 e B-2), a spec (BR-04, B-02, REQ-009), `task_06.md` e `.agents/rules/code-standards.md`.
> 1. **B-1** (task_06 · 06.4) — `services/automation/{automationCycleDecision,automationPublicationDecision}.ts` e `dao/automation/{automationCycleSituation,automationPublicationSituation}.ts`, em `packages/api/src`: sessão encerrada pela operadora durante a etapa → pausa `stage_stopped` com "Você parou <etapa>", sem repetir, na Revisão, na correção, no QA, na Regressão e na Publicação. "Retomar" inicia a etapa de novo. Limite de uso, queda e troca de conta não mudam. Teste: `it.fails` de `automation-halts-journey.test.ts` vira `it` e ganha QA, correção e Publicação.
> 2. **B-2** (task_06 · 06.2) — `services/automation/automationStep.ts`, `infra/sessionWorkerComposition.ts` e a leitura da situação: a próxima etapa espera o gatilho das instruções ter uma volta depois do fim da etapa anterior, e espera o guia acabar, nas rotas com plano e direta e depois de correções da Revisão e do QA. Sem guia, o início continua em até 10 s. Teste: `it.fails` de `automation-guide-journey.test.ts` vira `it`, mais o caso da rota direta e o de correção.
>
> Restrições: `.ts` até 100 linhas, funções até 30, até 3 parâmetros, sem comentários, sem dependências novas; não mudar o comportamento das etapas sem automação; não rodar a suíte completa.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation`, `pnpm --dir packages/api exec vitest run src/application/services/automation`, `pnpm --dir packages/api typecheck`, `grep -rn "it.fails" packages/api/test/automation-*.test.ts` (nenhuma saída) e, por último e sozinho, `pnpm --dir apps/web test:e2e e2e/automation.spec.ts e2e/automation-direct.spec.ts`. Registre em `reviews/correcoes-002.md`.

### Lote 2 — Botão geral com critérios pendentes · frontend · medium

> Corrija sem alterar nada fora do listado. Leia antes `docs/specs/automacao-do-fluxo-ate-a-pr/reviews/review-002.md` (achado I-1), a spec (REQ-001, REQ-007, BR-01) e `apps/web/AGENTS.md`. Skills: `nextjs-folder-structure`, `trpc-nextjs` e `layered-backend`.
> 1. **I-1** (task_05 · 05.2, task_07, task_08) — `automationService.ts`, `automationView.ts` e `automationEligibility.ts` na API; `AutomationArea.tsx`, `CriteriaAutomationAction.tsx` e `automationModel.ts` na web: com critérios pendentes, só o cartão oferece automatizar; com critérios aprovados, o botão geral aparece. As recusas de `start` não mudam. Testes: os três do achado.
>
> Restrições: `.ts` até 100 linhas, sem comentários, textos em português; se mudar o contrato de `get`, registre-o no §15 da spec.
> Ao terminar, rode e mostre a saída dos dois comandos da Conferência de I-1, do typecheck dos dois pacotes, de `pnpm --dir apps/web lint` e, por último e sozinho, de `pnpm --dir apps/web test:e2e e2e/automation-direct.spec.ts`. Registre em `reviews/correcoes-002.md`.

### Lote 3 — Testes que falham e arquivo longo · test · low

> Corrija, nesta ordem, só arquivos em `packages/api/test`. Leia antes `docs/specs/automacao-do-fluxo-ate-a-pr/reviews/review-002.md` (achados B-3, B-4 e M-1).
> 1. **B-3** (task_01) — `task-publications-migration.test.ts`: aplicar o rollback da 0078 antes do da 0059 e reaplicar as duas no fim.
> 2. **B-4** (task_03) — `execution-review-router.test.ts:56`: incluir `roundLimit: null` no esperado, mantendo a comparação exata.
> 3. **M-1** (task_05) — `automation-start.test.ts`: dividir em arquivos de até 100 linhas, com os mesmos 21 casos.
>
> Restrições: não alterar migrations nem código de produção; não remover asserções.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/task-publications-migration.test.ts test/automations-migration.test.ts test/execution-review-router.test.ts test/automation-start`, `awk 'FNR==101{print FILENAME}' packages/api/test/automation-*.ts` (nenhuma saída) e `pnpm --dir packages/api typecheck`. Registre em `reviews/correcoes-002.md`.
