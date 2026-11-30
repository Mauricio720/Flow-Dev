---
id: NOTI-unsubscribe-from-footer
area: NOTI
title: Desativar os avisos pelo link do rodapé do e-mail
persona: Lia
journey: J-notification-preferences-control
expected: Sem login, a página confirma Notificações desativadas; na página Notificações o geral está desligado e os grupos ficaram como estavam.
entry_points: /notifications/unsubscribe?token=<token>
qa_status: pass
bug_ids: BUG-20261130-unsubscribe-done-page-dead-end;BUG-20261130-signed-out-link-says-session-expired
fix_status: pending
retest_status:
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-switches-keyboard-screen-reader-02-desativadas.png;evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-unsubscribe-from-phone-01-desativadas-375.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-2.md
overlaps:
---

REQ-019 e US-05 cenário 2. O link sai do rodapé de um e-mail real do Resend falso (o de confirmação ou o de etapa). Também abrir a página sem token ou com token alterado: deve mostrar Este link expirou ou não é válido.

Rodada 2 (2026-11-30): a página final agora oferece "Ir para Notificações" (bug verificado). Sem sessão, esse link cai em "Sua sessão expirou" (re-found do BUG-20261130-signed-out-link-says-session-expired, aberto).
