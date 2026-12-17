---
id: EXEC-route-switch-keeps-reviewer
area: EXEC
title: Escolher o revisor no cartão de troca para Execução direta
persona: Marina
journey: J-direct-execution-self-review
expected: O cartão de troca PRD → Execução direta pendente mostra Revisão da execução com Mesmo modelo marcado; com Outro modelo confirmado, a sessão trocada usa esse revisor no fim da implementação.
entry_points: /projects/<projectId>/work/<taskId> → conversa → cartão de troca de rota
qa_status: pass
bug_ids: BUG-20261217-switched-session-hides-review-card;BUG-20261217-no-test-guide-after-switched-review
fix_status: fixed
retest_status: pass
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-3/CH-route-switch-reviewer-choice-r2-03-aprovada.png;evidence/2026-12-17-revisao-simples-rodada-3/CH-route-switch-reviewer-choice-06-teste-manual.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-3.md
overlaps:
---

Molde em `apps/web/e2e/route-switch.spec.ts` + roteiro execution_review.
