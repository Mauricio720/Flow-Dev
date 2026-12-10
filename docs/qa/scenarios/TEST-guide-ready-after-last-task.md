---
id: TEST-guide-ready-after-last-task
area: TEST
title: Encontrar as instruções prontas ao concluir a última tarefa
persona: Marina
journey: J-find-manual-test-instructions
expected: Ao concluir a última tarefa a aba Teste manual surge entre QA e Publicação, passa a Instruções prontas · geradas em dd/mm hh:mm e continua igual depois de recarregar.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual
qa_status: pass
bug_ids: BUG-20261210-ready-guide-says-waiting-for-you;BUG-20261210-generation-ended-reason-other
fix_status: fixed
retest_status: pass
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-last-task-yields-test-guide-02-teste-local.png;evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-last-task-yields-test-guide-04-ver-terminal.png;evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-last-task-yields-test-guide-05-depois-de-recarregar.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md
overlaps:
---

Seed como em `apps/web/e2e/manual-test.spec.ts` (V-13): 4 de 5 tarefas concluídas, `COMPLETE_LAST_TASK` + `MANUAL_TEST_SESSION`. Conferir a ordem das abas, a barra durante a geração, as duas sub-abas (Teste local aberta por padrão), "Nada" em Pacotes, a variável só com nome e o fim real depois de recarregar. Conferir também que a aba inicial ao recarregar não é Teste manual.

Rodada 2 (2026-12-10): correção retestada e aprovada; ainda sem commit (árvore de trabalho da Issue #41), por isso `fix_commits` está vazio.
