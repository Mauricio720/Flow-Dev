---
status: completed
title: Despacho e relevância por canal
type: backend
complexity: high
---

# Task 04: Despacho e relevância por canal

## Visão geral
O despacho passa a enviar cada entrega pelo adaptador do seu canal, com as preferências e o destino daquele canal, e a relevância ganha EV-17 a EV-21 e a regra por pedido para EV-02 no Telegram. As perguntas viram mensagens com botões e linhas em `telegram_question_messages`. A partir daqui, um evento chega ao Telegram 2 min depois.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-005 (Telegram): a entrega do Telegram segue, por si, o atraso de 2 min, o descarte, as novas tentativas (3) e o vencimento da spec de e-mail.
- REQ-020 (envio): EV-02 de pergunta gera uma mensagem e uma linha `telegram_question_messages` por pergunta; o sucesso exige todas enviadas; a nova tentativa envia só as que faltam.
- REQ-032 (despacho): a preferência do canal e do grupo, lida na hora do envio, vale para o que ainda não foi enviado.
- REQ-035 (gravação): falha definitiva do Telegram grava `last_failure_at` na linha `telegram` de `user_notification_channels`.
- §7 "Cancela se" de EV-17 a EV-21; EV-02 de pergunta no Telegram cancela quando **o pedido** deixa de estar pendente; no e-mail continua a regra da sessão.
- §20: sem configuração do Telegram, as entregas `telegram` são descartadas como `not_configured`.
- B-01, B-06. NFR-02: com o laço de 5 s, a mensagem sai entre 2 min e 2 min 15 s.
- Não muda (§9): o despacho do e-mail continua igual, salvo o texto do agente e o log com `channel`.

## Interfaces
- **Consome:** `TelegramBotClient`, `readTelegramConfig`, `buildTelegramNotice`, `buildTelegramQuestion` (task 03); `NotificationChannelPreferences` (task 01); entregas com `channel` e `content.detail` (task 02).
- **Produz:**
  - `notificationRelevance` aceitando `{ code; refs; channel }` e o adaptador de forma para itens do app (DEC-02): `isStillRelevant({ code, refs, channel }) → boolean`.
  - `channelSenders: Record<"email" | "telegram", ChannelSender>` montado no worker.
  - `TelegramSender` (`packages/api/src/infra/notifications/telegramSender.ts`) que, para EV-02 de pergunta, grava `telegram_question_messages` (`state = 'open'`, `draft = { labels: [] }`) por pergunta enviada.
  - DAO `drizzleTelegramQuestionMessagesDao.ts`: `insert`, `findById`, `findOpenByRequest`, `listOpenWithResolvedRequest(limit)`.

## Mini-tarefas

- [x] **04.1 — Relevância de EV-17 a EV-21 e de EV-02 por pedido no Telegram**
  - **Arquivos:** `packages/api/src/application/services/notifications/notificationRelevance.ts`, `notificationRelevanceCompleted.ts`, `notificationRelevanceFailures.ts`, `notificationRelevanceWaiting.ts` (alterar), `packages/api/src/infra/database/dao/notifications/drizzleNotificationRelevanceDao.ts` (alterar; se passar de 100 linhas, divida por grupo), `packages/api/test/notification-relevance-channels.test.ts` (criar)
  - **Testes:** V-04a, V-04b, V-04c, V-04d, V-04e, V-04f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-relevance-channels.test.ts test/notification-relevance-waiting.test.ts test/notification-relevance-review.test.ts test/notification-relevance-rest.test.ts` passa
- [x] **04.2 — Despacho por canal: adaptador, preferência, vínculo e configuração**
  - **Arquivos:** `packages/api/src/application/services/notifications/notificationDispatcher.ts`, `notificationDispatchChecks.ts` (alterar), `packages/api/src/infra/notifications/telegramSender.ts` (criar, só aviso), `packages/api/src/infra/database/dao/notifications/drizzleTelegramLinksDao.ts` (criar: `findByUser`), `packages/api/src/cli/notificationsWorker.ts` (alterar: monta os dois adaptadores e loga `telegram_disabled` sem configuração), `packages/api/test/notification-dispatch-channels.test.ts` (criar)
  - **Testes:** V-12c, V-10f, V-13b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-channels.test.ts test/notification-dispatch.test.ts test/notification-dispatch-retry.test.ts test/notification-dispatch-expiry.test.ts test/notification-delivery-claim.test.ts test/notification-confirmation-dispatch.test.ts test/notification-worker.test.ts` passa
- [x] **04.3 — Perguntas no Telegram, novas tentativas e falha definitiva**
  - **Arquivos:** `packages/api/src/infra/notifications/telegramSender.ts` (alterar), `telegramQuestionSending.ts` (criar), `packages/api/src/infra/database/dao/notifications/drizzleTelegramQuestionMessagesDao.ts` (criar), `notificationDispatchRetry.ts` (alterar: falha por canal), `packages/api/test/notification-dispatch-telegram.test.ts` (criar, com o servidor falso)
  - **Testes:** V-10a, V-10b, V-10c, V-10e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Siga a §16 passo 2. O despacho atual (`notificationDispatcher.ts`, checagens em `notificationDispatchChecks.ts`, tentativas em `notificationDispatchRetry.ts`) passa a escolher o adaptador por `delivery.channel`; para `telegram`, o destino é `user_telegram_links.chat_id` lido na hora (sem vínculo → `no_address`) e a preferência é a linha `telegram`. Na nova tentativa de EV-02, pule as perguntas que já têm linha em `telegram_question_messages` (unique `request_id, question_key, chat_id`). Secreta ou longa demais: só o aviso, sem linha de pergunta.

### Arquivos relevantes
- `packages/api/src/application/services/notifications/notificationDispatcher.ts`, `notificationDispatchChecks.ts`, `notificationDispatchRetry.ts`.
- `packages/api/src/infra/database/dao/notifications/drizzleNotificationRelevanceDao.ts`, `notificationCaptureRelevanceReads.ts`.
- `packages/api/src/cli/notificationsWorker.ts`: laço de 5 s.
- `packages/api/test/notification-dispatch*.test.ts`: molde e regressão.

### Arquivos afetados
- Despacho, relevância, worker, novos adaptador e DAOs do Telegram.

### Decisões relacionadas
- DEC-01 (tentativas por canal), DEC-02 (adaptador de forma para itens do app), DEC-10.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-04a: EV-17 com o ciclo ainda aprovado → relevante; publicação iniciada → descartado · relevância + Postgres.
- [x] V-04b: EV-18 com o ciclo saindo de "ressalvas" → descartado.
- [x] V-04c: EV-19 com o ciclo retomado ou encerrado → descartado.
- [x] V-04d: EV-20 e EV-21 com sessão mais nova aberta ou a sessão continuada → descartados (US-05 cen. 3).
- [x] V-04e: EV-02 do pedido A respondido, sessão ainda "perguntando" o pedido B → entrega `telegram` de A descartada; entrega `email` de A segue a regra da sessão (relevante).
- [x] V-04f: pergunta respondida na tela 1 min depois do registro → aos 2 min, nada é enviado ao Telegram (B-01).
- [x] V-12c: Ana com "Etapa concluída" desligado só na coluna Telegram → EV-08 sai por e-mail e a entrega `telegram` é descartada; desligar depois do registro e antes do envio também descarta (US-06 cen. 1, REQ-032) · despacho + Postgres + Telegram falso.
- [x] V-10f: Telegram configurado e Ana sem vínculo → entrega `telegram` termina `no_address`; sem as variáveis → `not_configured` e o worker loga `telegram_disabled` uma vez.
- [x] V-13b: suítes atuais `notification-dispatch*`, `notification-delivery-claim`, `notification-confirmation-dispatch` e `notification-worker` continuam verdes, ajustadas só para o `channel` e o texto do agente.
- [x] V-10a: `sendMessage` devolve 429 com `retry_after: 30` → entrega volta para a fila com próxima tentativa em +30 s · despacho + Telegram falso.
- [x] V-10b: 3 respostas 500 seguidas → entrega falha de vez e a linha `telegram` de Ana ganha `last_failure_at`.
- [x] V-10c: 403 (bot bloqueado) → falha na 1ª tentativa, sem nova tentativa, com `last_failure_at` (B-06).
- [x] V-10e: pedido com 2 perguntas, a 2ª mensagem recebe 500 → 1 linha `telegram_question_messages`; na nova tentativa só a 2ª é enviada e passam a existir 2 linhas e 2 mensagens no falso.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api typecheck` e `pnpm lint` sem erros.

## Registro de execução
- 04.1 — `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-relevance-channels.test.ts test/notification-relevance-waiting.test.ts test/notification-relevance-review.test.ts test/notification-relevance-rest.test.ts` — PASS (4 arquivos, 17 testes). Incluído `channel` no contrato `NotificationDelivery`, fora da lista de arquivos, porque a regra EV-02 depende do canal.
- 04.2 — `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-channels.test.ts test/notification-dispatch.test.ts test/notification-dispatch-retry.test.ts test/notification-dispatch-expiry.test.ts test/notification-delivery-claim.test.ts test/notification-confirmation-dispatch.test.ts test/notification-worker.test.ts` — PASS (7 arquivos, 19 testes). Criado também o contrato `application/database/dao/telegramLinksDao.ts` para manter o acesso ao banco atrás da camada infra.
- 04.3 — `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts` — PASS (1 arquivo, 4 testes); `pnpm --dir packages/api typecheck` — PASS. Acrescentados contratos/implementações DAO para mensagens Telegram e `setLastFailure` por canal. O falso agora atribui IDs de mensagem únicos e permite falha após envios bem-sucedidos; atualizada a expectativa do teste do cliente. O primeiro ensaio revelou um erro no uso da fila de falhas do falso, corrigido antes da execução aprovada.
- Regressão após ajustes da fila e do vínculo Telegram: 04.1 — comando acima — PASS (4 arquivos, 17 testes); 04.2 — comando acima — PASS (7 arquivos, 19 testes); `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-bot-client.test.ts` — PASS (1 arquivo, 7 testes).
- Fechamento — `pnpm lint` — PASS.

Correções de revisão, registradas em 2026-12-08 (review-002 · M-2). Os comandos abaixo foram rodados na data do registro, sobre o código já corrigido.

- review-001 · I-1 (04.3, projeto e PR no aviso): o despacho repassa `pullRequestUrl` à mensagem do Telegram. `pnpm --dir packages/api exec vitest run src/application/services/notifications/telegramMessageNotice.test.ts src/application/services/notifications/telegramMessageQuestion.test.ts` — PASS (2 arquivos, 10 testes).
- review-001 · I-3 (04.3, pergunta secreta): o envio decide pelo pedido inteiro, sem botões e sem linha em `telegram_question_messages`. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts test/notification-dispatch-channels.test.ts` — PASS (2 arquivos, 11 testes).
- review-001 · M-2 (04.3, reenvio de mensagens sem botões): o progresso do envio fica gravado na entrega, e a nova tentativa não repete mensagens secretas ou longas. Coberto pelo mesmo comando do I-3 — PASS.
- review-002 · B-1 (04.3, mensagens de cada pedido): cada pedido aberto com a sessão em "perguntando" gera o próprio item no sino e as próprias entregas. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-session.test.ts test/notification-points-session-opening.test.ts` — PASS (2 arquivos, 7 testes).
