---
id: NOTI-group-switch-persists
area: NOTI
title: Desligar um grupo e encontrá-lo desligado depois de recarregar
persona: Lia
journey: J-notification-preferences-control
expected: Depois de recarregar, o grupo desligado continua desligado e os outros ligados, operando só pelo teclado.
entry_points: /settings/notifications
qa_status: pass
bug_ids: BUG-20261130-general-off-still-promises-emails;BUG-20261130-notifications-page-steals-focus-on-load
fix_status: pending
retest_status:
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-switches-keyboard-screen-reader-01-geral-desligado.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-2.md
overlaps:
---

Os interruptores são `role=switch`: conferir nome, estado anunciado e foco. Desligar o geral deve deixar claro o que acontece com os grupos.

Rodada 2 (2026-11-30): o bug do geral desligado foi verificado como corrigido. `fix_status: pending` refere-se ao bug novo do foco no carregamento.
