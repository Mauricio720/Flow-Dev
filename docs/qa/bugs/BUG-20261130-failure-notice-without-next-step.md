# BUG-20261130-failure-notice-without-next-step: O aviso "O último e-mail não foi entregue" não diz o que fazer, e convive com "Enviamos um link de confirmação"

- **Status:** verified
- **Impact (user-side):** Friction
- **Severity:** Medium · **Priority:** P2
- **Persona Affected:** Caio
- **Journey Step:** J-notification-preferences-control, aviso de falha
- **Scenarios:** NOTI-delivery-failure-notice
- **Found:** 2026-11-30 · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-1.md

## Summary

Quando o provedor recusa o envio, Caio vê no topo "O último e-mail não foi entregue em 30/11/2026 12:59". Logo abaixo, a página continua dizendo "Enviamos um link de confirmação para …". Nada diz se ele deve conferir o endereço, pedir outro link ou esperar. O texto do aviso segue a spec (US-05); o achado é a falta de próximo passo e a contradição com o bloco de estado.

## Reproduction

- **Charter:** CH-delivery-failure-date · **Tour:** Locale Tour
- **Environment:** laptop / pt-BR, fusos America/Sao_Paulo e Asia/Tokyo; ambiente de QA da branch `flow/issue-32` (http://127.0.0.1:3100, Resend falso)

1. Fazer o provedor recusar o envio (no ambiente de QA: worker com chave do Resend errada).
2. Cadastrar um endereço e recarregar Notificações.

**Expected:** o aviso diz o que fazer em seguida e o bloco de estado não afirma um envio que falhou.
**Actual:** o aviso sem próximo passo, ao lado de "Enviamos um link de confirmação para …".

## Evidence

- ![Aviso de falha](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-delivery-failure-date-01-aviso.png)

## Fix

- **Root cause:** não registrado pela sessão de correção.
- **Fix commit:** sem commit; a correção está na árvore de trabalho da branch `flow/issue-32` (2026-11-30).
- **Regression test:** não informado pela sessão de correção; reteste documentado em ../reports/2026-11-30-notificacoes-por-email-rodada-2.md.

## Verification

- **Retested:** 2026-11-30, mesma persona e jornada (CH-delivery-failure-date) · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-2.md
- **Result:** o aviso diz "O último e-mail não foi entregue em 30/11/2026 13:49. Confira se o endereço está correto e tente novamente." e o bloco pendente diz "O envio do link não foi confirmado. Confira o endereço e peça um novo link."; depois de uma entrega, o aviso some e o bloco volta a "Enviamos um link…".

![Aviso com próximo passo](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-delivery-failure-date-01-aviso.png)
