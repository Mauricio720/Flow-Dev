---
id: TEST-open-after-folder-removed
area: TEST
title: Ver as instruções depois que a pasta do trabalho sumiu
persona: Caio
journey: J-open-project-for-testing
expected: Depois do PR aberto e do worktree removido, as instruções continuam visíveis e Abrir para testar aparece desabilitado com A pasta do trabalho não existe mais nesta máquina.
entry_points: /projects/<projectId>/work/<taskId> → Teste manual
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-10-instrucoes-de-teste-manual-rodada-1/CH-open-project-for-testing-02-pasta-removida.png
last_report: reports/2026-12-10-instrucoes-de-teste-manual-rodada-1.md
overlaps:
---

Canário da Publicação: chegar ao estado pelo fluxo de Publicação quando possível (`apps/web/e2e/publication.spec.ts`); senão remover a pasta do worktree. A Publicação não pode levar `.flow-spec/` ao PR.
