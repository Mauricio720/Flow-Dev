---
id: TEST-tab-keyboard-screen-reader
area: TEST
title: Navegar pela aba Teste manual só com teclado e leitor
persona: Lia
journey: J-find-manual-test-instructions
expected: Só com teclado é possível chegar à aba, alternar Teste local e Produção pelas setas, ler os títulos das seções e acionar Abrir para testar; o estado da barra é anunciado.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual
qa_status: pass
bug_ids: BUG-20261210-focus-lost-after-open-for-test
fix_status: fixed
retest_status: pass
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-test-guide-keyboard-reader-01-teclado.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md
overlaps:
---

NFR-04. Conferir o nome acessível do grupo de sub-abas ("Seções do Teste manual"), da lista "Passos de preparo" e do botão; foco visível; a mensagem de terminal aberto anunciada.

Rodada 2 (2026-12-10): correção retestada e aprovada; ainda sem commit (árvore de trabalho da Issue #41), por isso `fix_commits` está vazio.
