---
title: "Revisão de conformidade 001: notificações multicanal (Issue #36)"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 4
---

# Revisão de conformidade 001: notificações multicanal (Issue #36)

> **Data:** 2026-12-08 · **Escopo:** feature inteira (task_01 a task_08, todas `completed`, 26/26 mini-tarefas) · **Intervalo:** mudanças não commitadas sobre `HEAD` (`2bce117`) da branch `flow/issue-36`
> **Spec:** `docs/specs/notificacoes-multicanal/spec.md`, `_tasks.md`, `task_01.md` a `task_08.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `software-testing`, `e2e-environment`

## Veredito: REPROVADO

Um defeito de disponibilidade no laço de leitura do Telegram: uma resposta do bot que falha de forma definitiva (por exemplo `answerCallbackQuery` de um toque antigo, o caso B-07) trava o laço para sempre, e nenhuma atualização seguinte é processada. Além disso, há três divergências de conteúdo e comportamento no Telegram (REQ-028, REQ-020, REQ-026) e violações de regra de parâmetros e de tamanho de arquivo. O resto da feature está bem coberto: as suítes da feature, o e2e, o typecheck, o lint e o build passam.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 1 | 4 | 2 | 2 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 189 arquivos, 1187 testes passaram | ✅ |
| `pnpm --dir packages/api test:integration` | exit 1 · 1 falha (`session-latency.test.ts`, timeout de 10 s), 1411 passaram, 5 pulados | ⚠️ ver abaixo |
| `… vitest run --config vitest.integration.config.ts test/session-latency.test.ts` (sozinho) | exit 0 · 1 passou | ✅ |
| `pnpm --dir apps/web test` (2 execuções completas) | exit 1 · 1 falha em `CodexSessionReadOnly.test.tsx` (V-51h, um caso diferente em cada execução), 953 passaram | ⚠️ ver abaixo |
| `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/CodexSessionReadOnly.test.tsx` | exit 0 · 7 passaram | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 · banco `flow_dev_e2e` recriado e migrado (inclui a 0065) | ✅ |
| `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts e2e/notification-bell.spec.ts e2e/telegram-link.spec.ts` | exit 0 · 3 passaram (1,1 min), nenhum pulado | ✅ |
| `pnpm build` | exit 0 | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 196 arquivos; dicas confirmadas: `reviewStepTurn.ts` com 101 linhas e `schema.ts` com 136 (era 134); tokens de teste falsos; asserções removidas apenas adaptadas à tabela nova | — |

**Falhas fora da feature:**
- `session-latency.test.ts` falhou só quando rodou junto com a suíte web e passou sozinho. É uma medição de carga, sensível à máquina ocupada.
- `CodexSessionReadOnly.test.tsx` não foi alterado por esta feature (o último commit nele é `5d2a133`). Falha de forma intermitente: em cada execução completa caiu um caso diferente de V-51h, e passa sozinho. A causa provável é uma corrida entre o `findByRole("list")` e o carregamento das mensagens.

As duas ficam registradas como instabilidade preexistente, não como achado desta feature.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 (EV-17–21 no catálogo) | ✅ | `notificationCatalog.ts:21-25` · `notificationCatalog.test.ts` |
| REQ-002 (QA → EV-17/18/19) | ✅ | `reviewNotification.ts` escolhe pelo `cycle.kind`; `qaStepTurn.ts` grava o resultado e a falha "bloqueada" · `notification-points-qa.test.ts` (V-03a–d) |
| REQ-003 (limite → EV-20, não EV-13/21) | ✅ | `sessionExit.ts`, `orphanRecovery.ts`, `drizzleTerminalSessionDao.markLaunchFailed` · `notification-points-interruption.test.ts` (V-02a–e) |
| REQ-004/005 (item + 2 entregas, 120 s) | ✅ | `notificationFanOut.ts:12-28` · `notification-recorder.test.ts`, `notification-dispatch-channels.test.ts` |
| REQ-006 / DEC-06 (texto do agente, 3.000) | ✅ | `agentTextTruncation.ts`, pontos de registro · V-01g/h |
| REQ-007 (sino, 15 s, "9+") | ✅ / ver S-1 | `NotificationBell.tsx`, `useUnreadCount.ts:7` · `NotificationBell.test.tsx` |
| REQ-008–010, REQ-013 | ✅ | `inboxService.ts`, `NotificationBellPanel.tsx` · `notification-inbox.test.ts`, `NotificationBell.test.tsx` |
| REQ-011 (resolve Esperando você) | ✅ | `inboxMaintenance.ts:25-29` · `notification-inbox-maintenance.test.ts` (V-05d) |
| REQ-012 (apagar > 30 dias) | ✅ | `drizzleNotificationInboxMaintenanceDao.ts:17-20` · V-05e |
| REQ-014–017 (vínculo) | ✅ | `telegramLinkService.ts`, `telegramMessageUpdateHandler.ts` · `telegram-link-service.test.ts`, `telegram-update-loop.test.ts` |
| REQ-018/019 (`/parar`, sem vínculo, grupos) | ✅ | `telegramLinkService.ts:49-53`, `telegramMessageUpdateHandler.ts:14-23` · V-06g–i |
| REQ-020 (mensagem por pergunta, botões; múltipla marca e desmarca) | 🟡 | Os botões existem, mas o toque na múltipla não atualiza a mensagem (I-2) |
| REQ-021/022 (envio ao agente, recusas) | ✅ | `telegramAnswerService.ts:56-67`, `telegramAnswerRefusal.ts` · V-08a, b, e–i |
| REQ-023/025 (*reply*, validação) | ✅ | `telegramTextHandler.ts` · V-08c, d, j, k |
| REQ-024 (edição dos resolvidos) | ✅ | `telegramResolutionSync.ts` · V-09a–d |
| REQ-026 (pedido com pergunta secreta sem botões) | 🔀 | Só a pergunta secreta perde os botões; as outras do mesmo pedido recebem botões (I-3) |
| REQ-027 (longa demais) | ✅ | `telegramMessageQuestion.ts:15` · V-07e |
| REQ-028 (campos do e-mail + texto do agente) | 🔀 | O aviso do Telegram não traz o nome do projeto nem o endereço do PR em EV-11 (I-1) |
| REQ-029/030 | ✅ | `telegramMessageNotice.ts:16`, endereço por extenso · `telegramMessageNotice.test.ts` |
| REQ-031–035 (grade, colunas, aviso de falha) | ✅ | `NotificationChannelGrid.tsx`, `channelColumn.ts`, `NotificationTelegramSection.tsx` · V-12d–g, V-15 |
| NFR-01 | ✅ | `workNotificationRecorder.ts:24-35` · `notification-record-failure.test.ts` |
| NFR-02 | ✅ | V-08m (toque dentro de um `runOnce`) |
| NFR-03 | ✅ | Logs só com códigos e ids; V-08a confere que o log não tem a resposta, a pergunta nem o `chat_id` (o V-08n foi coberto dentro dele) |
| NFR-04 | ✅ | `telegramLinkCode.ts` (24 bytes = 192 bits, sha256) · V-06 |
| NFR-05/06 | ✅ | `inboxBellLabel`, Popover com Esc · `notification-inbox-load.test.ts` |
| B-07 (worker parado 3 h) | ❌ | Um toque antigo trava o laço (B-1) |
| B-01–B-06, B-08–B-11 | ✅ | Testes de relevância, despacho, laço e caixa |
| §9 Não muda | ✅ | `session-requests*.test.ts` verdes; adaptações em `notification-dispatch-retry`/`notifications-unsubscribe`/`notifications.spec.ts` só trocam a fonte da preferência; desativar pelo rodapé desliga só a coluna E-mail |
| §14 Migration 0065 + rollback | ✅ | `0065_notification_channels*.sql` · V-12a |
| §20 Rollout (`.env.example`, `.env.e2e`, Histórico da spec de e-mail) | ✅ | `packages/api/.env.example:4-6`, `prepareE2eEnvironment.ts`, `notificacoes-por-email/spec.md` |
| DEC-01–DEC-10 | ✅ | Sem SDK novo (nenhum arquivo de dependência alterado), sem SSE/WebSocket |
| Fora de escopo | ✅ | Nada de WhatsApp, toast, push nem aviso por tarefa do plano |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| `.ts` com até 100 linhas (`code-standards.md`, File Size) | ❌ | `reviewStepTurn.ts` passou de 100 para 101 linhas; `infra/database/schema.ts` passou de 134 para 136 (já estava acima) |
| Até 3 parâmetros (`code-standards.md`, Parameters) | ❌ | `runNotificationWorker` (6), `buildChannelRecords`, `buildInboxItem`, `buildDeliveries` e `writeRecords` (5 cada) |
| Funções com até 30 linhas, sem linhas em branco internas | ✅ | |
| Sem comentários | ✅ | O scanner não acusou comentários novos |
| Constantes para números e textos mágicos | ✅ | |
| Segredos só por env (`code-standards.md`, NFR-04) | ✅ | `telegramConfig.ts`; tokens dos testes são falsos |
| Camadas (`layered-backend`) | ✅ | Controllers finos, serviços em `application/`, DAOs em `infra/` |
| tRPC (`trpc-nextjs`) | ✅ | `protectedProcedure` com o `ctx` do usuário; Zod `.strict()` |
| Estrutura do frontend (`nextjs-folder-structure`) | ✅ | Tudo em `features/notifications/` |
| E2E (`e2e-testing.md`) | ✅ | Locators por papel e rótulo; sem `fixme`/`skip`; credenciais só em env |

## Achados

### B-1 (Bloqueante) — Uma resposta do bot que falha de vez trava o laço de leitura do Telegram (task_05 · 05.2, task_06 · 06.1/06.2)
- **Onde:**
  - `telegramUpdateLoop.ts:30-34`: `await handler.handle(update); … await state.saveOffset(updateId + 1, …)`. O offset só avança se o handler não lançar erro.
  - `telegramCallbackHandler.ts:20-24`: no sucesso e também no `catch`, chama `input.client.answerCallbackQuery(...)` sem proteção.
  - O mesmo padrão aparece em `telegramTextHandler.ts:25-29` e `telegramMessageUpdateHandler.ts` (`sendMessage`).
  - O teste `telegram-update-loop.test.ts › "saves each successful offset and resumes at the failed update"` fixa esse comportamento.
- **Contra:** B-07 ("ao voltar, processa as mensagens recebidas na ordem; respostas a pedidos já resolvidos recebem 'já respondida'"), REQ-022, NFR-02.
- **Problema:** o Telegram recusa `answerCallbackQuery` de um toque antigo com 400 ("query is too old"), que o cliente traduz como `rejected`, um erro definitivo. Isso também vale para um 403 do chat. Com o worker parado por alguns minutos (B-07), o toque pendente faz o seguinte:
  1. Na 1ª volta, a resposta é enviada ao agente e o `answerCallbackQuery` lança erro.
  2. O `catch` chama `answerCallbackQuery` de novo, que lança outra vez.
  3. O offset não avança.
  4. A cada 5 s, a mesma atualização volta: `request_answered` → `answerCallbackQuery` → erro.

  O laço fica preso nesse item para sempre. Nenhum `/start`, `/parar`, toque ou *reply* seguinte é processado até alguém mexer no banco. Conclusão pela leitura do código; não reproduzida com o Telegram real. O servidor falso sempre devolve 200 nesses métodos.
- **Correção esperada:**
  - Falhas definitivas (`rejected`, `blocked`, `unauthorized`) das chamadas de resposta ao usuário (`answerCallbackQuery`, `sendMessage` do handler) viram log com o código e não impedem o avanço do offset.
  - Só erros temporários (rede, 5xx, 429) ou de banco mantêm o comportamento de repetir a mesma atualização.
  - A resposta ao agente já gravada nunca é repetida.

### I-1 (Importante) — O aviso do Telegram não leva o nome do projeto nem o endereço do PR (task_03 · 03.3, task_04 · 04.3)
- **Onde:**
  - `telegramMessageNotice.ts:9`: `[\`Flow Dev · #${content.issueNumber} ${content.issueTitle}\`, subject, action, detail, \`Abrir o trabalho: …\`]`. Não tem `projectName`.
  - `notificationDispatcher.ts:78` monta o conteúdo do Telegram sem `pullRequestUrl`.
  - O teste `telegramMessageNotice.test.ts` fixa o texto exato sem o projeto, com o valor esperado tirado da implementação.
- **Contra:** REQ-028 ("os campos atuais do e-mail (REQ-021 da spec de e-mail)": nome do projeto; no PR aberto, o endereço do PR) e §7 ("EV-11 já leva o endereço do PR").
- **Problema:** quem trabalha em mais de um projeto não sabe de qual veio o aviso, e o EV-11 ("o pull request foi aberto") chega pelo Telegram sem o link do PR. A mensagem de pergunta (`telegramMessageQuestion.ts:21`) inclui o projeto; o aviso, não.
- **Correção esperada:**
  - O aviso traz o nome do projeto e, em EV-11, o endereço do PR por extenso.
  - O teste de V-07 confere as duas linhas, com valores tirados da spec.

### I-2 (Importante) — Na escolha múltipla, o toque não marca nem desmarca o botão (task_06 · 06.1)
- **Onde:**
  - `telegramAnswerService.ts:22-25`: grava o rascunho e só responde com o aviso curto "Escolhas salvas. Toque em Confirmar quando terminar.".
  - Nenhum `editMessageText` reconstrói os botões. A edição só existe em `telegramResolutionSync.ts:19`.
  - `buildTelegramQuestion` já sabe desenhar o "✓", mas só é chamado no envio inicial.
- **Contra:** REQ-020 ("na escolha múltipla, os botões marcam e desmarcam e há 'Confirmar'"), DEC-10.
- **Problema:** a operadora não vê o que já marcou. Depois de dois ou três toques ela não sabe o estado do rascunho e pode confirmar uma combinação diferente da que pretendia. V-07b testa só a função pura; nenhum teste confere a mensagem atualizada no Telegram falso.
- **Correção esperada:**
  - Após cada toque numa pergunta múltipla, editar a mensagem com os botões reconstruídos a partir do rascunho, com "✓" nos marcados.
  - Teste de integração: dois toques → o falso registra a edição com "✓ CSV" e depois sem ele.

### I-3 (Importante) — Pedido com uma pergunta secreta ainda manda botões nas outras perguntas (task_03 · 03.2, task_04 · 04.3)
- **Onde:**
  - `telegramMessageQuestion.ts:14`: `if (question.secret) …`, decidido por pergunta.
  - `telegramQuestionSending.ts:11-16` envia cada pergunta isoladamente.
  - A recusa só acontece no envio final (`telegramAnswerService.ts:62`).
- **Contra:** REQ-026 ("SE o pedido tiver alguma pergunta secreta, ENTÃO enviar o texto das perguntas sem botões e com 'Pergunta sigilosa…'").
- **Problema:** num pedido com uma pergunta comum e uma secreta, a comum chega com botões. Ao tocar, o rascunho é gravado e a operadora recebe "Pergunta sigilosa: responda no Flow Dev" para uma pergunta que não é sigilosa. Nada vaza para o agente (a recusa no envio final segura), mas a mensagem contradiz a spec e engana.
- **Correção esperada:**
  - Se qualquer pergunta do pedido for secreta, todas as mensagens daquele pedido saem sem botões e com o rodapé de sigilo, e nenhuma linha de `telegram_question_messages` é criada.
  - Teste de despacho com um pedido misto.

### I-4 (Importante) — Regras de parâmetros e de tamanho de arquivo (várias tarefas)
- **Onde:**
  - `cli/notificationsWorker.ts:9` `runNotificationWorker(worker, signal, log, wait, telegram?, resolutionSync?)`, com 6 parâmetros (task_05/06).
  - `notificationFanOut.ts:12,19,23` `buildChannelRecords`, `buildInboxItem` e `buildDeliveries`, com 5 parâmetros cada (task_02).
  - `workNotificationRecorder.ts:30` `writeRecords`, com 5 parâmetros (task_02).
  - `review/reviewStepTurn.ts`: 101 linhas, passou do limite com a linha nova do relatório (task_02 · 02.3).
- **Contra:** `.agents/rules/code-standards.md` (Parameters: no máximo 3, use objeto; File Size: no máximo 100 linhas).
- **Correção esperada:**
  - Objetos de parâmetro nessas funções.
  - `reviewStepTurn.ts` com até 100 linhas, por exemplo extraindo a leitura do relatório e o registro do resultado para um helper.
  - Sem mudar comportamento.

### M-1 (Menor) — "Confirmar" responde "Respostas enviadas" mesmo quando nada foi enviado (task_06 · 06.1)
- **Onde:** `telegramAnswerService.ts:27-31`. `confirm` sempre devolve "Respostas enviadas", mas `submitIfComplete` sai em silêncio se o rascunho estiver vazio ou se outra pergunta do pedido ainda não tiver resposta.
- **Contra:** REQ-021, REQ-025 (o bot explica e mantém a pergunta aberta).
- **Correção esperada:**
  - Sem nenhuma opção marcada: avisar que é preciso escolher ao menos uma.
  - Com outras perguntas pendentes: dizer que a resposta foi guardada e falta responder às demais.

### M-2 (Menor) — A nova tentativa reenvia os avisos de perguntas secretas ou longas (task_04 · 04.3)
- **Onde:** `telegramQuestionSending.ts:13,24`. O filtro do que já foi enviado usa as linhas de `telegram_question_messages`, mas perguntas sem botões (secretas ou longas) não geram linha.
- **Contra:** §16 passo 2 ("a nova tentativa envia só as que faltam").
- **Correção esperada:** registrar também o envio dessas mensagens, por exemplo uma linha `closed` ou uma marca no rascunho, para que a nova tentativa não as repita.

## Atualizações de spec a discutir
- **S-1 — Onde aparece o sino.** REQ-007 diz "ENQUANTO a pessoa estiver logada, o cabeçalho DEVE mostrar o sino". A §13 restringe ao `ShellHeader.tsx`, e foi isso que se fez. O catálogo de projetos (`/projects`), a página Notificações e Contas de IA usam `AppHeader` e ficam sem sino. Decidir se o sino entra também no `AppHeader` ou se REQ-007 passa a dizer "o cabeçalho das telas de projeto".
- **S-2 — `/start` sem código.** Vindo de um chat sem vínculo, a implementação responde "Este link expirou…" (REQ-016), não a instrução de REQ-019. As duas leituras são possíveis; vale fixar na spec qual frase vale para esse caso.

## Divergências entre o relatório do implementador e a evidência
- **task_03/04:** registram V-07 como completo, mas o texto do aviso do Telegram não cumpre REQ-028 (I-1), e o teste confere um texto montado a partir da implementação.
- **task_06 · 06.1:** está marcada `[x]` com REQ-020 coberto, mas a múltipla não atualiza a mensagem (I-2).
- **task_05 · 05.2:** "offset gravado a cada atualização" está certo, mas a decisão de repetir a atualização que falhou foi testada só com erro temporário. B-07 com toque antigo não foi exercitado (B-1).
- **Fechamentos das tarefas:** "`pnpm lint` sem erros" se confirma, mas o lint não pega as regras de parâmetros e de tamanho (I-4).

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-1 | task_05, task_06 | — |
| 2 | backend | medium | I-1, I-3, M-2 | task_03, task_04 | — |
| 3 | backend | medium | I-2, M-1 | task_06 | 1, 2 |
| 4 | refactor | low | I-4 | task_02, task_05 | — |

**Podem rodar em paralelo:** 1, 2 e 4 (arquivos disjuntos). O 3 vem depois do 1 e do 2.

### Lote 1 — Laço do Telegram não pode travar numa atualização · backend · critical

> Corrija sem alterar nada fora do listado. Leia antes `docs/specs/notificacoes-multicanal/reviews/review-001.md` (achado B-1), a spec (B-07, REQ-022, NFR-02, §19) e `.agents/rules/code-standards.md`.
> 1. **B-1** (task_05 · 05.2, task_06 · 06.1/06.2):
>    - Em `packages/api/src/application/services/notifications/telegramUpdateLoop.ts`, `telegramCallbackHandler.ts`, `telegramCallbackUpdateHandler.ts`, `telegramTextHandler.ts` e `telegramMessageUpdateHandler.ts`, as chamadas de resposta ao usuário (`answerCallbackQuery`, `sendMessage`) que falharem com `TelegramClientError` definitivo (`transient: false`: `rejected`, `blocked`, `unauthorized`) devem virar log `telegram_reply_failed` com só o código, sem chat, texto ou resposta (NFR-03). A atualização é então considerada processada e o offset avança.
>    - Erros temporários (`network`, `unavailable`, `rate_limited`) e erros de banco continuam repetindo a mesma atualização, como hoje.
>    - Uma resposta já entregue ao agente nunca é reenviada.
>    - Testes em `packages/api/test/telegram-update-loop.test.ts` ou `telegram-answer-callback.test.ts`, com o servidor falso devolvendo 400 em `answerCallbackQuery`:
>      - (a) o toque grava a resposta uma vez e o offset avança;
>      - (b) uma atualização seguinte (`/start` válido) é processada na mesma volta ou na próxima;
>      - (c) com 500 em `answerCallbackQuery` o offset não avança.
>    - Mantenha o teste "resumes at the failed update" para o caso temporário.
>
> Restrições: arquivos `.ts` com até 100 linhas, funções com até 30 linhas, até 3 parâmetros, sem comentários, sem dependências novas.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-update-loop.test.ts test/telegram-answer-callback.test.ts test/telegram-answer-text.test.ts` e `pnpm --dir packages/api typecheck`. Não marque como concluído sem essa saída.

### Lote 2 — Conteúdo das mensagens do Telegram · backend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `reviews/review-001.md` (achados I-1, I-3, M-2) e a spec (REQ-026, REQ-028, §7, §16 passo 2; REQ-021 de `docs/specs/notificacoes-por-email/spec.md`).
> 1. **I-1** (task_03 · 03.3, task_04 · 04.3):
>    - `telegramMessageNotice.ts` passa a incluir o nome do projeto, como o e-mail, e em EV-11 a linha com o endereço do PR por extenso.
>    - `notificationDispatcher.ts` (`buildOutgoingTelegram`) repassa `pullRequestUrl`.
>    - Atualize `telegramMessageNotice.test.ts` com valores da spec: projeto "Alpha" presente; EV-11 com o endereço do PR.
> 2. **I-3** (task_03 · 03.2, task_04 · 04.3):
>    - Se qualquer pergunta do pedido for `secret`, todas as mensagens do pedido saem sem botões, com "Pergunta sigilosa: responda no Flow Dev", e sem linha em `telegram_question_messages` (`telegramMessageQuestion.ts`, `infra/notifications/telegramQuestionSending.ts`).
>    - Teste: pedido com uma pergunta comum e uma secreta → nenhuma mensagem com `reply_markup` no falso.
> 3. **M-2** (task_04 · 04.3):
>    - A nova tentativa não reenvia as mensagens sem botões já enviadas (secretas ou longas).
>    - Teste em `notification-dispatch-telegram.test.ts`: falha na 2ª mensagem e nova tentativa → a 1ª, sem botões, não se repete.
>
> Restrições: arquivos `.ts` com até 100 linhas, funções com até 30 linhas, até 3 parâmetros, sem comentários, textos exatamente como na spec.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/notifications/telegramMessageNotice.test.ts src/application/services/notifications/telegramMessageQuestion.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts test/notification-dispatch-channels.test.ts` e `pnpm --dir packages/api typecheck`.

### Lote 3 — Escolha múltipla e confirmação no Telegram · backend · medium

> Depois dos lotes 1 e 2. Leia antes `reviews/review-001.md` (achados I-2, M-1) e a spec (REQ-020, REQ-021, REQ-025, DEC-10).
> 1. **I-2** (task_06 · 06.1):
>    - Após cada toque numa pergunta `multiSelect`, edite a mensagem (`editMessageText` com os botões novos) usando `buildTelegramQuestion` com o rascunho atualizado, para que os marcados apareçam com "✓".
>    - Acrescente ao `TelegramBotClient.editMessageText` o envio de `buttons` quando houver.
>    - Falha definitiva dessa edição vira log, sem travar o laço (siga o tratamento do lote 1).
>    - Teste de integração em `telegram-answer-callback.test.ts`: toque em "CSV" → o falso registra a edição com "✓ CSV"; novo toque → edição sem o "✓".
> 2. **M-1** (task_06 · 06.1):
>    - Em `telegramAnswerService.confirm`, com nenhuma opção marcada, responda pedindo ao menos uma escolha e não chame o controlador.
>    - Com outras perguntas do pedido ainda sem resposta, responda que a resposta foi guardada e que faltam as demais; "Respostas enviadas" só quando o envio ao agente aconteceu.
>    - Teste para os dois casos.
>
> Restrições: as mesmas do lote 1.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-answer-callback.test.ts test/telegram-bot-client.test.ts` e `pnpm --dir packages/api typecheck`.

### Lote 4 — Regras de parâmetros e de tamanho · refactor · low

> Pode rodar em paralelo com os lotes 1 e 2. Leia `reviews/review-001.md` (achado I-4) e `.agents/rules/code-standards.md`. Sem mudar comportamento.
> 1. **I-4**:
>    - `packages/api/src/cli/notificationsWorker.ts`: `runNotificationWorker` recebe um objeto de parâmetros. Ajuste `test/notification-worker.test.ts` e o `main`.
>    - `notificationFanOut.ts` (`buildChannelRecords`, `buildInboxItem`, `buildDeliveries`) e `workNotificationRecorder.ts` (`writeRecords`): até 3 parâmetros, com objeto.
>    - `application/services/review/reviewStepTurn.ts`: voltar a no máximo 100 linhas, por exemplo extraindo para um helper a leitura do relatório e a chamada de `recordReviewOutcome`.
>
> Restrições: sem comentários, funções com até 30 linhas, nenhum teste com expectativa alterada além da assinatura.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/notifications/workNotificationRecorder.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-worker.test.ts test/notification-recorder.test.ts test/notification-points-qa.test.ts test/notification-points-review-plan-publication.test.ts` e `pnpm --dir packages/api typecheck`.
