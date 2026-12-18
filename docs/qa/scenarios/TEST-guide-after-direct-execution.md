---
id: TEST-guide-after-direct-execution
area: TEST
title: Receber as instruções ao fim de uma execução direta
persona: Marina
journey: J-find-manual-test-instructions
expected: Num trabalho de execução direta do fluxo novo, a aba Teste manual só aparece depois da revisão da execução aprovada ou das pendências aceitas e chega a Instruções prontas, uma vez; enquanto a revisão corrige, nada é gerado.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-2/CH-direct-review-money-path-13-sino-aprovada.png;evidence/2026-12-17-revisao-simples-rodada-2/CH-route-switch-reviewer-choice-06-teste-manual.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-2.md
overlaps: EXEC-other-reviewer-fixes-then-approves
---

Usar o molde de `apps/web/e2e/direct-execution-review.spec.ts` para chegar ao fim da execução direta e acrescentar o roteiro `manual_test` na pasta. Uma rota direta encerrada sem critérios aprovados não deve gerar (achado I-1 da review-001, já corrigido).

Reaberto em 2026-12-17 (Issue #50): o gatilho da rota direta mudou do encerramento após os critérios para a revisão da execução aprovada/aceita (REQ-022). Usar os roteiros de `directExecutionReviewScripts.ts` mais o roteiro `manual_test`. Trabalho antigo (sem escolha de revisor) mantém o gatilho antigo.
