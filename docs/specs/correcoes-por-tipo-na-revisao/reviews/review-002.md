---
title: "Revisão de conformidade 002: Modelo por tipo de lote nas correções da revisão"
type: test
complexity: medium
verdict: REPROVADO
lotes: 3
---

# Revisão de conformidade 002: Modelo por tipo de lote nas correções da revisão

> **Data:** 2026-11-29 · **Escopo:** feature inteira, depois das correções da review-001 (os 4 lotes) e de tudo o que elas tocaram · **Intervalo:** mudanças não commitadas sobre `HEAD` (`dfce6d0`), branch `flow/issue-26`
> **Spec:** `docs/specs/correcoes-por-tipo-na-revisao/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md`, `reviews/review-001.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

A suíte de integração ainda falha no locale padrão da máquina. A ordenação do DAO foi corrigida, mas o V-04a consulta a tabela direto com `asc(label)` e continua dependendo da collation (B-1). O V-05b novo não detecta as duas falhas que deveria pegar: um tick extra entre lotes e duas sessões de correção ativas ao mesmo tempo (I-2). As demais correções conferem, inclusive a I-1, que era a de maior risco: a abertura que falha agora deixa o lote certo como "Falhou", e o retry refaz só esse lote com a escolha do tipo dele.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 1 | 1 | 4 | 3 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`, `LANG=pt_BR.UTF-8`) | exit 1 · 283 arquivos, 1179 passed, 5 skipped, **1 failed**: `review-cycle-start-fixes.test.ts › V-04a` (recebeu `backend` antes de `(padrão)`) | ❌ |
| `pnpm --dir packages/api test` | exit 0 · 1099 passed | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` | exit 0 · 98 arquivos, 559 passed | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 147 arquivos, 802 passed | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web test:e2e e2e/review-fix-batches.spec.ts e2e/direct-execution-review.spec.ts` | exit 0 · 2 passed, 0 skipped | ✅ |
| `scan_diff.py --worktree --max-lines 100` | só `schema.ts` acima de 100 (já era 131 antes da feature); 1 comentário de regex (permitido) | — |

## Conferência das correções da review-001

| Achado | Status | Evidência |
|---|---|---|
| B-1 — ordem independente do locale | 🟡 | `drizzleReviewFixBatchDao.ts:73` ordena com `collate "C"`, e o V-10e passa. O V-04a (`review-cycle-start-fixes.test.ts:16`) ainda consulta `taskReviewFixLabels` com `asc(label)` e falha em `pt_BR.UTF-8` (B-1 abaixo) |
| I-1 — abertura que falha entre lotes ou no primeiro lote | ✅ | `reviewFixBatches.ts:52-54` + `failBatchHandover` (`drizzleReviewFixBatchDao.ts:49-54`): o anterior fica `done` e o próximo `running`. `reviewFixBatchStart.ts:20` marca o lote `running` antes de abrir. `reviewStepBatchRetry.ts:13-14` reabre com a escolha do label e `batchStartPrompt`. `review-fix-batch-open-retry.test.ts` cobre as falhas no lote 1 e na troca backend → refactor, com estado, agente/modelo/esforço e prompt |
| I-1 — `openMissing` conhece lotes | 🟡 | `reviewStepOpen.ts:44-51` abre com a escolha e o prompt do lote, mas não grava a sessão no lote nem no label (M-1); sem teste |
| I-2 — V-05b | ❌ | `review-fix-batches-same-step.test.ts` existe, mas não detecta as falhas que deveria (I-2 abaixo) |
| M-1 — testes > 100 linhas | ✅ | `review-fix-batches-read.test.ts` 99 + `review-fix-batches-read-session.test.ts` 28; `ReviewStartForm.test.tsx` 100 + `ReviewConfirm.test.tsx` 22 (o `describe("ReviewConfirm")` foi movido sem mudar oráculos) |
| M-2 — `durationMs` nos eventos de lote | ✅ | `reviewFixBatches.ts:46,60-61`, `reviewFixBatchStart.ts:26`; `review-fix-batches-flow.test.ts:51` |
| M-3 — sessão nova recebe a instrução inicial | ✅ | `reviewStepBatchRetry.ts:13-14`; V-07d confere `batchStartPrompt` (`review-fix-batches-failure.test.ts:71`) |
| M-4 — strings mágicas e fallback de caminho | 🟡 | `FIX_COMPLEXITIES` (`reviewFixBatchParser.ts:9`); o fallback saiu, mas entrou uma mensagem inline (`reviewStepBatchTurn.ts:20`) (M-3 abaixo) |
| M-5 — `byType` na ordem da RN-01 | ✅ | `reviewFixChoices.ts:16-22`; `reviewFixChoices.test.ts › V-02f` |

## Conformidade com a spec

Os itens que a review-001 marcou como ✅ continuam valendo. Conferi de novo, pela leitura e pelas suítes verdes acima, os pontos que as correções tocaram: REQ-010/011/013/014 (avanço), REQ-022 (motivo com lote) e REQ-025 (fim do ciclo).

| Item | Status | Evidência |
|---|---|---|
| REQ-004 | 🟡 | Implementado (`drizzleReviewCycleDao.ts:36-41`); o teste V-04a falha no locale padrão (B-1) |
| REQ-009, REQ-023, RN-07 | ✅ | Agora também no caminho de falha de abertura: `review-fix-batch-open-retry.test.ts` |
| REQ-021 | 🟡 | Certo no caminho normal (V-12h, e2e V-13). Uma sessão reaberta por `openMissing` fica sem tipo no rótulo (M-1) |
| NFR-01, NFR-04 | 🟡 | O código avança no mesmo passo (`reviewStepBatchTurn.ts:21`) e o índice parcial existe (V-05f), mas nenhum teste falha se isso quebrar (I-2) |
| §19 Observabilidade | ✅ | `durationMs` presente |
| §16.5 Retry com sessão encerrada | ✅ | Instrução inicial do lote |
| Demais REQ, RN, B, §9, V-13 | ✅ | Como na review-001; suítes `review-cycle-*`/`review-direct-*` e e2e verdes |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` | ✅ | Arquivos novos e alterados ≤ 100; `schema.ts` (132) já tinha 131 antes |
| Funções ≤ 30 linhas, ≤ 3 parâmetros | ✅ | `openMissing` com 17 linhas; objetos de parâmetro |
| Sem comentários | ✅ | Só a regex comentada |
| Constantes no lugar de strings mágicas | 🟡 | `reviewStepBatchTurn.ts:20` "O relatório da rodada não foi encontrado." inline (M-3) |
| Sem duplicação desnecessária / imports duplicados | 🟡 | Montagem de `FixChoices` repetida em `reviewFixBatchStart.ts:41-43` e `reviewStepOpen.ts:48`; imports repetidos em `reviewStepOpen.ts:7,13` e `reviewFixBatchStart.ts:7-8` (M-2) |
| Suítes verdes (`AGENTS.md`; spec §24) | ❌ | `test:integration` com 1 falha (B-1) |
| Sem novas dependências | ✅ | |

## Achados

### B-1 (Bloqueante) — O V-04a ainda falha no locale padrão (task_03 · 03.2)
- **Onde:** `packages/api/test/review-cycle-start-fixes.test.ts:16`: `.orderBy(asc(taskReviewFixLabels.label))` lê a tabela direto, sem passar pelo DAO corrigido. A saída é "expected [ { label: 'backend', … } ] to deeply equal [ { label: '(padrão)', … } ]" com `LANG=pt_BR.UTF-8`.
- **Contra:** spec §24 (`test:integration` verde); review-001 B-1 ("V-04a e V-10e passam com `LANG=pt_BR.UTF-8`").
- **Problema:** a correção ajustou só o DAO. O oráculo do V-04a continua dependendo da collation do servidor, e a suíte segue vermelha na máquina da operadora. Como a mini-tarefa 03.2 está `[x]`, o "Pronto quando" dela segue sem prova.
- **Correção esperada:** o teste compara uma ordem determinística (`collate "C"` na consulta, `dao.listLabels`, ou ordenação no próprio teste), sem mudar o que ele confere.

### I-2 (Importante) — O V-05b não falha quando NFR-01 ou NFR-04 quebram (task_04 · 04.2)
- **Onde:** `packages/api/test/review-fix-batches-same-step.test.ts:22-36`.
- **Contra:** spec NFR-01, NFR-04; `task_04.md:78`; review-001 I-2 ("o teste deve falhar se o avanço passar a exigir um tick extra").
- **Problema** (contraexemplos, pela leitura do teste):
  - **Tick extra:** o laço só espera até o lote 2 aparecer `running` e então retorna. Se o avanço gastasse um tick a mais (lote 1 `done` e nenhum `running` por um tick), o teste ainda passaria.
  - **Duas sessões ao mesmo tempo:** a verificação de "≤ 1 mensagem pendente" é feita **por sessão**. Duas sessões de correção trabalhando ao mesmo tempo, cada uma com uma mensagem ou com o prompt inicial (que nem é mensagem), também passariam.
- **Correção esperada:**
  - em cada tick, nunca existir um estado com o ciclo em `executing`, lotes `pending` na rodada e nenhum lote `running`; e, no tick em que o lote 1 vira `done`, o lote 2 já estar `running`;
  - em todos os ticks, no máximo uma sessão `review_execute` do ciclo com turno em andamento (status de trabalho ou mensagem/prompt ainda não concluído), contada **entre** as sessões.

### M-1 (Menor) — `openMissing` não registra a sessão reaberta no lote nem no label
- **Onde:** `reviewStepOpen.ts:44-51`: abre com a escolha e o prompt do lote, mas não chama `setLabelSession` nem `replaceRunningBatchSession`.
- **Contra:** REQ-021 (sessão identificada pelo tipo, via `terminalFixLabelQuery.ts`, que lê o `session_id` de lotes e labels); NFR-04 / REQ-011 (uma sessão por tipo).
- **Problema:** a sessão reaberta aparece só como "Correção da revisão", sem o tipo. Num lote posterior do mesmo tipo, depois de outro tipo, o label aponta para a sessão antiga e uma nova é aberta. Não há teste do caminho com lotes em `openMissing`.
- **Correção esperada:** depois de abrir, gravar a sessão no lote `running` e no label dele, como `replaceBatchSession` já faz. Acrescentar um teste com o ciclo em `executing`, um lote `running` e `executeSessionId` nulo.

### M-2 (Menor) — Montagem de `FixChoices` repetida e imports duplicados
- **Onde:** `reviewFixBatchStart.ts:41-43` (`choices`) e `reviewStepOpen.ts:48` repetem a montagem que `fixDefaults` já faz (`reviewFixChoices.ts:16-22`); `reviewStepOpen.ts:7,13` importa de `./reviewPrompts` duas vezes; `reviewFixBatchStart.ts:7-8` importa de `./reviewLog` duas vezes.
- **Contra:** `code-standards.md` (clareza); risco de as três versões divergirem. A cópia de `reviewStepOpen` não filtra os tipos da RN-01.
- **Correção esperada:** um único helper, por exemplo `fixDefaults({ lastCycle: { executor: cycle.executor }, labels })`, usado nos dois lugares; um import por módulo.

### M-3 (Menor) — Mensagem de falha inline
- **Onde:** `reviewStepBatchTurn.ts:20`: `"O relatório da rodada não foi encontrado."`.
- **Contra:** `code-standards.md` ("Magic Numbers and Strings"); as mensagens do ciclo ficam em `reviewCopy.ts`.
- **Correção esperada:** constante em `reviewCopy.ts`. Se houver teste do caminho, ele deve conferir a constante.

### M-4 (Menor) — As correções da review-001 não foram registradas nas tarefas
- **Onde:** nenhum `task_0*.md` mudou desde a review-001. Os "Registro de execução" não citam os lotes de correção, os comandos rodados nem os arquivos novos (`review-fix-batch-open-retry.test.ts`, `review-fix-batches-same-step.test.ts`, `review-fix-batches-read-session.test.ts`, `ReviewConfirm.test.tsx`).
- **Contra:** `_tasks.md`, "Como executar" (o implementador anota comandos e resultado no registro).
- **Correção esperada:** uma entrada por lote corrigido no registro da tarefa dona (task_01/03 para B-1, task_04 para I-1, I-2 e M-2 a M-4, task_05/06 para M-1), com os comandos e as saídas.

## Atualizações de spec a discutir

Continuam abertas as três da review-001:
- **S-1:** label `(padrão)` criada no início do ciclo como marca de ciclo novo.
- **S-2:** "lote K de T" usa a posição de execução.
- **S-3:** motivo nomeando o lote quando a sessão é encerrada no meio do lote.

Mais uma observação de produto, também para a spec:
- **S-4:** `failBatchHandover` (`reviewFixBatches.ts:52-54`) também roda quando `nextBatchSession` devolve `null` por uma revisão desatualizada (por exemplo, um "Parar" no meio da troca), e não só quando a abertura falha. O efeito é o lote anterior `done` e o próximo `running`, e o fim do ciclo depois marca o próximo como `skipped`. O resultado parece correto, mas a §16.3 e a §21 ("corrida entre o fim de um lote e Parar") podem dizer isso explicitamente.

## Divergências entre o relatório do implementador e a evidência

- Os lotes de correção da review-001 não deixaram registro nas tarefas (M-4). As afirmações que pude conferir são as do código e dos testes, listadas acima.
- O pedido do B-1 era "V-04a e V-10e passam com `LANG=pt_BR.UTF-8`". O V-10e passa; o V-04a falha (B-1).

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | test | medium | B-1, I-2 | task_03, task_04 | — |
| 2 | backend | medium | M-1, M-2, M-3 | task_04 | — |
| 3 | docs | low | M-4 | task_01, task_03, task_04, task_05, task_06 | 1, 2 |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos: o 1 só mexe em testes; o 2, em `reviewStepOpen.ts`, `reviewFixBatchStart.ts`, `reviewStepBatchTurn.ts`, `reviewCopy.ts` e num teste novo). O 3 fecha, registrando o que os dois fizeram.

### Lote 1 — Oráculos determinísticos e V-05b que pega a falha · test · medium

> Corrija, nesta ordem, sem alterar código de produção. Leia antes `docs/specs/correcoes-por-tipo-na-revisao/reviews/review-002.md` (achados B-1 e I-2), a spec (NFR-01, NFR-04) e a skill `software-testing`.
> 1. **B-1** (task_03 · 03.2) — `packages/api/test/review-cycle-start-fixes.test.ts`: a consulta das labels deve ter ordem determinística, que não dependa da collation (`collate "C"`, `DrizzleReviewFixBatchDao.listLabels` ou ordenação no teste). Mantenha os mesmos valores esperados. Resultado: V-04a passa com `LANG=pt_BR.UTF-8`.
> 2. **I-2** (task_04 · 04.2) — `packages/api/test/review-fix-batches-same-step.test.ts`: reescreva o V-05b para que ele **falhe** nos dois contraexemplos: (a) um tick em que o ciclo está `executing`, há lote `pending` na rodada e nenhum lote `running`; ou o tick em que o lote 1 vira `done` não tem o lote 2 `running`; (b) mais de uma sessão `review_execute` do ciclo com turno em andamento no mesmo tick, contadas entre as sessões (use o estado de turno das sessões, não só as mensagens pendentes). Confira o contraexemplo (a) localmente, por exemplo adiando o `advance` num tick, e desfaça a mudança antes de terminar.
>
> Restrições: sem `sleep` fixo, arquivos ≤ 100 linhas, sem comentários, sem mexer em código de produção.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-cycle-start-fixes.test.ts test/review-fix-batches-same-step.test.ts` no shell normal (`pt_BR.UTF-8`) e, uma vez no fim, `pnpm --dir packages/api test:integration`. Não marque como concluído sem essa saída.

### Lote 2 — `openMissing` com lotes, helper único e mensagem em constante · backend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `review-002.md` (achados M-1, M-2, M-3) e a skill `layered-backend`.
> 1. **M-1** (task_04) — `packages/api/src/application/services/review/reviewStepOpen.ts` (`openMissing`): depois de abrir a sessão de um lote `running`, grave-a no lote (`replaceRunningBatchSession`) e no label (`setLabelSession`). Ajuste o tipo de `deps.batches` e a composição em `infra/reviewStepComposition.ts`, se preciso. Teste de integração novo: ciclo `executing` com um lote `running` e `executeSessionId` nulo → a sessão aberta tem a escolha do tipo e o prompt do lote, e aparece em `fixLabel` com o tipo.
> 2. **M-2** — `reviewStepOpen.ts` e `reviewFixBatchStart.ts`: monte o `FixChoices` com o mesmo helper (`fixDefaults` de `reviewFixChoices.ts`) e deixe um import por módulo.
> 3. **M-3** — `reviewStepBatchTurn.ts:20`: leve a mensagem para uma constante em `reviewCopy.ts`.
>
> Restrições: arquivos `.ts` ≤ 100 linhas, funções ≤ 30 linhas, ≤ 3 parâmetros, sem comentários, sem mudar oráculos das suítes existentes.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batch-open-retry.test.ts test/review-fix-batches-flow.test.ts test/review-fix-batches-failure.test.ts` mais o arquivo novo, `pnpm --dir packages/api typecheck` e `pnpm --dir packages/api test`. Não marque como concluído sem essa saída.

### Lote 3 — Registrar as correções nas tarefas · docs · low

> Depois dos lotes 1 e 2. Leia antes `review-001.md` e `review-002.md`.
> 1. **M-4** — em `docs/specs/correcoes-por-tipo-na-revisao/task_01.md`, `task_03.md`, `task_04.md`, `task_05.md` e `task_06.md`, acrescente ao "Registro de execução" de cada tarefa dona uma entrada por correção feita nas rodadas da review-001 e da review-002: o achado, os arquivos mudados ou criados, os comandos rodados e o resultado. Não mude `status`, checkboxes nem as seções de requisitos.
>
> Restrições: só os registros de execução; nada de código, spec ou relatórios de revisão.
> Ao terminar, rode e mostre a saída de: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/correcoes-por-tipo-na-revisao`.
