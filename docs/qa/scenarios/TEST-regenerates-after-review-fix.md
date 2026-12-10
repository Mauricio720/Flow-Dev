---
id: TEST-regenerates-after-review-fix
area: TEST
title: Ver as instruções refeitas depois de uma correção da Revisão
persona: Caio
journey: J-instructions-follow-fixes
expected: Depois de um ciclo de Revisão que corrigiu e terminou, a aba mostra a versão anterior com Gerando uma nova versão das instruções e depois uma nova data na barra.
entry_points: /projects/<projectId>/work/<taskId> → Revisão → Teste manual
qa_status: pass
bug_ids: BUG-20261210-generation-fails-when-agent-pauses
fix_status: pending
retest_status:
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-instructions-follow-fixes-01-gerando-nova-versao.png;evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-instructions-follow-fixes-06-tentar-de-novo-sonnet.png;evidence/2026-12-10-instrucoes-de-teste-manual-rodada-2/CH-instructions-follow-fixes-07-nova-versao-apos-retry.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-2.md
overlaps:
---

Usar o molde de `apps/web/e2e/review-fix-batches.spec.ts`. Variação: refazer a execução e concluí-la de novo também gera (REQ-009). Canário: a Revisão termina com os mesmos estados de antes.
