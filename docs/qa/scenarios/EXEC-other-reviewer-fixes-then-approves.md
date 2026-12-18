---
id: EXEC-other-reviewer-fixes-then-approves
area: EXEC
title: Ter a pendência corrigida sozinha e a revisão aprovada por outro modelo
persona: Marina
journey: J-direct-execution-self-review
expected: Com Outro modelo, uma sessão Revisão da execução aparece no histórico, a rodada 1 pendente vira pedido de correção na conversa e o cartão termina Revisão da execução · rodada 2 · Aprovada · 4 de 4 critérios cumpridos.
entry_points: /projects/<projectId>/work/<taskId> → Iniciar sessão
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-3/CH-direct-review-money-path-12-sessao-do-revisor.png;evidence/2026-12-17-revisao-simples-rodada-3/CH-direct-review-money-path-13-sino-aprovada.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-3.md
overlaps:
---

Roteiros `DIRECT_REVIEW_ROUTE_SCRIPT` + `EXECUTION_REVIEW_SCRIPT`. Ver relatório mostra o revisao.md. A operadora não clica nada entre aprovar critérios e o cartão Aprovada.
