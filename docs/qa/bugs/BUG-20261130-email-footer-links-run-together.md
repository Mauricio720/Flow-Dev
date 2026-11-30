# BUG-20261130-email-footer-links-run-together: Os links do rodapé do e-mail aparecem colados: "NotificaçõesDesativar estes e-mails"

- **Status:** verified
- **Impact (user-side):** Friction
- **Severity:** Medium · **Priority:** P2
- **Persona Affected:** Marina
- **Journey Step:** J-work-stage-email-alert, passo 3
- **Scenarios:** NOTI-email-content-metadata-only
- **Found:** 2026-11-30 · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-1.md

## Summary

Marina abre o e-mail "o agente fez uma pergunta" e, no rodapé, os dois links aparecem grudados numa palavra só. Quem quer só ver as preferências pode tocar em "Desativar estes e-mails" por engano, e o rodapé parece quebrado.

## Reproduction

- **Charter:** CH-event-email-lands-on-work · **Tour:** Feature Tour
- **Environment:** laptop / wifi-fast / pt-BR (HTML do e-mail aberto no Chromium, 700 px); ambiente de QA da branch `flow/issue-32` (http://127.0.0.1:3100, Resend falso)

1. Com o endereço confirmado, iniciar a sessão de um trabalho e deixar o agente perguntando.
2. Sair da tela e esperar 2 min.
3. Abrir o e-mail recebido (versão HTML).

**Expected:** o rodapé mostra "Notificações" e "Desativar estes e-mails" como dois links separados.
**Actual:** os links ficam colados: "NotificaçõesDesativar estes e-mails". A versão em texto simples está correta (uma linha para cada link).

## Evidence

- ![HTML do e-mail com o rodapé colado](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-event-email-lands-on-work-02-email-html.png)

## Fix

- **Root cause:** não registrado pela sessão de correção.
- **Fix commit:** sem commit; a correção está na árvore de trabalho da branch `flow/issue-32` (2026-11-30).
- **Regression test:** não informado pela sessão de correção; reteste documentado em ../reports/2026-11-30-notificacoes-por-email-rodada-2.md.

## Verification

- **Retested:** 2026-11-30, mesma persona e jornada (CH-event-email-lands-on-work) · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-2.md
- **Result:** o rodapé do HTML traz "Notificações" e "Desativar estes e-mails" em parágrafos separados; o e-mail chegou 2 min 5 s depois da pergunta e "Abrir o trabalho" abriu a tela certa.

![E-mail HTML com o rodapé corrigido](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-event-email-lands-on-work-01-email-html.png)
