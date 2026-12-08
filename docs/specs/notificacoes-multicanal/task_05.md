---
status: completed
title: Vínculo do Telegram e laço de leitura
type: backend
complexity: high
---

# Task 05: Vínculo do Telegram e laço de leitura

## Visão geral
Liga uma conta do Flow Dev a um chat do Telegram: o código de conexão de uso único, o `/start` que vincula, o `/parar` e a desconexão, e o laço `getUpdates` dentro do worker de notificações, com o offset gravado e o conflito de B-10 tratado. A task 06 pluga as respostas às perguntas neste laço.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-014: "Conectar Telegram" gera um link do bot com código de uso único válido por 15 min, que invalida o anterior da conta.
- REQ-015: `/start <código>` válido num chat privado sem vínculo vincula o chat à conta, invalida o código, liga a coluna Telegram com os três grupos e responde "Pronto! Este Telegram está conectado à conta de <nome> no Flow Dev".
- REQ-016: código expirado, usado ou inexistente → "Este link expirou. Gere outro na página Notificações do Flow Dev", sem vincular.
- REQ-017: chat vinculado a outra conta → "Este Telegram já está conectado a outra conta do Flow Dev. Mande /parar para desconectá-lo antes"; conta com outro chat → o vínculo novo substitui o anterior.
- REQ-018: "Desconectar" ou `/parar` do chat vinculado → desfaz o vínculo e descarta as entregas `telegram` pendentes da pessoa.
- REQ-019: outra mensagem de chat privado sem vínculo → só a instrução de conectar pela página Notificações; mensagens de grupos ignoradas (B-05).
- NFR-04: código com ao menos 192 bits aleatórios, guardado só como `sha256`, uso único.
- B-07: ao voltar, processa as atualizações na ordem a partir do offset gravado. B-10: 409 → log `telegram_polling_conflict`, espera 30 s, tenta de novo; o despacho continua.
- §19: logs `telegram_update_ignored` (motivo), `telegram_linked`, `telegram_unlinked`, `telegram_polling_conflict`, sem `chat_id` nem texto.

## Interfaces
- **Consome:** `TelegramBotClient`, `readTelegramConfig`, `fakeTelegramServer` (task 03); `NotificationChannelPreferences.updateChannel` (task 01); `drizzleTelegramLinksDao` (task 04); worker com o laço de despacho (task 04).
- **Produz:**
  - `TelegramLinkService` (`packages/api/src/application/services/notifications/telegramLinkService.ts`): `createLink(userId) → { url; expiresAt }`, `consumeStart({ chatId, fromId, displayName, code })` → `"linked" | "expired" | "chat_taken"`, `unlink(userId)`. Gerador de código e relógio injetáveis.
  - `TelegramUpdateLoop` (`telegramUpdateLoop.ts`): `runOnce() → Promise<void>` (uma volta: lê, despacha cada atualização para um handler, grava o offset em `telegram_poll_state` depois de cada uma).
  - `TelegramUpdateHandler` com o ponto de extensão `handleCallback` e `handleText` para a task 06 (nesta task, toques e textos de chats vinculados respondem só a instrução de REQ-023 como padrão provisório).

## Mini-tarefas

- [x] **05.1 — Código de conexão e vínculo**
  - **Arquivos:** `packages/api/src/application/services/notifications/telegramLinkService.ts`, `telegramLinkCode.ts` (criar), `packages/api/src/infra/database/dao/notifications/drizzleTelegramLinksDao.ts` (alterar: `link`, `unlink`, `findByChat`), `drizzleTelegramLinkCodesDao.ts` (criar), `packages/api/test/telegram-link-service.test.ts` (criar)
  - **Testes:** V-06a, V-06b, V-06c, V-06d, V-06e, V-06f, V-06j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-link-service.test.ts` passa
- [x] **05.2 — Laço `getUpdates`: offset, `/start`, `/parar`, grupos, texto sem vínculo e conflito**
  - **Arquivos:** `packages/api/src/application/services/notifications/telegramUpdateLoop.ts`, `telegramUpdateHandler.ts`, `telegramCommands.ts` (criar), `packages/api/src/infra/database/dao/notifications/drizzleTelegramPollStateDao.ts` (criar), `packages/api/src/cli/notificationsWorker.ts` (alterar: sobe o laço só com configuração), `packages/api/test/telegram-update-loop.test.ts` (criar, com o servidor falso)
  - **Testes:** V-06g, V-06h, V-06i, V-10d, V-11e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-update-loop.test.ts test/notification-worker.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
§16 passo 3 e §18. O `chat.type` precisa ser `private` e `from.id` igual a `chat.id`. O código é gerado com `crypto.randomBytes(24)` em base64url; só o `sha256` vai para `telegram_link_codes` (uma linha por conta, `upsert`). O link é `https://t.me/<TELEGRAM_BOT_USERNAME>?start=<código>`. O nome de exibição vem de `from.username` (com "@") ou `first_name`. O laço chama `getUpdates({ offset, timeoutSeconds: 25 })` em produção; nos testes, `runOnce()` com o falso devolve na hora. O conflito não derruba o laço de despacho: os dois laços são independentes no worker.

### Arquivos relevantes
- `packages/api/src/cli/notificationsWorker.ts`: onde o laço sobe.
- `packages/api/test/notification-worker.test.ts`: regressão do worker.
- `apps/web/e2e/fakeTelegram/fakeTelegramServer.ts` (task 03).

### Arquivos afetados
- Novos serviços e DAOs do Telegram; worker.

### Decisões relacionadas
- DEC-03: *long polling* no worker. DEC-05: o vínculo liga a coluna Telegram.

## Premissas
- Até a task 06, toques e textos de chats vinculados respondem a instrução de REQ-023; a task 06 substitui esse padrão.

## Testes atribuídos
- [x] V-06a: Ana gera o link e o chat privado 42 manda `/start <código>` → vínculo (42 → Ana) com `display_name` "@ana", código apagado, linha `telegram` ligada nos três grupos, e o falso recebe "Pronto! Este Telegram está conectado à conta de Ana no Flow Dev"; log `telegram_linked` sem `chat_id` (US-02 cen. 1) · serviço + Postgres, relógio injetado.
- [x] V-06b: `/start` 16 min depois da geração → "Este link expirou. Gere outro na página Notificações do Flow Dev" e nenhum vínculo (US-02 cen. 2).
- [x] V-06c: o mesmo código usado uma 2ª vez → mesma resposta de expirado.
- [x] V-06d: Ana gera o código A e depois o B → `/start A` expira, `/start B` vincula.
- [x] V-06e: chat 42 vinculado a Ana; Bruno gera um código e o chat 42 manda `/start <código de Bruno>` → "Este Telegram já está conectado a outra conta do Flow Dev. Mande /parar para desconectá-lo antes"; Ana continua vinculada (US-02 cen. 4).
- [x] V-06f: Ana vinculada ao chat 42 conecta o chat 77 → só 77 fica vinculado.
- [x] V-06j: o código gerado tem 32 caracteres base64url (24 bytes); a tabela guarda o `sha256` e não o código; a URL é `https://t.me/<username>?start=<código>`; `expiresAt` = agora + 15 min.
- [x] V-06g: atualização de um chat `group` com `/start <código válido>` → nada vinculado, nenhuma resposta, log `telegram_update_ignored` com motivo (B-05) · laço + Postgres + Telegram falso.
- [x] V-06h: chat vinculado manda `/parar` com uma entrega `telegram` pendente de Ana → vínculo desfeito, entrega descartada, log `telegram_unlinked`; `unlink(userId)` pela página tem o mesmo efeito (US-02 cen. 3).
- [x] V-06i: chat privado sem vínculo manda "oi" → só a instrução de conectar pela página Notificações.
- [x] V-10d: três atualizações na fila, a 2ª lança erro no handler → o offset gravado avança após cada uma processada; na volta seguinte a 1ª não é reprocessada; após 3 h parado, as atualizações pendentes são processadas na ordem (B-07).
- [x] V-11e: `getUpdates` devolve 409 → log `telegram_polling_conflict`, próxima leitura só depois de 30 s no relógio injetado, e o despacho de entregas segue rodando na mesma janela (B-10).

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api typecheck` e `pnpm lint` sem erros.

## Registro de execução
- 05.1 — `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-link-service.test.ts` — PASS (1 arquivo, 4 testes; código real aleatório verificado quanto a 24 bytes, hash e uso único). Acrescentados `TelegramLinkCodesDao`, `discardPendingForChannel` em `NotificationDeliveryDao` e consulta de `userName` no DAO de vínculos para viabilizar a confirmação do `/start` e a desconexão da task 05.2.
- 05.2 — `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-update-loop.test.ts test/notification-worker.test.ts` — PASS (2 arquivos, 7 testes); `pnpm --dir packages/api typecheck` — PASS; `pnpm lint` — PASS. Código dividido entre o roteador e handlers de mensagens/callbacks, e criada fixture compartilhada para manter arquivos abaixo de 100 linhas. O worker mantém o polling Telegram concorrente ao despacho.

Correções de revisão, registradas em 2026-12-08 (review-002 · M-2). Os comandos abaixo foram rodados na data do registro, sobre o código já corrigido.

- review-001 · B-1 (05.2, laço travado por resposta definitiva): falha definitiva ao responder vira `telegram_reply_failed` e o offset avança; falha temporária repete a atualização. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-update-loop.test.ts test/telegram-answer-callback*.test.ts test/telegram-answer-text.test.ts` — PASS (5 arquivos, 26 testes).
- review-001 · I-4 (parâmetros do worker): `runNotificationWorker` passou a receber um objeto. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-worker.test.ts test/notification-recorder.test.ts test/notification-points-qa.test.ts test/notification-points-review-plan-publication.test.ts` — PASS (4 arquivos, 15 testes).
- review-002 · M-1 (05.2, parâmetros do worker): `runTelegramUpdateWorker` recebe um objeto de parâmetros, sem mudança de comportamento nem de teste. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-worker.test.ts` — PASS (1 arquivo, 3 testes); `pnpm --dir packages/api typecheck` — PASS.
