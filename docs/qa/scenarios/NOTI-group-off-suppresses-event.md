---
id: NOTI-group-off-suppresses-event
area: NOTI
title: Não receber avisos de um grupo desligado
persona: Marina
journey: J-work-stage-email-alert
expected: Com o grupo desligado, a transição acontece e nenhum e-mail daquele grupo chega; os outros grupos continuam.
entry_points: /settings/notifications; tela do trabalho
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence:
last_report: reports/2026-11-30-notificacoes-por-email-rodada-1.md
overlaps: NOTI-group-switch-persists; NOTI-group-off-suppresses-event
---

US-02 cenário 4 e US-05 cenário 1.

Rodada 1 (2026-11-30): só o grupo "Esperando você" foi desligado e conferido (nenhum e-mail ~10 min após a pergunta). Não se verificou que os outros grupos continuam enviando.
