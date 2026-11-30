# QA Run Report — 2026-11-30 — notificacoes-por-email rodada 2

- **Scope:** reteste dos 8 bugs da rodada 1 (`2026-11-30-notificacoes-por-email-rodada-1.md`), das jornadas que as correções tocaram (e-mail de etapa, confirmação do endereço, preferências e desativação) e da jornada vizinha `J-return-after-signed-out`, porque a correção mexeu na tela de login. Arquivos alterados pela correção: HTML do e-mail de etapa, validação do endereço, página Notificações, interruptores, página de desativação, confirmação sem sessão, tela de login e cabeçalho do projeto.
- **Cadence tier:** sanity (com as jornadas tocadas)
- **Build:** `79b273c` + árvore de trabalho não commitada (correções sem commit) · **Environment:** o mesmo da rodada 1: `next dev` em http://127.0.0.1:3100, banco descartável `flow_dev_e2e` recriado, GitHub falso, Resend falso (3198), workers de sessão e de notificações
- **Started:** 2026-11-30 · **Status:** closed

## Personas

| Persona | Base | Device / Network / Locale | Sessions |
|---|---|---|---|
| Marina | Power User | laptop / wifi-fast / pt-BR | CH-event-email-lands-on-work, CH-confirmation-garbage-input |
| Bruno | Casual User | laptop e 375 px / pt-BR | CH-register-confirm-address |
| Caio | Recovering User | laptop / pt-BR | CH-confirmation-interrupted-return, CH-delivery-failure-date, CH-signed-out-return-canary |
| Lia | Accessibility-Reliant | laptop / teclado + árvore de acessibilidade / pt-BR | CH-switches-keyboard-screen-reader |
| Davi | Mobile User | phone-small 375 px / pt-BR | CH-unsubscribe-from-phone |

## Flows in Scope

- `J-work-stage-email-alert` (`../journeys/J-work-stage-email-alert.md`)
- `J-notification-address-confirmation` (`../journeys/J-notification-address-confirmation.md`)
- `J-notification-preferences-control` (`../journeys/J-notification-preferences-control.md`)
- `J-return-after-signed-out`, jornada vizinha planejada nesta rodada (`../journeys/J-return-after-signed-out.md`)

## Session Matrix & Results

| # | Charter | Journey / Scenario | Persona | Tour | Status | Issue | Fix commit |
|---|---|---|---|---|---|---|---|
| 1 | CH-event-email-lands-on-work | J-work-stage-email-alert / NOTI-email-content-metadata-only | Marina | Feature Tour | Fixed | BUG-20261130-email-footer-links-run-together | sem commit |
| 2 | CH-event-email-lands-on-work | J-work-stage-email-alert / NOTI-waiting-email-opens-work | Marina | Feature Tour | Pass |  |  |
| 3 | CH-switches-keyboard-screen-reader | J-notification-preferences-control / NOTI-group-switch-persists | Lia | Feature Tour | Fixed | BUG-20261130-general-off-still-promises-emails; BUG-20261130-notifications-page-steals-focus-on-load (novo) | sem commit |
| 4 | CH-switches-keyboard-screen-reader | J-notification-preferences-control / NOTI-unsubscribe-from-footer | Lia | Feature Tour | Pass | BUG-20261130-unsubscribe-done-page-dead-end (verificado); BUG-20261130-signed-out-link-says-session-expired (re-found) | sem commit |
| 5 | CH-confirmation-garbage-input | J-notification-address-confirmation / NOTI-invalid-address-rejected | Marina | Garbage Tour | Fixed | BUG-20261130-address-over-254-generic-error | sem commit |
| 6 | CH-register-confirm-address | J-notification-address-confirmation / NOTI-register-and-confirm-address | Bruno | Feature Tour | Fixed | BUG-20261130-phone-header-breadcrumb-collapsed; BUG-20261130-focus-lost-after-saving-address; BUG-20261130-notifications-page-steals-focus-on-load (novo) | sem commit |
| 7 | CH-register-confirm-address | J-notification-address-confirmation / NOTI-change-confirmed-address | Bruno | Feature Tour | Pass |  |  |
| 8 | CH-confirmation-interrupted-return | J-notification-address-confirmation / NOTI-confirm-link-signed-out | Caio | Interrupt Tour | Blocked (needs human verify) | BUG-20261130-signed-out-link-says-session-expired (corrigido neste caminho) | sem commit |
| 9 | CH-confirmation-interrupted-return | J-notification-address-confirmation / NOTI-expired-or-replaced-link | Caio | Interrupt Tour | Pass |  |  |
| 10 | CH-delivery-failure-date | J-notification-preferences-control / NOTI-delivery-failure-notice | Caio | Locale Tour | Fixed | BUG-20261130-failure-notice-without-next-step | sem commit |
| 11 | CH-unsubscribe-from-phone | J-notification-preferences-control / NOTI-unsubscribe-link-after-reenable | Davi | Back-Button Tour | Fixed | BUG-20261130-unsubscribe-done-page-dead-end | sem commit |
| 12 | CH-signed-out-return-canary | J-return-after-signed-out / AUTH-private-page-asks-login-with-reason | Caio | Back-Button Tour | Pass |  |  |

Status legend: `Pending | Pass | Fixed | Skipped | Blocked (needs human verify) | Blocked (human decision)`

## Session Debriefs

### CH-event-email-lands-on-work — Marina

- **Ran:** 13:43 → 13:48 (box respeitado; reteste)
- **Findings:** o e-mail "o agente fez uma pergunta" chegou uma vez, 2 min 5 s depois da pergunta (13:44:54 → 13:46:59). O rodapé HTML agora tem um parágrafo por link, e "Abrir o trabalho" abriu a tela certa, com "Precisa de você". Texto simples sem mudança.
- **Bugs filed/updated:** BUG-20261130-email-footer-links-run-together → verified
- **Scenarios settled:** email-content-metadata-only → pass (fixed, retest pass); waiting-email-opens-work → pass
- **Paper cuts:** a linha do evento continua em minúscula ("o agente fez uma pergunta") (dull, já registrada).
- **Surprises:** nenhuma.
- **Suggested next charter:** os grupos "Etapa concluída" e "Falhas", ainda sem e-mail de evento exercitado.

![E-mail HTML com o rodapé corrigido](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-event-email-lands-on-work-01-email-html.png)

![Trabalho aberto pelo e-mail](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-event-email-lands-on-work-02-trabalho-aberto.png)

### CH-switches-keyboard-screen-reader — Lia

- **Ran:** 13:45 → 13:51 (box respeitado)
- **Findings:**
  - Depois de enviar o endereço com Enter, o foco vai para "Enviamos um link…" e o Tab seguinte chega ao primeiro interruptor (verificado).
  - Com o geral desligado, a página diz "Nenhum e-mail será enviado enquanto as notificações estiverem desligadas." e os grupos ficam desabilitados com as escolhas guardadas ("Falhas" desligado continua desligado depois de desativar pelo rodapé) (verificado).
  - Desativação pelo rodapé, sem login e só com teclado: a página final explica e oferece "Ir para Notificações" (verificado). Sem sessão, porém, esse link cai em "Sua sessão expirou" (re-found).
  - Novo: toda vez que a página Notificações abre, o foco pula para o parágrafo de estado (`p tabindex=-1`) e o leitor começa no meio da página (Friction).
- **Bugs filed/updated:** BUG-20261130-focus-lost-after-saving-address → verified; BUG-20261130-general-off-still-promises-emails → verified; BUG-20261130-unsubscribe-done-page-dead-end → verified; BUG-20261130-signed-out-link-says-session-expired → re-found; BUG-20261130-notifications-page-steals-focus-on-load → novo
- **Scenarios settled:** group-switch-persists → pass; unsubscribe-from-footer → pass
- **Paper cuts:** os grupos desabilitados ainda aparecem marcados (cinza). Está correto (a escolha é guardada), mas pode confundir (dull).
- **Surprises:** a correção do foco criou o roubo de foco no carregamento.
- **Suggested next charter:** a mesma jornada com NVDA ou Orca.

![Geral desligado, com o contorno de foco no estado logo após recarregar](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-switches-keyboard-screen-reader-01-geral-desligado.png)

![Página final da desativação](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-switches-keyboard-screen-reader-02-desativadas.png)

### CH-confirmation-garbage-input — Marina

- **Ran:** 13:45 → 13:46 (box respeitado)
- **Findings:** 255, 256 e 300 caracteres mostram "Informe um e-mail válido", com o texto preservado e nenhum envio; 254 caracteres são aceitos e enviam. "marina", "marina@exemplo" e "marina @exemplo.com" continuam recusados.
- **Bugs filed/updated:** BUG-20261130-address-over-254-generic-error → verified
- **Scenarios settled:** invalid-address-rejected → pass (fixed, retest pass)
- **Paper cuts:** nenhum.
- **Surprises:** nenhuma.
- **Suggested next charter:** Paste Tour com endereços com acento ou IDN.

![255 caracteres recusados com a mensagem de formato](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-confirmation-garbage-input-01-255-caracteres.png)

### CH-register-confirm-address — Bruno

- **Ran:** 13:46 e 13:54 (box respeitado)
- **Findings:**
  - Em 375 px a trilha fica numa segunda linha e os botões viram "IA" e "E-mail" com ícone; os nomes acessíveis continuam "Contas de IA" e "Notificações". Em 1366 px os botões ganharam ícone e o resto não mudou (verificado).
  - Cadastro, confirmação, recarga e troca de endereço passam.
- **Bugs filed/updated:** BUG-20261130-phone-header-breadcrumb-collapsed → verified
- **Scenarios settled:** register-and-confirm-address → pass; change-confirmed-address → pass
- **Paper cuts:** no celular, o botão diz "E-mail" e a página se chama "Notificações" (dull).
- **Surprises:** nenhuma.
- **Suggested next charter:** nenhum novo.

![Cabeçalho em 375 px](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-register-confirm-address-01-cabecalho-375.png)

![Cabeçalho em 1366 px](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-register-confirm-address-02-cabecalho-1366.png)

![Confirmado depois de recarregar](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-register-confirm-address-03-confirmado.png)

![Troca pendente](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-register-confirm-address-04-troca-pendente.png)

### CH-confirmation-interrupted-return — Caio

- **Ran:** 13:48 → 13:49 (box respeitado)
- **Findings:**
  - Link substituído: "Este link expirou ou não é válido" com "Enviar novo link".
  - Sem sessão, o link de confirmação leva a `/login?erro=confirmacao_email&next=…` com "Entre com o GitHub para confirmar este endereço de e-mail."; com a sessão aberta, o `next` confirma em 375 px.
- **Bugs filed/updated:** BUG-20261130-signed-out-link-says-session-expired → corrigido neste caminho (fica open por causa do re-found da desativação)
- **Scenarios settled:** expired-or-replaced-link → pass; confirm-link-signed-out → blocked-verify (o login real pelo GitHub fica com uma pessoa)
- **Paper cuts:** nenhum.
- **Surprises:** nenhuma.
- **Suggested next charter:** login real pelo GitHub a partir do link.

![Link substituído](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-confirmation-interrupted-return-01-link-substituido.png)

![Login com a mensagem de confirmação](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-confirmation-interrupted-return-02-sem-login.png)

### CH-delivery-failure-date — Caio

- **Ran:** 13:49 → 13:52 (box respeitado)
- **Findings:** com o worker usando uma chave recusada, o aviso diz "O último e-mail não foi entregue em 30/11/2026 13:49. Confira se o endereço está correto e tente novamente.", e o bloco pendente troca "Enviamos…" por "O envio do link não foi confirmado. Confira o endereço e peça um novo link.". Com a chave certa, o envio seguinte foi entregue, o aviso sumiu e o bloco voltou a "Enviamos um link…".
- **Bugs filed/updated:** BUG-20261130-failure-notice-without-next-step → verified
- **Scenarios settled:** delivery-failure-notice → pass (fixed, retest pass)
- **Paper cuts:** o aviso ainda só aparece depois de recarregar (dull, já registrado).
- **Surprises:** nenhuma. O fuso não foi retestado; a correção não mexeu na data.
- **Suggested next charter:** falha temporária com as três tentativas reais.

![Aviso com próximo passo](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-delivery-failure-date-01-aviso.png)

![Aviso some depois da entrega](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-delivery-failure-date-02-aviso-some.png)

### CH-unsubscribe-from-phone — Davi

- **Ran:** 13:53 → 13:54 (box respeitado)
- **Findings:** em 375 px, a página final traz o texto e o botão "Ir para Notificações", que cabem. Recarregar o link pergunta de novo. Depois de religar no laptop, o mesmo link pergunta e desliga ao confirmar.
- **Bugs filed/updated:** BUG-20261130-unsubscribe-done-page-dead-end → verified
- **Scenarios settled:** unsubscribe-link-after-reenable → pass (fixed, retest pass)
- **Paper cuts:** nenhum.
- **Surprises:** nenhuma.
- **Suggested next charter:** nenhum novo.

![Página final em 375 px](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-unsubscribe-from-phone-01-desativadas-375.png)

![Notificações em 375 px com o geral desligado](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-unsubscribe-from-phone-02-pagina-375.png)

### CH-signed-out-return-canary — Caio (jornada vizinha)

- **Ran:** 13:50 → 13:51 (box de 30 min respeitado)
- **Findings:** sem sessão, um projeto, Notificações, Contas de IA e a lista de projetos continuam levando a `/login?erro=sessao_expirada&next=<página>` com "Sua sessão expirou…". Só o link de confirmação usa a mensagem nova. Com a sessão aberta, a página pedida abre. No cabeçalho do projeto, "Contas de IA" e "Notificações" levam às páginas certas, e o voltar funciona.
- **Bugs filed/updated:** nenhum
- **Scenarios settled:** AUTH-private-page-asks-login-with-reason → pass
- **Paper cuts:** quem nunca entrou também lê "Sua sessão expirou". O comportamento é anterior a esta branch e continua igual; registrado só em Learnings.
- **Surprises:** nenhuma.
- **Suggested next charter:** nenhum.

![Projeto aberto sem sessão](../evidence/2026-11-30-notificacoes-por-email-rodada-2/CH-signed-out-return-canary-01-projeto-sem-sessao.png)

#### Passo 5 — lentes experienciais

Re-caminhada comprimida (cerca de 10 min) das duas jornadas com mais mudança nesta correção, `J-notification-preferences-control` e `J-notification-address-confirmation`:

| Lente | Preferências | Confirmação |
|---|---|---|
| Usabilidade | pass | pass |
| Acessibilidade | friction (foco pula no carregamento) | friction (mesmo bug) |
| Desempenho percebido | pass | pass |
| Compatibilidade | pass (375 px) | pass (cabeçalho em 375 px) |
| Recuperação de erro | pass (aviso com próximo passo) | pass |
| Paridade com produção | friction (Resend falso) | friction (login por cookie) |


## What Was Fixed

Esta rodada não corrigiu nada (Passo 7 pulado por instrução). As correções retestadas vieram de outra sessão, sem commit; não há SHA.

## Paper Cuts

| Persona | Where (journey/step) | Felt | Sharpness | Outcome |
|---|---|---|---|---|
| Lia | J-notification-preferences-control passo 1 | "Os grupos desligados continuam marcados, só que cinza" | dull | watching |
| Bruno | cabeçalho do projeto em 375 px | "O botão diz E-mail e a página se chama Notificações" | dull | watching |
| Caio | J-return-after-signed-out | "Nunca entrei aqui e diz que a sessão expirou" (anterior à branch) | dull | watching |
| Caio | J-notification-preferences-control, aviso de falha | "Só vejo a falha quando recarrego" (da rodada 1) | dull | watching |

## Runtime Errors Observed

- Nenhum erro no servidor nem nos workers, além do 401 provocado de propósito no CH-delivery-failure-date. O overlay de hidratação causado pelo agent-browser (visto na rodada 1) não foi tratado como erro do produto.

## Human Verifications Needed

- [ ] **Login real a partir do link (linha 8):** num navegador sem sessão, abrir o link de confirmação recebido. Deve aparecer "Entre com o GitHub para confirmar este endereço de e-mail.". Entrar pelo GitHub, voltar ao link e ver "E-mail confirmado".
- [ ] **Caixa de entrada real** (NOTI-real-inbox-delivery, da rodada 1, fora desta matriz): continua pendente com as instruções do relatório da rodada 1.

## Decisions for a Human

Por instrução, nenhuma correção foi feita nesta rodada. Os dois bugs abertos são Friction e ficam para a sessão de correção:

### Foco pula para o estado ao abrir Notificações (BUG-20261130-notifications-page-steals-focus-on-load)
- What's broken: ao abrir a página, o foco vai para o parágrafo de estado e o leitor pula o título, a explicação e o campo.
- Options: 1. Mover o foco para o estado só depois de uma ação da pessoa (enviar endereço, pedir novo link). 2. Manter o foco no carregamento só quando a página abre logo após uma ação, por exemplo vindo da confirmação.
- Recommendation: opção 1, com teste de componente que confira o foco no carregamento e depois do envio.

### "Sua sessão expirou" para quem chega pela página de desativação (BUG-20261130-signed-out-link-says-session-expired, re-found)
- What's broken: "Ir para Notificações", na página aberta pelo rodapé sem sessão, leva ao login com "Sua sessão expirou".
- Options: 1. Fazer o link usar o mesmo caminho de "entre para continuar" da confirmação, com outro texto ("Entre com o GitHub para ver suas notificações."). 2. Aceitar como está.
- Recommendation: opção 1, que é pequena e segue a correção já feita para o link de confirmação.

## Learnings

- A correção de foco moveu o foco também no carregamento. Ao retestar uma correção de foco, conferir sempre o carregamento frio além da ação.
- As correções vieram sem commit e sem atualização do registro de bugs. A rodada marcou `verified` pela re-caminhada e registrou "sem commit" no lugar do SHA.
- Todas as páginas privadas mostram "Sua sessão expirou" para quem nunca entrou, comportamento anterior à branch. Candidato a uma Issue separada.

## Final Status

- **Exit gate (full automated suite):** rodado depois das sessões:
  - `pnpm --dir packages/api test` → `Tests  1115 passed (1115)` (exit 0)
  - `pnpm --dir packages/api test:integration`, 1ª execução → `Test Files  1 failed | 305 passed | 2 skipped (308)` · `Tests  1 failed | 1262 passed | 5 skipped (1268)` (exit 1). A falha: `test/plan-run-resume.test.ts > V-06n … AssertionError: expected [ …(3) ] to deeply equal [ …(2) ]`.
  - o mesmo arquivo isolado, 2 vezes → `Tests  3 passed (3)` nas duas
  - `pnpm --dir packages/api test:integration`, execução completa de confirmação → `Test Files  306 passed | 2 skipped (308)` · `Tests  1263 passed | 5 skipped (1268)` (exit 0)
  - `pnpm --dir apps/web test` → `Test Files  153 passed (153)` · `Tests  828 passed (828)` (exit 0)
  - `pnpm typecheck` → exit 0 · `pnpm lint` → exit 0
  - A V-06n é intermitente e mexe no plano de execução, cujos serviços (`planRunPauser`, `planRunStep`) esta branch alterou para registrar avisos. Encaminhar ao gate de higiene de testes (`agent-output-audit`); não foi investigada nesta rodada.
- **Issues by user impact (abertos):** Blocks-Completion 0 · Data-Loss 0 · Trust-Damage 0 · Friction 2 · Cosmetic 0. 7 dos 8 bugs da rodada 1 estão `verified`. O de "sessão expirou" foi corrigido no link de confirmação e reencontrado na página de desativação. 1 bug novo (foco no carregamento).
- **Coverage:** 12 linhas, 4 jornadas (3 tocadas + 1 vizinha), 8 charters: 6 Fixed, 5 Pass, 1 Blocked (needs human verify). Continuam fora: os grupos "Etapa concluída" e "Falhas" no e-mail de evento, a caixa de entrada real e o login real pelo GitHub.
- **Paridade:** a mesma da rodada 1. Resend falso, login por cookie semeado, GitHub falso, agente roteirizado e `next dev`.
- **Verdict:** ready with blocked items — os bugs da rodada 1 que afetavam o resultado estão corrigidos e verificados. Falta uma pessoa fazer o login real pelo GitHub a partir do link (linha 8). Os dois Friction abertos (foco no carregamento e "sessão expirou" vindo da desativação) e a V-06n intermitente devem ser tratados antes do merge, mas não bloqueiam pela régua de impacto.
