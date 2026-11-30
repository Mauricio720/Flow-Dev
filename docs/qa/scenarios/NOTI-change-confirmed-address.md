---
id: NOTI-change-confirmed-address
area: NOTI
title: Trocar um endereço já confirmado sem perder os avisos
persona: Bruno
journey: J-notification-address-confirmation
expected: Com o novo endereço pendente, a página diz Até a confirmação, os e-mails continuam indo para o endereço antigo.
entry_points: /settings/notifications
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-register-confirm-address-04-troca-pendente.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-2.md
overlaps:
---

US-01 cenário 4 e REQ-004. Se houver um aviso de etapa no caminho, conferir no Resend falso que ele foi para o endereço antigo.
