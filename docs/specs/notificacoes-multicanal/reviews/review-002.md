---
title: "Revisão de conformidade 002: notificações multicanal (Issue #36)"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 2
---

# Revisão de conformidade 002: notificações multicanal (Issue #36)

> **Data:** 2026-12-08 · **Escopo:** feature inteira depois da rodada de correções da review-001 (lotes 1 a 4). Conferi as correções e tudo o que elas tocaram: laço e handlers do Telegram, serviço de respostas, cliente HTTP, envio de perguntas, despacho, fan-out, recorder, worker e `reviewStepTurn.ts`. · **Intervalo:** mudanças não commitadas sobre `HEAD` (`2bce117`) da branch `flow/issue-36`
> **Spec:** `docs/specs/notificacoes-multicanal/spec.md`, `_tasks.md`, `task_01.md` a `task_08.md`, `reviews/review-001.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `software-testing`, `e2e-environment`

## Veredito: REPROVADO

Todos os sete achados da review-001 foram corrigidos e têm teste. O veredito continua REPROVADO por dois motivos ligados entre si:
- A suíte completa de integração falhou. `notification-points-session.test.ts › V-06a`, o teste de um EV-02 por pedido, perdeu o EV-02 do 2º pedido.
- A falha é intermitente e expõe uma corrida real no código de produção. Um pedido aberto enquanto a sessão ainda está em "perguntando" não gera EV-02, e nesta feature isso significa que a pergunta não chega ao sino, ao e-mail nem ao Telegram (B-04, REQ-004, REQ-020).

O resto continua verde: e2e, typecheck, lint, build e as suítes web e de unidade.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 1 | 0 | 2 | 2 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 189 arquivos, 1189 testes | ✅ |
| `pnpm --dir packages/api test:integration` | exit 1 · 1 falha: `notification-points-session.test.ts › V-06a` (esperava 2 EV-02, recebeu 1); 1423 passaram, 5 pulados | ❌ |
| `… vitest run --config vitest.integration.config.ts test/notification-points-session.test.ts` (5 vezes, sozinho) | 5 × "5 passed" | ✅ (intermitente) |
| `pnpm --dir apps/web test` | exit 0 · 165 arquivos, 954 testes | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts e2e/notification-bell.spec.ts e2e/telegram-link.spec.ts` | 1ª execução: exit 1, os 3 caíram em passos iniciais, antes de qualquer parte da feature (página com tudo desabilitado em "Enviando...", sem hidratar; servidor com `FAILED_TO_GET_SESSION`). 2ª execução: exit 0, 3 passaram (52 s), nenhum pulado | ✅ (ver nota) |
| `pnpm build` | exit 0 | ✅ |

**Notas:**
- **1ª execução do e2e:** foi a primeira subida do servidor e2e depois do `e2e:prepare`. As três páginas não hidrataram, e nenhuma asserção da feature chegou a rodar. A 2ª execução, sem nenhuma mudança, passou inteira. Tratei como instabilidade do ambiente e2e, não como achado.
- **Suíte de integração:** o `session-latency.test.ts` passou nesta rodada; a falha foi só a do V-06a.

## Correções da review-001

| Achado | Status | Evidência |
|---|---|---|
| B-1 laço travado por resposta definitiva | ✅ | `telegramUpdateLoop.ts:42-49` (`telegramReply`: definitivo vira `telegram_reply_failed` com o código; temporário é repetido); `answerCallbackQuery` e `sendMessage` dos handlers passam por ele (`telegramCallbackUpdateHandler.ts:14-15`, `telegramMessageUpdateHandler.ts:14-15`); erros de banco não viram mais recusa (`telegramCallbackHandler.ts:24-25`, `telegramTextHandler.ts:28`). Testes: `telegram-answer-callback-regression.test.ts` › "advances past a permanently rejected callback…" (400 → offset 3, `/start` seguinte processado, resposta enviada uma vez) e "retries a callback after a temporary response failure…" (500 → offset 0, depois "já respondida", sem reenviar) |
| I-1 projeto e PR no aviso | ✅ | `telegramMessageNotice.ts:9-10`, `notificationDispatcher.ts` repassa `pullRequestUrl` · `telegramMessageNotice.test.ts` › "includes the project and full PR address for EV-11" |
| I-2 múltipla marca e desmarca | ✅ | `telegramAnswerService.ts:24-29` edita com os botões reconstruídos; `lastCallbackId` evita alternar duas vezes quando o mesmo toque volta · `telegram-answer-callback.test.ts` (marca/desmarca, falha definitiva e temporária da edição, toque repetido) |
| I-3 pedido com pergunta secreta | ✅ | `telegramMessageQuestion.ts:15` (`requestHasSecret`), `telegramQuestionSending.ts:24` · `notification-dispatch-telegram.test.ts` › "sends every question without buttons when any question is secret" (nenhum `reply_markup`, nenhuma linha) |
| I-4 parâmetros e tamanho | ✅ (parcial, ver M-1) | `runNotificationWorker`, `buildChannelRecords`, `buildInboxItem`, `buildDeliveries` e `writeRecords` recebem objetos; `reviewStepTurn.ts` com 100 linhas |
| M-1 "Confirmar" sem envio | ✅ | `telegramAnswerService.ts:33-40` · testes "asks for a selection…" e "stores a confirmation while other questions are unanswered" |
| M-2 reenvio de mensagens sem botões | ✅ | `telegramQuestionProgress.ts`, `drizzleNotificationDeliveryDao.saveTelegramQuestionProgress` · `notification-dispatch-telegram.test.ts` › "does not resend a %s message after a partial failure" (secret e long) |

## Conformidade com a spec

A tabela da review-001 continua válida para os itens que as correções não tocaram. Mudanças nesta rodada:

| Item | Status | Evidência |
|---|---|---|
| REQ-020 | ✅ | I-2 corrigido |
| REQ-026 | ✅ | I-3 corrigido |
| REQ-028 | ✅ | I-1 corrigido |
| B-07 | ✅ | B-1 da review-001 corrigido |
| B-08 (toque duplicado) | ✅ | `lastCallbackId` + V-08i (`telegram-answer-callback-refusals.test.ts`) |
| B-04 / REQ-004 / REQ-020 (duas perguntas seguidas) | 🟡 | Funciona quando a sessão sai de "perguntando" antes da 2ª pergunta; perde o EV-02 do 2º pedido quando ele abre antes disso (B-1 desta revisão) |
| NFR-03 | ✅ | `telegram_reply_failed` só com `code`; V-08a continua conferindo que o log não traz a resposta, a pergunta nem o `chat_id` |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| `.ts` com até 100 linhas | ✅ | `reviewStepTurn.ts` 100; arquivos do Telegram com até 78; testes divididos (`telegram-answer-callback*.test.ts` com 64, 74 e 81) |
| Até 3 parâmetros | 🟡 | Corrigidos os 5 casos da review-001. Restam `runTelegramUpdateWorker` e `runResolutionSyncWorker` com 4 (M-1) |
| Sem comentários, constantes, funções com até 30 linhas | ✅ | |
| Camadas | ✅ | `telegramReply` mora em `telegramUpdateLoop.ts` (aplicação), sem depender de infra |

## Achados

### B-1 (Bloqueante) — Um pedido aberto com a sessão ainda em "perguntando" não gera EV-02 (task_02 · 02.2, task_04 · 04.3; código de `sessionRequestBroker`/`answerDispatch`)
- **Onde:**
  - `application/services/terminal/sessionRequestBroker.ts:46-47`: `const transition = await this.deps.status.transition(session.id, "request_opened"); … if (transition?.to === "asking") await this.notifyAsking(session, stored);`. Só registra EV-02 quando a sessão *muda* para "asking".
  - `application/services/terminal/answerDispatch.ts:21-23`: `entry.resolve(…)` libera o agente antes de `transition(…, "requests_settled")`.
- **Contra:**
  - B-04 ("o agente faz duas perguntas seguidas na mesma sessão: cada pedido gera suas mensagens").
  - REQ-004 (item + entregas para cada evento).
  - REQ-020 (uma mensagem por pergunta de cada pedido).
  - O próprio teste V-06a ("records EV-02 for each question the agent asks, one per request").
- **Problema:**
  - **Como acontece:** depois da resposta, o agente é liberado antes de a sessão sair de "perguntando". Se a próxima pergunta chega nessa janela, ela é gravada com a sessão ainda em "asking", não há transição e não há EV-02. O mesmo vale para dois pedidos abertos em paralelo, como uma permissão e uma pergunta.
  - **Por que agora importa:** na spec de e-mail isso era inofensivo, porque o e-mail era "a sessão está perguntando". Nesta feature, cada pedido vira o item do sino e as mensagens com botões no Telegram. O 2º pedido nunca aparece no sino nem no Telegram, e a operadora que respondeu pelo celular fica sem a pergunta seguinte, que é o caso de uso principal (US-03).
  - **Evidência:** confirmado por execução. A suíte completa de integração falhou nesse teste (recebeu 1 EV-02 em vez de 2); sozinho ele passou 5 vezes seguidas. A janela é curta com um agente real, mas existe e o teste a acerta sob carga.
- **Correção esperada:**
  - Registrar EV-02 para todo pedido aberto enquanto a sessão está (ou passa a estar) em "perguntando", não só na transição. A chave por pedido (`<sessão>:<pedido>`) já evita duplicidade.
  - Para o e-mail, a relevância por sessão continua a mesma (§9).
  - Teste determinístico: abrir o 2º pedido com a sessão ainda em "asking" (sem depender do tempo do worker) → dois EV-02, com item no sino e entrega `telegram` para cada pedido.
  - Mantenha a ordem de `answerDispatch` (resolver e depois assentar) se a mudança no broker bastar, para não alterar a latência de resposta (§9).

### M-1 (Menor) — Restam duas funções do worker com 4 parâmetros (task_05 · 05.2, task_06 · 06.3)
- **Onde:** `cli/notificationsWorker.ts:31` `runTelegramUpdateWorker(telegram, signal, log, wait = delay)` e `:38` `runResolutionSyncWorker(sync, signal, log, wait = delay)`. Ambas são novas nesta feature; a review-001 não as listou.
- **Contra:** `.agents/rules/code-standards.md` (Parameters: no máximo 3).
- **Correção esperada:** objeto de parâmetros nas duas, como já foi feito em `runNotificationWorker`.

### M-2 (Menor) — As correções da review-001 não foram registradas nas tarefas
- **Onde:** nenhum `task_0N.md` foi alterado depois da review-001 (o "Registro de execução" termina nas entradas da implementação original). `reviews/etapa.md` ficou com `etapa: review` e `lote: 4`.
- **Contra:** o fluxo do `_tasks.md` ("Como executar": o implementador anota comandos e resultado no Registro de execução).
- **Problema:** quem ler as tarefas não sabe que B-1, I-1 a I-4, M-1 e M-2 foram corrigidos, nem com que comandos isso foi comprovado.
- **Correção esperada:** uma entrada por lote no Registro de execução da tarefa dona (task_03, 04, 05, 06 e 02), com os comandos rodados e o resultado.

## Atualizações de spec a discutir
- **S-1 — Onde aparece o sino (aberta desde a review-001).** REQ-007 fala em "o cabeçalho"; a §13 e o código usam só o `ShellHeader` (telas de projeto). O catálogo, Notificações e Contas de IA ficam sem sino.
- **S-2 — `/start` sem código (aberta desde a review-001).** Num chat sem vínculo, a resposta é a de REQ-016 ("link expirou"), não a instrução de REQ-019.

## Divergências entre o relatório do implementador e a evidência
- As correções não deixaram registro nas tarefas (M-2), então não há afirmação a conferir além do código e dos testes, que confirmam todos os 7 achados da review-001.
- O `reviews/etapa.md` indicava `lote: 4` sem relatório novo.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-1 | task_02, task_04 | — |
| 2 | chore | low | M-1, M-2 | task_02 a task_06 | — |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos).

### Lote 1 — EV-02 para todo pedido aberto · backend · critical

> Corrija sem alterar nada fora do listado. Leia antes `docs/specs/notificacoes-multicanal/reviews/review-002.md` (achado B-1), a spec (B-04, REQ-004, REQ-020, §7 sobre EV-02 por canal, §9) e `.agents/rules/code-standards.md`.
> 1. **B-1:**
>    - Em `packages/api/src/application/services/terminal/sessionRequestBroker.ts`, registre EV-02 para todo pedido aberto quando a sessão termina o `request_opened` em "asking", seja por transição, seja porque já estava em "asking". Use a mesma chave `EV-02:<tarefa>:<sessão>:<pedido>` e o mesmo `detail`.
>    - Não mude a ordem de `answerDispatch.ts` nem a regra de relevância do e-mail (a sessão saiu de "perguntando").
>    - Torne `test/notification-points-session.test.ts › V-06a` determinístico: o 2º pedido abre antes de a sessão assentar.
>    - Acrescente um teste com dois pedidos abertos em sequência sem assentar: dois EV-02, dois itens no sino e duas entregas `telegram`.
>    - Confira que `session-requests.test.ts` e `session-request-final.test.ts` continuam verdes sem mudar expectativas (§9).
>
> Restrições: arquivos `.ts` com até 100 linhas, funções com até 30 linhas, até 3 parâmetros, sem comentários.
> Ao terminar, rode e mostre a saída de:
> - `for i in 1 2 3 4 5; do pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-session.test.ts; done`
> - `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-requests.test.ts test/session-request-final.test.ts test/notification-relevance-channels.test.ts`
> - `pnpm --dir packages/api test:integration` (uma vez, completo)
> - `pnpm --dir packages/api typecheck`

### Lote 2 — Parâmetros do worker e registro das correções · chore · low

> Pode rodar em paralelo com o lote 1. Leia `reviews/review-002.md` (M-1, M-2).
> 1. **M-1:** em `packages/api/src/cli/notificationsWorker.ts`, `runTelegramUpdateWorker` e `runResolutionSyncWorker` recebem um objeto de parâmetros. Ajuste `test/notification-worker.test.ts` sem mudar expectativas.
> 2. **M-2:** registre no "Registro de execução" de `task_02.md` a `task_06.md` uma entrada por correção da review-001 e desta revisão (B-1, I-1 a I-4, M-1, M-2), com os comandos rodados e o resultado. Não mude `status` nem as mini-tarefas.
>
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-worker.test.ts` e `pnpm --dir packages/api typecheck`.
