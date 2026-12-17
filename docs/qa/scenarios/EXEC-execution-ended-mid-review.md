---
id: EXEC-execution-ended-mid-review
area: EXEC
title: Encerrar a sessão de execução no meio da revisão
persona: Caio
journey: J-direct-execution-self-review
expected: Encerrar a sessão de execução antes da aprovação para o laço sem novas rodadas e a Publicação continua com Publique depois da revisão da execução...; uma sessão nova começa revisão nova.
entry_points: /projects/<projectId>/work/<taskId> → Ver terminal → Encerrar
qa_status: pass
bug_ids: BUG-20261217-ended-execution-leaves-reviewer-asking
fix_status: fixed
retest_status: pass
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-interruptions-09-revisor-encerrado.png;evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-interruptions-08-sino-apos-encerrar.png;evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-interruptions-05-sessao-nova.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-2.md
overlaps:
---

B-02 da spec. Conferir que a mensagem ao abrir de novo não reaproveita o cartão antigo como aprovado.
