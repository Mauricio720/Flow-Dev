---
title: "Revisão de conformidade 003: Critérios aprovados, revisão e escolha de modelo na execução direta (parcial)"
type: refactor
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 1
---

# Revisão de conformidade 003: Critérios aprovados, revisão e escolha de modelo na execução direta (parcial)

> **Data:** 2026-11-28 · **Escopo:** feature inteira depois das correções da review-002, **revisão parcial**: a task_06 continua `in_progress` e a 06.2 (gate V-13 na publicação) segue bloqueada pela Issue #20. · **Intervalo:** mudanças não commitadas sobre `f7aa529` (branch `flow/issue-22`)
> **Spec:** `docs/specs/revisao-na-execucao-direta/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md` · **Regras lidas:** `CLAUDE.md`, `AGENTS.md`, `.agents/rules/code-standards.md`, skills `layered-backend` e `software-testing`

## Veredito: APROVADO COM RESSALVAS

As duas correções pedidas na review-002 estão no código e têm testes que falham pelo motivo certo. Quando o runtime recusa a troca de modelo, a sessão segue o mesmo encerramento do `SessionControls.end`. Os testes de escolha saíram para um arquivo próprio. Resta um achado menor de convenção (método com 4 parâmetros), além das atualizações de spec que continuam abertas. REQ-021/V-13 seguem fora do julgamento, bloqueados pela #20. Como a revisão é parcial, a feature não fica pronta até a 06.2 ter evidência.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 1 | 5 |

## Verificação executada

Shell sem `TEST_DATABASE_URL` e sem `GITHUB_REPOSITORY_CLIENT_ID/SECRET`; um comando de cada vez.

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 150 arquivos, 978 passaram | ✅ |
| `pnpm --dir packages/api test:integration` | exit 0 · 239 arquivos passaram, 2 pulados · 1038 testes passaram, 5 pulados (os de sempre) | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `tasks_status.py docs/specs/revisao-na-execucao-direta` | Validação: OK · 23/24 (falta só a 06.2) | ✅ |
| `scan_diff.py --worktree --max-lines 100` | nenhum arquivo longo novo (`session-delivery.test.ts` 59, `session-delivery-choice.test.ts` 81, `messageDelivery.ts` 63); `schema.ts` (130) já passava do limite antes | ✅ |
| `pnpm --dir apps/web test` e e2e `direct-execution-review.spec.ts` | não repetidos: nenhum arquivo do web nem do e2e mudou desde a review-002, que os rodou verdes (750 testes; e2e 1 passou num shell limpo) | — |

## Conferência das correções da review-002

| Achado | Status | Evidência |
|---|---|---|
| I-1: runtime vivo e pedidos abertos após a recusa | ✅ corrigido | `messageDelivery.ts:47-60`: `cancellation.cancelAll` → `handle.close()` (falha só registrada em `delivery_close_failed`) → `flush` → `registry.delete` → `markEnded(route_switch_choice_rejected)` → nota de sistema → `markUndelivered`. Mesma ordem de `sessionControls.ts:51-58`. Ligado no worker real em `sessionWorkerComposition.ts:31` (`status`, `cancellation`, `flush: () => handlers.flush()`) |
| I-1: teste | ✅ | `session-delivery-choice.test.ts` V-08d confere `close` chamado uma vez, a permissão pendente semeada como `cancelled`, a sessão `ended` com o motivo, a nota exata, nenhum `push`, a mensagem não entregue e o registro vazio. Contraexemplo: tirar o `close()` ou o `cancelAll` derruba o teste. Um segundo caso prova que o encerramento termina mesmo se `close` lançar |
| M-1: arquivo de teste acima de 100 linhas | ✅ corrigido | casos de escolha movidos para `session-delivery-choice.test.ts` (81 linhas); `session-delivery.test.ts` com 59 linhas; oráculos de V-08 mantidos |

**O que as correções tocaram, rechecado:**
- `MessageDeliveryStep` passou a exigir `status`, `cancellation` e `flush`. O único outro construtor fora do worker, `codex-service-messages.test.ts:51`, foi ajustado com dublês e continua verde.
- A entrega normal, sem escolha ou com escolha aceita, não mudou: o teste "applies the choice before pushing" está verde, e V-07c/`route-switch-choice-resume` passam na integração.
- `DEC-04` agora cumpre "segue o caminho de falha de entrega que já existe".

## Conformidade com a spec

Fica como na review-002, com estas mudanças:

| Item | Status | Evidência |
|---|---|---|
| DEC-04 | ✅ | ver a conferência acima |
| REQ-013 / V-07c / V-08a–d | ✅ | integração verde; V-08d ampliada |
| REQ-021 / RN-08 / US-03 cen. 3 / V-13 | ⏸ fora do escopo | task_06.2 bloqueada pela #20 (`publicationRules.ts` ainda não existe); D-02 já aplicada na spec #20 |
| Demais itens (REQ-001…REQ-020, RN-01…RN-09, B-01…B-09, NFR-01…04, DEC-01…03, "não muda", V-01…V-12, V-14, V-15) | ✅ | inalterados desde a review-002 e verdes nesta sessão (API) ou na review-002 (web/e2e, sem mudanças desde então) |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` | ✅ | ver o scanner acima |
| No máximo 3 parâmetros (`code-standards.md`, "Parameters") | ❌ menor | `messageDelivery.ts:47`: `endAfterChoiceRejection(sessionId, handle, queued, error)` tem 4 parâmetros (M-1) |
| Funções ≤ 30 linhas, sem linhas em branco internas, sem comentários | ✅ | `endAfterChoiceRejection` tem 13 linhas; `rejectChoice` no teste, 20 |
| Strings mágicas | ✅ | `CHOICE_REJECTED_REASON`; o texto da nota é uma frase única, no mesmo padrão das notas de `sessionResume` |
| Camadas | ✅ | portas (`SessionStatusDao`, `RequestCancellation`) injetadas pela composição de infra |

## Achados

### M-1 (Menor) — `endAfterChoiceRejection` com 4 parâmetros · task_03 · 03.4
- **Onde:** `packages/api/src/application/services/terminal/messageDelivery.ts:47`: `private async endAfterChoiceRejection(sessionId: string, handle: RuntimeHandle, queued: SessionMessageRecord[], error: unknown)`
- **Contra:** `.agents/rules/code-standards.md`, "Parameters" ("Avoid using more than 3 parameters… create a parameter object").
- **Problema:** convenção do projeto; não muda comportamento.
- **Correção esperada:** um objeto de parâmetro (por exemplo `{ sessionId, handle, queued, error }`) em `applyChoice` e `endAfterChoiceRejection`, sem mudar a ordem das etapas.

## Atualizações de spec a discutir
Ainda abertas (a implementação parece certa, e a spec deve registrar):
- timeline com o discriminante `type: "acceptance_criteria"` em vez de `kind` (§15);
- `CriteriaView.proposedAt`, o erro `criteria_not_found` e `switchChoice` no DTO da sessão, que não estão na §15/§7.4;
- CHECK do caminho (RN-01) e FK `artifact_id → task_artifacts` na 0060, além da §14;
- §16 item 1 ("grava sem o bloco"), quando a implementação grava o texto completo e esconde o bloco na leitura;
- DEC-04: registrar o desfecho escolhido, a sessão encerrada com `route_switch_choice_rejected` e a nota "A troca de modelo foi recusada pelo runtime: {motivo}. A sessão foi encerrada.".

## Divergências entre o relatório do implementador e a evidência
- Nenhuma. As contagens e o comportamento batem com as execuções desta sessão. A correção da review-002 não ganhou entrada no "Registro de execução" da task_03; vale anotar ali, junto com o lote abaixo.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | refactor | low | M-1 | task_03 | — |

### Lote 1 — Objeto de parâmetro na recusa da troca · refactor · low

> Leia `docs/specs/revisao-na-execucao-direta/reviews/review-003.md` (M-1) e `.agents/rules/code-standards.md`.
>
> 1. **M-1:** em `packages/api/src/application/services/terminal/messageDelivery.ts`, troque os 4 parâmetros de `endAfterChoiceRejection` por um objeto (ex.: `type ChoiceRejection = { sessionId; handle; queued; error }`), mantendo exatamente a ordem `cancelAll → close → flush → registry.delete → markEnded → nota → markUndelivered`.
> 2. Registre esta correção e a da review-002 no "Registro de execução" de `task_03.md`.
>
> Verificação: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-delivery-choice.test.ts test/session-delivery.test.ts test/codex-service-messages.test.ts` e `pnpm --dir packages/api typecheck`.
