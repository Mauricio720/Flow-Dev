---
id: TEST-generation-fails-without-version
area: TEST
title: Entender a falha da primeira geração
persona: Caio
journey: J-find-manual-test-instructions
expected: Quando a primeira geração termina sem relatório válido, a barra diz A geração falhou: <motivo> e o corpo explica que as instruções serão geradas de novo depois da próxima correção ou de nova conclusão.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual
qa_status: pass
bug_ids: BUG-20261210-ready-guide-says-waiting-for-you
fix_status: fixed
retest_status: pass
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-test-guide-failure-states-sem-arquivo.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md
overlaps:
---

Variar o roteiro `manual_test`: sem arquivo ("A sessão terminou sem as instruções."), sem a seção Produção ("As instruções vieram sem a seção Produção."), arquivo com mais de 100 KB. Conferir que não existe botão de gerar de novo (decisão da operadora) e que Ver terminal abre a sessão que falhou.

Rodada 2 (2026-12-10): correção retestada e aprovada; ainda sem commit (árvore de trabalho da Issue #41), por isso `fix_commits` está vazio.
