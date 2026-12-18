---
id: EXEC-bell-notices-review-outcome
area: EXEC
title: Receber no sino o aviso de aprovação ou bloqueio da revisão
persona: Bruno
journey: J-direct-execution-self-review
expected: Aprovada gera no sino a revisão da execução aprovou, você pode publicar (sem o aviso a execução direta terminou, você pode iniciar a review); bloqueada gera a revisão da execução encontrou bloqueio uma vez por rodada, e o aviso abre o trabalho.
entry_points: sino de avisos; /projects/<projectId>/work/<taskId>
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-13-sino-aprovada.png;evidence/2026-12-17-revisao-simples-rodada-1/CH-blocked-review-decisions-03-sino-bloqueio.png;evidence/2026-12-17-revisao-simples-rodada-1/CH-blocked-review-decisions-09-sino-apos-aceitar.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md
overlaps:
---

E-mail e Telegram reais ficam com uma pessoa (blocked-verify); no E2E, o Resend falso em 3198 mostra o e-mail se o endereço estiver confirmado.

Rodada 1 (2026-12-17): o sino mostrou o aviso de aprovação, o de bloqueio (que vira "Resolvido" depois do aceite) e nenhum aviso de aprovação no aceite. O e-mail e o Telegram reais ficam com uma pessoa.
