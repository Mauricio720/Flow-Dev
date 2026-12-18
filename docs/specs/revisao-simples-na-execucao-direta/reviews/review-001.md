---
title: "Revisão de conformidade 001: Revisão simples na execução direta e QA opcional"
type: frontend
complexity: medium
verdict: REPROVADO
lotes: 3
---

# Revisão de conformidade 001: Revisão simples na execução direta e QA opcional

> **Data:** 2026-12-17 · **Escopo:** feature inteira (task_01 a task_08, todas `completed`, 25/25 mini-tarefas) · **Intervalo:** mudanças não commitadas sobre `HEAD` (`496a617`, branch `flow/issue-50`)
> **Spec:** `docs/specs/revisao-simples-na-execucao-direta/spec.md`, `_tasks.md`, `task_01.md` a `task_08.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

O laço, a escolha do revisor, as decisões da dona, a Publicação, a QA, o teste manual e os avisos estão implementados e cobertos por testes reais (V-01 a V-13), e todas as verificações da §24 passam. Dois pontos impedem a aprovação. No fluxo novo, o formulário "Iniciar QA" chega sem o catálogo de agentes, porque o catálogo vinha da aba Revisão, que agora fica desligada. E uma falha ao abrir a sessão do revisor a partir da rodada 2 deixa o laço parado em "revisando" para sempre.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 2 | 2 | 3 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `tasks_status.py docs/specs/revisao-simples-na-execucao-direta` | 8/8 `completed`, 25/25 mini-tarefas, validação OK | ✅ |
| `scan_diff.py --repo . --worktree --max-lines 100` | 159 arquivos, nenhuma dependência nova, 0 testes desligados, 0 comentários, 0 escapes de tipo; 5 arquivos longos (2 confirmados em M-1, 3 já existiam ou são `.tsx`) | — |
| `pnpm --dir packages/api test` | exit 0 · 218 arquivos, 1349 testes passaram | ✅ |
| `pnpm --dir packages/api test:integration` | exit 1 · 397 arquivos passaram, 2 pulados (já existentes), 1 falhou: `session-latency.test.ts` ("expected 2285 to be less than or equal to 2000", load average 21) | ⚠️ preexistente |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-latency.test.ts` | exit 0 · 1 passou (isolado) | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 233 arquivos, 1293 testes passaram | ✅ |
| `pnpm typecheck` | exit 0 · 0 erros | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| `pnpm --dir apps/web exec playwright test e2e/direct-execution-review.spec.ts` (V-12) | 1ª e 2ª execuções falharam antes da parte nova: "Iniciando…" passou de 5 s e depois "Não foi possível preparar a abertura agora" no preflight, com a máquina em load 13–21 e um `apt` instalando o Chrome; 3ª execução: exit 0 · 1 passou (1,2 min) | ✅ (instável sob carga) |
| `pnpm build` | exit 0 | ✅ |

As duas falhas do V-12 aconteceram no diálogo de abertura, antes do cartão de critérios, e sem erro no log do servidor. O implementador registrou o mesmo padrão em `task_08.md` (primeira execução após o prepare). Não entram como achado.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 | ✅ | `LaunchChoiceSection.tsx:10-18` (`RouteChoice` com `ReviewerChoiceField` quando `reviewable`), `TerminalLaunchAction.tsx:27` (`isDirectRoute`) · `TerminalLaunchDialog.test.tsx` (V-13a) |
| REQ-002 | ✅ | `RouteSwitchCard.tsx:38-44` · `RouteSwitchCard.test.tsx` › "V-13b shows the reviewer field…" |
| REQ-003 | ✅ | `drizzleTerminalSessionDao.ts:43` e `routeSwitchDecision.ts:52` gravam na mesma transação · `execution-review-launch.test.ts` (V-04a/b), `execution-review-route-switch.test.ts` (V-04d) |
| REQ-004 | ✅ | `reviewerChoiceCheck.ts:13-31` troca "da sessão." por "da revisão." · V-04c, V-04e, V-04f |
| REQ-005 | ✅ | `executionReviewEligibility.ts:16-19` + `directExecutionFinishConditions.ts:21-23` · V-05a–e |
| REQ-006 / NFR-02 | ✅ | `executionReviewRoundStart.ts:19-20` · V-06a "without opening a session" |
| REQ-007 | 🟡 | Abre e reaproveita (`executionReviewerSession.ts:32-41`, V-07a/b/c), mas uma falha ao abrir da rodada 2 em diante trava o laço (I-2) |
| REQ-008 | ✅ | `executionReviewCapture.ts:14-26`, `executionReviewRoundRecord.ts:17-26` · V-06b, `execution-review-step-report.test.ts` |
| REQ-009 | ✅ | `executionReviewReports.ts:35-42`, cinco motivos em `executionReviewPrompts.ts:8-14` · V-02c, V-02d, V-03e |
| REQ-010 | ✅ | `executionReviewOutcome.ts:13` encerra as duas sessões · V-06c, V-07c |
| REQ-011 | ✅ | `executionReviewOutcome.ts:15-16` · V-06b "round 50 without a round limit" |
| REQ-012 | ✅ | `executionReviewOutcome.ts:14`, `ExecutionReviewCard.tsx:13-33` · V-06c, `ExecutionReviewCard.test.tsx` |
| REQ-013 / REQ-014 | ✅ | `executionReviewService.ts:30-44`, `executionReviewDecision.ts:12-31` · V-08a, V-08b (inclusive rollback) |
| REQ-015 / B-07 | ✅ | `executionReviewDecision.ts:19-23`, `sessionErrorCatalog.ts` (`execution_review_decided` → CONFLICT "Essa revisão já foi decidida.") · V-08c, V-08d, router "maps the decision errors" |
| REQ-016 / NFR-03 | ✅ | `executionReviewService.ts:47` (`requireOwn` no serviço) · V-08e |
| REQ-017 | ✅ | `executionReviewModel.ts:48-51` · `OperatorStagesExecutionReview.test.tsx` "marks the execution tab as waiting for you" |
| REQ-018 | ✅ | `reviewStartChecks.ts:28-30`, `OperatorStages.tsx:52` · V-09c, V-13e |
| REQ-019 | ✅ | `publicationRules.ts:22-26` · V-09a/b, `publicationRules.test.ts`, V-13e |
| REQ-020 | 🟡 | Aba e porta da QA corretas (`qaStartChecks.ts:24-28`, `qaStartBase.ts:11-19`, V-09d, V-13f), mas o formulário "Iniciar QA" do fluxo novo chega sem agentes (I-1) |
| REQ-021 | ✅ | V-13f "shows QA as pending, never waiting for you" |
| REQ-022 | ✅ | `drizzleManualTestTriggerDao.ts:22-26` · V-09e (uma vez, aprovada e aceita), V-10d |
| REQ-023 / REQ-024 | ✅ | `executionReviewRoundRecord.ts:28-35` (ocorrência `<review_id>:<round>`), catálogo EV-23/EV-24 · V-11a, V-11b |
| REQ-025 | ✅ | `drizzleNotificationCaptureFactsDao.ts:17-18` · V-11c |
| REQ-026 / §9 | ✅ | `drizzleDirectExecutionFinishDao.ts:13` (`withoutExecutionReview`), ramos antigos intactos · V-10a–d, `publicationRules.test.ts` (Tech Spec) |
| NFR-01 | ✅ | Pedido de correção e encerramento na mesma transação da rodada (`executionReviewWrites.ts:36-46`) · V-06b "reviews again after its turn" |
| B-01 | ✅ | V-07d "keeps reviewing … when the review session was interrupted" |
| B-02 | ✅ | `listReviewingReviews` exige a sessão de execução viva · V-06d |
| B-03 | ✅ | `ROUNDABLE_STATES` só `implementing`/`fixing` · V-05d |
| B-04 | 🟡 | Coberto no caminho normal (V-07c); falha ao abrir a sessão nova trava o laço (I-2) |
| B-05 | ✅ | V-06e "keeps reviewing when the session asks a question" |
| B-06 | ✅ | V-10c (Publicação, QA e início de review seguem a sessão nova) |
| B-08 | ✅ | `ExecutionReviewDecision.tsx:14-15`, `schemas/executionReview.ts:9` · V-08f, `ExecutionReviewDecision.test.tsx` |
| §7.1 / §7.2 | ✅ | `executionReviewRules.ts`, `executionReviewReport.ts` · V-01a–d (inclusive "veredito: aprovada" com pendência) |
| §7.3 / §7.4 | ✅ | `executionReviewBlock.ts`, `executionReviewPrompts.ts` · V-02a/b/e, V-03a–e |
| §14 / P-04 | ✅ | `0070_execution_reviews.sql` + rollback, journal, `databaseMigrations.ts` · V-01e |
| §15 contrato | ✅ | `executionReviewView.ts:6-13` igual à spec; router `tasks.executionReview.{get,accept,guide}` |
| §19 logs | ✅ | `round_started`, `round_recorded`, `report_refused`, `blocked`, `approved`, `accepted`, `guided` com `taskId`, `sessionId`, `reviewId`, `round` |
| DEC-01 a DEC-04 | ✅ | Tabelas próprias; passo `ExecutionReviewStep` no worker (`sessionWorkerComposition.ts:44`); `revisao.md` + bloco; corte por `findLatestForTask` |
| V-12 | ✅ | `direct-execution-review.spec.ts` passou nesta sessão (3ª execução) |
| §24 "spec atualizada" | 🟡 | Formato da tabela do relatório e arquivos alterados da web não foram levados à spec (M-2) |
| Fora de escopo | ✅ | Sem limite de rodadas, sem troca de revisor depois da abertura, sem migração de ciclos antigos, sem dependência nova |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`code-standards.md`, "File Size") | ❌ | `apps/web/e2e/fixtures/sessionScript.ts` 90 → 112; `packages/api/test/terminal-tracking-migration.test.ts` 104 → 109 (M-1). `schema.ts` (140 → 141) já estava acima e só ganhou um `export` |
| Sem comentários (`code-standards.md`, "Comments") | ✅ | Scanner sem `comment-added` |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, constantes nomeadas | ✅ | Lidos os arquivos novos de `execution-review/`, DAOs, hooks e componentes; parâmetros em objetos (`ReportsInput`, `RecordRequest`, `DecideReviewInput`) |
| Backend em camadas (`layered-backend`) | ✅ | Contratos em `application/database/dao/executionReviewDao.ts`, Drizzle em `infra/database/dao/execution-review/`, controller fino |
| tRPC (`trpc-nextjs`) | ✅ | `routers/executionReview.ts` com Zod `.strict()`, `protectedProcedure`, erros mapeados |
| Pastas do Next (`nextjs-folder-structure`) | ✅ | Tudo em `features/issues/assigned-work/` (componentes, hooks, modelo, cópia, cliente) |
| E2E: locators acessíveis, sem produção (`e2e-testing.md`) | ✅ | `getByRole`/`getByLabel`; banco e2e e GitHub falso |
| Verificação proporcional (`AGENTS.md`, "Verificação") | ✅ | Suítes completas uma vez; e2e só do spec afetado |

## Achados

### I-1 (Importante) — "Iniciar QA" do fluxo novo sem o catálogo de agentes
- **Onde:**
  - `apps/web/src/features/issues/assigned-work/components/OperatorStages.tsx:52` — `const reviewEnabled = !flow.pending && !flow.newFlow && (…)`
  - `apps/web/src/features/issues/assigned-work/components/OperatorStages.tsx:55` — `useQaStageTab({ …, agents: review.agents, … })`
  - `apps/web/src/features/issues/assigned-work/hooks/useReviewTab.tsx:52` — `agents: stage.view?.agents ?? []`
  - `apps/web/src/features/issues/assigned-work/hooks/useReviewStage.ts:30` — só lê com `enabled`
- **Contra:** REQ-020, US-05 cen. 1 ("a aba QA aparece com Iniciar QA"), task_07 · 07.3
- **Problema:** a lista de agentes da QA vem da leitura da aba Revisão (`tasks.review.get`). No fluxo novo essa aba fica desligada (`reviewEnabled = false`), então `useReviewStage` nunca lê e `review.agents` é `[]`. O `QaStartForm` (`QaStartForm.tsx:24-25`) monta os dois `AgentChoiceField` com essa lista vazia. O seletor "Agente" fica sem opções, e Modelo e Esforço mostram só o valor padrão. A operadora não consegue escolher o agente nem o modelo da QA e do executor, como consegue nas rotas com spec. Nenhum teste abre o formulário da QA no fluxo novo: V-13f só confere o rótulo da aba.
- **Correção esperada:** no fluxo novo, o formulário "Iniciar QA" recebe o mesmo catálogo de agentes que recebe nas rotas com spec, sem voltar a mostrar a aba Revisão.
- **Teste de regressão:** em `OperatorStagesExecutionReview.test.tsx`, com a revisão da execução `approved`, abrir "Iniciar QA" e conferir que o campo "Agente" lista "Claude Code" e "Codex" (opções do catálogo do dublê). O teste falha hoje porque o seletor não tem opções.
- **Conferência:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/OperatorStagesExecutionReview.test.tsx` → passa, incluindo o caso novo.

### I-2 (Importante) — Falha ao abrir o revisor da rodada 2 em diante trava o laço em "revisando"
- **Onde:**
  - `packages/api/src/application/services/execution-review/executionReviewRoundStart.ts:21` — `startRound` grava `reviewing` e soma a rodada antes de abrir a sessão
  - `packages/api/src/application/services/execution-review/executionReviewRoundStart.ts:24` — `if (!deliverTo) await this.reviewers.open(...)`
  - `packages/api/src/application/services/execution-review/executionReviewReports.ts:27` — `if (!target) return this.starts.reopenReviewer(review);`
  - `packages/api/src/application/services/execution-review/executionReviewReports.ts:28` — `if (!isLiveSession(target)) return;`
- **Contra:** REQ-007, B-04 ("A rodada seguinte abre uma sessão de revisão nova com a mesma escolha"), task_04 · 04.5
- **Problema:** no modo "outro modelo", quando a sessão do revisor da rodada anterior foi encerrada, `start()` primeiro grava a rodada nova em `reviewing` e só depois chama `launcher.launch`. Se o launch lança erro (checkout indisponível, conta da tarefa, catálogo), o `ExecutionReviewStep` só registra `execution_review.step_failed`. `reviewer_session_id` continua apontando para a sessão encerrada da rodada anterior. Nos ticks seguintes, `listReviewing` devolve a revisão, `read()` encontra esse alvo (não nulo e não vivo) e retorna sem fazer nada. A revisão fica em "revisando" para sempre, sem aviso, e a Publicação fica bloqueada. Na rodada 1 o mesmo erro se recupera, porque `reviewer_session_id` é nulo e a linha 27 reabre. Os casos "interrompida" (B-01, V-07d) devem continuar esperando como hoje.
- **Correção esperada:** depois de uma falha ao abrir, o próximo tick tenta de novo abrir a sessão do revisor da rodada atual, como na rodada 1, sem reabrir quando a sessão da rodada atual está só interrompida. Um caminho possível: não deixar `reviewer_session_id` apontar para a sessão de uma rodada anterior depois de `startRound`.
- **Teste de regressão:** em `execution-review-step-other.test.ts`, partir de `roundOneFixed()`, encerrar o revisor, fazer o `launcher` lançar erro uma vez e rodar dois ticks. Esperado: um segundo launch com a mesma escolha, `reviewerSessionId` apontando para a sessão nova e estado `reviewing` na rodada 2. O V-07d continua passando.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-step-other.test.ts` → passa, com o caso novo e o V-07d.

### M-1 (Menor) — Arquivos `.ts` acima de 100 linhas
- **Onde:**
  - `apps/web/e2e/fixtures/sessionScript.ts:1` — 112 linhas (90 no `HEAD`); passou do limite com os roteiros novos do V-12
  - `packages/api/test/terminal-tracking-migration.test.ts:1` — 109 linhas (104 no `HEAD`); já passava do limite e cresceu
- **Contra:** `.agents/rules/code-standards.md`, "File Size" ("Never create classes or `.ts` files with more than 100 lines")
- **Problema:** os dois arquivos ultrapassam o limite, e a mudança desta feature é o que os levou até lá ou os fez crescer.
- **Correção esperada:** mover os roteiros da revisão da execução (`DIRECT_REVIEW_*`, `EXECUTION_REVIEW_*`, `ROUND_*_REPORT` e helpers) para um arquivo próprio em `apps/web/e2e/fixtures/`. Dividir o teste de migração em dois arquivos, sem mudar asserções.
- **Teste de regressão:** não se aplica (refatoração sem mudança de comportamento).
- **Conferência:** `wc -l apps/web/e2e/fixtures/*.ts packages/api/test/terminal-tracking-migration*.test.ts` → nenhum arquivo acima de 100; `pnpm --dir apps/web typecheck` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/terminal-tracking-migration.test.ts` passam.

### M-2 (Menor, docs) — Spec sem as decisões tomadas na implementação
- **Onde:**
  - `docs/specs/revisao-simples-na-execucao-direta/spec.md:183-190` (§7.2): não fixa o formato da tabela que o Flow Dev lê
  - `docs/specs/revisao-simples-na-execucao-direta/spec.md:296` (§13): lista `useQaStageTab` e `sessionStageModel` como alterados
  - formato real: `packages/api/src/application/services/execution-review/executionReviewReport.ts:8` e `executionReviewPrompts.ts:18`
- **Contra:** §24 ("a spec atualizada com o que mudar na implementação"); premissa do `_tasks.md` ("Layout exato das linhas da tabela … a task 02 define")
- **Problema:** o formato que o laço aceita só existe no código e na premissa da task_02. Hoje ele é a linha `veredito: aprovada|pendente|bloqueada` e uma tabela `| Critério | Situação | Evidência ou motivo |`, com uma linha por `CA-NN` e situação `cumprido|pendente|bloqueado`. As abas foram alteradas em `OperatorStages.tsx` com os novos `hooks/useExecutionFlow.ts` e `executionReviewModel.ts`, não em `useQaStageTab`/`sessionStageModel`.
- **Correção esperada:** em §7.2, acrescentar o formato acima como a forma que o Flow Dev lê. Em §13, trocar a linha das abas para `OperatorStages`, `useExecutionFlow`, `executionReviewModel`, `reviewModel` (Alterado/Novo). Registrar a mudança no "Histórico" da spec.
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -n "Evidência ou motivo" docs/specs/revisao-simples-na-execucao-direta/spec.md` → ao menos uma linha na §7.2; `grep -n "useExecutionFlow" docs/specs/revisao-simples-na-execucao-direta/spec.md` → ao menos uma linha na §13.

## O que depende de você
- **Decisão: turno do revisor que termina sem bloco e sem pergunta.** Hoje a rodada fica em "revisando" sem prazo e sem aviso (`packages/api/src/infra/database/dao/execution-review/executionReviewReports.ts:19`: `pendingReportTextOf` só lê mensagens que contêm `like '%```flow-dev-revisao-da-execucao%'`). A spec cobre só a pergunta (B-05). Opções: (A) tratar como "formato do bloco" e mandar o motivo de recusa de §7.4; (B) manter a espera. Recomendação: A, porque a operadora não quer interferir, e com (B) o laço trava em silêncio quando o agente esquece o bloco.
- **Decisão: sessão do revisor ("outro modelo") encerrada no meio da rodada.** B-04 só fala de "entre rodadas". Hoje, se a operadora encerra a sessão de revisão enquanto ela revisa, a revisão fica parada em "revisando" até a operadora encerrar a execução. Opções: (A) reabrir uma sessão nova com a mesma escolha, como em B-04; (B) manter parada. Recomendação: A, junto com a correção de I-2.
- **Decididas pela operadora em 2026-12-17 (cartão desta revisão):** (1) turno sem bloco e sem pergunta → **recusar por formato (A)**; (2) sessão do revisor encerrada no meio da rodada → **reabrir com a mesma escolha (A)**. As duas entram no Lote 2 e na spec (§8).
- **Verificação manual (já prevista na §22):** com agentes reais, conferir que o revisor segue a tabela do relatório, marca "bloqueado" com motivo e não altera código. Faça isso no seu teste manual, nos modos "Mesmo modelo" e "Outro modelo" (Codex).

## Falhas preexistentes
- `pnpm --dir packages/api test:integration` → `test/session-latency.test.ts` falhou só na suíte completa ("expected 2285 to be less than or equal to 2000", load average 21) e passou isolado nesta sessão. O teste não foi tocado pela feature, e a mesma falha só sob carga paralela já estava registrada nas revisões da Issue #43.

## Divergências entre o relatório do implementador e a evidência
- task_08 · 08.2 diz "`pnpm --dir packages/api test:integration` → 398 arquivos passaram". Nesta sessão a suíte completa terminou com 1 falha preexistente sob carga (ver acima). Não é falha da feature.
- task_07 marca 07.3 e REQ-020 como completos, mas o formulário da QA no fluxo novo fica sem agentes (I-1). Os testes citados passam porque não abrem o formulário.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | frontend | medium | I-1 | task_07 | — |
| 2 | backend | medium | I-2 | task_04 | — |
| 3 | docs | low | M-1, M-2 | task_08, task_02 | — |

**Podem rodar em paralelo:** 1, 2 e 3 (arquivos disjuntos).

### Lote 1 — Catálogo de agentes na QA do fluxo novo · frontend · medium

> Corrija sem alterar nada fora do listado. Leia antes `docs/specs/revisao-simples-na-execucao-direta/reviews/review-001.md` (achado I-1), a spec (REQ-018, REQ-020, US-05) e as skills `nextjs-folder-structure` e `trpc-nextjs`.
> 1. **I-1** (task_07 · 07.3) — `apps/web/src/features/issues/assigned-work/components/OperatorStages.tsx:52-55`, `hooks/useReviewTab.tsx:52`, `hooks/useReviewStage.ts:30`. No fluxo novo (`flow.newFlow`), o `useQaStageTab` deve receber o catálogo de agentes que hoje só chega quando a aba Revisão está ligada. A aba Revisão continua escondida no fluxo novo (REQ-018), e as rotas com spec e o fluxo antigo não mudam. Escolha a fonte do catálogo que já existir no projeto (a leitura da review sem montar a aba, ou o catálogo usado pelo preflight). Não crie endpoint novo se um existente servir. Teste: em `components/OperatorStagesExecutionReview.test.tsx`, com a revisão da execução `approved`, abrir "Iniciar QA" e conferir as opções "Claude Code" e "Codex" no campo "Agente". Conferência: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/OperatorStagesExecutionReview.test.tsx` → passa.
>
> Restrições: `.agents/rules/code-standards.md` (sem comentários, `.ts` ≤ 100 linhas, funções ≤ 30 linhas, ≤ 3 parâmetros, sem linhas em branco dentro de funções); textos em pt-BR; sem dependência nova.
> Ao terminar, rode e mostre a saída de `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/OperatorStagesExecutionReview.test.tsx src/features/issues/assigned-work/components/OperatorStagesQa.test.tsx` e `pnpm --dir apps/web typecheck`. Registre a correção em `docs/specs/revisao-simples-na-execucao-direta/reviews/correcoes-001.md`.

### Lote 2 — Retomar o revisor depois de uma falha ao abrir · backend · medium

> Corrija sem alterar nada fora do listado. Leia antes `reviews/review-001.md` (achado I-2), a spec (REQ-007, B-01, B-04, §16) e a skill `layered-backend`.
> 1. **I-2** (task_04 · 04.5) — `packages/api/src/application/services/execution-review/executionReviewRoundStart.ts:21-24` e `executionReviewReports.ts:27-28` (e, se precisar, `infra/database/dao/execution-review/executionReviewWrites.ts`). No modo `other`, se a abertura da sessão do revisor falhar depois de `startRound`, um tick seguinte deve tentar abrir de novo a sessão da rodada atual com a mesma escolha. Isso já acontece na rodada 1, onde `reviewer_session_id` é nulo. Uma sessão da rodada atual que está só `interrupted` continua sendo esperada, sem abrir outra (V-07d, B-01). Teste novo em `packages/api/test/execution-review-step-other.test.ts`: a partir de `roundOneFixed()`, encerrar o revisor e fazer o `launcher` lançar erro uma vez. Depois de dois ticks, espere um novo launch com `{ agent: "codex", model: "gpt-5", effort: "high" }`, `reviewerSessionId` na sessão nova e estado `reviewing`, rodada 2. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-step-other.test.ts` → passa (V-07a–d e o caso novo).
> 2. **Decisão 1 da operadora** (2026-12-17) — quando o revisor (modo `same` ou `other`) termina o turno em `reviewing` sem pergunta pendente, sem mensagem na fila e sem o bloco `flow-dev-revisao-da-execucao` numa mensagem posterior ao último pedido, mande uma única vez o motivo de recusa `block_format` de §7.4 (`refusalPrompt("block_format")`) e registre `execution_review.report_refused`. Ponto de leitura atual: `infra/database/dao/execution-review/executionReviewReports.ts:17-22`. B-05 (pergunta pendente) continua esperando. Teste em `test/execution-review-step-report.test.ts`: turno terminado só com texto → um pedido de recusa enfileirado e estado `reviewing`; segundo tick sem novo turno → nenhuma recusa nova.
> 3. **Decisão 2 da operadora** (2026-12-17) — no modo `other`, se a sessão do revisor da rodada atual terminar (`ended`) enquanto a revisão está em `reviewing`, o próximo tick abre uma sessão nova com a mesma escolha e o pedido da rodada atual, como em B-04. `interrupted` continua esperando (V-07d). Teste em `test/execution-review-step-other.test.ts`. Pode compartilhar a solução da I-2.
> 4. Registre as duas decisões na spec: novas linhas B-09 e B-10 na tabela da §8, com o comportamento acima, e uma entrada no "Histórico".
>
> Restrições: `.agents/rules/code-standards.md`; não mexer no `DirectExecutionFinishStep` nem nas rotas PRD/Tech Spec; sem migration nova.
> Ao terminar, rode e mostre a saída de `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-step-other.test.ts test/execution-review-step.test.ts test/execution-review-step-loop.test.ts test/execution-review-step-report.test.ts` e `pnpm --dir packages/api typecheck`. Registre a correção em `reviews/correcoes-001.md`.

### Lote 3 — Limite de linhas e spec atualizada · docs · low

> Corrija sem alterar comportamento. Leia antes `reviews/review-001.md` (achados M-1 e M-2).
> 1. **M-1** (task_08 · 08.1) — `apps/web/e2e/fixtures/sessionScript.ts` (112 linhas): mova os roteiros e relatórios da revisão da execução para um arquivo novo em `apps/web/e2e/fixtures/` e ajuste o import em `apps/web/e2e/direct-execution-review.spec.ts`. `packages/api/test/terminal-tracking-migration.test.ts` (109 linhas): divida em dois arquivos sem mudar asserções. Conferência: `wc -l apps/web/e2e/fixtures/*.ts packages/api/test/terminal-tracking-migration*.test.ts` → nenhum acima de 100.
> 2. **M-2** (task_02, §24) — `docs/specs/revisao-simples-na-execucao-direta/spec.md`: na §7.2, acrescente que o Flow Dev lê a linha `veredito: aprovada|pendente|bloqueada` e a tabela `| Critério | Situação | Evidência ou motivo |`, com uma linha por `CA-NN` e situação `cumprido|pendente|bloqueado`. Na §13, troque a linha "`OperatorStages`, `reviewModel`, `useQaStageTab`, `sessionStageModel`" por `OperatorStages`, `reviewModel` (Alterado) e `useExecutionFlow`, `executionReviewModel` (Novo). Acrescente uma entrada datada no "Histórico". Conferência: `grep -n "Evidência ou motivo\|useExecutionFlow" docs/specs/revisao-simples-na-execucao-direta/spec.md` → ao menos duas linhas.
>
> Restrições: sem mudar asserções nem roteiros; `.agents/rules/code-standards.md`.
> Ao terminar, rode e mostre a saída de `pnpm --dir apps/web typecheck` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/terminal-tracking-migration*.test.ts`. O e2e só precisa rodar se o import do spec mudar: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web exec playwright test e2e/direct-execution-review.spec.ts`. Registre em `reviews/correcoes-001.md`.
