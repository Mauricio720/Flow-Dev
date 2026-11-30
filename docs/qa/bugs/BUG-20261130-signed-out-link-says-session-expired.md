# BUG-20261130-signed-out-link-says-session-expired: Abrir o link de confirmação sem estar logado mostra "Sua sessão expirou" para quem nunca entrou naquele navegador

- **Status:** open
- **Impact (user-side):** Friction
- **Severity:** Medium · **Priority:** P2
- **Persona Affected:** Davi
- **Journey Step:** J-notification-address-confirmation, passo 3
- **Scenarios:** NOTI-confirm-link-signed-out; NOTI-unsubscribe-from-footer
- **Found:** 2026-11-30 · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-1.md

## Summary

Davi abre no celular o link de confirmação. Nunca entrou no Flow Dev naquele navegador, mas a tela de login diz "Sua sessão expirou. Entre de novo para continuar de onde parou.". O texto sugere que algo deu errado. O retorno ao link funciona: `next` guarda o token e, com a sessão aberta, a confirmação conclui.

## Reproduction

- **Charter:** CH-confirmation-interrupted-return · **Tour:** Interrupt Tour
- **Environment:** phone-small 375 × 812 / pt-BR, navegador sem sessão; ambiente de QA da branch `flow/issue-32` (http://127.0.0.1:3100, Resend falso)

1. Cadastrar um endereço no laptop.
2. Abrir o link do e-mail de confirmação num navegador sem sessão.

**Expected:** a tela de login explica que é preciso entrar para confirmar o e-mail.
**Actual:** "Sua sessão expirou. Entre de novo para continuar de onde parou." (`/login?erro=sessao_expirada&next=…`).

## Evidence

- ![Login com sessão expirada em 375 px](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-confirmation-interrupted-return-02-sem-login.png)

## Fix

## Verification

## Verification (parcial, 2026-11-30)

- **Retested:** CH-confirmation-interrupted-return · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-2.md
- **Result:** o link de confirmação aberto sem sessão agora leva a `/login?erro=confirmacao_email&next=…`, com "Entre com o GitHub para confirmar este endereço de e-mail."; depois de entrar, o link confirma.

![Login com a mensagem de confirmação](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-confirmation-interrupted-return-02-sem-login.png)

## Re-found (2026-11-30)

- **Persona:** Lia · **Charter:** CH-switches-keyboard-screen-reader · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-2.md
- Na página "Notificações desativadas", aberta pelo rodapé do e-mail sem sessão, o link novo "Ir para Notificações" leva a `/login?erro=sessao_expirada&next=%2Fsettings%2Fnotifications`, e a tela diz "Sua sessão expirou. Entre de novo para continuar de onde parou.". Quem chega pelo e-mail continua lendo que a sessão expirou. O status fica `open`, porque a correção cobriu só o link de confirmação.
