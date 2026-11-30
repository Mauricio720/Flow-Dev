# BUG-20261130-general-off-still-promises-emails: Com "Receber notificações por e-mail" desligado, a página continua dizendo que os e-mails serão enviados e mostra os grupos ligados

- **Status:** verified
- **Impact (user-side):** Trust-Damage
- **Severity:** High · **Priority:** P1
- **Persona Affected:** Lia
- **Journey Step:** J-notification-preferences-control, passo 1
- **Scenarios:** NOTI-group-switch-persists
- **Found:** 2026-11-30 · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-1.md

## Summary

Depois de desligar o interruptor geral, ou de desativar pelo rodapé do e-mail, Lia ainda lê "Os e-mails serão enviados para lia@empresa.com." e encontra os três grupos marcados e ativos. Nada avisa que nenhum e-mail sai enquanto o geral estiver desligado. Ela pode concluir que continua recebendo avisos e deixar um trabalho parado.

## Reproduction

- **Charter:** CH-switches-keyboard-screen-reader · **Tour:** Feature Tour
- **Environment:** laptop / wifi-fast / pt-BR, teclado e árvore de acessibilidade; ambiente de QA da branch `flow/issue-32` (http://127.0.0.1:3100, Resend falso)

1. Com o endereço confirmado, abrir Notificações.
2. Desligar "Receber notificações por e-mail" (ou usar "Desativar estes e-mails" no rodapé de um e-mail).
3. Recarregar a página.

**Expected:** a página deixa claro que nenhum e-mail será enviado, por exemplo com um texto de estado ou com os grupos desabilitados.
**Actual:** o texto "Os e-mails serão enviados para …" continua; os grupos ficam marcados e habilitados.

## Evidence

- ![Página com o geral desligado após desativar pelo rodapé](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-unsubscribe-from-phone-03-pagina-375.png)

## Fix

- **Root cause:** não registrado pela sessão de correção.
- **Fix commit:** sem commit; a correção está na árvore de trabalho da branch `flow/issue-32` (2026-11-30).
- **Regression test:** não informado pela sessão de correção; reteste documentado em ../reports/2026-11-30-notificacoes-por-email-rodada-2.md.

## Verification

- **Retested:** 2026-11-30, mesma persona e jornada (CH-switches-keyboard-screen-reader) · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-2.md
- **Result:** com o geral desligado (pela página ou pelo rodapé), a página diz "Nenhum e-mail será enviado enquanto as notificações estiverem desligadas." e os grupos ficam desabilitados com as escolhas anteriores.

![Geral desligado](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-switches-keyboard-screen-reader-01-geral-desligado.png)
