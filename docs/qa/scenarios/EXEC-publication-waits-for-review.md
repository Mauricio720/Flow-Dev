---
id: EXEC-publication-waits-for-review
area: EXEC
title: Publicar só depois da revisão da execução aprovada, sem aba Revisão
persona: Marina
journey: J-direct-execution-self-review
expected: Durante a revisão a Publicação mostra Publique depois da revisão da execução aprovada ou das pendências aceitas.; depois da aprovação, recarregando, não há aba Revisão e Publicar aparece sem Aceitar.
entry_points: /projects/<projectId>/work/<taskId> → Publicação
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-interruptions-02-publicacao-bloqueada.png;evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-06-publicacao.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md
overlaps: EXEC-other-reviewer-fixes-then-approves
---

Fim real da jornada. Tentar iniciar revisão completa não deve ser possível pela tela.
