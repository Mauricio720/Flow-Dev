---
id: TEST-open-double-click
area: TEST
title: Clicar duas vezes seguidas em Abrir para testar
persona: Marina
journey: J-open-project-for-testing
expected: Durante o pedido o botão fica desabilitado; um clique duplo gera uma única chamada ao lançador.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual → Abrir para testar
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-open-project-for-testing-01-terminal-aberto.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md
overlaps: TEST-open-project-runs-prepare
---

B-03 e REQ-028. Contar as linhas no log do lançador dublê depois do clique duplo.
