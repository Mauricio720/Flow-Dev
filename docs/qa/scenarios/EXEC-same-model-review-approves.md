---
id: EXEC-same-model-review-approves
area: EXEC
title: Ter a execução revisada pela própria sessão, sem sessão nova
persona: Marina
journey: J-direct-execution-self-review
expected: Com Mesmo modelo da execução, o pedido de revisão chega à própria conversa, o cartão fica Aprovada, a sessão é encerrada e o histórico não ganha sessão de revisão.
entry_points: /projects/<projectId>/work/<taskId> → Iniciar sessão
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-3/CH-direct-review-money-path-10-mesmo-modelo-aprovada.png;evidence/2026-12-17-revisao-simples-rodada-3/CH-direct-review-money-path-11-mesmo-modelo-recarregada.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-3.md
overlaps: EXEC-other-reviewer-fixes-then-approves
---

O roteiro `route` precisa gravar o revisao.md com tudo cumprido depois do turno de implementação. Critérios ainda pendentes: nenhuma revisão é pedida (US-01 cen. 3).
