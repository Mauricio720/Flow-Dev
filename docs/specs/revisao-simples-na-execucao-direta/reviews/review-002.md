---
title: "Revisão de conformidade 002: Revisão simples na execução direta e QA opcional"
type: test
complexity: medium
verdict: REPROVADO
lotes: 2
---

# Revisão de conformidade 002: Revisão simples na execução direta e QA opcional

> **Data:** 2026-12-17 · **Escopo:** feature inteira, depois da rodada de correções da review-001 (`reviews/correcoes-001.md`) · **Intervalo:** mudanças não commitadas sobre `HEAD` (`496a617`, branch `flow/issue-50`)
> **Spec:** `docs/specs/revisao-simples-na-execucao-direta/spec.md` (com B-09, B-10 e §7.2/§13 atualizados), `_tasks.md`, `task_01.md` a `task_08.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

As quatro correções e as duas decisões da operadora estão no código, com testes que falhariam sem elas. Todas as suítes da §24 passam, inclusive a integração completa. A jornada e2e V-12, porém, falhou nas três execuções desta sessão, sempre no mesmo passo. O laço funciona: o log mostra rodada 1 pendente, correção e rodada 2 aprovada. O problema é que o teste espera ver o estado intermediário "Pendente · Corrigindo", que dura menos que o intervalo de leitura da tela. Além disso, dois arquivos de teste que receberam casos novos passaram de 100 linhas.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 1 | 1 | 1 |

## Conferência dos achados da review-001

| Achado | Alegação em `correcoes-001.md` | Conferência nesta sessão | Situação |
|---|---|---|---|
| I-1 — QA sem catálogo de agentes | `useAgentCatalog` alimenta a QA no fluxo novo | `useAgentCatalog.ts` (extraído do `useAgents` de `usePublicationStage.ts`, mesmo `fetchPublicationAgents`); `OperatorStages.tsx` usa `newFlowAgents` quando `flow.newFlow`; teste "I-1 lists the agent catalog in Iniciar QA without showing the Revisão tab" abre o formulário e acha "Claude Code" e "Codex". `pnpm --dir apps/web test` → 1294 passaram | ✅ corrigido |
| I-2 — revisor travado após falha ao abrir | `reviewerSessionEnded` + chave com a sessão anterior | `executionReviewReports.ts:27` reabre quando o revisor é nulo ou `ended`; `reviewerRequestKey` (`executionReviewerSession.ts:19-23`) inclui a sessão anterior, e retentativas reaproveitam a mesma chave; `interrupted` continua esperando. Teste V-07e (launch falha uma vez, o tick seguinte abre); V-07d segue passando | ✅ corrigido |
| Decisão 1 (B-09) | `endedTurnWithoutReport` + `refuseMissingBlock` | `infra/.../executionReviewReports.ts:25-31` exige fim de turno depois do último pedido, sem pedido pendente, sem fila e sem bloco; a recusa é uma mensagem `user`, então não se repete no mesmo turno. Testes "B-09 refuses … once per turn" e "B-09 does not refuse … pending question" | ✅ implementado |
| Decisão 2 (B-10) | reabre com a mesma escolha | Mesmo caminho do I-2; teste V-07f confere a escolha `codex/gpt-5/high` e o prompt da rodada 2 | ✅ implementado |
| M-1 — `.ts` > 100 linhas | dividido | `sessionScript.ts` 67, `directExecutionReviewScripts.ts` 46, `terminal-tracking-migration.test.ts` 64, `terminal-tracking-migration-constraints.test.ts` 54; 6 `it` e 18 `expect` antes e depois | ✅ corrigido (veja o M-1 novo abaixo) |
| M-2 — spec desatualizada | §7.2, §13 e Histórico | `spec.md:192` (formato), `spec.md:301` (`useExecutionFlow`, `executionReviewModel`), `spec.md:226-227` (B-09, B-10), `spec.md:463-464` (Histórico) | ✅ corrigido |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `scan_diff.py --repo . --worktree --max-lines 100` | sem dependência nova; asserções "removidas" de `terminal-tracking-migration.test.ts` foram movidas (18 `expect` antes e depois); 2 arquivos novos acima de 100 (M-1); `not.toBeNull()` em `execution-review-step-other.test.ts:95` vem depois de `not.toBe(reviewerId)` e não é oco | — |
| `pnpm --dir packages/api test` | exit 0 · 218 arquivos, 1349 testes | ✅ |
| `pnpm --dir packages/api test:integration` | exit 0 · 399 arquivos passaram, 2 pulados; 1631 testes | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 233 arquivos, 1294 testes | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm build` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| `pnpm --dir apps/web exec playwright test e2e/direct-execution-review.spec.ts` (3 execuções) | exit 1 nas 3 · sempre em `direct-execution-review.spec.ts:43`, "rodada 1 · Pendente · Corrigindo" não encontrado | ❌ (I-1) |

## Conformidade com a spec

Fora o que está listado aqui, os itens da review-001 continuam ✅. As correções tocaram REQ-007, REQ-009, REQ-020, B-04, B-09, B-10 e V-12, e foram conferidas de novo.

| Item | Status | Evidência |
|---|---|---|
| REQ-007 / B-04 / B-10 | ✅ | `executionReviewReports.ts:27`, `executionReviewerSession.ts:19-28` · V-07c, V-07e, V-07f |
| REQ-009 / B-05 / B-09 | ✅ | `executionReviewReports.ts:30,39-42`; `infra/.../executionReviewReports.ts:25-31` · B-09 (2 testes), V-06e |
| B-01 | ✅ | V-07d (interrompida continua esperando) |
| REQ-020 / US-05 cen. 1 | ✅ | `OperatorStages.tsx` (`newFlowAgents`) · teste I-1 |
| §7.2 / §13 / §24 "spec atualizada" | ✅ | `spec.md:192`, `spec.md:301`, Histórico |
| V-12 | 🟡 | Spec existe e o laço roda (log `round_recorded` pending → approved), mas o teste falha 3/3 num passo de tempo (I-1) |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`code-standards.md`, "File Size") | ❌ | `packages/api/test/execution-review-step-other.test.ts` 115 (83 na review-001); `packages/api/test/execution-review-step-report.test.ts` 113 (86 na review-001) (M-1) |
| Sem comentários, funções ≤ 30 linhas, ≤ 3 parâmetros | ✅ | `useAgentCatalog.ts`, `executionReviewReports.ts`, `executionReviewerSession.ts`, `infra/.../executionReviewReports.ts` |
| Camadas (`layered-backend`) | ✅ | `endedTurnWithoutReport` no contrato `executionReviewDao.ts` e implementado em `infra/` |
| E2E sem esperas frágeis (`software-testing`, flakiness) | ❌ | I-1 |

## Achados

### I-1 (Importante) — V-12 falha por esperar um estado que dura menos que o intervalo de leitura da tela
- **Onde:**
  - `apps/web/e2e/direct-execution-review.spec.ts:43` — `await expect(card.getByRole("heading", { name: "Revisão da execução · rodada 1 · Pendente · Corrigindo" })).toBeVisible(WITHIN_TEN_SECONDS);`
- **Contra:** V-12 (§23), §24 ("`pnpm --dir apps/web e2e:prepare` seguido do spec da V-12"), task_08 · 08.1; `software-testing` (flakiness por tempo)
- **Problema:** com o runtime roteirizado, a sessão corrige e encerra o turno na hora. O estado "corrigindo" dura só até o próximo ciclo do worker (≈ 1–2 s), e o cartão relê a revisão a cada 3 s (`REVIEW_POLL_MS`). Nas três execuções desta sessão, o log do worker mostra o laço completo (`execution_review.round_recorded … round=1 verdict=pending`, `round=2 verdict=approved`, `execution_review.approved`). O snapshot da falha mostra a conversa com "Corrigi a pendência da revisão." e o cartão já em "rodada 2 · Aprovada · 4 de 4 critérios cumpridos". O teste falha por tempo, não por defeito da feature. Ele só passa quando uma leitura cai dentro dessa janela (passou 1 vez na review-001 e na rodada de correções). Isso deixa o gate da §24 instável.
- **Correção esperada:** V-12 prova a rodada 1 pendente e a correção com evidência que permanece na tela. Por exemplo, a mensagem de correção que o Flow Dev envia, que fica na conversa ("A revisão da rodada 1 marcou pendências em `docs/specs/revisao-na-execucao-direta/revisao.md`"), seguida de "Corrigi a pendência da revisão." e do cartão "rodada 2 · Aprovada · 4 de 4 critérios cumpridos". Não aumente timeouts nem reduza workers (`AGENTS.md`). Não deixe o runtime artificialmente lento só para o teste.
- **Teste de regressão:** o próprio V-12 corrigido, rodado várias vezes seguidas sem falhar.
- **Conferência:** `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web exec playwright test e2e/direct-execution-review.spec.ts --repeat-each=3` → 3 passed.

### M-1 (Menor) — Dois arquivos de teste passaram de 100 linhas com os casos novos
- **Onde:**
  - `packages/api/test/execution-review-step-other.test.ts:1` — 115 linhas (V-07e e V-07f acrescentados)
  - `packages/api/test/execution-review-step-report.test.ts:1` — 113 linhas (os dois casos B-09 acrescentados)
- **Contra:** `.agents/rules/code-standards.md`, "File Size"
- **Problema:** os casos novos das correções levaram os dois arquivos acima do limite.
- **Correção esperada:** mover V-07e e V-07f para, por exemplo, `execution-review-step-reopen.test.ts`, e os casos B-09 para `execution-review-step-missing-block.test.ts`, sem mudar asserções. Se precisar, reaproveite `roundOneFixed` e `reviewingWorld` a partir do arquivo de suporte.
- **Teste de regressão:** não se aplica (refatoração).
- **Conferência:** `wc -l packages/api/test/execution-review-step*.ts` → nenhum acima de 100; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-step*.test.ts` → passa com o mesmo número de testes de antes (23 nos 4 arquivos originais).

## O que depende de você
- **Verificação manual (já prevista na §22):** com agentes reais, conferir que o revisor segue a tabela do relatório, marca "bloqueado" com motivo e não altera código, nos modos "Mesmo modelo" e "Outro modelo" (Codex). Inclua os dois casos novos: um revisor que esquece o bloco recebe a recusa uma vez (B-09), e encerrar a sessão de revisão no meio da rodada abre outra (B-10).

As duas decisões da review-001 já estão aplicadas e na spec (B-09, B-10).

## Falhas preexistentes
Nenhuma nesta rodada. `session-latency.test.ts` passou na suíte completa.

## Divergências entre o relatório do implementador e a evidência
- `correcoes-001.md` (M-1) registra "`playwright test e2e/direct-execution-review.spec.ts` → 1 passou (V-12)". Nesta sessão o mesmo comando falhou 3 de 3 vezes, sempre na linha 43, por tempo (I-1). A alegação é plausível como execução isolada, mas não prova estabilidade.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | test | medium | I-1 | task_08 | — |
| 2 | refactor | low | M-1 | task_04 | — |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos).

### Lote 1 — V-12 sem depender de um estado transitório · test · medium

> Corrija sem alterar código de produção. Leia antes `docs/specs/revisao-simples-na-execucao-direta/reviews/review-002.md` (achado I-1), a skill `e2e-environment` e `.agents/rules/e2e-testing.md`.
> 1. **I-1** (task_08 · 08.1) — `apps/web/e2e/direct-execution-review.spec.ts:43`. Troque a espera pelo cabeçalho transitório "rodada 1 · Pendente · Corrigindo" por evidência que permanece na tela de que houve uma rodada 1 pendente e uma correção. Use a mensagem de correção enviada à sessão ("A revisão da rodada 1 marcou pendências em `docs/specs/revisao-na-execucao-direta/revisao.md`"), a resposta "Corrigi a pendência da revisão." e o cartão "Revisão da execução · rodada 2 · Aprovada · 4 de 4 critérios cumpridos". Mantenha o resto da jornada (sem aba Revisão, Publicação com "Publicar", sem "Aceitar"). Não aumente timeouts, não reduza workers e não deixe o runtime lento de propósito. Conferência: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web exec playwright test e2e/direct-execution-review.spec.ts --repeat-each=3` → 3 passed.
>
> Restrições: locators acessíveis (`getByRole`, `getByText`), arquivos `.ts` ≤ 100 linhas, sem comentários.
> Ao terminar, mostre a saída do comando de conferência e registre em `docs/specs/revisao-simples-na-execucao-direta/reviews/correcoes-002.md`.

### Lote 2 — Dividir os testes do passo da revisão · refactor · low

> Corrija sem mudar asserções. Leia antes `reviews/review-002.md` (achado M-1).
> 1. **M-1** (task_04 · 04.5/04.3) — `packages/api/test/execution-review-step-other.test.ts` (115 linhas) e `packages/api/test/execution-review-step-report.test.ts` (113 linhas). Mova V-07e e V-07f para um arquivo novo e os dois casos B-09 para outro. Se dois arquivos precisarem de um helper, leve-o para `execution-review-step-support.ts` sem passar de 100 linhas lá. Conferência: `wc -l packages/api/test/execution-review-step*.ts` → nenhum acima de 100; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-step*.test.ts` → passa com 23 testes no total.
>
> Restrições: `.agents/rules/code-standards.md`.
> Ao terminar, mostre a saída dos dois comandos e registre em `reviews/correcoes-002.md`.
