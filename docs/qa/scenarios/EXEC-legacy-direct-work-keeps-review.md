---
id: EXEC-legacy-direct-work-keeps-review
area: EXEC
title: Terminar um trabalho direto antigo no fluxo antigo
persona: Caio
journey: J-direct-execution-self-review
expected: Num trabalho cuja última sessão de execução não tem escolha de revisor, a aba Revisão continua com Iniciar revisão ou Revisar mesmo assim e a Publicação exige o aceite; uma sessão nova nesse trabalho segue o fluxo novo e a aba some.
entry_points: /projects/<projectId>/work/<taskId> → Revisão
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-3/CH-legacy-direct-work-canary-01-abas-antigas.png;evidence/2026-12-17-revisao-simples-rodada-3/CH-legacy-direct-work-canary-02-aba-revisao.png;evidence/2026-12-17-revisao-simples-rodada-3/CH-legacy-direct-work-canary-03-sessao-nova.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-3.md
overlaps:
---

Canário de regressão (REQ-026, B-06). Também conferir rapidamente que uma rota PRD continua com a aba Revisão.
