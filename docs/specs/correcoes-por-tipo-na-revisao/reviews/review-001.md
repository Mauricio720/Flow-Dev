---
title: "Revisão de conformidade 001: Modelo por tipo de lote nas correções da revisão"
type: backend
complexity: high
verdict: REPROVADO
lotes: 4
---

# Revisão de conformidade 001: Modelo por tipo de lote nas correções da revisão

> **Data:** 2026-11-29 · **Escopo:** feature inteira (7/7 tarefas `completed`, 22/22 mini-tarefas) · **Intervalo:** mudanças não commitadas sobre `HEAD` (`dfce6d0`), branch `flow/issue-26`
> **Spec:** `docs/specs/correcoes-por-tipo-na-revisao/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

A suíte de integração da API falha em 2 testes da própria feature (V-04a e V-10e) no locale padrão da máquina (`pt_BR.UTF-8`), e a Definição de pronto (§24) exige essa suíte verde. Além disso, uma falha ao abrir a sessão de um lote deixa o ciclo num estado em que "Tentar de novo" refaz um lote concluído ou ignora as escolhas por tipo (REQ-023, REQ-009). O teste V-05b (NFR-01/NFR-04) também não existe, embora o registro da task 04 diga que ele passou.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 1 | 2 | 5 | 3 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`, `LANG=pt_BR.UTF-8`) | exit 1 · 280 arquivos, 1175 passed, 5 skipped, **2 failed**: `review-cycle-start-fixes.test.ts › V-04a`, `review-fix-batch-dao.test.ts › V-10e` | ❌ |
| `pnpm --dir packages/api test` | exit 0 · 1098 passed | ✅ |
| `pnpm --dir apps/web test` (2 execuções completas) | exit 1 nas duas · 800 passed, 2 failed; arquivos diferentes em cada execução, todos fora do diff (`SessionConversationCriteria.test.tsx`, `DraftFooter.test.tsx` por timeout; depois `ProjectCreation.test.tsx`, `DraftFooter.test.tsx`) | ⚠️ |
| `pnpm --dir apps/web exec vitest run SessionConversationCriteria.test.tsx DraftFooter.test.tsx` | exit 0 · 8 passed | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 (a primeira execução saiu com 2 enquanto a suíte web rodava em paralelo; repetida sozinha, exit 0) | ✅ |
| `pnpm --dir apps/web e2e:prepare` + `test:e2e e2e/review-fix-batches.spec.ts e2e/direct-execution-review.spec.ts` | exit 0 · 2 passed, 0 skipped (V-13 em 23,9 s) | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 114 arquivos; 3 arquivos longos (1 anterior), 1 comentário (regex, aceitável), asserções removidas só na troca `executor` → `fixes` | — |

As falhas da suíte web não são atribuídas a esta feature: os arquivos não estão no diff, mudam de uma execução para outra e passam quando rodados sozinhos. Mesmo assim, a suíte não fechou verde nesta sessão. O `publication.spec.ts` não foi rodado nesta revisão.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001, REQ-002, NFR-03 | ✅ | `FixChoicesField.tsx:51-67` (Padrão, botão com `aria-expanded`/`aria-controls`, `legend` com o tipo); `FixChoicesField.test.tsx › V-11b` |
| REQ-003 / RN-03 | ✅ | `reviewDefaults.ts:5-8`, `reviewFixChoices.ts:16-19` (só `chosen = true` e tipos da RN-01); `review-fix-defaults.test.ts › V-04f`, `FixChoicesField.test.tsx › V-11c` |
| REQ-004 | 🟡 | `drizzleReviewCycleDao.ts:36-41` grava o Padrão e as escolhas na mesma transação; o teste V-04a **falha** no locale pt_BR (B-1) |
| REQ-005 | ✅ | `reviewStartChecks.ts:30-48` (`fieldErrors.type` e mensagem com o tipo); `review-cycle-start.test.ts` (Codex para `test`), `ReviewStartForm.test.tsx › V-11e` |
| REQ-006 / DEC-06 | ✅ | `schemas/review.ts:8-21` (`.strict()`, `z.enum`, `superRefine`); `review.test.ts › V-04c/d/e` |
| REQ-007, B-06 | ✅ | `reviewFixBatches.ts:22-32` lê `reportVersionContent` pelo ID capturado; `review-fix-batches-plan.test.ts › V-06c` |
| REQ-008, B-02, B-03, B-04, RN-04 | ✅ | `reviewFixBatchParser.ts`, `reviewFixBatchOrder.ts`; `reviewFixBatchParser.test.ts` com fixtures reais |
| REQ-009 | 🟡 | Caminho feliz certo (`review-fix-batches-flow.test.ts › V-05a`); se a abertura da sessão falhar, o "Tentar de novo" volta ao Padrão com a instrução legada (I-1) |
| REQ-010, REQ-011, B-01 | ✅ | `reviewFixBatchSession.ts:10-17`, `reviewFixBatchStart.ts:10-25`; testes V-05a, V-05c, V-05d |
| REQ-012, DEC-04, B-09 | ✅ | `reviewPrompts.ts:63-90`, `reviewStageReader.ts:83-93`; `reviewPrompts.test.ts › V-03a/b/c`, `reviewStageReader.test.ts › V-03f/g/h`, `review-fix-batches-failure.test.ts › V-07a/b` |
| REQ-013, REQ-014 | ✅ | `reviewStepBatchTurn.ts:14-22`, `drizzleReviewFixBatchAdvance.ts`; V-05a |
| REQ-015, B-08 | ✅ | `reviewFixBatches.ts:25-27,80-82`, `reviewStepHandover.ts:18-20`; V-06a, V-08b |
| REQ-016, B-10 | ✅ | `reviewFixBatchSession.ts:15-16`; `review-fix-batches-round-recovery.ts › V-07f` |
| REQ-017, RN-07 | ✅ | `reviewBatchView.ts`, `ReviewBatchList.tsx`; `review-fix-batches-read.test.ts › V-12a`, `ReviewBatchList.test.tsx › V-12d` |
| REQ-018 | ✅ | `reviewModel.ts:33-38`; `reviewModel.test.ts › V-12f/g`; e2e V-13 (veja S-2 sobre K = posição) |
| REQ-019 | ✅ | `reviewProgressReads.ts:181-199`; `review-fix-batches-read.test.ts › V-12c` |
| REQ-020 | ✅ | `ReviewCycleStatus.tsx:18`, `reviewCopy.ts:59`; `ReviewStageContent.test.tsx › V-12e`, e2e V-13 (ordem dos tipos: M-5) |
| REQ-021 | ✅ | `sessionDialogCopy.ts:18-26`, `terminalFixLabelQuery.ts`; `ReviewStage.test.tsx › V-12h`, `review-fix-batches-read.test.ts › V-12h`, e2e V-13 |
| REQ-022 | ✅ | `reviewStepBatchTurn.ts:17`, `reviewCopy.ts:91-97`; V-07a/b |
| REQ-023 | 🟡 | Retry com sessão viva e encerrada cobertos (V-07c, V-07d); falha de abertura no limite entre lotes refaz o lote anterior (I-1) |
| REQ-024 | ✅ | `reviewStepActions.ts:47-60`; V-08a |
| REQ-025 | ✅ | `reviewCycleFinisher.ts:15-19` (`skipPending` + `activeSessionIds`); V-08c |
| REQ-026, §16.4 | ✅ | `reviewFixBatches.ts:23` (sem labels → legado); `review-fix-batches-legacy.test.ts › V-09a` (veja S-1) |
| RN-01, RN-02 | ✅ | `reviewFixChoices.ts:3,11-14`; `reviewFixChoices.test.ts › V-02*`, V-06b |
| RN-05, RN-06 | ✅ | Sem edição após o início; autorização inalterada (`start` usa `claim` no serviço) |
| NFR-01, NFR-04 | 🟡 | `reviewStepBatchTurn.ts:20` avança no mesmo passo e o índice parcial existe (V-05f); o V-05b, que provaria o mesmo passo e nunca duas sessões de correção com turno ativo, não existe (I-2) |
| NFR-02 | ✅ | O prompt só leva número e caminho (`reviewPrompts.ts:69-75`); `ReviewBatchList.test.tsx › V-12d` (texto literal) |
| B-05, B-07 | ✅ | V-09b, V-07e |
| §9 Não muda (revisão, transições, conta, requestKey) | ✅ | Suítes `review-cycle-*` e `review-direct-*` verdes (V-09c); e2e `direct-execution-review` verde |
| §9 Não muda (exclusão) / V-10a | ✅ | `review-cycle-deletion.test.ts › V-06l` confere labels e lotes apagados |
| §14 Modelo de dados / V-10b | ✅ | `0063_review_fix_batches.sql` + rollback + journal; `review-fix-batches-migration.test.ts › V-10b` (veja S-1 sobre `(padrão)` no início) |
| §19 Observabilidade | 🔀 | `batch_started`/`batch_finished` sem `durationMs` (`reviewFixBatches.ts:76-78`, `reviewFixBatchStart.ts:23`) (M-2) |
| §16.5 Retry com sessão encerrada | 🔀 | Spec: "usa a instrução inicial do lote"; código: `batchRetryPrompt` (`reviewStepBatchRetry.ts:11,18`) (M-3) |
| V-13 | ✅ | `review-fix-batches.spec.ts` passou nesta sessão, sem `fixme` |
| Fora de escopo | ✅ | Nada de paralelo, edição de escolhas, escolha por complexidade ou conta por tipo; o `fixLabel` na leitura de sessões serve à REQ-021 |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`code-standards.md`, "File Size") | ❌ | `packages/api/test/review-fix-batches-read.test.ts` 108 linhas (novo); `ReviewStartForm.test.tsx` 120 (era 85). `schema.ts` 132 já tinha 131 antes |
| Funções ≤ 30 linhas, ≤ 3 parâmetros | ✅ | Arquivos novos usam objetos de parâmetro; nenhuma função acima de 30 linhas nos arquivos lidos |
| Sem comentários (`code-standards.md`, "Comments") | ✅ | Único comentário explica a regex (`reviewFixBatchParser.ts:9`), caso permitido |
| Constantes no lugar de strings mágicas (`code-standards.md`) | 🟡 | `reviewStepBatchTurn.ts:20` `"reviews/review.md"`; `reviewFixBatchParser.ts:45` lista de complexidades inline (M-4) |
| Sem dados sensíveis | ✅ | |
| Camadas (`layered-backend`) | ✅ | Contrato `application/database/dao/reviewFixBatchDao.ts`, implementação em `infra/database/dao/review/` |
| Migration com rollback e journal (`_tasks.md`, §24) | ✅ | `0063` (pula 0061/0062 reservadas) |
| E2E com locators acessíveis, sem `fixme`/produção (`e2e-testing.md`) | ✅ | `review-fix-batches.spec.ts` usa `getByRole`/`getByLabel`/`getByText` |
| Suítes verdes antes de entregar (`AGENTS.md`, "Verificação"; spec §24) | ❌ | `test:integration` com 2 falhas (B-1) |
| Sem novas dependências | ✅ | Nenhum arquivo de dependência mudou |

## Achados

### B-1 (Bloqueante) — A suíte de integração falha em V-04a e V-10e no locale padrão (task_01 · 01.2, task_03 · 03.2)
- **Onde:** `packages/api/src/infra/database/dao/review/drizzleReviewFixBatchDao.ts:66` — `.orderBy(asc(taskReviewFixLabels.label))`; `packages/api/test/review-cycle-start-fixes.test.ts:16-18` e `review-fix-batch-dao.test.ts:55` ordenam por `label` e esperam `(padrão)` antes de `backend`.
- **Contra:** spec §24 ("`test:integration` verde"); `AGENTS.md` (Verificação). Os "Pronto quando" de 01.2 e 03.2, marcados `[x]`, não passam hoje.
- **Problema:** o Postgres descartável herda `pt_BR.UTF-8`, cuja collation ignora o parêntese, e a ordem muda. A suíte só fica verde com `LANG=C`, o que a operadora não usa. Os registros das tasks 05 e 06 anotaram a falha como "fora da tarefa", mas ela vem das tasks 01 e 03 desta mesma feature.
- **Correção esperada:** ordem determinística, que não dependa do locale, em `listLabels` (por exemplo `COLLATE "C"` ou ordenação no código) e nos dois testes. A suíte deve passar com `LANG=pt_BR.UTF-8`.

### I-1 (Importante) — Uma falha ao abrir a sessão de um lote não é tratada como falha do lote (task_04 · 04.2/04.3)
- **Onde:**
  - `reviewFixBatchSession.ts:32-36`: `openSession` limpa `executeSessionId` e chama `open.open`. Se o lançamento falhar, `ReviewStepOpen.launch` chama `failOpen` (o ciclo fica `failed`) e `advance` devolve `"stale"` (`reviewFixBatches.ts:51-52`) **antes** de `advanceBatch`. O lote anterior fica `running` e o próximo, `pending`.
  - `reviewFixBatchStart.ts:16-19`: no primeiro lote, a mesma falha deixa o lote `pending`, sem nenhum `running`.
  - `reviewStepActions.ts:81-84`: o retry usa `runningBatch`.
- **Contra:** REQ-023 ("refazer só aquele lote … sem refazer os lotes Concluídos"), REQ-009, RN-07 (estado Falhou).
- **Problema** (inferido da leitura, não reproduzido):
  - **Entre lotes:** um lançamento que falha, por exemplo com o Codex indisponível, conta sem login ou CLI ausente, deixa o lote 1 já concluído marcado como "Falhou". O "Tentar de novo" reabre a sessão backend e **refaz o lote 1**, e só depois segue para o lote 2.
  - **No primeiro lote:** o retry não acha lote `running` e cai no caminho legado: Padrão + `executeInitialPrompt` (relatório inteiro). As escolhas por tipo são ignoradas e os lotes da rodada ficam "Na fila" para sempre.
  - **Na recuperação:** `ReviewStepOpen.openMissing` (`reviewStepOpen.ts:35-43`), que reabre a sessão ausente após uma queda nessa janela, também não conhece lotes.
- **Correção esperada:** a troca de lote precisa ser consistente quando a abertura falha. Duas saídas possíveis: marcar o lote anterior `done` e o próximo `running` antes de abrir, ou registrar a falha no lote que ia começar. Assim, o retry e o `openMissing` refazem **o lote que não abriu**, com a escolha do label dele e `batchStartPrompt`. Faltam testes de integração com o lançamento falhando no primeiro lote e na troca entre tipos, seguidos de "Tentar de novo".

### I-2 (Importante) — O V-05b (NFR-01 e NFR-04 em execução) não existe (task_04 · 04.2)
- **Onde:** `packages/api/test/review-fix-batches-flow.test.ts` tem V-05a, V-05c, V-05d e V-06b. Nenhum teste confere o "mesmo passo" nem "nunca duas sessões de correção com turno ativo".
- **Contra:** `task_04.md:78` (V-05b), spec §10 NFR-01/NFR-04, matriz V-05. O registro de 04.2 afirma "passou (4 testes V-05a/b/c/d e V-06b)".
- **Problema:** se o avanço passasse a exigir um tick extra, ou se o lote seguinte abrisse antes do turno anterior terminar, nenhum teste falharia. O V-05a só confere a ordem dos logs, e o V-05f só confere o índice no banco.
- **Correção esperada:** um teste que, no tick em que a etapa do lote N é lida, já encontre o lote N+1 `running` com a mensagem ou o prompt dele, e que nunca encontre duas sessões `review_execute` com turno pendente ao mesmo tempo.

### M-1 (Menor) — Arquivos de teste acima de 100 linhas
- **Onde:** `packages/api/test/review-fix-batches-read.test.ts` (108, novo); `apps/web/src/features/issues/assigned-work/components/ReviewStartForm.test.tsx` (120; era 85).
- **Contra:** `code-standards.md` ("Never create classes or `.ts` files with more than 100 lines").
- **Correção esperada:** dividir sem mudar os oráculos (por exemplo, separar V-12c/V-12h num arquivo próprio e os casos de Correções do formulário em outro).

### M-2 (Menor) — `batch_started` e `batch_finished` não trazem `durationMs`
- **Onde:** `reviewFixBatches.ts:76-78` (`logBatch`), `reviewFixBatchStart.ts:23`.
- **Contra:** spec §19.
- **Correção esperada:** `durationMs` no `batch_finished` (de `startedAt` do lote até `at`) e no `batch_started` (tempo até abrir ou enviar).

### M-3 (Menor) — O retry com sessão encerrada usa a instrução de nova tentativa, não a inicial
- **Onde:** `reviewStepBatchRetry.ts:11,18`: a sessão nova recebe `batchRetryPrompt` ("Tente de novo corrigindo…").
- **Contra:** spec §16.5 ("se foi encerrada, abre outra … e usa a instrução inicial do lote").
- **Correção esperada:** a sessão nova recebe `batchStartPrompt` (ou `batchCaveatsPrompt` nas ressalvas). A sessão viva continua com `batchRetryPrompt`.

### M-4 (Menor) — Strings mágicas e fallback silencioso de caminho
- **Onde:** `reviewStepBatchTurn.ts:20`: `reportPath ?? "reviews/review.md"`, um caminho que não existe e iria para a instrução do próximo lote; `reviewFixBatchParser.ts:45`: `["low", "medium", "high", "critical"]` inline.
- **Contra:** `code-standards.md` ("Magic Numbers and Strings").
- **Correção esperada:** constantes nomeadas. Sem relatório da rodada, não avançar (tratar como falha) em vez de inventar um caminho.

### M-5 (Menor) — `byType` sai em ordem alfabética, não na ordem da RN-01
- **Onde:** `reviewFixChoices.ts:17` filtra as labels na ordem de `listLabels` (por `label`). O resumo ("Correções: Padrão …; backend …; frontend …") e o preenchimento seguem essa ordem, e ela depende da collation (B-1).
- **Contra:** RN-01 ("nessa ordem"); REQ-020.
- **Correção esperada:** ordenar `byType` pela posição em `FIX_TYPES`.

## Atualizações de spec a discutir

- **S-1 — Label `(padrão)` criada no início do ciclo:** `drizzleReviewCycleDao.ts:39` grava `(padrão)` com `chosen = false` já no `create`, para distinguir ciclos novos dos anteriores à migration (`reviewFixBatches.ts:23`). A §14 diz que as linhas `chosen = false` "nascem quando … recebe a primeira sessão". O comportamento é razoável e simples. Sugestão: registrar na §14 e na REQ-026 que "ciclo sem nenhuma label = ciclo legado", e que ciclos legados nunca ganham lotes, nem nas rodadas seguintes.
- **S-2 — "lote K de T" usa a posição:** `reviewModel.ts:37` usa `position` (ordem de execução). Com dependência para frente (B-03), o título pode dizer "lote 2 de 3" enquanto a lista mostra "Lote 3 · backend". Defina na REQ-018 se K é a posição ou o número do relatório.
- **S-3 — Sessão encerrada no meio do lote:** `reviewStepFailure.ts:23,43` passa a usar o motivo "A sessão de correção do lote N (tipo) terminou sem atualizar…" quando a sessão é encerrada, no lugar de `SESSION_STEP_INTERRUPTED`. Nomear o lote ajuda, mas a §9 diz "falhar como hoje". Confirme qual texto vale.

## Divergências entre o relatório do implementador e a evidência

- `task_04` · 04.2: "passou (4 testes V-05a/b/c/d e V-06b)" → os 4 testes são V-05a, V-05c, V-05d e V-06b. O V-05b não existe (I-2).
- `task_04` · 04.5: "`test:integration` — passou (1171 testes)" → hoje falha em 2 testes no locale padrão (B-1). As tasks 05 e 06 registram as mesmas falhas, mas como "fora da tarefa".
- `task_01` · 01.2 e `task_03` · 03.2 marcados `[x]` → os "Pronto quando" (V-10e e V-04a) falham com `pt_BR.UTF-8`.
- `task_06` · "`pnpm --dir apps/web test` → 802 passed" → nesta sessão, 800 passed e 2 failed em arquivos fora do diff, com falhas diferentes a cada execução (instabilidade sob carga, não atribuída à feature).

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | medium | B-1, M-5 | task_01, task_02, task_03 | — |
| 2 | backend | high | I-1, M-3, M-4, M-2 | task_04 | — |
| 3 | test | medium | I-2 | task_04 | 2 |
| 4 | refactor | low | M-1 | task_05, task_06 | 1 |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos). O 3 vem depois do 2, que muda o fluxo testado. O 4 vem depois do 1, porque o 1 pode tocar `review-fix-batches-read.test.ts` ao ajustar a ordem das labels.

### Lote 1 — Ordem das labels independente do locale · backend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/correcoes-por-tipo-na-revisao/reviews/review-001.md` (achados B-1 e M-5) e `.claude/rules/code-standards.md`.
> 1. **B-1** (task_01 · 01.2, task_03 · 03.2) — `packages/api/src/infra/database/dao/review/drizzleReviewFixBatchDao.ts` (`listLabels`), `packages/api/test/review-fix-batch-dao.test.ts` (V-10e), `packages/api/test/review-cycle-start-fixes.test.ts` (V-04a): a ordem das labels não pode depender da collation do servidor. Use `COLLATE "C"` na ordenação ou ordene no código, e faça os dois testes compararem uma ordem determinística. Resultado: V-04a e V-10e passam com `LANG=pt_BR.UTF-8` (o padrão da máquina) e com `LANG=C`.
> 2. **M-5** (task_02 · 02.2) — `packages/api/src/application/services/review/reviewFixChoices.ts` (`fixDefaults`): `byType` sai na ordem de `FIX_TYPES` (RN-01). Acrescente o caso a `reviewFixChoices.test.ts`, com labels gravadas fora de ordem, por exemplo `refactor` antes de `frontend`.
>
> Restrições: arquivos `.ts` ≤ 100 linhas, funções ≤ 30 linhas, sem comentários, sem mudar oráculos de outras suítes, sem novas dependências. Não defina `TEST_DATABASE_URL`.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/review/reviewFixChoices.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batch-dao.test.ts test/review-cycle-start-fixes.test.ts test/review-fix-defaults.test.ts test/review-fix-batches-read.test.ts` (no shell normal, com `pt_BR.UTF-8`), `pnpm --dir packages/api typecheck`. Não marque como concluído sem essa saída.

### Lote 2 — Falha de abertura no limite entre lotes e ajustes do motor · backend · high

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/correcoes-por-tipo-na-revisao/reviews/review-001.md` (achados I-1, M-3, M-4, M-2), a spec (§14, §16.2–16.5, REQ-009, REQ-022, REQ-023, RN-07, DEC-03) e as skills `layered-backend` e `software-testing`.
> 1. **I-1** (task_04 · 04.2/04.3) — `packages/api/src/application/services/review/reviewFixBatchSession.ts`, `reviewFixBatchStart.ts`, `reviewFixBatches.ts`, `reviewStepActions.ts`, `reviewStepBatchRetry.ts`, `reviewStepOpen.ts` (`openMissing`) e, se preciso, `drizzleReviewFixBatchDao.ts`/`drizzleReviewFixBatchAdvance.ts`. Quando o lançamento da sessão de um lote falhar (`failOpen`), no primeiro lote ou na troca para outro tipo, os lotes precisam ficar assim: o anterior `done`, se a etapa dele já foi lida, e o que ia começar como o lote da vez (`running`, que aparece como "Falhou" com o ciclo `failed`). "Tentar de novo" e `openMissing` devem abrir a sessão **desse** lote com a escolha do label dele (RN-02) e `batchStartPrompt` (ou `batchCaveatsPrompt` nas ressalvas), sem refazer lotes concluídos e sem cair no caminho legado. A trava de `revision` e o índice parcial continuam valendo (NFR-04). Testes de integração novos, com Postgres e o runtime roteirizado: (a) o lançamento falha na troca backend → refactor, e o retry abre refactor para o lote 2, com o lote 1 `done`; (b) o lançamento falha no lote 1, e o retry abre a sessão do tipo do lote 1 com a escolha própria.
> 2. **M-3** (task_04 · 04.3) — `reviewStepBatchRetry.ts`: a sessão que substitui uma encerrada recebe a instrução inicial do lote, não `batchRetryPrompt` (spec §16.5). Ajuste o V-07d para conferir o prompt.
> 3. **M-4** — `reviewStepBatchTurn.ts:20`: troque o fallback `"reviews/review.md"` por uma regra explícita (sem relatório da rodada, não avançar). `reviewFixBatchParser.ts:45`: extraia as complexidades para uma constante.
> 4. **M-2** — `reviewFixBatches.ts` e `reviewFixBatchStart.ts`: `batch_started` e `batch_finished` trazem `durationMs` (spec §19). Confira no V-05a.
>
> Restrições: arquivos `.ts` ≤ 100 linhas (divida se passar), funções ≤ 30 linhas, ≤ 3 parâmetros (use objeto), sem comentários, sem mudar oráculos das suítes `review-cycle-*` e `review-direct-*`, sem novas dependências.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-flow.test.ts test/review-fix-batches-failure.test.ts test/review-fix-batches-finish.test.ts test/review-fix-batches-legacy.test.ts test/review-fix-batches-plan.test.ts` e os arquivos novos, `pnpm --dir packages/api typecheck` e, uma vez no fim, `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration`. Não marque como concluído sem essa saída.

### Lote 3 — Teste do mesmo passo e de uma sessão por vez · test · medium

> Depois do lote 2. Leia antes `review-001.md` (achado I-2), `task_04.md:78` e a skill `software-testing`.
> 1. **I-2** (task_04 · 04.2) — `packages/api/test/review-fix-batches-flow.test.ts`, ou um arquivo novo se passar de 100 linhas: crie o V-05b. Com 3 lotes e 2 tipos, avance o worker tick a tick e confira: (a) no tick em que a etapa do lote N é lida, o lote N+1 já está `running` e a mensagem ou o prompt dele já foi gravado (NFR-01); (b) em nenhum tick há duas sessões `review_execute` com turno pendente ao mesmo tempo (NFR-04). O teste deve falhar se o avanço passar a exigir um tick extra.
>
> Restrições: sem `sleep` fixo, relógio pelo `now` injetado, arquivos ≤ 100 linhas, sem comentários.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-flow.test.ts`, mais o arquivo novo, se houver. Não marque como concluído sem essa saída.

### Lote 4 — Dividir testes acima do limite · refactor · low

> Depois do lote 1. Leia antes `review-001.md` (achado M-1) e `.claude/rules/code-standards.md`.
> 1. **M-1** (task_05 · 05.2, task_06 · 06.1) — divida `packages/api/test/review-fix-batches-read.test.ts` (108 linhas) e `apps/web/src/features/issues/assigned-work/components/ReviewStartForm.test.tsx` (120 linhas) em arquivos de até 100 linhas, sem mudar nenhum oráculo nem nome de teste.
>
> Restrições: só mover testes e suportes; nada de código de produção.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-fix-batches-read*.test.ts`, `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ReviewStartForm*.test.tsx`, `pnpm --dir apps/web typecheck`, `pnpm lint`. Não marque como concluído sem essa saída.
