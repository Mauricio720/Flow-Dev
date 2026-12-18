# BUG-20261217-review-status-change-not-announced: O leitor de tela não anuncia quando a revisão da execução muda de rodada, aprova ou bloqueia

- **Status:** verified <!-- open | fixed | verified | wont-fix | invalid -->
- **Impact (user-side):** Friction
- **Severity:** Medium · **Priority:** P2
- **Persona Affected:** Lia
- **Journey Step:** J-direct-execution-self-review, passos 3–4; J-execution-review-blocked-decision, passo 1
- **Scenarios:** EXEC-review-card-keyboard-reader
- **Found:** 2026-12-17 · **Report:** ../reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md
- **Origin:** —

## Summary

Lia acompanha a revisão pelo leitor de tela. O título do cartão muda sozinho de "Implementando" para "rodada 1 · Revisando" e depois para "rodada 1 · Bloqueada", quando ela precisa decidir. O cartão é uma região com um título simples, sem anúncio de mudança: só a nota da decisão tem `role="status"`. Lia só descobre que a revisão bloqueou e espera por ela se voltar ao cartão e ler o título de novo. O teclado funciona: as setas alternam "Mesmo modelo da execução" e "Outro modelo", e Tab percorre "Ver relatório", "Aceitar pendências" e "Orientar correção" até o campo de orientação.

## Reproduction

- **Charter:** CH-execution-review-keyboard-reader · **Tour:** Feature Tour
- **Environment:** laptop 1280 px, Chromium, pt-BR, só teclado; árvore de acessibilidade lida pelo Playwright (sem um leitor de tela real)

1. Iniciar a sessão direta pelo teclado: Tab até "Revisão da execução", ArrowDown para "Outro modelo", foco em "Iniciar sessão" e Enter.
2. Aprovar os critérios e deixar o foco na conversa.
3. Esperar a rodada 1 terminar bloqueada.

**Expected:** a mudança de estado da revisão, sobretudo para "Bloqueada" e "Aprovada", é anunciada sem que Lia precise mover o foco. Por exemplo, o título ou um resumo do estado fica numa região `status`/`aria-live="polite"`.
**Actual:** a árvore de acessibilidade do cartão é `region "Revisão da execução"` › `heading "Revisão da execução · rodada 1 · Bloqueada"` › `list "Motivos do bloqueio"` › botões, sem região viva. A troca do título não gera anúncio.

## Evidence

![Cartão bloqueado alcançado pelo teclado](../evidence/2026-12-17-revisao-simples-rodada-1/CH-execution-review-keyboard-reader-02-cartao-teclado.png)

- Árvore de acessibilidade e ordem de foco: `r2.kb.card.aria`, `r2.kb.card.tabTrail` e `r2.kb.dialog.focusTrail` em `../evidence/2026-12-17-revisao-simples-rodada-1/observacoes.jsonl`.
- Uma pessoa precisa confirmar com um leitor de tela real (NVDA ou Orca). Ver "O que depende de você" no relatório.

## Fix

<!-- filled when status moves to fixed -->
- **Root cause:** não registrado pela sessão de correção
- **Fix commit:** sem commit (árvore de trabalho da branch `flow/issue-50`)
- **Regression test:** `apps/web/src/features/issues/assigned-work/components/ExecutionReviewCard.test.tsx` (alterado na correção)

## Verification

<!-- filled when status moves to verified -->
- **Retested:** 2026-12-17, mesma persona e jornada · **Report:** ../reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-2.md
- **Result:** O título do cartão agora é uma região viva: `H3` com `aria-live="polite"` e o texto "Revisão da execução · rodada 1 · Bloqueada". A confirmação com um leitor de tela real fica com uma pessoa (ver o relatório).

![CH-execution-review-keyboard-reader-02-cartao-teclado](../evidence/2026-12-17-revisao-simples-rodada-2/CH-execution-review-keyboard-reader-02-cartao-teclado.png)
