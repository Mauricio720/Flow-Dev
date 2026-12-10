---
id: TEST-open-without-prepare-steps
area: TEST
title: Abrir para testar quando as instruções não trazem preparo
persona: Marina
journey: J-open-project-for-testing
expected: Com um bloco de preparo inválido a sub-aba avisa As instruções não trouxeram passos de preparo automáticos. e o botão abre terminal e editor sem passos.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual → Abrir para testar
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-open-project-for-testing-03-sem-preparo.png;evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-open-project-for-testing-04-sem-preparo-aberto.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-1.md
overlaps:
---

Variar o bloco `flow-dev-teste-manual`: URL fora de localhost (por exemplo `https://exemplo.com`), 11 passos, um passo com mais de 300 caracteres. O resto da versão continua visível; o log do lançador recebe `steps: []`.
