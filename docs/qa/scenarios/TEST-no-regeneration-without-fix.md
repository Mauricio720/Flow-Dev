---
id: TEST-no-regeneration-without-fix
area: TEST
title: Não gerar de novo quando o ciclo não corrigiu nada
persona: Caio
journey: J-instructions-follow-fixes
expected: Um ciclo de QA aprovado sem rodada de correção termina e a aba Teste manual continua com a mesma data, sem aviso de geração.
entry_points: /projects/<projectId>/work/<taskId> → QA → Teste manual
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-instructions-follow-fixes-04-qa-sem-correcao.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-1.md
overlaps:
---

Usar o molde de `apps/web/e2e/qa-cycle.spec.ts`. Também: parar de novo em com ressalvas sem correção nova não pede outra geração (B-10).
