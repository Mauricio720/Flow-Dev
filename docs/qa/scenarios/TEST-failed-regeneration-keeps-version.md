---
id: TEST-failed-regeneration-keeps-version
area: TEST
title: Continuar com a versão anterior quando a nova geração falha
persona: Caio
journey: J-instructions-follow-fixes
expected: Se a nova geração falha, a aba mostra a versão anterior com A última geração falhou: <motivo>. Mostrando a versão de dd/mm hh:mm.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-instructions-follow-fixes-03-falhou-com-versao.png;evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-instructions-follow-fixes-05-tentar-de-novo-com-escolha.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md
overlaps:
---

Primeiro roteiro `manual_test` válido, segundo sem relatório. Conferir que Abrir para testar continua usando a versão anterior.
