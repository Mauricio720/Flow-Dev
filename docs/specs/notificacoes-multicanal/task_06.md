---
status: completed
title: Resposta às perguntas pelo Telegram
type: backend
complexity: critical
---

# Task 06: Resposta às perguntas pelo Telegram

## Visão geral
Fecha o objetivo 2 da spec: o toque num botão ou o *reply* à mensagem da pergunta vira rascunho, e quando o pedido está completo vira `QuestionAnswerInput` e passa pelo `SessionRequestController.answerQuestion` real, com a conta vinculada como autora. As recusas são traduzidas para as frases da spec e as mensagens de pedidos resolvidos são editadas. É a parte de maior risco: responder a pergunta errada ou como outra pessoa.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-021: QUANDO todas as perguntas do pedido tiverem resposta no Telegram, enviá-las ao agente com as mesmas validações e checagens da tela, tendo como autora a conta vinculada ao chat.
- REQ-022: recusa por pedido já respondido, encerrado, sessão inativa ou conta que não é mais a operadora → "Esta pergunta já foi respondida", "Esta pergunta foi encerrada", "A sessão não está mais ativa", "Você não é mais a operadora deste trabalho"; nada muda.
- REQ-023: texto livre só como *reply* à mensagem da pergunta ou ao pedido "Escreva sua resposta" do bot; texto solto de chat vinculado → "Para responder, toque num botão ou responda à mensagem da pergunta."
- REQ-024: QUANDO um pedido enviado ao Telegram deixar de estar pendente, editar as mensagens em até 20 s, removendo os botões e mostrando "✅ Respondida: <resposta>", "✅ Respondida no Flow Dev" ou "Encerrada".
- REQ-025: recusa pela validação (texto acima do limite, combinação inválida) → o bot explica o motivo e a pergunta fica aberta.
- REQ-026 (recusa): qualquer resposta a pedido com pergunta secreta vinda do Telegram é recusada antes do controlador.
- §7 Resposta: só vale do chat vinculado à conta que é a operadora no momento; vale a primeira gravada; respostas parciais ficam guardadas e podem ser trocadas até o pedido completar.
- B-02, B-03 ("Este chat não está conectado ao Flow Dev"), B-04, B-08. NFR-02: o toque chega ao agente na mesma volta do laço. NFR-03: logs `telegram_answer_submitted` e `telegram_answer_refused` (código) sem resposta nem `chat_id`.
- Não muda (§9): resposta pela tela e caminho sigiloso continuam iguais.

## Interfaces
- **Consome:** `TelegramUpdateHandler.handleCallback`/`handleText` e `TelegramUpdateLoop` (task 05); `drizzleTelegramQuestionMessagesDao`, `drizzleTelegramLinksDao` (tasks 04 e 05); `buildTelegramQuestion`, `buildTelegramResolution`, callback data `a:`/`o:`/`c:` (task 03); `SessionRequestController.answerQuestion`, `QuestionAnswerInput`, `questionAnswerValidation.ts`.
- **Produz:**
  - `TelegramAnswerService` (`telegramAnswerService.ts`): `applyChoice(row, index)`, `confirm(row)`, `startOther(row)`, `applyOther(row, text)`; ao completar, `submitRequest(requestId, actorUserId)`.
  - `telegramAnswerRefusal.ts`: mapa do erro do controlador → frase de REQ-022/REQ-025.
  - `TelegramResolutionSync.runOnce()` no laço de 5 s do worker (até 100 linhas por volta).

## Mini-tarefas

- [x] **06.1 — Toques: rascunho, envio ao completar e recusas**
  - **Arquivos:** `packages/api/src/application/services/notifications/telegramAnswerService.ts`, `telegramAnswerDraft.ts`, `telegramAnswerRefusal.ts`, `telegramCallbackHandler.ts` (criar), `telegramUpdateHandler.ts` (alterar), `drizzleTelegramQuestionMessagesDao.ts` (alterar: `updateDraft`, `markState`), `packages/api/test/telegram-answer-callback.test.ts` (criar, com `test/session-request-support.ts` e o servidor falso)
  - **Testes:** V-08a, V-08b, V-08e, V-08f, V-08g, V-08h, V-08i, V-08l, V-08m, V-08n
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-answer-callback.test.ts` passa
- [x] **06.2 — "Outra resposta", *replies*, texto solto e validação**
  - **Arquivos:** `packages/api/src/application/services/notifications/telegramTextHandler.ts` (criar), `telegramAnswerService.ts` (alterar), `drizzleTelegramQuestionMessagesDao.ts` (alterar: `findByReply` por `message_id` ou `prompt_message_id`), `packages/api/test/telegram-answer-text.test.ts` (criar)
  - **Testes:** V-08c, V-08d, V-08j, V-08k
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-answer-text.test.ts` passa
- [x] **06.3 — Edição das mensagens de pedidos resolvidos e regressão da tela**
  - **Arquivos:** `packages/api/src/application/services/notifications/telegramResolutionSync.ts` (criar), `packages/api/src/cli/notificationsWorker.ts` (alterar: chama a sincronização no laço de 5 s), `packages/api/test/telegram-resolution-sync.test.ts` (criar)
  - **Testes:** V-09a, V-09b, V-09c, V-09d, V-13a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-resolution-sync.test.ts test/session-requests.test.ts test/session-request-final.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
§16 passo 3 e DEC-04/DEC-10. Para cada `callback_query`: acha a linha por id (`a:<id>:<i>`), lê o vínculo atual da conta da linha e exige `from.id = chat_id` vinculado (senão B-03). Pedido com pergunta secreta → recusa antes de tudo. Rascunho: escolha única grava `labels = [opção]` e conta como respondida; múltipla alterna e só conta após "Confirmar"; "Outra resposta" envia "Escreva sua resposta" com `force_reply` e grava `prompt_message_id`. Quando todas as linhas do pedido estão respondidas, monta o `QuestionAnswerInput` e chama o controlador real com a conta vinculada como ator; `answerCallbackQuery` sempre responde ao toque. A primeira resposta gravada vence: a 2ª chamada recebe o erro de pedido já respondido do controlador.

### Arquivos relevantes
- `packages/api/src/controllers/sessionRequestController.ts`: `answerQuestion` e os erros.
- `packages/api/src/application/services/.../questionAnswerValidation.ts`, `answerDispatch.ts`, `sessionRequestBroker.ts`: validação e entrega ao agente (localize com `grep -rln questionAnswerValidation packages/api/src`).
- `packages/api/src/application/terminal/sessionInteraction.ts`: `Question`, `QuestionAnswerInput`.
- `packages/api/test/session-request-support.ts`, `session-requests.test.ts`: sessões e pedidos reais.

### Arquivos afetados
- Novos serviços de resposta; handler do laço; worker.

### Decisões relacionadas
- DEC-04 (controlador da tela), DEC-10 (uma mensagem por pergunta, rascunho até completar).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-08a: pedido com 1 pergunta "Qual formato?" ("CSV", "XLSX"); Ana toca "CSV" → o pedido fica `answered` com a resposta "CSV" e autora Ana, a sessão sai de "perguntando", log `telegram_answer_submitted` (US-03 cen. 2) · laço + `SessionRequestController` real + Postgres + Telegram falso.
- [x] V-08b: pedido com 2 perguntas; Ana toca "CSV" na 1ª e troca para "XLSX" → o pedido continua `pending`; ao responder a 2ª, o agente recebe "XLSX" e a 2ª resposta.
- [x] V-08e: Ana respondeu na tela e depois toca "XLSX" → "Esta pergunta já foi respondida"; resposta gravada continua a da tela (US-03 cen. 4, B-02).
- [x] V-08f: pedido cancelado → "Esta pergunta foi encerrada"; sessão terminada com o pedido aberto → "A sessão não está mais ativa".
- [x] V-08g: claim de Ana liberado antes do toque → "Você não é mais a operadora deste trabalho"; nada muda.
- [x] V-08h: Ana desconectou o chat depois da mensagem → o toque recebe "Este chat não está conectado ao Flow Dev"; toque com `from.id` diferente do chat vinculado → mesma recusa (B-03).
- [x] V-08i: a mesma `callback_query` entregue 2× → uma única resposta gravada; o 2º recebe "Esta pergunta já foi respondida" ou nada muda (B-08).
- [x] V-08l: pedido com pergunta secreta e um `callback_query` forjado `a:<id>:0` → recusado, nada enviado ao controlador.
- [x] V-08m: o toque injetado no falso chega ao agente dentro de uma única chamada de `runOnce()`, sem espera (NFR-02).
- [x] V-08n: depois dos cenários acima, nenhum log contém a resposta, o texto da pergunta nem o `chat_id`; `telegram_answer_refused` traz só o código (NFR-03).
- [x] V-08c: Ana toca "Outra resposta" → o bot manda "Escreva sua resposta"; o *reply* "Parquet" a essa mensagem → o agente recebe "Parquet" como texto livre (US-03 cen. 3).
- [x] V-08d: chat vinculado manda "CSV" sem *reply* → "Para responder, toque num botão ou responda à mensagem da pergunta."; nada muda.
- [x] V-08j: *reply* com texto acima do limite de `questionAnswerValidation` → o bot explica o motivo e a pergunta continua `open` e `pending`; combinação inválida na múltipla → idem (REQ-025).
- [x] V-08k: duas perguntas seguidas em pedidos diferentes da mesma sessão; *reply* à mensagem do pedido 1 e toque no pedido 2 → cada resposta vai para o seu pedido (B-04).
- [x] V-09a: pedido respondido pelo Telegram com "CSV" → na próxima volta, a mensagem é editada para "✅ Respondida: CSV" sem botões e a linha vai para `answered` · sincronização + Postgres + Telegram falso.
- [x] V-09b: pedido respondido na tela → "✅ Respondida no Flow Dev".
- [x] V-09c: pedido cancelado → "Encerrada" e a linha vai para `closed`.
- [x] V-09d: duas voltas seguidas depois da edição → o falso registra uma única edição.
- [x] V-13a: `session-requests.test.ts` e `session-request-final.test.ts` continuam verdes sem mudança de expectativa (resposta pela tela e secreta pelo caminho sigiloso).

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api typecheck` e `pnpm lint` sem erros.

## Registro de execução

- 06.1: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-answer-callback.test.ts` — passou (9 testes; callback real pelo loop, `SessionRequestController` via sessão, rascunhos, recusas, pergunta secreta, duplicidade e privacidade dos logs). `telegram-answer-callback-support.ts` separa a montagem do teste com sessão/Postgres/Telegram falso; `telegramCallbackUpdateHandler.ts` encaminha os callbacks para o novo serviço; `notificationComposition.ts` conecta o controlador, os DAOs e o cliente na composição real; `taskErrors.ts` inclui os motivos tipados de recusa do Telegram.
- 06.2: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-answer-text.test.ts` — passou (5 testes; `force_reply`, respostas a pergunta/prompt, texto solto, limite, validação e associação entre pedidos). `telegramMessageUpdateHandler.ts` passou a chamar o handler novo; `telegramBotClient.ts` ganhou `force_reply` para implementar o contrato do Telegram; `setPromptMessageId` persiste o alvo do reply.
- 06.3: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-resolution-sync.test.ts test/session-requests.test.ts test/session-request-final.test.ts` — passou (3 arquivos, 8 testes); `pnpm --dir packages/api typecheck` — passou. `notificationComposition.ts` monta o sync e `notificationsWorker.ts` executa seu ciclo independente de 5 s, para não esperar o long polling; edita sem botões e só fecha a linha após edição confirmada.
- Verificação final da task: `pnpm lint` — passou; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-worker.test.ts` — passou (3 testes, incluindo o laço de sincronização).

Correções de revisão, registradas em 2026-12-08 (review-002 · M-2). Os comandos abaixo foram rodados na data do registro, sobre o código já corrigido.

- review-001 · B-1 (06.1/06.2, resposta definitiva nos handlers): `answerCallbackQuery` e `sendMessage` passam por `telegramReply`, e erros de banco não viram recusa. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-update-loop.test.ts test/telegram-answer-callback*.test.ts test/telegram-answer-text.test.ts` — passou (5 arquivos, 26 testes).
- review-001 · I-2 (06.1, múltipla escolha): cada toque redesenha os botões com "✓", e o mesmo toque repetido não alterna duas vezes. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-answer-callback*.test.ts test/telegram-bot-client.test.ts` — passou (4 arquivos, 25 testes).
- review-001 · M-1 (06.1, "Confirmar" sem envio): sem opção marcada ou com perguntas pendentes, o bot explica em vez de dizer que enviou. Coberto pelo mesmo comando do I-2 — passou.
- review-002 · M-1 (06.3, parâmetros do worker): `runResolutionSyncWorker` recebe um objeto de parâmetros, sem mudança de comportamento nem de teste. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-worker.test.ts` — passou (1 arquivo, 3 testes); `pnpm --dir packages/api typecheck` — passou.
