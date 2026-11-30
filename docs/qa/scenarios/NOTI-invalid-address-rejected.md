---
id: NOTI-invalid-address-rejected
area: NOTI
title: Recusar um endereço inválido sem enviar nada
persona: Marina
journey: J-notification-address-confirmation
expected: Aparece Informe um e-mail válido, o texto digitado continua no campo e nenhum e-mail chega ao Resend falso.
entry_points: /settings/notifications
qa_status: pass
bug_ids: BUG-20261130-address-over-254-generic-error
fix_status: fixed
retest_status: pass
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-confirmation-garbage-input-01-255-caracteres.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-2.md
overlaps:
---

Tentar sem domínio, sem ponto no domínio, com espaços nas pontas (deve aceitar e normalizar), maiúsculas (deve guardar em minúsculas) e com 255 caracteres. REQ-005 e a regra de endereço da §7.
