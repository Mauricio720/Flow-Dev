---
id: NOTI-register-and-confirm-address
area: NOTI
title: Cadastrar o endereço e confirmá-lo pelo link do e-mail
persona: Bruno
journey: J-notification-address-confirmation
expected: Depois de abrir o link, a página Notificações recarregada mostra Os e-mails serão enviados para o endereço e os interruptores ligados.
entry_points: /projects/<id> → Notificações; /settings/notifications
qa_status: pass
bug_ids: BUG-20261130-phone-header-breadcrumb-collapsed;BUG-20261130-focus-lost-after-saving-address;BUG-20261130-notifications-page-steals-focus-on-load
fix_status: pending
retest_status:
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-register-confirm-address-01-cabecalho-375.png;evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-register-confirm-address-03-confirmado.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-2.md
overlaps:
---

Entrar pelo botão Notificações do cabeçalho do projeto, não pela URL. O link vem do e-mail de confirmação no Resend falso (`GET /__emails`). Conferir que o mesmo link usado de novo não confirma outra vez. Coberto também pelo e2e V-14, que não substitui a sessão: o e2e não olha texto, foco nem leitura do e-mail.

Rodada 2 (2026-11-30): os bugs do cabeçalho em 375 px e do foco perdido foram verificados. Continua `pending` o BUG-20261130-notifications-page-steals-focus-on-load.
