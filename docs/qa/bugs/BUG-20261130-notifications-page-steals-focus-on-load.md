# BUG-20261130-notifications-page-steals-focus-on-load: Ao abrir Notificações, o foco pula para o texto de estado e o leitor começa no meio da página

- **Status:** open
- **Impact (user-side):** Friction
- **Severity:** Medium · **Priority:** P2
- **Persona Affected:** Lia
- **Journey Step:** J-notification-preferences-control, passo 1 (e J-notification-address-confirmation, passo 4)
- **Scenarios:** NOTI-group-switch-persists; NOTI-register-and-confirm-address
- **Found:** 2026-11-30 · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-2.md

## Summary

Toda vez que Lia abre a página Notificações, com endereço confirmado ou pendente, o foco vai sozinho para o parágrafo de estado (`p tabindex=-1`, por exemplo "Nenhum e-mail será enviado…"). O leitor de tela começa por ali e pula o título, a explicação da página e o campo de e-mail. Aparece também um contorno azul no parágrafo sem nenhuma ação dela. A causa parece ser a correção de BUG-20261130-focus-lost-after-saving-address, que move o foco para o estado também no carregamento, e não só depois de enviar.

## Reproduction

- **Charter:** CH-switches-keyboard-screen-reader · **Tour:** Feature Tour
- **Environment:** laptop / pt-BR, teclado; ambiente de QA da branch `flow/issue-32`

1. Com o endereço confirmado, ir para a lista de projetos.
2. Abrir `/settings/notifications` (pelo cabeçalho ou pela URL).
3. Conferir o elemento em foco sem tocar no teclado.

**Expected:** a página abre com o foco no início (ou no título); o foco só vai para o estado depois de uma ação dela.
**Actual:** `document.activeElement` é o `P` do estado, com contorno visível, logo ao abrir.

## Evidence

- ![Contorno de foco no estado logo após recarregar](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-switches-keyboard-screen-reader-01-geral-desligado.png)

## Fix

## Verification
