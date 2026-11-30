---
id: NOTI-delivery-failure-notice
area: NOTI
title: Ver o aviso de que o último e-mail não foi entregue
persona: Caio
journey: J-notification-preferences-control
expected: A página mostra O último e-mail não foi entregue em dd/mm/aaaa hh:mm no horário local, e o aviso some depois de uma entrega bem-sucedida.
entry_points: /settings/notifications
qa_status: pass
bug_ids: BUG-20261130-failure-notice-without-next-step
fix_status: fixed
retest_status: pass
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-delivery-failure-date-01-aviso.png;evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-delivery-failure-date-02-aviso-some.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-2.md
overlaps:
---

REQ-013 e REQ-014. Provocar a recusa definitiva subindo o worker com uma `RESEND_API_KEY` diferente da do Resend falso (ele responde 401). Conferir fuso e formato da data.
