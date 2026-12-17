---
id: EXEC-guidance-input-limits
area: EXEC
title: Ser impedida de enviar orientação vazia ou longa demais
persona: Caio
journey: J-execution-review-blocked-decision
expected: Enviar orientação fica desabilitado com o campo vazio ou só com espaços e acima de 2.000 caracteres, com A orientação pode ter até 2.000 caracteres.; 2.000 exatos enviam.
entry_points: /projects/<projectId>/work/<taskId>
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-1/CH-review-decision-garbage-input-01-2001.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md
overlaps: EXEC-blocked-guide-fix
---

B-08 da spec; colar texto longo, emoji e quebras de linha.
