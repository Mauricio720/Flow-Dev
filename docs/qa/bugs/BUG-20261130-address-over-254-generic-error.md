# BUG-20261130-address-over-254-generic-error: Um endereço com mais de 254 caracteres recebe "Não foi possível atualizar as notificações" em vez de "Informe um e-mail válido"

- **Status:** verified
- **Impact (user-side):** Friction
- **Severity:** Medium · **Priority:** P2
- **Persona Affected:** Marina
- **Journey Step:** J-notification-address-confirmation, passo 2
- **Scenarios:** NOTI-invalid-address-rejected
- **Found:** 2026-11-30 · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-1.md

## Summary

Marina cola um endereço longo demais e a página responde com o erro genérico "Tente de novo", como se fosse uma falha do servidor. Tentar de novo dá o mesmo erro e ela não sabe que o problema é o tamanho. A REQ-005 pede "Informe um e-mail válido" acima de 254 caracteres.

## Reproduction

- **Charter:** CH-confirmation-garbage-input · **Tour:** Garbage Tour
- **Environment:** laptop / wifi-fast / pt-BR; ambiente de QA da branch `flow/issue-32` (http://127.0.0.1:3100, Resend falso)

1. Abrir Notificações sem endereço cadastrado.
2. Informar um endereço de 255 caracteres (243 letras + "@exemplo.com") e clicar em "Enviar link de confirmação".
3. Repetir com 256 caracteres.

**Expected:** "Informe um e-mail válido", sem envio.
**Actual:** "Não foi possível atualizar as notificações. Tente de novo." com 255 e com 256 caracteres. Nenhum e-mail sai. Com 254 caracteres, o endereço é aceito.

## Evidence

- ![Erro genérico com 255 caracteres](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-confirmation-garbage-input-02-255-caracteres.png)

## Fix

- **Root cause:** não registrado pela sessão de correção.
- **Fix commit:** sem commit; a correção está na árvore de trabalho da branch `flow/issue-32` (2026-11-30).
- **Regression test:** não informado pela sessão de correção; reteste documentado em ../reports/2026-11-30-notificacoes-por-email-rodada-2.md.

## Verification

- **Retested:** 2026-11-30, mesma persona e jornada (CH-confirmation-garbage-input) · **Report:** ../reports/2026-11-30-notificacoes-por-email-rodada-2.md
- **Result:** 255, 256 e 300 caracteres mostram "Informe um e-mail válido", com o texto preservado e nenhum e-mail enviado; 254 caracteres são aceitos.

![255 caracteres recusados com a mensagem de formato](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-confirmation-garbage-input-01-255-caracteres.png)
