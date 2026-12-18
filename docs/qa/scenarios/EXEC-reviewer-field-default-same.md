---
id: EXEC-reviewer-field-default-same
area: EXEC
title: Ver o campo Revisão da execução ao abrir a sessão direta
persona: Marina
journey: J-direct-execution-self-review
expected: O diálogo Iniciar sessão da rota direta mostra o grupo Revisão da execução com Mesmo modelo da execução marcado, e Outro modelo revela Agente, Modelo e Esforço do catálogo.
entry_points: /projects/<projectId>/work/<taskId> → Iniciar sessão
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-01-dialogo-padrao.png;evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-02-outro-modelo.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md
overlaps:
---

Conferir também que o campo não aparece ao abrir sessões de outras rotas (PRD/Tech Spec) nem de outros propósitos.
