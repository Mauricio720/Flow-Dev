---
id: NOTI-server-without-email-config
area: NOTI
title: Ver que o servidor não envia e-mails
persona: Bruno
journey: J-notification-address-confirmation
expected: A página mostra O envio de e-mails não está configurado neste servidor e o cadastro fica desabilitado.
entry_points: /settings/notifications
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-register-confirm-address-08-sem-envio-configurado.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-1.md
overlaps:
---

REQ-020. Exige subir o servidor sem `RESEND_API_KEY` e `NOTIFICATION_EMAIL_FROM`. Conferir também que o resto do app funciona igual sem essas variáveis.
