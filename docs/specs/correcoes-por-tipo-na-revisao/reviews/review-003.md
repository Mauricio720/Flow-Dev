---
title: "Revisão de conformidade 003: Modelo por tipo de lote nas correções da revisão"
type: test
complexity: high
verdict: APROVADO COM RESSALVAS
lotes: 1
---

# Revisão de conformidade 003: Modelo por tipo de lote nas correções da revisão

> **Data:** 2026-11-29 · **Escopo:** feature inteira, depois das correções da review-002 (3 lotes) e de tudo o que elas tocaram · **Intervalo:** mudanças não commitadas sobre `HEAD` (`dfce6d0`), branch `flow/issue-26`
> **Spec:** `docs/specs/correcoes-por-tipo-na-revisao/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md`, `reviews/review-001.md`, `reviews/review-002.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: APROVADO COM RESSALVAS

Os 6 achados da review-002 foram corrigidos e as suítes da Definição de pronto estão verdes nesta sessão, inclusive `test:integration` no locale `pt_BR.UTF-8`. Resta uma ressalva menor: o e2e V-13 falhou 1 vez em 5 execuções com o spec vizinho e passou nas outras 4. Ficam também as 4 atualizações de spec a discutir.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 1 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`, `LANG=pt_BR.UTF-8`) | exit 0 · 282 arquivos passed, 2 skipped · 1181 passed, 5 skipped | ✅ |
| `pnpm --dir packages/api test` | exit 0 · 1099 passed | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web test:e2e e2e/review-fix-batches.spec.ts e2e/direct-execution-review.spec.ts` (4 execuções) | 1ª: exit 1 · V-13 falhou (`expect(locator).toBeVisible()`, 32,7 s), `direct-execution-review` passou; 2ª a 4ª: exit 0 · 2 passed | ⚠️ |
| `pnpm --dir apps/web test:e2e e2e/review-fix-batches.spec.ts` (sozinho) | exit 0 · 1 passed (20,0 s) | ✅ |
| `pnpm --dir apps/web test` | não repetido: nenhum arquivo de `apps/web/src` mudou desde a review-002, quando rodou com exit 0 e 802 passed | — |

Da execução que falhou só guardei as linhas filtradas; o locator exato que não apareceu não ficou registrado (M-1).

## Conferência das correções da review-002

| Achado | Status | Evidência |
|---|---|---|
| B-1 — V-04a dependia da collation | ✅ | `review-cycle-start-fixes.test.ts:16` ordena com `collate "C"`, sem mudar os valores esperados; passa em `pt_BR.UTF-8` (integração verde) |
| I-2 — V-05b não pegava a falha | ✅ | `review-fix-batches-same-step.test.ts`. A linha 31 falha se, em algum tick, o ciclo estiver `executing` com lote `pending` e nenhum `running`, o que pega o tick extra. A linha 32 exige o lote 2 `running` quando o lote 1 está `done`. A função `expectAtMostOneActiveTurn` (linhas 44-50) conta, **entre** as sessões `review_execute`, as que têm turno pendente ou status ativo. Os dois contraexemplos da review-002 agora fazem o teste falhar (confirmado pela leitura; não alterei código para provar) |
| M-1 — `openMissing` sem registrar a sessão | ✅ | `reviewStepOpen.ts:51-63` (`openMissingBatch`) grava a sessão no lote (`replaceRunningBatchSession`) e no label (`setLabelSession`); `review-fix-batch-open-missing.test.ts` confere sessão, label, escolha e prompt |
| M-2 — helper repetido e imports duplicados | ✅ | `reviewFixBatchStart.ts:40-42` e `reviewStepOpen.ts:56` usam `fixDefaults`; um import por módulo |
| M-3 — mensagem inline | ✅ | `REVIEW_REPORT_NOT_FOUND` em `reviewCopy.ts:10`, usado em `reviewStepBatchTurn.ts:20` |
| M-4 — correções sem registro nas tarefas | ✅ | Entradas novas em `task_01.md:100-101`, `task_03.md:88`, `task_04.md:113`, `task_05.md` e `task_06.md`; nenhum `status` ou checkbox foi alterado (7/7 `completed`) |

`drizzleReviewFixBatchAdvance.ts` foi tocado (o arquivo tem data mais recente que a review-002), mas o conteúdo é o mesmo lido na review-001.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| US-01 / REQ-001–REQ-006, RN-03, NFR-03 | ✅ | Como nas reviews anteriores; V-04a agora verde |
| US-02 / REQ-007–REQ-016, RN-01, RN-02, RN-04, B-01–B-04, B-06, B-08–B-10 | ✅ | Suítes `review-fix-batches-*` verdes |
| NFR-01, NFR-04 | ✅ | Código em `reviewStepBatchTurn.ts:21` e índice parcial (V-05f); V-05b agora falha quando eles quebram |
| NFR-02 | ✅ | O prompt só leva número e caminho; a tela mostra texto literal (V-12d) |
| US-03 / REQ-017–REQ-021, RN-07 | ✅ | Também na sessão reaberta por `openMissing` (rótulo com o tipo, via `session_id` no lote e no label) |
| US-04 / REQ-022–REQ-025, B-05, B-07 | ✅ | Incluindo a falha de abertura (`review-fix-batch-open-retry.test.ts`) |
| REQ-026, §9 Não muda, §14, §19, §16.5 | ✅ | Suítes `review-cycle-*`, `review-direct-*` e migration verdes; `durationMs` nos eventos |
| V-13 | 🟡 | Passou em 4 de 5 execuções nesta sessão (M-1) |
| Fora de escopo | ✅ | Nada fora do pedido |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` | ✅ | `reviewStepOpen.ts` 90, `review-fix-batches-same-step.test.ts` 50, `review-fix-batch-open-missing.test.ts` 38. `schema.ts` (132) já tinha 131 antes da feature |
| Funções ≤ 30 linhas, ≤ 3 parâmetros | ✅ | `openMissingBatch` com 13 linhas e parâmetro objeto |
| Sem comentários | ✅ | Só a regex comentada do parser |
| Constantes no lugar de strings mágicas | ✅ | `REVIEW_REPORT_NOT_FOUND`, `FIX_COMPLEXITIES`, `ACTIVE_TURN_STATES` |
| Suítes verdes (`AGENTS.md`; spec §24) | ✅ | Unitários, integração, typecheck e lint verdes; e2e com a ressalva M-1 |
| Sem novas dependências | ✅ | |

## Achados

### M-1 (Menor) — O e2e V-13 falhou 1 vez em 5 junto com o spec vizinho (task_07 · 07.2)
- **Onde:** `apps/web/e2e/review-fix-batches.spec.ts`. Na 1ª execução de `test:e2e e2e/review-fix-batches.spec.ts e2e/direct-execution-review.spec.ts`, o V-13 falhou em `expect(locator).toBeVisible()` depois de 32,7 s. As 3 execuções seguintes do par e 1 execução sozinho passaram.
- **Contra:** `software-testing` (teste instável cobrindo comportamento da spec); spec §24 (o V-13 passando).
- **Problema:** não reproduzi a falha, e o locator exato não ficou registrado. As candidatas são as esperas de 15 s em `releaseFixSession` (aba da sessão, "Corrigindo o lote N.", "Lote N corrigido.") ou o título do lote 2. O registro da task 07 já citava uma corrida parecida (o roteiro do lote 2 gravado cedo demais) e instabilidade com specs em paralelo. Nenhum arquivo do e2e mudou desde a review-002; o que mudou foi o motor (`reviewFixBatchStart.ts`, `reviewStepOpen.ts`). Não dá para descartar nem confirmar uma relação.
- **Correção esperada:** rodar o par 10 vezes com `--repeat-each` ou um laço, guardar o trace da falha, identificar a espera que expira e corrigir a causa (sincronização do roteiro, ordem dos passos), sem aumentar timeouts nem reduzir workers (`AGENTS.md`).

## Atualizações de spec a discutir

Nenhuma delas é defeito; são pontos em que o código parece certo e a spec deveria registrar a decisão:
- **S-1:** a label `(padrão)` é criada no início de todo ciclo novo e serve de marca de "ciclo novo" (§14, REQ-026). Ciclos legados nunca ganham lotes.
- **S-2:** o "lote K de T" do título usa a posição de execução, não o número do lote no relatório (REQ-018, B-03).
- **S-3:** quando a sessão de um lote é encerrada no meio, o motivo nomeia o lote, no lugar do texto genérico de interrupção (§9, REQ-022).
- **S-4:** se a troca de lote é cancelada por uma revisão desatualizada (por exemplo, um "Parar" no meio dela), o lote anterior fica Concluído e o seguinte termina como Não executado (§16.3, §21).

## Divergências entre o relatório do implementador e a evidência

- Nenhuma. O registro da task 04 não cita a passagem do e2e depois dos lotes da review-002; o resultado acima é o desta sessão.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | test | high | M-1 | task_07 | — |

### Lote 1 — Diagnosticar a intermitência do V-13 · test · high

> Leia antes `docs/specs/correcoes-por-tipo-na-revisao/reviews/review-003.md` (achado M-1), `.claude/rules/e2e-testing.md` e as skills `e2e-environment` e `software-testing`.
> 1. **M-1** (task_07 · 07.2) — rode `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web test:e2e e2e/review-fix-batches.spec.ts e2e/direct-execution-review.spec.ts --repeat-each=10` (ou um laço de 10 execuções) com trace na falha. Identifique qual espera expira e por quê (por exemplo, o roteiro do lote seguinte gravado antes da hora, o polling da lista de sessões, ou a ordem `setLabelSession`/`startBatch`). Corrija a causa no teste ou, se ela estiver no código, no ponto exato, com um teste de integração que reproduza o problema.
>
> Restrições: não aumente timeouts, não reduza workers, não use `test.fixme`/`skip`, não mexa nos oráculos do V-13. Arquivos `.ts` ≤ 100 linhas, sem comentários.
> Ao terminar, rode e mostre a saída de 10 execuções seguidas sem falha do comando acima e, se tocar código da API, de `pnpm --dir packages/api test:integration`. Registre o diagnóstico no "Registro de execução" da `task_07.md`. Não marque como concluído sem essa saída.
