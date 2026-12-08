---
status: completed
title: Cliente do Telegram, mensagens e servidor falso
type: backend
complexity: medium
---

# Task 03: Cliente do Telegram, mensagens e servidor falso

## Visão geral
Entrega as peças de Telegram sem estado: a configuração por variável de ambiente, o `TelegramBotClient` por `fetch` com a tradução de erros, o servidor HTTP falso usado pelos testes e pelo e2e, e as regras puras que montam o texto e os botões das mensagens. Também põe o texto do agente no e-mail. Pode rodar em paralelo com a task 02.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-020 (texto): uma mensagem por pergunta, com título do trabalho, cabeçalho, texto, opções com descrição, um botão por opção, "Outra resposta" se aceitar texto livre; na escolha múltipla, botões que marcam e desmarcam e "Confirmar".
- REQ-026 (mensagem): pedido com pergunta secreta → texto sem botões e "Pergunta sigilosa: responda no Flow Dev".
- REQ-027: mensagem acima de 4.096 caracteres → texto cortado, sem botões, com "Pergunta longa demais para o Telegram: responda no Flow Dev".
- REQ-028: e-mail e Telegram com os campos atuais do e-mail (REQ-021 da spec de e-mail) e o texto do agente cortado.
- REQ-029: permissão → título do pedido e "Decida no Flow Dev", sem botões.
- REQ-030: endereço do trabalho por extenso no texto (DEC-08, nunca botão de URL).
- §15: tradução de erros (429 `rate_limited` com `retry_after`; 5xx e rede temporários; 403 `blocked`, 401 `unauthorized`, outro 400 `rejected`, definitivos; 409 em `getUpdates` = conflito). Dados dos botões `a:<id>:<i>`, `o:<id>`, `c:<id>` com até 64 bytes.
- NFR-03/NFR-04: o token só vem de `TELEGRAM_BOT_TOKEN`, é usado só ao montar a URL e nunca aparece em log nem em erro.

## Interfaces
- **Consome:** `NotificationDetail`, `ChannelSender`, `ChannelSendFailure` (task 01); `Question` de `application/terminal/sessionInteraction.ts`; `notificationEmailEvent.ts`.
- **Produz:**
  - `readTelegramConfig(env) → { token; username; apiUrl } | null` (`TELEGRAM_API_URL` padrão `https://api.telegram.org`).
  - `TelegramBotClient` em `packages/api/src/infra/notifications/telegramBotClient.ts`: `sendMessage({ chatId, text, buttons? })`, `editMessageText({ chatId, messageId, text })`, `answerCallbackQuery({ id, text? })`, `getUpdates({ offset, timeoutSeconds })`; falhas como `TelegramClientError` com `ChannelSendFailure` ou `{ code: "conflict" }`.
  - `telegramMessage*.ts`: `buildTelegramNotice(input)`, `buildTelegramQuestion({ messageRowId, question, draft, work })`, `buildTelegramResolution(kind, answerLabel?)` → `{ text; buttons: { label; data }[][] }`.
  - `fakeTelegramServer` em `apps/web/e2e/fakeTelegram/fakeTelegramServer.ts`: `start() → { url; enqueueUpdate(update); sentMessages(); editedMessages(); failNext(method, status, body?); stop() }`.

## Mini-tarefas

- [x] **03.1 — Configuração, `TelegramBotClient`, tradução de erros e servidor falso**
  - **Arquivos:** `packages/api/src/infra/notifications/telegramConfig.ts`, `telegramBotClient.ts`, `telegramErrorTranslation.ts` (criar), `apps/web/e2e/fakeTelegram/fakeTelegramServer.ts` (criar), `packages/api/test/telegram-bot-client.test.ts` (criar), `.env.example` do pacote que já lista `RESEND_*` (alterar: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_API_URL`, com nota de um processo por bot)
  - **Testes:** V-11a, V-11b, V-11c, V-11d, V-11g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-bot-client.test.ts` passa
  - **Nota:** molde: `resendEmailSender.ts` + `resendErrorTranslation.ts` e `test/resend-email-sender.test.ts`.
- [x] **03.2 — Mensagens do Telegram: aviso, pergunta, permissão, secreta, longa e edição**
  - **Arquivos:** `packages/api/src/application/services/notifications/telegramMessageNotice.ts`, `telegramMessageQuestion.ts`, `telegramMessageResolution.ts`, `telegramCallbackData.ts` (criar) e um `.test.ts` ao lado de cada um
  - **Testes:** V-07a, V-07b, V-07c, V-07d, V-07e, V-07f, V-07i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/notifications/telegramMessage` passa
- [x] **03.3 — Texto do agente no e-mail e no aviso do Telegram**
  - **Arquivos:** `packages/api/src/application/services/notifications/notificationEmailEvent.ts` (alterar), `notificationEmailEvent.test.ts` (alterar), `telegramMessageNotice.ts` e seu teste (alterar)
  - **Testes:** V-07g, V-07h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/notifications/notificationEmailEvent.test.ts src/application/services/notifications/telegramMessageNotice.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
O servidor falso é `node:http` puro, sem dependências, para servir tanto aos testes de integração de `packages/api` quanto ao Playwright: guarda cada chamada (método, caminho, corpo), responde `getUpdates` com a fila injetada a partir do `offset`, e permite programar falhas por método. O cliente monta `{apiUrl}/bot{token}/<método>` só no ponto do `fetch`. As regras de 03.2 são funções puras: recebem o rascunho (`{ labels, other? }`) para marcar as opções escolhidas com "✓" na múltipla.

### Arquivos relevantes
- `packages/api/src/infra/notifications/resendEmailSender.ts`, `resendErrorTranslation.ts`: molde de adaptador.
- `apps/web/e2e/fakeResend/fakeResendServer.ts`: molde do servidor falso.
- `packages/api/src/application/services/notifications/notificationEmailEvent.ts`: campos atuais do e-mail.
- `packages/api/src/application/terminal/sessionInteraction.ts`: forma de `Question` (opções, `multiSelect`, texto livre, secreta, prévia).

### Arquivos afetados
- Novos em `infra/notifications/` e `services/notifications/`; e-mail do evento; `.env.example`.

### Decisões relacionadas
- DEC-07: `fetch`, sem SDK. DEC-08: link no texto. DEC-10: uma mensagem por pergunta.

## Premissas
- Se o Vitest de integração de `packages/api` não conseguir importar `apps/web/e2e/fakeTelegram/fakeTelegramServer.ts`, crie o servidor em `packages/api/test/support/fakeTelegramServer.ts` e faça o e2e importá-lo de lá; registre o desvio.

## Testes atribuídos
- [ ] V-11a: `sendMessage({ chatId: 42, text, buttons })` → o falso recebe `POST /bot<token>/sendMessage` com `chat_id: 42`, `text` e `reply_markup.inline_keyboard` · cliente + servidor HTTP local.
- [ ] V-11b: resposta 200 `{ ok: true, result: { message_id: 7 } }` → `{ providerId: "7" }`.
- [ ] V-11c: 429 com `parameters.retry_after: 5` → `rate_limited`, `transient: true`, `retryAfterSeconds: 5`; 500 e conexão recusada → temporários.
- [ ] V-11d: 401 → `unauthorized`, 403 → `blocked`, 400 → `rejected`, todos `transient: false`; 409 em `getUpdates` → `conflict`.
- [ ] V-11g: em qualquer falha, a mensagem do erro e os logs não contêm o token.
- [ ] V-07a: pergunta "Qual formato?" com "CSV" e "XLSX" e texto livre permitido no #41 "Exportar relatório" → texto com título, cabeçalho, pergunta, opções com descrição e o endereço do trabalho por extenso; botões "CSV" (`a:<id>:0`), "XLSX" (`a:<id>:1`), "Outra resposta" (`o:<id>`) (US-03 cen. 1).
- [ ] V-07b: pergunta de escolha múltipla com rascunho `{ labels: ["CSV"] }` → botão "✓ CSV", "XLSX" e "Confirmar" (`c:<id>`).
- [ ] V-07c: pergunta sem texto livre → sem "Outra resposta".
- [ ] V-07d: pedido com uma pergunta secreta → texto sem botões e com "Pergunta sigilosa: responda no Flow Dev" (US-04 cen. 3).
- [ ] V-07e: pergunta cuja mensagem passaria de 4.096 caracteres (prévia longa) → texto com até 4.096 caracteres, sem botões, terminando em "Pergunta longa demais para o Telegram: responda no Flow Dev".
- [ ] V-07f: permissão com título "Rodar pnpm install" → texto com o título e "Decida no Flow Dev", sem botões.
- [ ] V-07i: `messageRowId` uuid e índice 3 → cada `data` com até 64 bytes.
- [ ] V-07g: EV-05 com relatório de 3.500 caracteres já cortado no registro → o aviso do Telegram traz o assunto "a review terminou com ressalvas", os 3.000 caracteres com "… continua no Flow Dev" e o endereço do trabalho (US-04 cen. 1).
- [ ] V-07h: e-mail de EV-16 com motivo `<b>branch protegida</b>` → HTML com o texto escapado (`&lt;b&gt;`) e texto simples com o motivo literal; demais campos iguais aos atuais.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api typecheck` e `pnpm lint` sem erros.

## Registro de execução
- 03.3: `pnpm --dir packages/api exec vitest run src/application/services/notifications/notificationEmailEvent.test.ts src/application/services/notifications/telegramMessageNotice.test.ts` — passou (2 arquivos, 6 testes); `pnpm --dir packages/api typecheck` — passou; `pnpm lint` — passou. Fora da lista: `notificationDispatcher.ts` agora preserva `content.detail` ao chamar o construtor de e-mail, necessário para incluir o texto gravado.
- 03.2: `pnpm --dir packages/api exec vitest run src/application/services/notifications/telegramMessage` — passou (4 arquivos, 10 testes). Os helpers puros cobrem avisos, permissões, perguntas secretas/longas, rascunho de múltipla escolha, encerramento e callbacks com limite de 64 bytes.
- 03.1: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-bot-client.test.ts` — passou (1 arquivo, 7 testes). O cliente cobre envio e teclado, tradução de HTTP/rede e conflito do long polling; o falso HTTP é compartilhado com o e2e. Fora dos arquivos previamente existentes: não havia `.env.example` no repositório, então criei `packages/api/.env.example` com as variáveis Resend e Telegram; a API `calls()` no falso expõe caminho e corpo para a asserção V-11a.

Correções de revisão, registradas em 2026-12-08 (review-002 · M-2). Os comandos abaixo foram rodados na data do registro, sobre o código já corrigido.

- review-001 · I-1 (03.3, projeto e PR no aviso): o aviso do Telegram leva o nome do projeto e, em EV-11, o endereço do PR por extenso. `pnpm --dir packages/api exec vitest run src/application/services/notifications/telegramMessageNotice.test.ts src/application/services/notifications/telegramMessageQuestion.test.ts` — passou (2 arquivos, 10 testes).
- review-001 · I-3 (03.2, pergunta secreta): um pedido com qualquer pergunta secreta sai inteiro sem botões. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts test/notification-dispatch-channels.test.ts` — passou (2 arquivos, 11 testes).
