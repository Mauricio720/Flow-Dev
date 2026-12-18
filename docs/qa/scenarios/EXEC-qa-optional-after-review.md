---
id: EXEC-qa-optional-after-review
area: EXEC
title: Ver a QA opcional só depois da revisão aprovada
persona: Marina
journey: J-direct-execution-self-review
expected: Enquanto a revisão corrige não há aba QA; depois de aprovada a aba QA aparece com Iniciar QA e o formulário de agentes, sem Aguardando você, e a Publicação já está liberada.
entry_points: /projects/<projectId>/work/<taskId> → QA
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-07-qa.png;evidence/2026-12-17-revisao-simples-rodada-1/CH-direct-review-money-path-14-iniciar-qa.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md
overlaps:
---

Achado da review-001: o formulário Iniciar QA do fluxo novo ficava sem catálogo de agentes. Conferir que Agente/Modelo têm opções.
