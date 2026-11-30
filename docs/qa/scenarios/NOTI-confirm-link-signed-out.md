---
id: NOTI-confirm-link-signed-out
area: NOTI
title: Confirmar o endereço abrindo o link sem estar logado
persona: Davi
journey: J-notification-address-confirmation
expected: Depois de entrar, a pessoa volta ao link e vê E-mail confirmado, numa página que cabe em 375 px.
entry_points: /settings/notifications/confirm?token=<token>
qa_status: blocked-verify
bug_ids: BUG-20261130-signed-out-link-says-session-expired
fix_status: pending
retest_status:
fix_commits:
evidence: evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-confirmation-interrupted-return-02-sem-login.png
last_report: reports/2026-11-30-notificacoes-por-email-rodada-2.md
overlaps: NOTI-register-and-confirm-address; NOTI-confirm-link-signed-out
---

B-07. Abrir o link num contexto de navegador sem cookie e em viewport de 375 px. Como não há login pela interface no ambiente E2E, registrar para onde a página leva e se o retorno ao link preserva o token; o login real pelo GitHub fica fora da sessão.

Rodada 1 (2026-11-30): sem sessão, o link leva a `/login?erro=sessao_expirada&next=<link>`, e o `next` guarda o token. Com a sessão aberta, o mesmo link confirma em 375 px. O login real pelo GitHub não pôde ser feito no ambiente de QA, que entra por cookie semeado. Uma pessoa precisa abrir o link sem sessão, entrar pelo GitHub e ver "E-mail confirmado".
