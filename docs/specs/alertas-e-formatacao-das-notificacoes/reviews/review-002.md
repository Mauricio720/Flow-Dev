---
title: "Revisão de conformidade 002: Alertas no navegador e formatação das notificações"
type: refactor
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 1
---

# Revisão de conformidade 002: Alertas no navegador e formatação das notificações

> **Data:** 2026-12-10 · **Escopo:** feature inteira, depois da rodada de correções da review-001 (lotes 1 e 2) · **Intervalo:** mudanças não commitadas sobre `HEAD` (`932e0bb`) na branch `flow/issue-43`
> **Spec:** `docs/specs/alertas-e-formatacao-das-notificacoes/spec.md`, `_tasks.md`, `task_01.md` a `task_06.md`; `reviews/review-001.md` e `reviews/correcoes-001.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `software-testing`

## Veredito: APROVADO COM RESSALVAS

Os 7 achados da review-001 estão corrigidos, e rodei a Conferência de cada um. O conversor agora renderiza listas aninhadas, itens soltos e formatação dentro de itens nas três saídas. Repeti a sonda com 389 documentos Markdown reais: nenhuma exceção e nenhuma tag desbalanceada. Ficam dois achados menores: um de clareza no código que a correção acrescentou ao dispatcher e o registro na spec da decisão sobre a pergunta de múltipla escolha, tomada nesta revisão.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 2 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api exec vitest run src/application/services/notifications` | exit 0 · 12 arquivos, 49 testes | ✅ |
| `pnpm --dir packages/api test` | exit 0 · 203 arquivos, 1.249 testes | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 216 arquivos, 1.191 testes | ✅ |
| `pnpm typecheck` / `pnpm lint` | exit 0 / exit 0 | ✅ |
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`) | exit 1 · 366 arquivos passaram, 1 falhou, 2 pulados; 1.495 testes passaram, 1 falhou: `session-latency.test.ts` (`inputP95Ms` 2.150 > 2.000) | ⚠️ fora da feature (ver "Falhas preexistentes") |
| `vitest run --config vitest.integration.config.ts test/session-latency.test.ts` | exit 0 · 1 teste | ✅ isolado |
| `vitest run --config vitest.integration.config.ts` com `telegram-resolution-sync`, `telegram-answer-text`, `telegram-bot-client`, `notification-dispatch-telegram`, `notification-dispatch-telegram-format`, `notification-dispatch-unbuildable` e `notification-dispatch-channels` | exit 0 · 7 arquivos, 33 testes | ✅ |
| Sonda (teste temporário, apagado): `toTelegramHtml`, `toEmailHtml` e `toPlainText` com lista aninhada, numerada aninhada, itens soltos, citação com lista, `<script>` e `javascript:` | sem exceção; saída formatada; HTML escapado; link inseguro sem `href` | ✅ |
| Sonda: `buildTelegramNotice` e `buildEventEmail` sobre 389 `.md` de `docs/specs` e `docs/qa`, cortados em 3.000 caracteres | 0 exceções no Telegram e no e-mail; 0 tags desbalanceadas. Sobram 15 linhas com `**`, todas de negrito cortado no limite de 3.000 caracteres (B-08 aceito: sai literal, sem tag aberta) ou de texto de código | ✅ |
| `wc -l` nos `.ts`/`.tsx` alterados | só `infra/database/schema.ts` passa de 100 (139; já tinha 138 antes) | ✅ |
| Playwright | não rodei de novo: as correções não tocaram `apps/web` nem `e2e/`. Na review-001, V-11a e V-11b passaram | — |

## Conferência dos achados da review-001

| Achado | Conferência rodada nesta revisão | Resultado |
|---|---|---|
| B-1 | testes de `agentTextTelegram`, `agentTextEmail`, `telegramMessageNotice` e `notificationEmailEvent` passam; casos novos com lista aninhada e saída exata (`agentTextTelegram.test.ts:8-11`, `agentTextEmail.test.ts:10-11,33-35`, `telegramMessageNotice.test.ts:8-14`, `notificationEmailEvent.test.ts:7-13`); `notification-dispatch-unbuildable.test.ts` prova que uma mensagem impossível de montar falha sozinha e o resto do lote sai | ✅ corrigido |
| B-2 | `grep -c "token.tokens"` → 1 em cada renderizador (`agentTextTelegram.ts:26`, `agentTextEmail.ts:26`, `agentTextPlain.ts:20`); casos exatos com `**`, crases, link `https`, `javascript:` e `<script>` dentro do item | ✅ corrigido |
| M-1 | `telegramResolutionSync.ts:31` registra `{ code: "resolution" }`; `telegram-resolution-sync.test.ts:31` confere o log exato, sem a resposta | ✅ corrigido |
| M-2 | `telegram-answer-text.test.ts:24,33` exigem a recusa sem `parse_mode` | ✅ corrigido |
| M-3 | `grep -c "bad_format" notificationDispatchRetry.ts` → 1; `conflict` volta a ser `network` transitório (`notificationDispatchRetry.ts:29`) | ✅ corrigido |
| M-4 | `translateTelegramError({ status, method, retryAfter, description })` (`telegramErrorTranslation.ts:7`, chamada em `telegramBotClient.ts:45`); `telegram-bot-client.test.ts` passa | ✅ corrigido |
| M-5 | `notification-dispatch-telegram.test.ts` com 97 linhas e `notification-dispatch-telegram-format.test.ts` com 60; os dois juntos somam 11 testes | ✅ corrigido |

## Conformidade com a spec

Os itens da review-001 que não foram tocados continuam ✅ (REQ-001 a REQ-017, REQ-019, REQ-020, REQ-022, NFR-01 a NFR-05, US-01, US-02, DEC-01 a DEC-06, §14, §24 e "Fora de escopo"). Abaixo, só o que mudou com as correções:

| Item | Status | Evidência |
|---|---|---|
| REQ-018 | ✅ | `agentTextList.ts` (subitem recuado em linha própria), `agentTextTelegram.ts:18,26` · testes de lista aninhada e de item formatado |
| REQ-021 | ✅ | aviso e pergunta pelo dispatcher; resolução em `telegramResolutionSync.ts:31` · V-03b, V-03c, `telegram-resolution-sync.test.ts:31` |
| REQ-023 | ✅ | `agentTextEmail.ts:17,26,30-39` (`<ul>` aninhado no `<li>`, `<p>` só nos itens soltos) · `notificationEmailEvent.test.ts:7-13` |
| US-03 cen. 1 / US-04 cen. 1 | ✅ | relatório com "Achados" aninhados sai formatado e sem `**` · `telegramMessageNotice.test.ts:8-14`, `notificationEmailEvent.test.ts:7-13` |
| Não muda: entregas com as mesmas regras | ✅ | a montagem entrou no `try` (`notificationDispatcher.ts:50-56`); uma falha ali vira falha não transitória daquela entrega e o lote continua · `notification-dispatch-unbuildable.test.ts` |
| Não muda: tentativas como hoje | ✅ | `notificationDispatchRetry.ts:27-32`: `conflict` voltou ao comportamento anterior; só `bad_format` é novo |
| Não muda: comandos e recusas em texto simples | ✅ | `telegram-update-loop.test.ts:28` (`toEqual` exato) e `telegram-answer-text.test.ts:24,33` |
| V-01d, V-01h, V-03f | ✅ | casos completados conforme a review-001 |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| `.ts` até 100 linhas (`code-standards.md`) | ✅ | maiores arquivos tocados: `notificationDispatcher.ts` com 96 linhas e `notification-dispatch-telegram.test.ts` com 97 |
| Funções até 30 linhas, até 3 parâmetros | ✅ | `renderTextList(token, parse)`, `translateTelegramError({…})` |
| Sem comentários, constantes nomeadas | ✅ | `NESTED_LIST_INDENT`, `UNBUILDABLE_MESSAGE_FAILURE` |
| Nomes claros (`code-standards.md`, "Comments": "use clear names") | ❌ | `notificationDispatcher.ts:69` embrulha falha de montagem do Telegram em `EmailSendError` → M-1 |
| Camadas, tRPC, pastas do Next, e2e | ✅ | as correções não tocaram nessas fronteiras |

## Achados

### M-1 (Menor) — Falha ao montar uma mensagem do Telegram vira `EmailSendError`
- **Onde:**
  - `packages/api/src/application/services/notifications/notificationDispatcher.ts:64-70` — `catch { throw new EmailSendError(UNBUILDABLE_MESSAGE_FAILURE); }` vale para os dois canais
- **Contra:** `.claude/rules/code-standards.md` (nomes que expressam o conceito)
- **Problema:** o comportamento está certo: a entrega falha sem nova tentativa e o lote segue. Mas uma mensagem do Telegram que não pôde ser montada é lançada como erro de e-mail, só para que `sendFailure` (`notificationDispatchRetry.ts:28`) a trate como falha conhecida. Quem lê o log ou o código pensa que houve um envio de e-mail, e qualquer `instanceof EmailSendError` futuro pega o caso errado.
- **Correção esperada:** uma falha com nome do próprio conceito, por exemplo `UnbuildableMessageError` com `failure: ChannelSendFailure`, reconhecida em `sendFailure` antes dos ramos por canal. O resultado continua `{ code: "rejected", transient: false }`, com uma única tentativa.
- **Teste de regressão:** não se aplica (refatoração). `notification-dispatch-unbuildable.test.ts` já cobre o comportamento.
- **Conferência:** `grep -n "EmailSendError" packages/api/src/application/services/notifications/notificationDispatcher.ts` → nenhuma saída; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-unbuildable.test.ts test/notification-dispatch-channels.test.ts` → passa.

### M-2 (Menor, docs) — Registrar na spec que a reedição do rascunho de múltipla escolha sai em texto simples
- **Onde:**
  - `docs/specs/alertas-e-formatacao-das-notificacoes/spec.md`, REQ-019 (linha 104)
  - `docs/specs/alertas-e-formatacao-das-notificacoes/spec.md`, "Sugestões fora do escopo"
  - `docs/specs/alertas-e-formatacao-das-notificacoes/spec.md`, "Histórico"
- **Contra:** REQ-019; decisão da pessoa operadora em 2026-12-10, nesta revisão ("Aceitar e registrar")
- **Problema:** `telegramAnswerService.ts:27-28` reedita a pergunta de múltipla escolha a cada toque com o `callback.text` do Telegram, sem formatação. A spec diz que a pergunta sai formatada e não trata a reedição. O código está de acordo com a decisão; falta registrá-la.
- **Correção esperada:** no fim de REQ-019, acrescentar: "Ao marcar uma opção numa pergunta de múltipla escolha, a mensagem é reeditada em texto simples, com o mesmo conteúdo e os mesmos botões." Em "Sugestões fora do escopo", acrescentar: "**Reedição formatada da pergunta de múltipla escolha:** guardar o contexto do trabalho junto da mensagem para remontá-la em HTML a cada toque." No Histórico: "2026-12-10 — Review-002: a reedição do rascunho de múltipla escolha sai em texto simples (REQ-019), por decisão da pessoa operadora."
- **Teste de regressão:** não se aplica (docs).
- **Conferência:** `grep -n "reeditada em texto simples" docs/specs/alertas-e-formatacao-das-notificacoes/spec.md` → 1 linha; `grep -n "Reedição formatada" docs/specs/alertas-e-formatacao-das-notificacoes/spec.md` → 1 linha.

## O que depende de você
- **Verificação manual (§22):** num navegador real, som audível e autoplay, aparência e clique da notificação nativa, atraso com a aba oculta por mais de 5 min; num cliente real do Telegram, um aviso de review com relatório que tenha listas aninhadas.

## Falhas preexistentes
- `pnpm --dir packages/api test:integration` → `test/session-latency.test.ts` falhou de novo na suíte completa (p95 2.150 ms > 2.000) e passou isolado. Mede a latência das sessões de terminal, que esta feature não toca, e já oscilava sob carga na review-001 e no Registro da task_03. O `qa-cycle-handover.test.ts` que o `correcoes-001.md` cita passou nesta execução completa. Não muda o veredito.
- E2E V-14 (review-001): intermitente na execução com 3 workers e compilação fria, passou isolado. Não foi reexecutado agora porque as correções não tocaram o web.

## Divergências entre o relatório do implementador e a evidência
- Nenhuma. As contagens e os resultados do `correcoes-001.md` batem com o que rodei: 49 testes unitários de notificações, 1.249 testes da API e 11 testes nos dois arquivos de dispatch do Telegram. A sonda com documentos reais também não teve exceções.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | refactor | low | M-1, M-2 | task_03 (correção do B-1 da review-001), task_02 (REQ-019) | — |

### Lote 1 — Nome da falha de montagem e registro na spec · refactor · low

> Corrija sem alterar nada fora do listado. Leia antes `docs/specs/alertas-e-formatacao-das-notificacoes/reviews/review-002.md` (achados M-1 e M-2) e `.claude/rules/code-standards.md`.
> 1. **M-1** — `packages/api/src/application/services/notifications/notificationDispatcher.ts:64-70` e `notificationDispatchRetry.ts:27-32`: troque o `EmailSendError` usado para a mensagem impossível de montar por um erro com nome próprio, por exemplo `UnbuildableMessageError` com `failure: ChannelSendFailure`. Ele vale para os dois canais e `sendFailure` o reconhece. Continua sendo uma única tentativa, com `lastError: "rejected"`. Conferência: `grep -n "EmailSendError" packages/api/src/application/services/notifications/notificationDispatcher.ts` sem saída.
> 2. **M-2** (docs) — `docs/specs/alertas-e-formatacao-das-notificacoes/spec.md`: acrescente o texto exato do achado M-2 em REQ-019, em "Sugestões fora do escopo" e no Histórico. Não mude mais nada na spec. Conferência: os dois `grep` do achado mostram 1 linha cada.
>
> Restrições: sem mudança de comportamento; arquivos até 100 linhas, funções até 30, sem comentários. Registre a correção em `reviews/correcoes-002.md`.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-unbuildable.test.ts test/notification-dispatch-channels.test.ts test/notification-dispatch-telegram.test.ts test/notification-dispatch-telegram-format.test.ts`. Não marque como concluído sem essa saída.
