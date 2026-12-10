---
id: TEST-open-project-real-desktop
area: TEST
title: Ver o terminal, o VS Code e o navegador abrirem de verdade
persona: Marina
journey: J-open-project-for-testing
expected: No desktop da operadora abre uma janela de terminal na pasta mostrando Passo N de M, o VS Code abre a pasta e o navegador padrão abre na URL quando ela responde; um passo que falha para com Falhou no passo N de M e deixa o shell aberto.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual → Abrir para testar
qa_status: blocked-verify
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence:
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-1.md
overlaps:
---

Precisa do servidor sem o lançador dublê, com display gráfico, gnome-terminal e `code` no PATH. Sem isso, fica com uma pessoa (`blocked-verify`). Usar um projeto pequeno real, com um passo que falha de propósito para ver a parada.

Rodada 1 (2026-12-10): `blocked-verify`. A sessão roda com o lançador dublê, e abrir janelas de terminal, VS Code e navegador no desktop da operadora é uma verificação dela. Instruções no relatório, em "Human Verifications Needed".
