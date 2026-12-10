---
id: TEST-generation-session-asks-operator
area: TEST
title: Acompanhar e responder a sessão de geração
persona: Marina
journey: J-find-manual-test-instructions
expected: Ver terminal abre a sessão Instruções de teste manual; quando ela pergunta algo a aba fica Aguardando você e, respondida, a geração termina pronta.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual → Ver terminal
qa_status: pass
bug_ids: BUG-20261210-ready-guide-says-waiting-for-you
fix_status: fixed
retest_status: pass
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-last-task-yields-test-guide-06-pergunta-aguardando.png;evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-last-task-yields-test-guide-07-pergunta-no-terminal.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md
overlaps:
---

Roteiro `manual_test` com uma pergunta antes de gravar o relatório. Conferir o rótulo da sessão no dialog e o selo Aguardando você na aba; a aba nunca vira a inicial por causa disso.

Rodada 2 (2026-12-10): correção retestada e aprovada; ainda sem commit (árvore de trabalho da Issue #41), por isso `fix_commits` está vazio.
