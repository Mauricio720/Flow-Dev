# QA Run Report — 2026-11-30 — notificacoes-por-email rodada 1

- **Scope:** branch `flow/issue-32` (Issue #32, notificações por e-mail), só mudanças não commitadas sobre `main` (79b273c): botão Notificações no cabeçalho do projeto, página `/settings/notifications`, páginas de confirmação e de desativação, e-mails de confirmação e de etapa enviados pelo worker.
- **Cadence tier:** targeted
- **Build:** `79b273c` + árvore de trabalho não commitada · **Environment:** `next dev` em http://127.0.0.1:3100 com o banco descartável `flow_dev_e2e`, GitHub falso (3199), Resend falso (3198, caixa lida em `GET /__emails`), worker de sessões com agente roteirizado e worker de notificações. Desvios de paridade listados em Final Status.
- **Started:** 2026-11-30 · **Status:** closed

## Personas

| Persona | Base | Device / Network / Locale | Sessions |
|---|---|---|---|
| Marina | Power User | laptop / wifi-fast / pt-BR | CH-event-email-lands-on-work, CH-confirmation-garbage-input |
| Bruno | Casual User | laptop / wifi-fast / pt-BR | CH-register-confirm-address |
| Caio | Recovering User | laptop / flaky / pt-BR | CH-confirmation-interrupted-return, CH-delivery-failure-date |
| Lia | Accessibility-Reliant | laptop / wifi-fast / pt-BR, teclado + árvore de acessibilidade | CH-switches-keyboard-screen-reader |
| Davi | Mobile User | phone-small 375 px / 4g / pt-BR | CH-unsubscribe-from-phone |

## Flows in Scope

- `J-work-stage-email-alert` — ser avisado por e-mail e voltar ao trabalho (`../journeys/J-work-stage-email-alert.md`)
- `J-notification-address-confirmation` — cadastrar e confirmar o e-mail de notificações (`../journeys/J-notification-address-confirmation.md`)
- `J-notification-preferences-control` — escolher quais avisos receber e parar de recebê-los (`../journeys/J-notification-preferences-control.md`)

## Session Matrix & Results

| # | Charter | Journey / Scenario | Persona | Tour | Status | Issue | Fix commit |
|---|---|---|---|---|---|---|---|
| 1 | CH-event-email-lands-on-work | J-work-stage-email-alert / NOTI-waiting-email-opens-work | Marina | Feature Tour | Pass |  | |
| 2 | CH-event-email-lands-on-work | J-work-stage-email-alert / NOTI-resolved-before-delay-no-email | Marina | Feature Tour | Pass |  | |
| 3 | CH-event-email-lands-on-work | J-work-stage-email-alert / NOTI-group-off-suppresses-event | Marina | Feature Tour | Pass |  | |
| 4 | CH-event-email-lands-on-work | J-work-stage-email-alert / NOTI-email-content-metadata-only | Marina | Feature Tour | Blocked (human decision) | BUG-20261130-email-footer-links-run-together | |
| 5 | CH-event-email-lands-on-work | J-work-stage-email-alert / NOTI-stage-transition-unchanged | Marina | Feature Tour | Pass |  | |
| 6 | CH-event-email-lands-on-work | J-work-stage-email-alert / NOTI-real-inbox-delivery | Marina | Feature Tour | Blocked (needs human verify) |  | |
| 7 | CH-register-confirm-address | J-notification-address-confirmation / NOTI-register-and-confirm-address | Bruno | Feature Tour | Pass | BUG-20261130-phone-header-breadcrumb-collapsed; BUG-20261130-focus-lost-after-saving-address | |
| 8 | CH-register-confirm-address | J-notification-address-confirmation / NOTI-change-confirmed-address | Bruno | Feature Tour | Pass |  | |
| 9 | CH-register-confirm-address | J-notification-address-confirmation / NOTI-server-without-email-config | Bruno | Feature Tour | Pass |  | |
| 10 | CH-confirmation-interrupted-return | J-notification-address-confirmation / NOTI-expired-or-replaced-link | Caio | Interrupt Tour | Pass |  | |
| 11 | CH-confirmation-interrupted-return | J-notification-address-confirmation / NOTI-confirm-link-signed-out | Caio | Interrupt Tour | Blocked (needs human verify) | BUG-20261130-signed-out-link-says-session-expired | |
| 12 | CH-switches-keyboard-screen-reader | J-notification-preferences-control / NOTI-group-switch-persists | Lia | Feature Tour | Pass | BUG-20261130-general-off-still-promises-emails | |
| 13 | CH-switches-keyboard-screen-reader | J-notification-preferences-control / NOTI-unsubscribe-from-footer | Lia | Feature Tour | Pass | BUG-20261130-unsubscribe-done-page-dead-end | |
| 14 | CH-delivery-failure-date | J-notification-preferences-control / NOTI-delivery-failure-notice | Caio | Locale Tour | Pass | BUG-20261130-failure-notice-without-next-step | |
| 15 | CH-confirmation-garbage-input | J-notification-address-confirmation / NOTI-invalid-address-rejected | Marina | Garbage Tour | Blocked (human decision) | BUG-20261130-address-over-254-generic-error | |
| 16 | CH-confirmation-garbage-input | J-notification-address-confirmation / NOTI-confirmation-resend-limit | Marina | Garbage Tour | Pass |  | |
| 17 | CH-unsubscribe-from-phone | J-notification-preferences-control / NOTI-unsubscribe-link-after-reenable | Davi | Back-Button Tour | Pass | BUG-20261130-unsubscribe-done-page-dead-end | |
| 18 | CH-unsubscribe-from-phone | J-notification-preferences-control / NOTI-unsubscribe-from-footer | Davi | Back-Button Tour | Pass | BUG-20261130-unsubscribe-done-page-dead-end | |

Status legend: `Pending | Pass | Fixed | Skipped | Blocked (needs human verify) | Blocked (human decision)`

## Session Debriefs

### CH-event-email-lands-on-work — Marina

- **Ran:** 12:47 → 12:58 (box de 90 min respeitado; encerrado cedo porque a seed de publicação não abriu a etapa)
- **Findings:**
  - O aviso EV-02 ("o agente fez uma pergunta") chegou uma vez, cerca de 2 min 10 s depois da pergunta, só com o projeto, a Issue, o que aconteceu, o que fazer, o botão e o rodapé. Nenhum texto do agente. "Abrir o trabalho" abriu a tela certa, com a sessão em "Precisa de você".
  - No HTML, o rodapé junta os dois links: "NotificaçõesDesativar estes e-mails" (Friction; um toque no lugar errado desativa os avisos).
  - Pergunta respondida em 6 s (e o pedido de comando aprovado em 3 s): nenhum e-mail daquela ocorrência. Grupo "Esperando você" desligado: nenhum e-mail.
  - Não houve segundo e-mail da mesma ocorrência até 12:58, quando ela foi ignorada (abandono).
- **Bugs filed/updated:** BUG-20261130-email-footer-links-run-together
- **Scenarios settled:** waiting-email-opens-work → pass; resolved-before-delay-no-email → pass; group-off-suppresses-event → pass; email-content-metadata-only → fail; stage-transition-unchanged → pass (só a sessão da execução direta); real-inbox-delivery → blocked-verify
- **Paper cuts:** a linha do evento começa em minúscula ("o agente fez uma pergunta") e fica solta no corpo (dull). O e-mail de confirmação não diz que o link vale 24 h nem o que fazer se a pessoa não pediu o cadastro (dull).
- **Surprises:** na seed de publicação (review aprovada), a tela do trabalho não mostrou as abas de etapa. Por isso os grupos "Etapa concluída" e "Falhas" ficaram sem e-mail de evento nesta rodada.
- **Suggested next charter:** um evento de "Etapa concluída" (EV-08 ou EV-10) e um de "Falhas" (EV-15 ou EV-16), com uma seed que aceite a review antes da publicação.

![E-mail HTML do aviso de pergunta](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-event-email-lands-on-work-02-email-html.png)

![Trabalho aberto pelo botão do e-mail](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-event-email-lands-on-work-03-trabalho-aberto.png)

### CH-register-confirm-address — Bruno

- **Ran:** 12:53 → 12:55, e 13:03 para o servidor sem envio (box de 60 min respeitado)
- **Findings:**
  - Do cabeçalho do projeto até "E-mail confirmado": o e-mail de confirmação saiu em 3,8 s, o link confirmou, a página recarregada mostrou o endereço e os quatro interruptores ligados, e o mesmo link usado de novo foi recusado.
  - Trocar o endereço deixa o novo pendente com "Até a confirmação, os e-mails continuam indo para bruno@empresa.com.", inclusive depois de recarregar.
  - Servidor sem `RESEND_API_KEY`/`NOTIFICATION_EMAIL_FROM`: aviso "O envio de e-mails não está configurado neste servidor", campo e botões desabilitados, projeto continua abrindo.
  - Em 375 px, o cabeçalho do projeto espreme a trilha até "\" (Friction).
- **Bugs filed/updated:** BUG-20261130-phone-header-breadcrumb-collapsed
- **Scenarios settled:** register-and-confirm-address → pass; change-confirmed-address → pass; server-without-email-config → pass
- **Paper cuts:** depois de confirmar, o campo fica vazio (placeholder "voce@exemplo.com") ao lado de "Trocar e-mail" (dull). Os interruptores têm cara de caixa de seleção (dull). Com o servidor sem envio, o bloco ainda diz "os e-mails continuam indo para bruno@empresa.com" (dull).
- **Surprises:** nenhuma.
- **Suggested next charter:** conferir no Resend falso que um aviso de etapa durante a troca vai para o endereço antigo (REQ-004 lido só pela tela).

![Cabeçalho do projeto em 375 px](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-register-confirm-address-02-cabecalho-375.png)

![Confirmado depois de recarregar](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-register-confirm-address-06-recarregado.png)

![Troca pendente](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-register-confirm-address-07-troca-pendente.png)

![Servidor sem envio configurado](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-register-confirm-address-08-sem-envio-configurado.png)

### CH-confirmation-interrupted-return — Caio

- **Ran:** 12:55 → 12:57 (box de 60 min respeitado)
- **Findings:**
  - Link substituído por um mais novo e token alterado: "Este link expirou ou não é válido" com "Enviar novo link". O botão manda outro link, que chega.
  - Sem login, o link leva ao login com `next` guardando o token, mas a tela diz "Sua sessão expirou" (Friction). Com a sessão aberta, o link confirma em 375 px.
- **Bugs filed/updated:** BUG-20261130-signed-out-link-says-session-expired
- **Scenarios settled:** expired-or-replaced-link → pass; confirm-link-signed-out → blocked-verify (o login real pelo GitHub fica com uma pessoa)
- **Paper cuts:** depois de "Enviar novo link" na página de link inválido, o título "Este link expirou ou não é válido" continua acima de "Enviamos um link…" (dull).
- **Surprises:** nenhuma. O vencimento de 24 h e as duas abas (B-08) não foram exercitados; B-08 equivale ao link substituído.
- **Suggested next charter:** login real pelo GitHub a partir do link, no celular.

![Link substituído](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-confirmation-interrupted-return-01-link-substituido.png)

![Login a partir do link, sem sessão](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-confirmation-interrupted-return-02-sem-login.png)

### CH-switches-keyboard-screen-reader — Lia

- **Ran:** 12:54 → 12:59 (box de 60 min respeitado)
- **Findings:**
  - Campo, botões e interruptores têm nome acessível. Os interruptores são `input type=checkbox role=switch`, mudam com Espaço, têm contorno de foco de 2 px, e a escolha sobrevive à recarga.
  - Os estados "Enviamos um link…" e "Notificações desativadas" são anunciados (`role=status`).
  - Depois de enviar o endereço, o foco cai no `body` (Friction).
  - Com o geral desligado, a página diz "Os e-mails serão enviados para …" e mostra os grupos ligados (Trust-Damage).
  - "Desativar estes e-mails" pelo rodapé, sem login e só com teclado: "Notificações desativadas". O geral fica desligado e os grupos mantêm a escolha anterior ("Falhas" desligado). Sem token ou com token alterado: "Este link expirou ou não é válido".
- **Bugs filed/updated:** BUG-20261130-focus-lost-after-saving-address; BUG-20261130-general-off-still-promises-emails; BUG-20261130-unsubscribe-done-page-dead-end
- **Scenarios settled:** group-switch-persists → pass; unsubscribe-from-footer → pass
- **Paper cuts:** a página de desativação não tem marca nem explicação (registrado no bug da página final).
- **Surprises:** nenhum leitor de tela real foi usado; a verificação foi pela árvore de acessibilidade do Chromium e pelo foco.
- **Suggested next charter:** a mesma jornada com NVDA ou Orca de verdade.

![Pergunta da desativação](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-switches-keyboard-screen-reader-02-desativar-pergunta.png)

![Desativadas](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-switches-keyboard-screen-reader-03-desativadas.png)

### CH-delivery-failure-date — Caio

- **Ran:** 12:59 → 13:02 (box de 30 min respeitado)
- **Findings:**
  - Com o worker usando uma chave recusada (401, definitiva), "O último e-mail não foi entregue em 30/11/2026 12:59" aparece depois de recarregar. Em Asia/Tokyo, a mesma falha aparece como "01/12/2026 00:59", no fuso do navegador.
  - Com a chave certa, o envio seguinte foi entregue e o aviso sumiu.
  - O aviso não diz o que fazer e convive com "Enviamos um link de confirmação…" (Friction).
  - Sem rede, o interruptor volta ao estado anterior e aparece "Não foi possível atualizar as notificações. Tente de novo."; a recarga confirma que nada mudou.
- **Bugs filed/updated:** BUG-20261130-failure-notice-without-next-step
- **Scenarios settled:** delivery-failure-notice → pass
- **Paper cuts:** o aviso só aparece depois de recarregar (dull; a página não se atualiza sozinha).
- **Surprises:** nenhuma. As três tentativas temporárias (1 min + 5 min) não foram exercitadas.
- **Suggested next charter:** falha temporária (429) com as três tentativas reais.

![Aviso de falha](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-delivery-failure-date-01-aviso.png)

![Mesmo aviso em Asia/Tokyo](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-delivery-failure-date-02-toquio.png)

![Aviso sumiu após entrega](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-delivery-failure-date-03-aviso-some.png)

![Interruptor sem rede](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-delivery-failure-date-04-offline.png)

### CH-confirmation-garbage-input — Marina

- **Ran:** 12:56 → 12:58 (box de 30 min respeitado)
- **Findings:**
  - Sem domínio, sem ponto no domínio, com "@@" e com espaço no meio: "Informe um e-mail válido", o texto continua no campo, nenhum envio.
  - 255 e 256 caracteres: erro genérico "Não foi possível atualizar as notificações. Tente de novo." em vez de "Informe um e-mail válido" (Friction; contraria a REQ-005). 254 caracteres: aceito.
  - "  Marina.Garbage@Exemplo.COM  " é guardado como `marina.garbage@exemplo.com`. Dois cliques seguidos geram um só e-mail.
  - O limite recusa com "Muitos envios. Tente de novo em alguns minutos" a partir do 5º pedido visível. O clique duplo ou a tentativa de 255 caracteres provavelmente entraram na conta. Os pedidos recusados não enviam nada.
- **Bugs filed/updated:** BUG-20261130-address-over-254-generic-error
- **Scenarios settled:** invalid-address-rejected → fail; confirmation-resend-limit → pass
- **Paper cuts:** "Muitos envios…" aparece junto com "Enviamos um link…" (dull).
- **Surprises:** `<script>@x.com` é aceito e enviado. A regra da §7 aceita esse formato; um Resend real deve recusar o envio, e isso levaria ao aviso de falha.
- **Suggested next charter:** colar endereços com acentos ou IDN (Paste Tour).

![Endereço inválido](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-confirmation-garbage-input-01-invalido.png)

![Erro genérico com 255 caracteres](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-confirmation-garbage-input-02-255-caracteres.png)

![Limite de envios](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-confirmation-garbage-input-03-limite.png)

### CH-unsubscribe-from-phone — Davi

- **Ran:** 12:58 → 12:59 (box de 30 min respeitado)
- **Findings:**
  - Em 375 px, a pergunta e o botão cabem. Confirmar leva a "Notificações desativadas".
  - O voltar leva a `about:blank` (página aberta direto do e-mail). Avançar ou recarregar o link pergunta de novo e não desativa sozinho.
  - Depois de religar no laptop, o mesmo link pergunta outra vez e desliga ao confirmar (B-06).
  - A página final não tem caminho de volta nem forma de desfazer (Friction).
- **Bugs filed/updated:** BUG-20261130-unsubscribe-done-page-dead-end; BUG-20261130-general-off-still-promises-emails (visto de novo)
- **Scenarios settled:** unsubscribe-link-after-reenable → pass; unsubscribe-from-footer → pass
- **Paper cuts:** nenhum além do bug.
- **Surprises:** nenhuma. Rede 4G não simulada.
- **Suggested next charter:** abrir "Abrir o trabalho" no celular, sem sessão.

![Pergunta em 375 px](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-unsubscribe-from-phone-01-pergunta-375.png)

![Desativadas em 375 px](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-unsubscribe-from-phone-02-desativadas-375.png)

![Página Notificações em 375 px com o geral desligado](../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-unsubscribe-from-phone-03-pagina-375.png)

#### Passo 5 — lentes experienciais

Re-caminhadas comprimidas (cerca de 15 min, não 45) das duas jornadas com a maior superfície alterada, `J-notification-address-confirmation` e `J-notification-preferences-control`:

| Lente | Confirmação | Preferências |
|---|---|---|
| Usabilidade | friction (campo vazio após confirmar; erro genérico em 255+) | friction (geral desligado ainda promete e-mails; página final sem saída) |
| Acessibilidade | friction (foco perdido após enviar) | pass (nomes, Espaço, foco visível, `role=status`) |
| Desempenho percebido | pass (confirmação em 3,8 s; salvar sem espera perceptível) | pass |
| Compatibilidade | friction (cabeçalho do projeto em 375 px) | pass (375 px cabe) |
| Recuperação de erro | pass (link inválido oferece novo link) | friction (aviso de falha sem próximo passo); sem rede: pass |
| Paridade com produção | friction (Resend falso, login por cookie) | friction (Resend falso) |


## What Was Fixed

Nada. Por instrução desta rodada, o Passo 7 (correção) foi pulado; os achados ficam no registro de bugs para outra sessão corrigir.

## Paper Cuts

| Persona | Where (journey/step) | Felt | Sharpness | Outcome |
|---|---|---|---|---|
| Bruno | J-notification-address-confirmation passo 4 | "Já confirmei, por que o campo está vazio?" | dull | watching |
| Bruno | J-notification-address-confirmation, servidor sem envio | "Diz que não envia, mas que os e-mails continuam indo para o endereço antigo?" | dull | watching |
| Caio | J-notification-address-confirmation passo 3 | "Pedi outro link e o título ainda diz que o link é inválido" | dull | watching |
| Caio | J-notification-preferences-control, aviso de falha | "Só vejo a falha quando recarrego" | dull | watching |
| Marina | J-notification-address-confirmation passo 2 | "Duas mensagens ao mesmo tempo: muitos envios e enviamos um link" | dull | watching |
| Marina | J-work-stage-email-alert passo 3 | "A linha do que aconteceu começa em minúscula, solta" | dull | watching |
| Marina | e-mail de confirmação | "Não diz quanto tempo o link vale nem o que fazer se eu não pedi" | dull | watching |

## Runtime Errors Observed

- Overlay de desenvolvimento do Next ("Open issues overlay") na tela do trabalho: um aviso de hidratação causado pelos atributos `data-__ab-ci` que o próprio agent-browser injeta. Artefato do driver, não do produto; não registrado como bug.
- Nenhum erro no log do servidor nem do worker de notificações durante as sessões, além do 401 provocado de propósito no CH-delivery-failure-date.

## Human Verifications Needed

- [ ] **Caixa de entrada real (linha 6):** configurar `RESEND_API_KEY` e `NOTIFICATION_EMAIL_FROM` com domínio verificado, cadastrar e confirmar um endereço real em `/settings/notifications` e provocar uma pergunta do agente num trabalho. Sem responder, esperar 2 min. O e-mail deve chegar no cliente com o assunto "Flow Dev · #N Título: o agente fez uma pergunta", o rodapé legível e "Abrir o trabalho" abrindo a tela certa.
- [ ] **Login real a partir do link (linha 11):** num navegador sem sessão, abrir o link de confirmação recebido e entrar pelo GitHub. Depois do login, a pessoa deve voltar ao link e ver "E-mail confirmado".

## Decisions for a Human

Por instrução desta rodada, nenhuma correção foi feita. As duas linhas `Blocked (human decision)` seguem o mapeamento do `README.md`: falha não corrigida, com bug aberto para a sessão de correção.

### Endereço com mais de 254 caracteres recebe erro genérico (BUG-20261130-address-over-254-generic-error)
- What's broken: com 255+ caracteres aparece "Não foi possível atualizar as notificações. Tente de novo." em vez de "Informe um e-mail válido" (REQ-005).
- Why not auto-fixed: o Passo 7 foi pulado por instrução; outra sessão corrige.
- Options: 1. Validar o tamanho no cliente e no schema antes de chamar o servidor, devolvendo a mensagem de formato. 2. Traduzir o erro de validação do servidor para a mensagem de formato.
- Recommendation: opção 1, com teste de componente e do schema para 254 e 255 caracteres.

### Rodapé do e-mail com links colados (BUG-20261130-email-footer-links-run-together)
- What's broken: no HTML, "NotificaçõesDesativar estes e-mails" aparece como uma palavra só.
- Why not auto-fixed: Passo 7 pulado por instrução.
- Options: 1. Um parágrafo por link no rodapé. 2. Um separador " · " entre os links.
- Recommendation: opção 1, que fica mais fácil de tocar no celular, com um teste do HTML gerado.

### Geral desligado ainda promete e-mails (BUG-20261130-general-off-still-promises-emails)
- What's broken: com o interruptor geral desligado, a página diz "Os e-mails serão enviados para …" e mostra os grupos ligados.
- Options: 1. Trocar o texto de estado quando o geral estiver desligado ("Nenhum e-mail será enviado enquanto as notificações estiverem desligadas"). 2. Desabilitar os grupos visualmente, mantendo as escolhas guardadas.
- Recommendation: 1 e 2 juntos; a spec manda manter os grupos para quando ela religar, e as duas coisas são compatíveis.

## Learnings

- O ambiente E2E serve para QA manual com um script que sobe o `next dev` em 3100, o GitHub e o Resend falsos e os dois workers (feito fora do repositório, em `/tmp/qa-noti`). Vale virar um comando do projeto (`e2e:serve`) para as próximas rodadas.
- A seed `seedApprovedReviewCycle` não basta para abrir a etapa de publicação desde a aceitação obrigatória da review (edc2179). A próxima rodada precisa de uma seed com a review aceita para cobrir "Etapa concluída" e "Falhas".
- O `role=switch` em `input type=checkbox` aparece como caixa de seleção na tela; a árvore de acessibilidade está correta.
- A matriz carregou bugs em linhas `Pass` quando o achado não invalida o observável esperado do cenário. Assim os bugs ficam ligados ao tracker sem inflar as falhas.

## Final Status

- **Exit gate (full automated suite):** rodado depois das sessões, sobre a mesma árvore:
  - `pnpm --dir packages/api test` → `Tests  1114 passed (1114)` (exit 0)
  - `pnpm --dir packages/api test:integration` → `Test Files  306 passed | 2 skipped (308)` · `Tests  1263 passed | 5 skipped (1268)` (exit 0)
  - `pnpm --dir apps/web test` → `Test Files  151 passed (151)` · `Tests  821 passed (821)` (exit 0)
  - `pnpm typecheck` → exit 0 · `pnpm lint` → exit 0
  - Playwright: `e2e/notifications.spec.ts` (V-14) passou em 2026-11-30, antes da rodada; o e2e completo não foi rodado (pertence ao gate de feature/release).
- **Issues by user impact:** Blocks-Completion 0 · Data-Loss 0 · Trust-Damage 1 · Friction 7 · Cosmetic 0
- **Coverage:** 3 de 3 jornadas percorridas pelas personas planejadas, 7 de 7 charters, 18 linhas: 14 Pass, 2 Blocked (needs human verify), 2 Blocked (human decision). Lacunas declaradas:
  - os grupos "Etapa concluída" e "Falhas" ficaram sem e-mail de evento, porque a seed de publicação não abriu a etapa;
  - o Passo 5 foi uma re-caminhada comprimida;
  - não houve leitor de tela real nem 4G simulado.
- **Paridade:**
  - Resend falso em vez do Resend real;
  - login por cookie semeado em vez do GitHub;
  - GitHub falso;
  - agente roteirizado;
  - banco descartável `flow_dev_e2e`;
  - `next dev`, não build de produção.
- **Fidelity:** nenhum texto de avaliação entrou em campos do produto. Os endereços usados foram e-mails de pessoas fictícias.
- **Verdict:** not ready — corrigir `BUG-20261130-address-over-254-generic-error` (contraria a REQ-005), `BUG-20261130-email-footer-links-run-together` e `BUG-20261130-general-off-still-promises-emails` (Trust-Damage), e depois re-caminhar as jornadas de confirmação e de preferências. Os outros cinco são Friction e podem ir no mesmo lote.
