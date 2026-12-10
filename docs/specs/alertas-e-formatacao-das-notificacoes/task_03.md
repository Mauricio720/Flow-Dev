---
status: completed
title: Envio em HTML com volta ao texto simples
type: backend
complexity: high
---

# Task 03: Envio em HTML com volta ao texto simples

## Visão geral
Liga as mensagens formatadas (task 02) ao Telegram: o cliente envia e edita com `parse_mode: "HTML"`, a recusa "can't parse entities" vira o erro `bad_format` e o envio refaz a mensagem uma única vez em texto simples, contando a entrega como enviada. Cobre aviso, pergunta e a edição de resolução.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`. Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-017: o aviso enviado é o HTML montado na task 02, com `parse_mode: "HTML"`.
- REQ-021: SE o Telegram recusar por formatação, ENTÃO reenviar uma vez em texto simples (sem frontmatter e sem marcação), registrar `telegram_format_fallback` no log só com o código do evento e contar a entrega como enviada.
- REQ-022 (envio): a edição de resolução usa o mesmo caminho (HTML com volta ao simples).
- Não muda (§9): mensagens de comando do bot (`/start`, `/parar`, recusas) continuam sem `parse_mode`; outros erros 400 e os transitórios seguem o tratamento atual (tentativas, falha).
- §18/§19: o log de fallback não leva o texto do agente.

## Interfaces
- **Consome:** `TelegramText = { html, plain }` de `buildTelegramNotice`, `buildTelegramQuestion`, `buildTelegramResolution` (task 02).
- **Produz:**
  - `TelegramBotClient.sendMessage(input: { …atual; format?: "html" | "plain" }): Promise<{ providerId: string }>` e o mesmo `format?` na edição de mensagem; `"html"` envia `parse_mode: "HTML"`, ausente/`"plain"` não envia `parse_mode`.
  - `TelegramClientError` com o código `"bad_format"` (400 cuja descrição contém "can't parse entities"), não transitório.

## Mini-tarefas

- [x] **03.1 — Cliente com `format` e erro `bad_format`**
  - **Arquivos:** `packages/api/src/infra/notifications/telegramBotClient.ts`, `packages/api/src/infra/notifications/telegramErrorTranslation.ts`, `packages/api/test/telegram-bot-client.test.ts`
  - **Testes:** V-03a, V-03e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-bot-client.test.ts` passa
- [x] **03.2 — `TelegramSender` envia HTML e reenvia em texto simples na recusa**
  - **Arquivos:** `packages/api/src/infra/notifications/telegramSender.ts` (extraia o reenvio para `packages/api/src/infra/notifications/telegramFormatFallback.ts` se precisar), `packages/api/test/notification-dispatch-telegram.test.ts`
  - **Testes:** V-03b, V-03c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts` passa
- [x] **03.3 — Pergunta e edição de resolução pelo mesmo caminho; Telegram falso do e2e guarda o `parse_mode`**
  - **Arquivos:** `packages/api/src/infra/notifications/telegramQuestionSending.ts`, `packages/api/src/application/services/notifications/telegramResolutionSync.ts`, `packages/api/test/telegram-resolution-sync.test.ts`, `apps/web/e2e/fakeTelegram/fakeTelegramServer.ts`
  - **Testes:** V-03d, V-03f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-resolution-sync.test.ts test/telegram-answer-callback.test.ts test/telegram-update-loop.test.ts` passa; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros
  - **Nota:** o Telegram falso do e2e passa a guardar o `parse_mode` de cada mensagem e ganha um modo que responde 400 "Bad Request: can't parse entities" (§13); não há spec e2e novo para ele nesta feature.

## Detalhes de implementação
Os testes de integração da API sobem um servidor HTTP próprio fazendo o papel do Telegram (veja `telegram-bot-client.test.ts`): o Telegram é o único dublê (§22). Ao final da tarefa, rode a suíte completa: `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`).

### Arquivos relevantes
- `packages/api/src/infra/notifications/telegramErrorTranslation.ts`: mapa atual de erros do Telegram para `TelegramClientError`.
- `packages/api/src/infra/notifications/telegramSender.ts`: envio do aviso pelo worker.
- `packages/api/src/infra/notifications/telegramQuestionSending.ts` e `packages/api/src/application/services/notifications/telegramResolutionSync.ts`: pergunta e edição após a resolução.
- `packages/api/src/application/services/notifications/telegramCommands.ts`, `telegramAnswerRefusal.ts`: comandos que NÃO mudam.

### Arquivos afetados
- Os listados nas mini-tarefas.

### Decisões relacionadas
- DEC-06 (spec §17): formatação no envio, volta ao texto simples.

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-03a: `sendMessage` com `format: "html"` → o corpo recebido pelo servidor falso tem `parse_mode: "HTML"`; sem `format` → sem `parse_mode` · cliente HTTP + servidor falso
- [ ] V-03e: servidor responde 400 `{"description":"Bad Request: can't parse entities: …"}` → `TelegramClientError` com código `bad_format`, não transitório; outro 400 → código atual · cliente HTTP + servidor falso
- [ ] V-03b: envio de aviso com servidor que recusa o 1º pedido com "can't parse entities" → exatamente 2 pedidos, o 2º sem `parse_mode` e com o texto `plain` (sem `title:`, sem `**`); entrega gravada como enviada; log `telegram_format_fallback` com o código do evento e sem o texto do agente (US-03 cen. 3) · `TelegramSender` + cliente + servidor falso + Postgres de teste
- [ ] V-03c: servidor responde 400 que não é de formatação → 1 único pedido, entrega segue o caminho de falha de hoje; servidor recusa também o reenvio simples → sem terceiro pedido (sem loop) · idem
- [ ] V-03d: pergunta enviada com `parse_mode: "HTML"` e mesmos botões; edição após resolução com a resposta "<CSV>" → pedido de edição com `parse_mode: "HTML"` e `&lt;CSV&gt;`; recusa da edição → reedição em texto simples (REQ-022) · fluxo de pergunta + servidor falso
- [ ] V-03f: resposta a `/start` e recusa de resposta → pedidos sem `parse_mode`, textos atuais (§9) · fluxo de atualização + servidor falso

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes, uma vez, ao final.
- Typecheck e lint de `packages/api` e `apps/web` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução

- Início: status `in_progress`; execução sequencial conforme “Como executar”.
- 03.1: `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-bot-client.test.ts` — passou (11 testes).
- 03.2: `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts` — passou (10 testes). O dispatcher registra fallback só com `code`; o helper de fixture devolve logs para a asserção. O teste de envio parcial confirma a proteção da pergunta sigilosa.
- 03.3: `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-resolution-sync.test.ts test/telegram-answer-callback.test.ts test/telegram-update-loop.test.ts` — passou (11 testes); `rtk pnpm --dir packages/api typecheck` e `rtk pnpm --dir apps/web typecheck` — passaram após `rtk pnpm install --offline` restaurar dependências locais.
- Escopo adicional registrado: `channelSender.ts`, `emailSender.ts`, `notificationDispatcher.ts`, `notificationDispatchRetry.ts` e `test/support/telegramDispatchSetup.ts` foram ajustados para propagar o sinal de fallback até o log do dispatcher e normalizar a rejeição final; `notification-dispatch-telegram.test.ts` valida os casos V-03b/V-03c e o envio parcial preexistente.
- Gates tarefa 03: `rtk pnpm --dir packages/api test` — passou (203 arquivos, 1.241 testes); `rtk pnpm --dir packages/api test:integration` — passou (363 arquivos, 1.489 testes; 2 arquivos e 5 testes skipped); `rtk pnpm lint` — passou (o pacote API não declara script lint). A primeira integração completa falhou por expectativa antiga de mensagem sem `parse_mode` e por latência acima de 2 s sob carga; expectativa corrigida, ambos os arquivos passaram isoladamente, e a segunda suíte completa passou.
- Cobertura complementar após os gates: os testes direcionados de resolução e envio Telegram passaram (12 testes), incluindo resposta `<CSV>` codificada em HTML, retorno simples e fallback em pergunta.
- Fallback de pergunta também propaga `telegram_format_fallback` ao dispatcher. Verificado por `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts` — 11 testes passaram; `rtk pnpm --dir packages/api typecheck` e `rtk pnpm run typecheck` passaram depois da alteração.
