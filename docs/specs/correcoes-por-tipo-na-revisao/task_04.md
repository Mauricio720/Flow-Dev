---
status: completed
title: Correção lote a lote no motor do ciclo
type: backend
complexity: critical
---

# Task 04: Correção lote a lote no motor do ciclo

## Visão geral
Liga o papel `execute` do ciclo aos lotes: ao reprovar (ou em "Pedir correção"), lê os lotes da versão capturada, roda um por vez na sessão do tipo, avança no mesmo passo, falha e refaz só o lote da vez e encerra todas as sessões no fim. É o coração da Issue e o ponto de maior risco de regressão nas suítes das Issues #9 e #22.

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `.claude/rules/code-standards.md`) e a skill `layered-backend` antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-007 a REQ-014 (§16.2–16.3): plano dos lotes a partir de `reportVersionId`, sessão por tipo (abrir ou mensagem), `lote: N`, avanço, revisão da rodada seguinte.
- REQ-015 / B-08: Relatório inteiro com o Padrão, label `(padrão)`, instrução de hoje.
- REQ-016 / B-10: sessão do tipo encerrada → nova sessão com a mesma escolha.
- REQ-022, REQ-023 / B-07, B-09: falha com motivo do lote; retry refaz só o lote `running`; recuperação após reinício.
- REQ-024: "Pedir correção" lê os lotes do relatório de ressalvas com a instrução de ressalvas.
- REQ-025: fim do ciclo encerra revisão e todas as sessões de label; `skipPending`.
- REQ-026 / §20: rodada legada (sem lotes) segue o caminho atual; correção já em andamento termina como Relatório inteiro.
- NFR-01: próximo lote no mesmo passo. NFR-04: uma sessão por tipo usado, nunca duas trabalhando.
- §19: `logReview` com `batch_started`, `batch_finished`, `batches_unreadable`; `step_failed` com `number` e `label`.
- §9 / B-05: pergunta ou permissão da sessão de correção pausa o ciclo como hoje.

## Interfaces
- **Consome:** DAO da task 01 (`saveBatches`, `ensureLabel`, `fixLabel`, `setLabelSession`, `startBatch`, `advanceBatch`, `finishBatch`, `skipPending`, `runningBatch`, `listLabels`); `parseFixBatches`, `resolveBatchChoice`, `WHOLE_REPORT_LABEL`, prompts por lote, `readStage(..., { expectedBatch, legacy })`, `stageNotUpdatedReason` (task 02); escolhas gravadas no `start` (task 03); `ReviewStepOpen`, `ReviewMessenger`, `ReviewStepFailure`, `reviewLog.ts`.
- **Produz:** `packages/api/src/application/services/review/reviewFixBatches.ts` com `ReviewFixBatches.plan({ cycle, round, reportVersionId, mode: "fail" | "caveats" })` e `ReviewFixBatches.start({ cycle, batch, prompt })` → `sessionId`; `execute_session_id` sempre = sessão do lote `running`.

## Mini-tarefas

- [x] **04.1 — `ReviewFixBatches.plan`: lotes da versão capturada ou Relatório inteiro**
  - **Arquivos:** `reviewFixBatches.ts` (criar), `reviewFixBatchPlan.ts` (criar se necessário), `reviewLog.ts` (alterar), `packages/api/test/review-fix-batches-plan.test.ts` (criar), `test/review-cycle-world.ts` (alterar: roteiro que grava relatório com tabela)
  - **Testes:** V-06a, V-06c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-plan.test.ts` passa
- [x] **04.2 — Primeiro lote e avanço no mesmo passo (caminho feliz)**
  - **Arquivos:** `reviewFixBatches.ts`, `reviewStepTurn.ts`, `reviewStepOpen.ts` (alterar; extrair `reviewStepBatchTurn.ts` se `reviewStepTurn.ts` passar de 100 linhas), `packages/api/test/review-fix-batches-flow.test.ts` (criar)
  - **Testes:** V-05a, V-05b, V-05c, V-05d, V-06b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-flow.test.ts` passa
- [x] **04.3 — Falha, retry, sessão encerrada e reinício do worker**
  - **Arquivos:** `reviewStepActions.ts`, `reviewStepFailure.ts`, `reviewStepTurnFailure.ts`, `reviewRetryPrompt.ts` (alterar), `packages/api/test/review-fix-batches-failure.test.ts` (criar)
  - **Testes:** V-07a, V-07b, V-07c, V-07d, V-07e, V-07f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-failure.test.ts` passa
- [x] **04.4 — Pedir correção com lotes e fim do ciclo**
  - **Arquivos:** `reviewStepActions.ts`, `reviewCycleFinisher.ts` (alterar), `packages/api/test/review-fix-batches-finish.test.ts` (criar)
  - **Testes:** V-08a, V-08b, V-08c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-finish.test.ts` passa
- [x] **04.5 — Ciclos legados, pausa e regressão das suítes #9/#22**
  - **Arquivos:** `packages/api/test/review-fix-batches-legacy.test.ts` (criar); ajustes nos suportes `test/review-cycle-*-support.ts` só se um teste existente quebrar pela troca `executor` → `fixes`
  - **Testes:** V-09a, V-09b, V-09c
  - **Pronto quando:** `pnpm --dir packages/api test:integration` passa inteiro (uma vez); `pnpm --dir packages/api test` e `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Siga a §16 da spec. O lote `running` é a fonte da verdade do "lote da vez"; `execute_session_id` só espelha a sessão dele (DEC-03), por isso guardas, pausa, interrupção e recuperação da #9 continuam funcionando. Na transição para `executing`, o primeiro lote vira `running`; abrir sessão usa o propósito `review_execute` e a conta do trabalho. O rótulo da sessão ("Correção da revisão · backend") é exibido pela task 06, mas o label precisa estar disponível na sessão/lote para a leitura da task 05. A ação pendente ("Parar") tem precedência sobre `advanceBatch` (risco da §21).

### Arquivos relevantes
- `packages/api/src/application/services/review/reviewStepTurn.ts`, `reviewStepOpen.ts`, `reviewStepActions.ts`, `reviewCycleFinisher.ts`, `reviewStageLoader.ts`, `reviewMessenger.ts`
- `packages/api/test/review-cycle-world.ts`, `review-cycle-rounds-support.ts`, `review-cycle-recovery-support.ts`: runtime roteirizado e reinício do worker a reaproveitar.

### Arquivos afetados
- Listados nas mini-tarefas.

### Decisões relacionadas
- DEC-02, DEC-03, DEC-04, DEC-05.

## Premissas
- REQ-026 "correção em andamento termina como Relatório inteiro" é coberta pelo caminho legado: rodada em `executing` sem lotes segue o fluxo atual, que já corrige o relatório inteiro com a Execução (= Padrão).

## Testes atribuídos
- [ ] V-05a: ciclo com `backend` Opus e `refactor` Sonnet; relatório REPROVADO com lote 1 backend high, 2 backend medium, 3 refactor low (dep 1) → abre sessão backend (Opus) com o lote 1; ao gravar `lote: 1`, o lote 2 vai como mensagem na mesma sessão; ao `lote: 2`, abre sessão refactor (Sonnet) com o lote 3; ao `lote: 3`, começa a revisão da rodada 2 · ciclo + Postgres + runtime roteirizado + worker
- [ ] V-05b: no V-05a, o lote seguinte começa no mesmo passo do worker em que a etapa foi lida (NFR-01) e nunca há duas sessões de correção com turno ativo (NFR-04)
- [ ] V-05c: rodada 2 reprovada com um lote backend → mensagem na sessão backend da rodada 1, nenhuma sessão nova
- [ ] V-05d: lotes 1 backend, 2 refactor, 3 backend → 3 volta como mensagem à sessão backend; ordem 1, 2, 3 (B-01)
- [ ] V-06a: relatório REPROVADO sem tabela → um lote `(padrão)` com `number = null`, Padrão, instrução de hoje, termina com `etapa: review` sem `lote`; log `batches_unreadable` com o motivo
- [ ] V-06b: lote `database` → sessão `database` com o Padrão e label `chosen = false`
- [ ] V-06c: relatório regravado no checkout após a captura (sem tabela) → os lotes vêm da versão capturada (B-06)
- [ ] V-07a: sessão termina o turno no lote 2 sem gravar a etapa → ciclo Falhou com "A sessão de correção do lote 2 (backend) terminou sem atualizar docs/specs/x/reviews/etapa.md."; lote 2 continua `running`; `step_failed` traz `number` e `label`
- [ ] V-07b: sessão grava `lote: 3` na vez do lote 2 → mesma falha do lote 2 (B-09)
- [ ] V-07c: "Tentar de novo" com a sessão backend viva → mensagem de nova tentativa do lote 2 na mesma sessão; lote 1 continua `done`; lote 3 roda depois
- [ ] V-07d: "Tentar de novo" com a sessão backend encerrada → nova sessão com a mesma escolha e a instrução inicial do lote 2; `session_id` do label substituído
- [ ] V-07e: worker reinicia no meio do lote 2 → ao voltar continua esperando o lote 2; nenhuma sessão nova nem lote refeito (B-07)
- [ ] V-07f: operadora encerra a sessão backend entre a rodada 1 e 2 → o lote backend da rodada 2 abre nova sessão com a mesma escolha (REQ-016, B-10)
- [ ] V-08a: APROVADO COM RESSALVAS com lotes frontend low e chore low → "Pedir correção" roda os dois em ordem com a instrução de ressalvas; depois, nova revisão
- [ ] V-08b: ressalvas com "Nenhuma correção." → Relatório inteiro com a instrução de ressalvas (B-08)
- [ ] V-08c: "Parar revisão" com sessões backend e refactor abertas e lote 3 `pending` → revisão e as duas sessões encerradas; lote 3 `skipped`
- [ ] V-09a: ciclo criado antes da migration (sem labels) em `executing` → termina com `etapa: review` sem `lote` e vai para a revisão como hoje
- [ ] V-09b: sessão de correção do lote 1 pede permissão → ciclo pausa; ao responder, o lote 1 continua (B-05)
- [ ] V-09c: suítes `test/review-cycle-*.test.ts` e `test/review-direct-*.test.ts` passam sem mudar oráculos (só a troca de `executor` por `fixes` nos suportes)

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando; `test:integration` inteiro verde.
- Nenhum oráculo das suítes #9/#22 alterado.
- Typecheck e lint do pacote sem erros; arquivos ≤ 100 linhas e funções ≤ 30 linhas.

## Registro de execução
- **04.1:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-plan.test.ts` — passou (2 testes: fallback com log do motivo e leitura pela versão capturada após nova versão). Acrescentei `reportVersionContent` ao contrato/DAO do worker, fora da lista explícita de arquivos, porque `plan` precisa buscar o conteúdo imutável pelo ID capturado; adicionei `reviewFixBatchReportScript` ao runtime de teste como previsto.
- **04.2:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-flow.test.ts` — passou (4 testes V-05a/b/c/d e V-06b); `pnpm --dir packages/api typecheck` — passou. Acrescentei `runningBatch` ao contrato/DAO do worker e conectei a composição em `infra/reviewStepComposition.ts` para que o leitor saiba o lote esperado. Extraí `reviewStepBatchTurn.ts`, `reviewStepHandover.ts` e `reviewFixBatchSession.ts` para respeitar o limite de 100 linhas e separar a validação/avanço e a seleção de sessão por label. `ReviewStepOpen` aceita uma escolha de agente para abrir sessão do label correto. O roteiro em `review-cycle-world.ts` aceita scripts por sessão para cobrir a volta a sessões anteriores.
- **04.3:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-failure.test.ts` — passou (6 testes V-07a–f); `pnpm --dir packages/api typecheck` — passou. `step_failed` agora registra `number` e `label`, o retry usa apenas o lote `running`, substitui a sessão encerrada no label e grava a nova sessão no lote e no label. Extraí `reviewStepBatchRetry.ts`, `reviewFixBatchStart.ts` e os suportes de cenário para respeitar o limite de 100 linhas.
- **04.4:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-finish.test.ts` — passou (3 testes V-08a–c); `pnpm --dir packages/api typecheck` — passou. O modo da rodada determina a instrução de ressalvas em cada lote; `roundReviewReport` fornece o ID capturado. O finisher marca lotes pendentes/em andamento como `skipped` e encerra todas as sessões registradas no ciclo.
- **04.5:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-cycle-caveats.test.ts test/review-cycle-retry.test.ts test/review-fix-batches-legacy.test.ts` — passou (6 testes); `pnpm --dir packages/api test:integration` — passou (277 arquivos, 1171 testes; 2 arquivos e 5 testes pulados); `pnpm --dir packages/api test` — passou (168 arquivos, 1092 testes); `pnpm --dir packages/api typecheck` e `pnpm lint` — passaram. Execuções anteriores da integração oscilaram no limite de latência ou na ordem não especificada da consulta de sessões; o teste V-08a agora resolve a sessão pelo `sessionId` registrado no lote. A correção de caminho legado mantém o prompt de ressalvas quando o plano não contém lotes. Para distinguir ciclos anteriores à migration dos ciclos novos com escolha padrão, a criação grava a label `(padrão)` e os cenários antigos sem tabelas removem essa label no suporte de teste; atualizei também os testes de migration para reverter 0063 antes de 0060/0053 e reaplicá-la na ordem dependente.
- 2026-11-29 · Review-001, lote 2 (I-1/M-2/M-3/M-4): lançamento falho mantém como `running` o lote que deve ser tentado; troca entre lotes conclui o anterior; retry usa a escolha do label e prompt inicial. `batch_started`/`batch_finished` registram duração; parser usa constante de complexidades e turno falha sem caminho de relatório. Arquivos de serviço/DAO/composição e testes `review-fix-batch-open-retry.test.ts`, `review-fix-batches-failure.test.ts` e `review-fix-batches-flow.test.ts`. Integração focada → 13 passed; `pnpm --dir packages/api typecheck` passou; `pnpm --dir packages/api test` → 169 arquivos, 1099 passed; integração completa → 281 arquivos passaram, 2 skipped, 1180 passed, 5 skipped (`LANG=pt_BR.UTF-8`).
- 2026-11-29 · Review-001, lote 3 (I-2): criado V-05b em `review-fix-batches-same-step.test.ts` para verificar a troca de lote no fluxo do worker. Integração focada passou; suíte completa de integração → 1180 passed, 5 skipped.
- 2026-11-29 · Review-002, lote 1 (I-2): V-05b agora verifica em cada tick que ciclos em execução com lotes pendentes mantêm um `running`, que lote 2 já está `running` quando lote 1 fica `done`, e conta turnos ativos entre todas as sessões `review_execute`. Arquivo: `review-fix-batches-same-step.test.ts`. Integração focada → 3 passed; mutação temporária que deixou lote 1 `done` sem iniciar lote 2 fez o teste falhar no estado sem lote `running`; mutação desfeita. `pnpm --dir packages/api test:integration` → 282 arquivos passaram, 2 skipped; 1181 passed, 5 skipped.
- 2026-11-29 · Review-002, lote 2 (M-1/M-2/M-3): `openMissing` grava a sessão recuperada no lote `running` e no label; `fixDefaults` passou a ser o helper comum para montar `FixChoices`; importações foram unificadas e a mensagem de relatório ausente foi movida para `reviewCopy.ts`. Arquivos: `reviewStepOpen.ts`, `reviewFixBatchStart.ts`, `reviewStepBatchTurn.ts`, `reviewCopy.ts`, `review-fix-batch-open-missing.test.ts`. Integração focada de recuperação/retry/fluxos → 15 passed; `pnpm --dir packages/api typecheck` passou; `pnpm --dir packages/api test` → 169 arquivos, 1099 passed; integração completa → 282 arquivos passaram, 2 skipped; 1181 passed, 5 skipped.
- 2026-11-29 · Review-002, lote 3 (M-4): registrados os lotes 2 e 3 da review-001 e os lotes 1 e 2 da review-002, com arquivos, comandos e resultados acima. `tasks_status.py` foi executado depois de concluir os registros.
