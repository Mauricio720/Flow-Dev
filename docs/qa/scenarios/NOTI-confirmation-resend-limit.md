---
id: NOTI-confirmation-resend-limit
area: NOTI
title: Ver o limite de links de confirmação por hora
persona: Marina
journey: J-notification-address-confirmation
expected: No sexto pedido de link na mesma hora aparece Muitos envios. Tente de novo em alguns minutos e nenhum e-mail novo sai.
entry_points: /settings/notifications
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-confirmation-garbage-input-03-limite.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-1.md
overlaps:
---

REQ-006. Contar os e-mails no Resend falso antes e depois do sexto pedido.
