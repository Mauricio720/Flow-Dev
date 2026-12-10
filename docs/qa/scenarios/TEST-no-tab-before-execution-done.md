---
id: TEST-no-tab-before-execution-done
area: TEST
title: Não ver a aba enquanto a execução não terminou
persona: Caio
journey: J-find-manual-test-instructions
expected: Com 3 de 5 tarefas concluídas e a última sessão do plano com falha, o trabalho mostra as mesmas abas de antes, na mesma ordem, sem Teste manual.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-last-task-yields-test-guide-09-sem-aba-execucao-incompleta.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-1.md
overlaps:
---

Canário do §9 da spec: sem geração registrada, abas e aba inicial iguais às de hoje; Publicação, Revisão e QA sem mudança. Também conferir um trabalho antigo já concluído antes da migration 0067 (corte do rollout): não deve gerar.
