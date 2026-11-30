# BUG-20261130-focus-lost-after-saving-address: Depois de enviar o endereço pelo teclado, o foco cai no início da página

- **Status:** verified
- **Impact (user-side):** Friction
- **Severity:** Medium · **Priority:** P2
- **Persona Affected:** Lia
- **Journey Step:** J-notification-address-confirmation, passo 2
- **Scenarios:** NOTI-register-and-confirm-address
- **Found:** 2026-11-30 · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-1.md

## Summary

Lia digita o endereço e aperta Enter. A confirmação "Enviamos um link…" é anunciada (role=status), mas o foco vai para o `body`. Para chegar a "Enviar novo link" ou aos interruptores, ela precisa percorrer o cabeçalho de novo. O mesmo acontece ao abrir "Ir para Notificações" depois de confirmar.

## Reproduction

- **Charter:** CH-switches-keyboard-screen-reader · **Tour:** Feature Tour
- **Environment:** laptop / pt-BR, só teclado; ambiente de QA da branch `flow/issue-32` (http://127.0.0.1:3100, Resend falso)

1. Abrir Notificações só com o teclado.
2. Ir ao campo com Tab, digitar o endereço e apertar Enter.
3. Conferir o elemento em foco.

**Expected:** o foco continua no formulário ou vai para o bloco de estado novo.
**Actual:** `document.activeElement` é `BODY`.

## Evidence

- Sem captura; leitura de `document.activeElement` registrada no relatório.

## Fix

- **Root cause:** não registrado pela sessão de correção.
- **Fix commit:** sem commit; a correção está na árvore de trabalho da branch `flow/issue-32` (2026-11-30).
- **Regression test:** não informado pela sessão de correção; reteste documentado em ../reports/2026-11-30-notificacoes-por-email-rodada-2.md.

## Verification

- **Retested:** 2026-11-30, mesma persona e jornada (CH-switches-keyboard-screen-reader) · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-2.md
- **Result:** depois de enviar o endereço pelo teclado, o foco vai para o texto de estado ("Enviamos um link…") e o Tab seguinte chega ao primeiro interruptor. A correção trouxe um efeito colateral, registrado em BUG-20261130-notifications-page-steals-focus-on-load.
