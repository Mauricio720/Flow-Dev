---
id: NOTI-waiting-email-opens-work
area: NOTI
title: Receber o aviso de que o trabalho espera e abrir o trabalho
persona: Marina
journey: J-work-stage-email-alert
expected: Cerca de 2 min depois da transição chega um único e-mail com o assunto do catálogo, e Abrir o trabalho leva à tela da Issue citada.
entry_points: e-mail → Abrir o trabalho
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-event-email-lands-on-work-01-email-html.png;evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-event-email-lands-on-work-02-trabalho-aberto.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-2.md
overlaps:
---

Usar um trabalho semeado com `workSeed` e o roteiro falso de sessão. Preferir EV-02 (pergunta do agente) ou EV-10 (review aprovada). Ignorar o e-mail e conferir que não chega outro da mesma ocorrência. Abrir o link também em 375 px.

Rodada 1 (2026-11-30): o e-mail EV-02 chegou cerca de 2 min 10 s depois da pergunta (12:48:34 → ~12:50:45), e nenhum outro chegou da mesma ocorrência até 12:58. Os grupos "Etapa concluída" e "Falhas" não foram exercitados.
