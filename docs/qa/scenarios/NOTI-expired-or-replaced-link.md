---
id: NOTI-expired-or-replaced-link
area: NOTI
title: Abrir um link de confirmação vencido ou substituído
persona: Caio
journey: J-notification-address-confirmation
expected: A página mostra Este link expirou ou não é válido com Enviar novo link, e o endereço continua aguardando confirmação.
entry_points: /settings/notifications/confirm?token=<token>
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-confirmation-interrupted-return-01-link-substituido.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-2.md
overlaps:
---

Dois caminhos: pedir um segundo link e abrir o primeiro (substituído); abrir um link com token alterado. O vencimento de 24 h só se prova movendo o relógio do banco, o que a sessão não faz; ele fica com `notification-confirmation-dispatch.test.ts`. Duas abas salvando endereços diferentes (B-08) também cabem aqui.
