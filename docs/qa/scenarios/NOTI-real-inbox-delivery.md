---
id: NOTI-real-inbox-delivery
area: NOTI
title: Receber o aviso numa caixa de entrada de verdade
persona: Marina
journey: J-work-stage-email-alert
expected: O e-mail chega a uma caixa real, legível no cliente de e-mail, e os links abrem o Flow Dev.
entry_points: e-mail real
qa_status: blocked-verify
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence:
last_report: reports/2026-11-30-notificacoes-por-email-rodada-1.md
overlaps: NOTI-waiting-email-opens-work; NOTI-real-inbox-delivery
---

Exige Resend real, domínio verificado e uma caixa de QA. Fica para uma pessoa; o executor marca `blocked-verify` se não houver essas credenciais.

Rodada 1 (2026-11-30): o ambiente de QA usa o Resend falso. Uma pessoa precisa configurar `RESEND_API_KEY` e `NOTIFICATION_EMAIL_FROM` com domínio verificado, cadastrar e confirmar um endereço real e provocar uma pergunta do agente. Depois de 2 min, confere no cliente de e-mail o assunto, o rodapé e o botão "Abrir o trabalho".
