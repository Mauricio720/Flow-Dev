# BUG-20261130-unsubscribe-done-page-dead-end: A página "Notificações desativadas" não oferece caminho de volta nem forma de desfazer

- **Status:** verified
- **Impact (user-side):** Friction
- **Severity:** Medium · **Priority:** P2
- **Persona Affected:** Davi
- **Journey Step:** J-notification-preferences-control, passo 4
- **Scenarios:** NOTI-unsubscribe-from-footer; NOTI-unsubscribe-link-after-reenable
- **Found:** 2026-11-30 · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-1.md

## Summary

Depois de confirmar, Davi vê só o título "Notificações desativadas" no meio da tela, sem marca, sem explicação do que muda e sem link para Notificações. Se desativou por engano, não sabe como religar. O voltar do navegador leva a `about:blank`, porque a página foi aberta direto do e-mail.

## Reproduction

- **Charter:** CH-unsubscribe-from-phone · **Tour:** Back-Button Tour
- **Environment:** phone-small 375 × 812 / 4g / pt-BR; ambiente de QA da branch `flow/issue-32` (http://127.0.0.1:3100, Resend falso)

1. Abrir "Desativar estes e-mails" no rodapé de um e-mail, no celular.
2. Tocar em "Desativar estes e-mails".

**Expected:** a confirmação diz o que mudou e oferece o caminho para religar (link para Notificações, que pede login).
**Actual:** só o título; nenhum link.

## Evidence

- ![Página final da desativação em 375 px](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-unsubscribe-from-phone-02-desativadas-375.png)

## Fix

- **Root cause:** não registrado pela sessão de correção.
- **Fix commit:** sem commit; a correção está na árvore de trabalho da branch `flow/issue-32` (2026-11-30).
- **Regression test:** não informado pela sessão de correção; reteste documentado em ../reports/2026-11-30-notificacoes-por-email-rodada-2.md.

## Verification

- **Retested:** 2026-11-30, mesma persona e jornada (CH-unsubscribe-from-phone) · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-2.md
- **Result:** a página final explica "Nenhum e-mail de notificação será enviado. Você pode reativá-los nas preferências." e oferece "Ir para Notificações"; em 375 px cabe. Recarregar o link pergunta de novo; depois de religar, o link desliga ao confirmar.

![Página final em 375 px](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-unsubscribe-from-phone-01-desativadas-375.png)
