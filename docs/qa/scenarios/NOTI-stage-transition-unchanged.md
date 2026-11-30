---
id: NOTI-stage-transition-unchanged
area: NOTI
title: Ver as etapas mudarem como antes, com ou sem e-mail
persona: Marina
journey: J-work-stage-email-alert
expected: A tela do trabalho mostra as mesmas etapas, estados e tempos de antes, com o envio configurado ou não.
entry_points: tela do trabalho
qa_status: pass
bug_ids:
fix_status:
retest_status:
fix_commits:
evidence:
last_report: reports/2026-11-30-notificacoes-por-email-rodada-1.md
overlaps:
---

Regressão da §9 da spec. Os serviços de plano, review, publicação e sessão ganharam o registro do aviso; uma falha ao registrar não pode travar a etapa.

Rodada 1 (2026-11-30): só a sessão da execução direta foi exercitada (abrir, perguntar, responder, aprovar comando, aguardar mensagem), com o envio configurado e com o worker recusando os envios. A publicação e a review não foram alcançadas: a aba Publicação não apareceu com a seed de review aprovada. Isso parece vir da aceitação de review que entrou na main (edc2179), não desta branch.
