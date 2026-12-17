---
id: EXEC-blocked-decision-twice
area: EXEC
title: Ver a decisão do bloqueio respeitada em dois cliques ou duas abas
persona: Caio
journey: J-execution-review-blocked-decision
expected: Dois cliques rápidos em Aceitar pendências registram uma decisão; decidir de novo em outra aba aberta antes mostra Essa revisão já foi decidida. e o cartão fica com a primeira decisão.
entry_points: /projects/<projectId>/work/<taskId>
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-1/CH-review-decision-garbage-input-02-outra-aba.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md
overlaps: EXEC-blocked-accept-pendencies
---

B-07 da spec.

Rodada 1 (2026-12-17): o duplo clique registrou uma decisão só. Na segunda aba, o cartão se atualizou para "Pendências aceitas…" antes do clique (releitura a cada 3 s), então a mensagem "Essa revisão já foi decidida." não chegou a aparecer pela tela.
