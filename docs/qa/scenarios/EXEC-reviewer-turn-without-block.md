---
id: EXEC-reviewer-turn-without-block
area: EXEC
title: Ver a revisão recusada quando o revisor termina sem o bloco
persona: Caio
journey: J-direct-execution-self-review
expected: Quando o revisor termina o turno sem o bloco flow-dev-revisao-da-execucao, a conversa dele recebe uma única vez O relatório não foi aceito: ... e o cartão segue Revisando, sem rodada registrada.
entry_points: /projects/<projectId>/work/<taskId> → Ver terminal
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-12-17-revisao-simples-rodada-3/CH-direct-review-interruptions-06-sem-bloco-cartao.png
last_report: reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-3.md
overlaps:
---

B-09 da spec; também caminho fora da pasta dos critérios e versão repetida (REQ-009).

Rodada 1 (2026-12-17): com "Outro modelo", o cartão foi de "rodada 1 · Revisando" a "rodada 1 · Aprovada" depois do turno sem bloco. Com "Mesmo modelo", a conversa recebeu uma única vez "O relatório não foi aceito: o bloco veio fora do formato. Corrija e termine a mensagem com o bloco de novo." e o cartão continuou "Revisando".
