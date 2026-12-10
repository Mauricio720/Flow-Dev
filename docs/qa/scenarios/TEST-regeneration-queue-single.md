---
id: TEST-regeneration-queue-single
area: TEST
title: Gatilhos seguidos durante uma geração viram uma única na fila
persona: Marina
journey: J-instructions-follow-fixes
expected: Com uma geração em curso, dois ciclos com correção terminando produzem uma única geração a mais, que começa quando a atual acaba.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual
qa_status: skipped
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence:
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-1.md
overlaps:
---

REQ-005. Difícil de provocar pela tela; se a sessão não conseguir dois términos de ciclo durante uma geração lenta (roteiro com espera), registrar `skipped` com o motivo — o teste de integração `manual-test-trigger-cycles.test.ts` cobre a regra.

Rodada 1 (2026-12-10): `skipped`. A geração roteirizada leva cerca de 2 s, e a tela não oferece um jeito de fazer dois ciclos terminarem dentro dessa janela. A regra fica com o teste de integração `packages/api/test/manual-test-trigger-cycles.test.ts`.
