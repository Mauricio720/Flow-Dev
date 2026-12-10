---
id: TEST-guide-after-direct-execution
area: TEST
title: Receber as instruções ao fim de uma execução direta
persona: Marina
journey: J-find-manual-test-instructions
expected: Num trabalho de execução direta, depois que o Flow Dev encerra a sessão da rota após os critérios aprovados, a aba Teste manual aparece e chega a Instruções prontas.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-last-task-yields-test-guide-08-execucao-direta.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-1.md
overlaps:
---

Usar o molde de `apps/web/e2e/direct-execution-review.spec.ts` para chegar ao fim da execução direta e acrescentar o roteiro `manual_test` na pasta. Uma rota direta encerrada sem critérios aprovados não deve gerar (achado I-1 da review-001, já corrigido).
