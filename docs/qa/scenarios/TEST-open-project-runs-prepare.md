---
id: TEST-open-project-runs-prepare
area: TEST
title: Abrir o projeto para testar e ver o preparo rodar
persona: Marina
journey: J-open-project-for-testing
expected: Abrir para testar responde em até 2 s com Terminal aberto. O navegador abre quando <url> responder. e o lançador recebe a pasta do trabalho, os passos e a URL da versão pronta.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual → Abrir para testar
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-open-project-for-testing-01-terminal-aberto.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md
overlaps:
---

No ambiente E2E a evidência é a linha do log do lançador dublê (`FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG`). Clicar de novo depois da resposta abre outra chamada (B-03). Versão trocada entre carregar e clicar (B-04): executa a mais recente do servidor.
