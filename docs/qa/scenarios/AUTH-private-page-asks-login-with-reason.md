---
id: AUTH-private-page-asks-login-with-reason
area: AUTH
title: Ver o motivo do login ao abrir uma página privada sem sessão
persona: Caio
journey: J-return-after-signed-out
expected: Uma página privada comum leva ao login com Sua sessão expirou, e o link de confirmação de e-mail leva ao login com o texto próprio; os dois guardam o next.
entry_points: /projects/<id>; /settings/notifications; /settings/notifications/confirm?token=<token>
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-signed-out-return-canary-01-projeto-sem-sessao.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-2.md
overlaps: NOTI-confirm-link-signed-out; AUTH-private-page-asks-login-with-reason
---

Jornada vizinha da correção do BUG-20261130-signed-out-link-says-session-expired, que acrescentou uma mensagem de login só para o link de confirmação. Confere que as outras páginas privadas continuam com "Sua sessão expirou".
