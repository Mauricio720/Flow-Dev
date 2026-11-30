---
id: NOTI-email-content-metadata-only
area: NOTI
title: Ler um aviso que traz só os dados do trabalho
persona: Marina
journey: J-work-stage-email-alert
expected: O e-mail em português traz projeto, número e título da Issue, o que aconteceu, o que fazer, o botão e o rodapé, e nenhum texto do agente.
entry_points: e-mail de etapa
qa_status: pass
bug_ids: BUG-20261130-email-footer-links-run-together
fix_status: fixed
retest_status: pass
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-event-email-lands-on-work-01-email-html.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-2.md
overlaps:
---

REQ-021, REQ-022, NFR-03 e NFR-05. Ler HTML e texto simples no Resend falso; o texto simples deve trazer o endereço do trabalho por extenso. No evento de PR aberto, o endereço do PR.
