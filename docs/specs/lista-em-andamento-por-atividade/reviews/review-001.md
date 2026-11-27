# Revisão de conformidade 001: Lista "Em andamento" por atividade (Issue #19)

> **Data:** 2026-11-27 · **Escopo:** feature inteira (task_01 a task_05, todas `completed`, 14/14 mini-tarefas) · **Intervalo:** mudanças não commitadas sobre `HEAD` (`e1c4b9c`), só os arquivos desta feature (os de plano de sessões, `ExecutionPlanEditor`, `PlanShortcuts`, `useTerminalLaunch`, `launchPurposeModel` e `planSelectionModel`/`planEditorModel` são de outra atividade e ficaram fora)
> **Spec:** `docs/specs/lista-em-andamento-por-atividade/spec.md`, `_tasks.md`, `task_01.md`…`task_05.md`
> **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, as skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment` e `software-testing` (como régua dos testes)

## Veredito: REPROVADO

A feature está funcionalmente completa: os 13 REQ, RN-01 a RN-04, os casos de borda, o e2e V-10a e o desempenho (NFR-01) estão provados com testes que rodei nesta sessão. O que falta é um ponto do contrato de §15: um cursor com `activityAt` que o `Date.parse` aceita e o Postgres recusa (ex.: `"2026"`) vira erro 500, e não `invalid_cursor`. Antes da mudança esse caso funcionava. É um único achado importante, de correção pequena. Os demais achados são menores.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 1 | 5 | 2 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `scan_diff.py --repo . --worktree --max-lines 100` | 1 arquivo longo (`AssignedWork.test.tsx`, 116), asserções removidas só onde os oráculos ganharam campos novos, nenhum skip/only/timeout/comentário nos arquivos da feature | — |
| `pnpm --dir packages/api test` | exit 0 · 147 arquivos, 934 testes | ✅ |
| `pnpm --dir packages/api test:integration` (1ª) | exit 1 · 1 falha: `session-account-limit.test.ts` V-07c (`opening` ≠ `interrupted`, após `setTimeout(10)` fixo) | ❌ fora da feature |
| `pnpm --dir packages/api test:integration` (2ª, junto do e2e) | exit 1 · 2 falhas: `codex-runtime-requests.test.ts` e `session-account-codex-limit.test.ts` V-07d | ❌ fora da feature |
| os três arquivos acima isolados (3× o primeiro) | todos passam | ✅ |
| `pnpm --dir packages/api test:integration` (3ª, sozinha) | exit 0 · 223 arquivos (2 pulados), 967 testes (5 pulados) | ✅ |
| `vitest run --config vitest.integration.config.ts test/assigned-work-performance.test.ts test/assigned-work-queries.test.ts` | exit 0 · 2 passed (p95 ≤ 500 ms; 8 consultas para 1 e para 20 itens) | ✅ |
| `pnpm --dir apps/web test` | exit 0 | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` | exit 0 · 81 arquivos, 465 testes | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` + `pnpm --dir apps/web test:e2e e2e/active-work.spec.ts` | exit 0 · 1 passed, 0 skipped, sem `fixme` | ✅ |
| `pnpm build` | não rodado: a tarefa 05 já o executou e nenhuma rota mudou depois dela | — |

As falhas da integração foram intermitentes, em arquivos que esta feature não toca nem importa, e cada rodada falhou num teste diferente. A rodada sem carga paralela passou inteira. Não as conto contra a feature, mas o projeto tem testes de sessão sensíveis a carga (ver "Divergências").

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 | ✅ | `activeReads.ts:13-14` ordena por `activity_at desc, claim_id desc` · `assigned-work-order.test.ts` "puts the most recently active claim first" e "keeps project and mine filters…" (V-01f, V-01i) |
| REQ-002 / RN-01 | ✅ | `workActivityReads.ts:4-17`, uma subconsulta por fonte · `assigned-work-activity.test.ts` `proveActivitySources`: 17 fontes, cada uma com horário maior que o anterior (V-01b–d) |
| RN-01 (pulso e captura não contam) | ✅ | sem `last_signal_at`/`last_capture_at`/`heartbeat_at`; `updated_at` só de `plan` encerrada (`workActivityReads.ts:7`) · V-01e (dois testes) |
| REQ-003 | ✅ | desempate por `claim_id desc` · "breaks ties by claim id", em duas chamadas seguidas |
| REQ-004 | ✅ | keyset com `::timestamptz` e o texto com microssegundos no cursor · V-02a (20 + 5) e V-02c (microssegundos, páginas de 1) |
| REQ-005 / B-02 | ✅ | `activeState.ts:12-15,24` `uniqueByTask` · `activeState.test.ts` V-09a/V-09b |
| REQ-006 / RN-02 | ✅ | `workStageRule.ts:26-33` · `workStageRule.test.ts` (as 6 linhas) e `assigned-work-progress.test.ts`/`assigned-work-task-progress.test.ts` no Postgres real |
| REQ-007 | ✅ | mapas de estado iguais a `reviewModel.ts:9`, `executionModel.ts:11` e `stageTabs.ts:23` · V-03b/c/g; rótulos em `workProgress.ts:21` |
| REQ-008 / RN-03 | ✅ | `workProgress.ts:11-24`, `progressHeadlines.ts` · `ActiveRowStages.test.tsx` V-05a–g |
| REQ-009 | ✅ | `ActiveCounts.tsx` conta `item.progress.stageState` · `ActiveCounts.test.tsx` V-06a/V-06b |
| REQ-010 / US-03 | ✅ | `ActiveRow.tsx` RowMeta com o segundo `<time dateTime>` · V-07a/V-07b comparam o atributo |
| REQ-011 / RN-04 | ✅ | `useActiveWork.ts:24-35` + `usePolling` (visibilidade e foco) · V-08a/b/c com `usePolling` real e relógio falso |
| REQ-012 | ✅ | `useActiveWork.ts:31-33` não despacha `failed` · V-08e, V-12c; erro explícito em V-08g |
| REQ-013 | ✅ | `taskSetProgressReads.ts:48-50` · V-04d (página mista, a chamada não falha) e V-05b |
| US-01 cen. 1–3 | ✅ | V-01f, V-01g, V-02a; ponta a ponta em V-10a |
| US-02 cen. 1–4 | ✅ | V-04b/V-05a, V-04c/V-05b, V-05c, V-05f; ponta a ponta em V-10a |
| US-04 cen. 1–3 | ✅ | V-08a, V-08b, V-08e |
| B-01 | ✅ | V-04g (`progress` completo) e V-05f |
| B-03 | ✅ | V-03f e V-05a (`launch_failed`) |
| B-04 | ✅ | V-03h e V-04i |
| B-05 | ✅ | V-12c |
| B-06 | ✅ | `activeRefresh.ts` · V-08d (60 itens → `limit: 50`, novo cursor, "Carregar mais") |
| B-07 | ✅ | contador `latest` + filtro no reducer · V-08f, V-09b |
| NFR-01 | ✅ | `assigned-work-performance.test.ts` mede a chamada completa ao caller, com 100.000 eventos; passou nesta sessão (o registro da task 05 dá p95 = 23,4 ms) |
| NFR-02 | ✅ | V-04f: 8 consultas para 1 item e 8 para 20 |
| NFR-03 | ✅ | etapa e estado no texto do selo; `<time dateTime>` ISO |
| NFR-04 | ✅ | V-04h (`JSON.stringify` sem os três segredos); frases só com rótulos, agente e contagens |
| DEC-01 | ✅ (ver S-1) | prioridade idêntica a `initialTabId` (`OperatorStages.tsx:19-25`) |
| DEC-02 | ✅ | sem migration nem coluna; `GREATEST`/`COALESCE` na consulta |
| DEC-03 | ✅ | keyset `(activity_at, claim_id)`; deduplicação e polling compensam |
| §15 contrato (saída) | ✅ | `assignedIssueContracts.ts`, `workProgressContracts.ts`; entrada inalterada |
| §15 "cursor que não decodifica → `invalid_cursor`" | 🟡 | `assignedWorkReader.ts:56` aceita qualquer texto que `Date.parse` entenda; `activeReads.ts:13` faz `::timestamptz` no Postgres → 500 (I-1) |
| §9 lista só claims `claimed` do projeto/pessoa | ✅ | `activeReads.ts:12` · V-01i, IT-090/091 |
| §9 título, link, número, rota, operador, "reivindicada em" | ✅ | `ActiveRow.tsx` inalterado nesses campos · `ActiveRow.test.tsx`, UT-078 |
| §9 planejamento com selo e frase de hoje | ✅ | `workProgress.test.ts` com os mesmos oráculos (só a entrada ganhou `stageState`) |
| §9 mensagens de vazio e falha | ✅ | UT-028, V-12c, V-08g |
| §9 fila e página do trabalho sem mudança | ✅ | `reviewModel.ts` refatorado com textos idênticos; `reviewModel.test.ts` sem alteração e passando |
| §9 cursor antigo recusado | ✅ | V-02b (`{ claimedAt, id }` → `invalid_cursor`) |
| Fora de escopo (rascunhos, fila, publicação, filtros novos, push) | ✅ | nada disso no diff |
| §24 Definição de pronto | 🟡 | gates passam (com a ressalva da integração intermitente); a spec não foi atualizada com o que mudou na implementação (S-2) |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Sem comentários (`code-standards.md:5`) | ✅ | nenhum comentário novo nos arquivos da feature |
| Máx. 100 linhas por `.ts` (`code-standards.md:39`; `_tasks.md` "Divida testes/fixtures grandes") | 🟡 | todos os `.ts` ≤ 100; `AssignedWork.test.tsx` passou de 98 para 116 linhas (M-1) |
| Funções ≤ 30 linhas, ≤ 3 `if` encadeados | ✅ | |
| Até 3 parâmetros (`code-standards.md:154`) | ❌ | `assigned-activity-support.ts:20` (6 parâmetros), `:51` (4) (M-2) |
| Sem linhas vazias dentro de funções | ✅ | |
| Camadas (`layered-backend`) | ✅ | DAOs só leem fatos; regra pura em `application/services/assigned-issues/workStageRule.ts`; o serviço monta o `progress` |
| tRPC: entrada e erros preservados (`trpc-nextjs`) | 🟡 | entrada igual; um erro novo (500) escapa no cursor malformado (I-1) |
| Placement (`nextjs-folder-structure`) | ✅ | tudo em `features/issues/assigned-work`; nenhuma fronteira `"use client"` nova |
| E2E: localizadores acessíveis, sem produção, independente (`e2e-testing.md`) | ✅ | `getByRole("list", …)`, seed próprio, porta 3100 com GitHub falso |
| Não aumentar timeouts nem reduzir workers (`AGENTS.md`) | 🟡 | nenhum timeout novo; `review-cycle-shell-writes.test.ts` ganhou até 4 tentativas (M-5) |
| Sem dependências novas | ✅ | nenhum arquivo de dependência mudou |

## Achados

### task_01 · 01.2

#### I-1 (Importante) — Cursor com data que o Postgres recusa vira erro 500
- **Onde:** `packages/api/src/application/services/assigned-issues/assignedWorkReader.ts:56`: "`Number.isNaN(Date.parse(key.activityAt))`", e `packages/api/src/infra/database/dao/assigned-issues/activeReads.ts:13`: "`(${query.after.activityAt}::timestamptz, ${query.after.id}::uuid)`".
- **Contra:** spec §15 ("Um cursor que não decodifica para `{ activityAt, id }` gera `invalid_cursor`") e §9 ("recusado como cursor inválido, sem quebrar a página").
- **Problema:** o cursor não é assinado (`assignedIssueCursor.ts:7-9`), então o cliente controla a posição. `Date.parse` aceita `"1"`, `"2026"` e `"nov 2026"`, mas o Postgres recusa esses textos como `timestamptz`. Conferi nesta sessão: `Date.parse("2026")` dá 1767225600000 e `select '2026'::timestamptz` dá "sintaxe de entrada é inválida". A chamada cai como `INTERNAL_SERVER_ERROR`. Antes da mudança o valor passava por `new Date(...)` e a consulta funcionava. O `id` também não é validado como UUID e quebra no `::uuid` do mesmo jeito; isso já acontecia antes, mas a validação mora na mesma função. V-02b só cobre `"nope"`, que o `Date.parse` já recusa.
- **Correção esperada:** `activeKey` só aceita `activityAt` no formato que o próprio servidor emite (o texto de `timestamptz` do Postgres, com até 6 casas decimais e fuso) e `id` em formato UUID. Qualquer outra coisa gera `invalid_cursor`. Não normalize com `new Date(...).toISOString()`, porque isso trunca os microssegundos que V-02c protege. Acrescente a V-02b posições `{ activityAt: "2026", id }` e `{ activityAt: <válido>, id: "x" }`, ambas esperando `BAD_REQUEST`/`invalid_cursor`.

### task_03 · 03.3

#### M-1 (Menor) — `AssignedWork.test.tsx` passou do limite de 100 linhas
- **Onde:** `apps/web/src/features/issues/assigned-work/components/AssignedWork.test.tsx` (116 linhas; 98 em `HEAD`).
- **Contra:** `code-standards.md:39` e a restrição global do `_tasks.md` ("Divida testes/fixtures grandes por comportamento").
- **Problema:** foi o V-05h que levou o arquivo acima do limite. A regra fala de `.ts`, mas o `_tasks.md` estende a divisão aos testes.
- **Correção esperada:** mover o bloco "AssignedWork active list" (ou só o V-05h) para um arquivo próprio, por exemplo `AssignedWorkActive.test.tsx`, sem mudar os oráculos.

### task_01 · 01.1 (suporte de teste)

#### M-2 (Menor) — Auxiliares de seed com mais de 3 parâmetros
- **Onde:** `packages/api/test/assigned-activity-support.ts:20`: "`seedActivityEvent(f, taskId, occurredAt, signalsAt?, decisionAt?, runningPlan = false)`"; `:51` `seedProgressSpec(f, taskId, path, skill)`.
- **Contra:** `code-standards.md:154`.
- **Problema:** as chamadas posicionais com `undefined` no meio (`assigned-work-activity.test.ts:73`) dificultam a leitura.
- **Correção esperada:** `seedActivityEvent(f, taskId, { occurredAt, signalsAt?, decisionAt?, runningPlan? })` e `seedProgressSpec(f, { taskId, path, skill })`, com os chamadores ajustados.

### task_02 · 02.3

#### M-3 (Menor) — `manifestInvalid` é registrado a cada leitura da lista
- **Onde:** `packages/api/src/infra/database/dao/assigned-issues/taskSetProgressReads.ts:49`: "`log.manifestInvalid({ folder, reason: set.problem });`".
- **Contra:** spec §19 ("O `manifestInvalid` do `TaskSetLoader` continua registrando conjuntos ilegíveis"). O `TaskSetLoader` só registra uma vez por versão do manifesto (`taskSetLoader.ts:33-37`).
- **Problema:** com o polling de 15 s, cada aba aberta grava uma linha por conjunto ilegível a cada 15 s: são 240 linhas por hora por pessoa para o mesmo problema.
- **Correção esperada:** deduplicar como o loader faz (chave `taskId:artifactId:version` num `Set` do módulo), mantendo o registro da primeira ocorrência.

### task_04 · 04.3

#### M-4 (Menor) — Alerta de falha antigo continua na tela depois que o polling recupera a lista
- **Onde:** `apps/web/src/features/issues/assigned-work/activeState.ts:28-31` (`applyRefreshed` preserva `failure`) com `components/ActiveWork.tsx:26,28`.
- **Contra:** REQ-012 ("o erro só aparece quando a pessoa troca o filtro ou carrega mais"); não é violação direta, mas o resultado confunde.
- **Problema:** se a carga inicial no servidor falhar (`initialActiveState` com `failure`), a próxima recarga periódica bem-sucedida preenche a lista e o alerta de falha continua visível em cima dela. O mesmo acontece depois de um "Carregar mais" que falhou. V-09b fixa que `refreshed` não mexe em `failure`, o que é o certo enquanto há uma busca explícita em voo.
- **Correção esperada:** quando uma recarga periódica bem-sucedida chega sem busca explícita em voo (`busy: false`), limpar `failure`. Teste: carga inicial `failed` → recarga com itens → sem `role="alert"` e com os itens.

### Fora das tarefas (registrado na task_01/02)

#### M-5 (Menor) — Teste intermitente de outra feature "corrigido" com novas tentativas
- **Onde:** `packages/api/test/review-cycle-shell-writes.test.ts:42-49`: o laço `for (let attempt = 0; attempt < 4; …)` substitui os dois ciclos fixos.
- **Contra:** `AGENTS.md` ("Não aumente `testTimeout` … investigue a causa") e a regra das tarefas de não sair dos arquivos listados.
- **Problema:** o oráculo continua igual, mas tolerar até 4 ciclos é o mesmo tipo de folga que um timeout maior. A causa de a rodada 2 não chegar em dois ciclos não foi investigada. O desvio está registrado, mas o arquivo é da Issue #9.
- **Correção esperada:** reverter para os ciclos determinísticos e investigar por que a transição precisa de um ciclo a mais sob carga, ou registrar a causa encontrada. Se não couber nesta feature, abrir como pendência da Issue #9.

## Atualizações de spec a discutir

- **S-1 — RN-02 não traz as condições de existência das abas da página.** Na página, a aba Revisão só existe com o conjunto de tarefas legível (`OperatorStages.tsx:42`, `enabled: tasks.readable`), e as abas Tarefas e Spec só existem com o planejamento aprovado (`useTasksTab`, `enabled: approved`). `workStageRule` segue a tabela RN-02 ao pé da letra e não aplica esses filtros. Por isso a lista pode divergir da página em dois casos. (a) Depois de um replanejamento, com spec ou tarefas já capturadas: a página mostra Planejamento "Aguardando você" e a lista mostra "Tarefas · Em andamento". (b) Com um ciclo de revisão aberto e o `_tasks.md` ilegível: a página abre em Execução ou Tarefas e a lista mostra Revisão. O código atende a RN-02 como escrita. A decisão é escolher entre acrescentar esses filtros à RN-02 (e ao `workStageRule`, passando `planningStatus === "approved"` e `taskSet.readable` como condições) ou aceitar a diferença. A Sugestão da spec de unificar a regra resolveria as duas coisas.
- **S-2 — A spec não absorveu as premissas da execução.** §24 pede que a spec seja atualizada com o que mudou. Ela continua "Em revisão", com uma única entrada no Histórico, e não registra: o vocabulário por identidade em "Do projeto" (P-03, com `viewerId` vindo de `getAuthSession` na entrada da rota); a frase "Parada por falha na rodada N" sem o motivo (P-04); o polling que substitui a lista pelos primeiros `min(n, 50)` itens e usa 20 com a lista vazia (P-01/P-02); e `ActiveCounts`, que deixou de depender do filtro.

## Divergências entre o relatório do implementador e a evidência

- task_05 "Fechamento": `test:integration` com 223 arquivos aprovados. Nas minhas três rodadas, as duas primeiras falharam em testes de sessão de outras features (um diferente por rodada, todos passando isolados) e só a terceira passou inteira. O resultado registrado é reproduzível, mas a suíte é instável sob carga. Isso vale ser registrado fora desta feature.
- task_01 V-01c pede "três trabalhos, cada um com uma fonte". O teste prova as fontes num único trabalho, em sequência e com horários crescentes. A prova é equivalente (cada fonte precisa ser o novo máximo), então não conta como achado.
- Nenhuma outra: as mini-tarefas marcadas `[x]` têm os "Pronto quando" passando agora, e os desvios (`reviewCopy.ts`, `ActiveCounts.tsx`, `QueueBoardMissing.test.tsx`, `workSeed.ts`, `review-cycle-shell-writes.test.ts`) estão registrados nos logs das tarefas.

## Prompt de correção

> Corrija, nesta ordem, sem alterar nada fora do listado:
> 1. **I-1** — `packages/api/src/application/services/assigned-issues/assignedWorkReader.ts` (`activeKey`): aceite só `activityAt` no formato de texto `timestamptz` que o servidor emite (data, hora, até 6 casas decimais e fuso) e `id` em formato UUID; qualquer outra forma lança `AssignedIssueError("invalid_cursor")`. Não normalize com `toISOString()` (trunca microssegundos; V-02c tem de continuar passando). Em `packages/api/test/assigned-work-paging.test.ts` (V-02b), acrescente as posições `{ activityAt: "2026", id: <uuid> }` e `{ activityAt: "2026-11-27 17:10:00.123456+00", id: "x" }`, esperando `{ code: "BAD_REQUEST", reason: "invalid_cursor" }` (spec §15 e §9).
> 2. **M-4** — `apps/web/src/features/issues/assigned-work/activeState.ts`: uma recarga `refreshed` do filtro atual, com `busy: false`, limpa `failure`; com `busy: true` continua preservando. Atualize V-09b para os dois casos e acrescente a `components/ActiveWorkPolling.test.tsx` o caso "carga inicial `failed` → recarga com item → sem alerta e com o item".
> 3. **M-3** — `packages/api/src/infra/database/dao/assigned-issues/taskSetProgressReads.ts`: registre `manifestInvalid` uma vez por `taskId:artifactId:version`, como em `TaskSetLoader.reportInvalid`.
> 4. **M-1** — mova o bloco "AssignedWork active list" de `apps/web/src/features/issues/assigned-work/components/AssignedWork.test.tsx` para `AssignedWorkActive.test.tsx`; os dois arquivos ficam com ≤ 100 linhas e os oráculos não mudam.
> 5. **M-2** — `packages/api/test/assigned-activity-support.ts`: `seedActivityEvent(f, taskId, { occurredAt, signalsAt?, decisionAt?, runningPlan? })` e `seedProgressSpec(f, { taskId, path, skill })`; ajuste os chamadores.
> 6. **M-5** — `packages/api/test/review-cycle-shell-writes.test.ts`: volte aos ciclos determinísticos e investigue a causa, ou registre a causa encontrada no log da task_01. Se a investigação sair do escopo, deixe o arquivo como em `HEAD` e anote a pendência para a Issue #9.
>
> Restrições: `.agents/rules/code-standards.md` (arquivos ≤ 100 linhas, funções ≤ 30, até 3 parâmetros, sem comentários, sem linhas vazias dentro de funções); nenhuma migration, coluna ou dependência nova; não altere oráculos existentes além dos citados; não aumente timeouts nem reduza workers.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-paging.test.ts test/assigned-work-task-progress.test.ts test/review-cycle-shell-writes.test.ts`, `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work`, `pnpm typecheck`, `pnpm lint` e, uma vez no fim, `pnpm --dir packages/api test:integration`. Não marque como concluído sem essa saída.
