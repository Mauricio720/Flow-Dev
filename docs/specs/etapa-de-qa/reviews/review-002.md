---
title: "Revisão de conformidade 002: Etapa de QA (feature inteira, após as correções da review-001)"
type: backend
complexity: medium
verdict: REPROVADO
lotes: 1
---

# Revisão de conformidade 002: Etapa de QA (feature inteira, após as correções da review-001)

> **Data:** 2026-11-29 · **Escopo:** feature inteira, com foco nas correções dos quatro lotes da review-001 e em tudo o que elas tocaram (motor do ciclo da Revisão e do QA, carregador de etapa, gravação da rodada, conteúdo, rota de imagem, tela do relatório, e2e) · **Intervalo:** mudanças não commitadas sobre `main` (`3e57ca4`)
> **Spec:** `docs/specs/etapa-de-qa/spec.md`, `_tasks.md`, `task_01.md` a `task_07.md`, `reviews/review-001.md` · **Regras lidas:** `AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`; skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

Os dez achados da review-001 foram corrigidos e cada um tem teste com fronteira real. Todos os gates de §24 passaram nesta sessão, inclusive o build e o Playwright. Falta um caso: "Tentar de novo" depois de um QA que parou na etapa de teste da rodada 1 não faz nada, e o ciclo fica em "Aplicando…" para sempre. É justamente o cenário 4 da US-02 (o app não subiu). O defeito já existia na versão revisada pela review-001 e escapou daquela revisão. Confirmei com um teste descartável, já apagado.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 1 | 0 | 2 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 172 arquivos, 1101 testes | ✅ |
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`) | exit 0 · 286 arquivos (2 pulados), 1207 testes passando, 5 pulados (opt-in, fora desta feature) | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 151 arquivos, 896 testes | ✅ |
| `pnpm typecheck` · `pnpm lint` · `pnpm build` | exit 0 nos três | ✅ |
| `pnpm --dir apps/web e2e:prepare` e depois `test:e2e e2e/qa-cycle.spec.ts e2e/terminal-execution.spec.ts`, duas vezes | exit 0 · 4 passed (45,4 s) e 4 passed (44,9 s), nenhum pulado | ✅ |
| Teste descartável de integração (apagado depois): roteiro `plano` → `bloqueada` no teste da rodada 1, depois `retry` e 3 ticks | o ciclo fica em `failed / qa / 1`, sem nenhuma rodada com relatório, e `pendingAction` continua `"retry"` | ❌ confirma B-1 |
| `scan_diff.py --worktree --max-lines 100` | nenhum `.ts` de produção acima de 100 linhas (`drizzleReviewCycleWorkerDao.ts` corrigido; `schema.ts` já passava do limite antes); 2 asserções fracas acompanhadas de outras asserções fortes | — |

## Conferência dos achados da review-001

| Achado | Status | Evidência |
|---|---|---|
| B-1 (retentativa da Execução do QA) | ✅ | `reviewRetryPrompt.ts:13-17` usa os prompts do QA para o papel `execute`; `reviewStepActions.ts` usa `replacementPrompt` para a substituta. `qa-cycle-request.test.ts` testa a substituta, a mesma sessão (com o texto exato de §7.5 e o avanço até a rodada 2) e a de ressalvas |
| B-2 (relatório > 1 MB) | ✅ | `reviewStageLoader.ts` (`tooLarge`) registra a rodada sem versão; `drizzleQaContentDao.ts:16-18` responde `too_large` a partir da falha do artefato; a tela usa `reportPath` e `verdict` (`QaReport.tsx:21`, `QaRoundList.tsx:26`, `qaModel.ts:17`). `qa-cycle-rounds.test.ts:28` grava 1.048.577 bytes reais no checkout. `qa-content.test.ts` V-09b deixou de inserir a versão impossível |
| I-1 (todos os relatórios anteriores) | ✅ | `previousReportPaths` (`drizzleReviewCycleWorkerDao.ts:70-73`); `qa-cycle-rounds.test.ts:42`, com a rodada 3 reusando o caminho da rodada 1 |
| I-2 (B-13, REQ-019, REQ-020) | ✅ | `qa-cycle-start.test.ts:14`, `qa-cycle-failures.test.ts:15` (`interrupted` e `ended`) e `:27` (planejamento) |
| I-3 (DEC-01) | ✅ | Opção (a): `QaCycleTurn` e `QaCycleActions` foram removidos; `ReviewStepTurn` e `ReviewStepActions` passam por `engineProfile.ts`, `cycleTurnProfile.ts` e `cycleTurnHandover.ts`, que leem `qaProfile` e `reviewProfile` (regras e prompts). A spec continua correta |
| M-1 | ✅ | `qaStageDocumentPath.ts` é o único lugar que monta o caminho; `UUID_PATTERN` (`drizzleQaImageDao.ts:6`); o DAO do worker voltou ao limite, com `recordReviewRound.ts` em arquivo próprio |
| M-2 | ✅ | `qaImageController.ts`: `projectId(imageId)` → `requireRead` → `readContent`; V-08a a V-08c verdes |
| M-3 | ✅ | `test.slow()` removido; duas execuções verdes nesta sessão (ver M-1 abaixo) |

**Regressão na Revisão (NC-01):** comparei o novo `reviewStepTurn.ts` e o novo `reviewStepActions.ts` com a versão de `HEAD`. Para `kind = 'review'`, as transições, o `stepStartedAt`, o `endedBy`, a abertura e continuação de sessões, os prompts e as retentativas (a substituta continua sem prompt explícito) são equivalentes. A suíte `review-cycle-*` passou sem mudar os oráculos. ✅

## Conformidade com a spec (itens tocados pelas correções e os reabertos)

| Item | Status | Evidência |
|---|---|---|
| REQ-022 / §7.1 Parada por falha → "Tentar de novo" | ❌ | Funciona em `qa_plan`, em `execute` e em `qa` nas rodadas ≥ 2; na rodada 1 com papel `qa`, não faz nada (B-1) |
| US-02 cen. 4 ("Parado por falha na rodada 1 … com Tentar de novo") | ❌ | O botão aparece, mas a ação nunca é aplicada (B-1) |
| B-08 / §7.4 Relatório grande | ✅ | ver B-2 acima |
| §7.3 relatório novo | ✅ | ver I-1 acima |
| REQ-019 / REQ-020 / B-13 | ✅ | ver I-2 acima |
| DEC-01 / §12 / §13 | ✅ | ver I-3 acima |
| REQ-046 / NFR-01 / §18 | ✅ | ver M-2 acima |
| V-11 (jornada) | ✅ | 2 de 2 execuções verdes nesta sessão; histórico de oscilação em M-1 |
| Os demais itens da review-001 marcados ✅ | ✅ | Nenhum arquivo deles foi alterado sem teste cobrindo; suítes verdes |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`code-standards.md:39`) | ✅ | Todos os `.ts` alterados nas correções ficam com 100 linhas ou menos (`reviewStageLoader.ts` 97, `reviewStepActions.ts` 84, `qaPrompts.ts` 81) |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, sem comentários, sem segredos, sem strings mágicas | ✅ | Nada encontrado nos arquivos novos ou alterados |
| Não aumentar timeout (`AGENTS.md:42`) | ✅ | `test.slow()` removido |
| Camadas (`layered-backend`) | ✅ | Leitura nova no DAO de worker com contrato em `application/database/dao/reviewCycleWorkerDao.ts` |
| Sem dependência nova | ✅ | Nenhum arquivo de dependência mudou |

## Achados

### B-1 (Bloqueante) — "Tentar de novo" não faz nada quando o QA para no teste da rodada 1
- **Onde:** `packages/api/src/application/services/review/reviewStepActions.ts`, em `retry`: `const needsReport = role === "execute" || (cycle.kind === "qa" && role === "qa"); … if (needsReport && !reportPath) return;`.
- **Contra:** REQ-022; §7.1, "Parada por falha → Tentar de novo → mesma etapa"; US-02 cenário 4; §7.5, "Sessão substituta … na rodada 1, o teste".
- **Problema:** na rodada 1, o turno de teste pode parar por `bloqueada`, por um documento inválido ou por uma sessão interrompida. Em todos esses casos ainda não há relatório registrado, então `latestReport` devolve `null` e `retry` sai sem transição. `pendingAction` continua `"retry"`, a tela mostra "Aplicando…" e cada tick repete a saída. Não há como sair, nem com "Encerrar QA", porque o botão fica escondido enquanto houver uma ação pendente (`QaActions.tsx`). O prompt dessa vez não precisa de relatório: `qaReplacementPrompt` e `retryPrompt` usam `qaExecutionPrompt` na rodada 1. O V-06b (`qa-cycle-actions.test.ts:71-82`) só passa porque insere uma rodada 1 já reprovada com `reportPath`, um estado que não existe quando a falha acontece no teste da rodada 1.
- **Correção esperada:** no papel `qa`, o relatório só é exigido a partir da rodada 2. Na rodada 1, a retentativa manda de novo a mensagem de teste (`qaExecutionPrompt`) à mesma sessão, ou a uma substituta se a sessão terminou, mantendo a rodada. O V-06b deve sair do estado real, produzido pelo roteiro (`plano` → `bloqueada`), sem inserir a rodada à mão; e precisa de um caso com a mesma sessão viva, que recebe a mensagem de teste, grava `etapa: aprovada` com um relatório novo e leva o ciclo a "Aprovado na rodada 1".

### M-1 (Menor) — Jornada V-11b oscilou sob carga, e o registro da 07.2 ficou desatualizado
- **Onde:** `task_07.md`, "Correção M-3": numa das três execuções, o teste estourou os 30 s esperando a aprovação da rodada 2, com um teste de integração rodando em paralelo. A seção 07.2 ainda diz que o "V-11b usa `test.slow()`", o que deixou de ser verdade.
- **Contra:** `software-testing` (flakiness é achado); a 07.2 como registro fiel.
- **Problema:** nesta sessão, sem concorrência, o teste passou duas vezes em cerca de 45 s no total. A causa da lentidão sob carga não foi identificada; o próprio registro diz isso.
- **Correção esperada:** corrigir o texto da 07.2. Se a oscilação voltar, medir onde vai o tempo entre o início do teste e a leitura do relatório, sem aumentar o timeout. Não bloqueia.

### M-2 (Menor) — As correções da review-001 não foram registradas nas tarefas
- **Onde:** `task_02.md` a `task_06.md` não têm registro dos lotes 1, 2 e 3 nem da parte do lote 4 sobre I-3, M-1 e M-2. Só a `task_07.md` registra a correção M-3. `reviews/etapa.md` dizia `etapa: review`, sem o relatório novo.
- **Contra:** o fluxo de `_tasks.md` ("registre comando/resultado/desvios").
- **Correção esperada:** registrar em cada tarefa afetada a data, os comandos e o resultado de cada correção. A evidência desta revisão saiu dos comandos rodados aqui, não desses registros.

## Atualizações de spec a discutir
- **S-2 (continua aberta, da review-001):** (a) um relatório fora de `docs/qa/reports/`, sem `.md` ou não gravado na vez recebe o mesmo texto do relatório repetido; (b) depois de "Pedir correção", uma Execução substituta recebe o prompt inicial (`reviewStepOpen.ts` `openMissing`), e não o de ressalvas como na Revisão. As duas coisas seguem §7.4 e §7.5 ao pé da letra, mas a operadora ainda precisa confirmar.

## Divergências entre o relatório do implementador e a evidência
- V-06b ("retry em failed → sessão encerrada é substituída com prompt do estágio correto") continua marcado como coberto, mas o teste parte de um estado impossível e esconde B-1.
- 07.2 diz "V-11b usa `test.slow()`", e o arquivo atual não usa mais (M-1).
- A review-001 marcou REQ-022 como ❌ só pelo papel `execute`. Este caso do papel `qa` na rodada 1 já existia naquela versão (`QaCycleActions.retry`, com o mesmo `return` sem relatório) e não foi apontado.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | medium | B-1, M-1, M-2 | task_04 · 04.6, task_07 | — |

### Lote 1 — Retentativa do QA na rodada 1 e registros · backend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/etapa-de-qa/reviews/review-002.md` (B-1, M-1, M-2), a spec §7.1, §7.5 (sessão substituta) e US-02 cenário 4, `AGENTS.md`, `.agents/rules/code-standards.md` e a skill `software-testing`.
> 1. **B-1** (task_04 · 04.6) — `packages/api/src/application/services/review/reviewStepActions.ts` (`retry`): num ciclo `kind = 'qa'` com papel `qa`, exija o relatório anterior só quando `round ≥ 2`. Na rodada 1, a retentativa transiciona para `reviewing / qa / 1` e manda `qaExecutionPrompt` (o texto de teste de §7.5) à mesma sessão, ou abre uma substituta com esse prompt e `attempt + 1` se a sessão terminou. Não mude o comportamento de `kind = 'review'` (NC-01) nem o dos papéis `qa_plan` e `execute`.
>    Testes em `packages/api/test/qa-cycle-actions.test.ts` (integração, runtime roteirizado, sem inserir rodadas à mão): (a) roteiro `etapa: plano` → `etapa: bloqueada` no teste da rodada 1 → `retry` → a mesma sessão recebe a mensagem de teste exata, grava um relatório novo com `etapa: aprovada`, e o ciclo termina "Aprovado na rodada 1" (`approved`, `round = 1`, `pendingAction = null`); (b) o mesmo, mas com a sessão `ended` antes do `retry` → sessão nova `qa` com `attempt = 2` e o prompt de teste. Reescreva o V-06b atual para partir desse estado real.
> 2. **M-1** (task_07) — corrija a seção 07.2 de `docs/specs/etapa-de-qa/task_07.md` para não citar mais `test.slow()`.
> 3. **M-2** — registre nas tarefas afetadas (task_02 a task_06) as correções da review-001 e desta revisão, com data, comandos e resultados.
>
> Restrições: arquivos `.ts` com até 100 linhas, funções com até 30, sem comentários, sem dependências novas, sem aumentar timeouts.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-actions.test.ts test/qa-cycle-request.test.ts test/review-cycle-request.test.ts`, `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration`, `pnpm typecheck`. Não marque como concluído sem essa saída.
