---
title: "Revisão de conformidade 004: Critérios aprovados, revisão e escolha de modelo na execução direta (parcial)"
type: docs
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 0
---

# Revisão de conformidade 004: Critérios aprovados, revisão e escolha de modelo na execução direta (parcial)

> **Data:** 2026-11-28 · **Escopo:** feature inteira depois da correção da review-003, **revisão parcial**: a task_06 continua `in_progress` e a 06.2 (gate V-13 na publicação) segue bloqueada pela Issue #20. · **Intervalo:** mudanças não commitadas sobre `f7aa529` (branch `flow/issue-22`)
> **Spec:** `docs/specs/revisao-na-execucao-direta/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md` · **Regras lidas:** `CLAUDE.md`, `AGENTS.md`, `.agents/rules/code-standards.md`, skills `layered-backend` e `software-testing`

## Veredito: APROVADO COM RESSALVAS

A correção da review-003 está feita e não mudou comportamento, e não sobrou nenhum achado de código. As ressalvas são só as atualizações de spec abaixo, que continuam abertas. REQ-021/V-13 seguem fora do julgamento, bloqueados pela #20. Como a revisão é parcial, a feature só fica pronta quando a 06.2 tiver evidência.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 0 | 5 |

## Verificação executada

Shell sem `TEST_DATABASE_URL`.

| Comando | Saída | Resultado |
|---|---|---|
| `vitest run --config vitest.integration.config.ts test/session-delivery-choice.test.ts test/session-delivery.test.ts test/codex-service-messages.test.ts test/route-switch-choice-resume.test.ts` | exit 0 · 4 arquivos, 8 passaram | ✅ |
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir packages/api test` | exit 0 · 150 arquivos, 978 passaram | ✅ |
| `pnpm --dir packages/api test:integration` | exit 0 · 239 arquivos passaram, 2 pulados · 1038 testes passaram, 5 pulados (os de sempre) | ✅ |
| `tasks_status.py docs/specs/revisao-na-execucao-direta` | Validação: OK · 23/24 (falta só a 06.2) | ✅ |
| web (`test`, `lint`) e e2e `direct-execution-review.spec.ts` | não repetidos: desde a review-002 só mudou `messageDelivery.ts` (API) e documentos de tarefa. Na review-002 passaram 750 testes do web e 1 e2e num shell limpo; o `pnpm lint` do monorepo só cobre o web | — |

## Conferência das correções da review-003

| Achado | Status | Evidência |
|---|---|---|
| M-1: `endAfterChoiceRejection` com 4 parâmetros | ✅ corrigido | `messageDelivery.ts:12` `type ChoiceRejection = { sessionId; handle; queued; error }`; `:48` recebe o objeto; `:43` chama com `{ sessionId, handle, queued, error }`. Ordem preservada: `cancelAll → close → flush → registry.delete → markEnded → nota → markUndelivered` |
| Registro na task_03 | ✅ | entrada "2026-11-28 · review-002/003" no "Registro de execução" |

**O que a correção tocou, rechecado:** só `MessageDeliveryStep`. Os testes de recusa (V-08d e o de `close` falhando), o de aplicação bem-sucedida, a retomada com escolha nova (V-07c) e o construtor usado no teste do Codex estão verdes.

## Conformidade com a spec

Fica como na review-003. Todos os itens em escopo estão ✅:
- REQ-001…REQ-020;
- RN-01…RN-09;
- B-01…B-09;
- NFR-01…04;
- DEC-01…04;
- "Comportamento que não muda";
- V-01…V-12, V-14 e V-15.

REQ-021 / RN-08 / US-03 cen. 3 / V-13 seguem ⏸, porque a task_06.2 está bloqueada pela #20 (D-02 já aplicada na spec #20).

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| No máximo 3 parâmetros (`code-standards.md`, "Parameters") | ✅ | objeto de parâmetro |
| Máx. 100 linhas por `.ts` | ✅ | `messageDelivery.ts` com 62 linhas |
| Funções ≤ 30 linhas, sem comentários, sem linhas em branco internas | ✅ | |

## Achados

Nenhum.

## Atualizações de spec a discutir
A implementação parece certa nestes pontos, e a spec deve registrá-los:
- timeline com o discriminante `type: "acceptance_criteria"` em vez de `kind` (§15);
- `CriteriaView.proposedAt`, o erro `criteria_not_found` ("Estes critérios não existem para esta sessão.") e `switchChoice` no DTO da sessão, que não estão na §15/§7.4;
- CHECK do caminho (RN-01) e FK `artifact_id → task_artifacts` na 0060, além da §14;
- §16 item 1 ("grava sem o bloco"), quando a implementação grava o texto completo e esconde o bloco na leitura, como a troca de rota;
- DEC-04: registrar o desfecho da recusa da troca pelo runtime, que é a sessão encerrada com `route_switch_choice_rejected` e a nota "A troca de modelo foi recusada pelo runtime: {motivo}. A sessão foi encerrada.".

## Divergências entre o relatório do implementador e a evidência
- Nenhuma.

## Prompt de correção

Nada a corrigir no código. As atualizações de spec acima são da operadora: aceite as ressalvas ou atualize a `spec.md`. A feature continua dependendo da task_06.2 (V-13) quando a #20 existir.
