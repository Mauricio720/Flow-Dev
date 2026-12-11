---
title: "Revisão de conformidade 001: Alertas no navegador e formatação das notificações"
type: backend
complexity: high
verdict: REPROVADO
lotes: 2
---

# Revisão de conformidade 001: Alertas no navegador e formatação das notificações

> **Data:** 2026-12-10 · **Escopo:** feature inteira (tarefas 01 a 06, todas `completed`) · **Intervalo:** mudanças não commitadas sobre `HEAD` (`932e0bb`) na branch `flow/issue-43`
> **Spec:** `docs/specs/alertas-e-formatacao-das-notificacoes/spec.md`, `_tasks.md`, `task_01.md` a `task_06.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

O conversor de Markdown falha com listas, que aparecem em quase todo relatório de agente. Com uma lista aninhada, `toTelegramHtml` e `toPlainText` lançam exceção, e o aviso do Telegram e o e-mail não saem: isso acontece em 120 de 386 documentos Markdown reais do repositório. Dentro de itens de lista, negrito, código e links continuam crus (`**`, crases, `[x](url)`) nas três saídas. O lado do navegador, as preferências, a migration e o envio com volta ao texto simples atendem à spec.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 2 | 0 | 5 | 2 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `python3 -I <skill>/scripts/scan_diff.py --repo . --worktree --max-lines 100` | 116 arquivos; 2 arquivos longos (1 desta feature); 1 comentário; 2 "hollow" e 1 "secret-like" falsos positivos | — |
| `pnpm --dir packages/api test` | exit 0 · 203 arquivos, 1.242 testes | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 216 arquivos, 1.191 testes | ✅ |
| `pnpm typecheck` | exit 0 (api e web) | ✅ |
| `pnpm lint` | exit 0 (só `apps/web` tem script de lint) | ✅ |
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`) | exit 1 · 364 arquivos passaram, 1 falhou, 2 pulados; 1.494 testes passaram, 1 falhou (`session-latency.test.ts`, p95 2.155 ms > 2.000 ms) | ⚠️ falha fora da feature (ver "Falhas preexistentes") |
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-latency.test.ts` | exit 0 · 1 teste | ✅ isolado |
| `pnpm --dir apps/web e2e:prepare && pnpm --dir apps/web test:e2e e2e/notifications.spec.ts` | exit 1 · V-11a ✓ (4,3 s), V-11b ✓ (2,6 s); V-14 (jornada já existente) ✘ por timeout de 30 s esperando `switch "E-mail, Falhas"`, com a página mostrando "Sua sessão expirou" | ⚠️ |
| `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts -g "V-14"` (só o que falhou) | exit 0 · 1 passed (6,7 s) | ✅ intermitente: o Registro da task_06 já anotava timeouts do V-14 com compilação fria e máquina carregada |
| Sonda (teste Vitest temporário, apagado depois) com `toTelegramHtml`, `toEmailHtml` e `toPlainText` | lista aninhada `- a\n  - b` → `Error: Token with "list" type was not found` no Telegram e no texto simples; `- **CSV** — descrição` → `• **CSV** — descrição` | ❌ |
| Sonda com `buildTelegramNotice` e `buildEventEmail` sobre os 386 `.md` de `docs/specs` e `docs/qa` (primeiros 3.000 caracteres, como no corte real) | 120 lançam exceção no Telegram e 120 no e-mail; 136 têm itens de lista com Markdown cru | ❌ |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 | ✅ | `useNotificationAlerts.ts:24-29`, `alertedMark.ts:7-23` · V-06b, teste "alerts the first item that arrives on a browser that had none" |
| REQ-002 | ✅ | `useUnreadCount.ts:25` (`whenHidden: true`), `usePolling.ts:11` · V-09a |
| REQ-003 | ✅ | `useNotificationAlerts.ts:27`, `alertSound.ts` · V-06b, V-06c |
| REQ-004 | ✅ | `tabHighlight.ts:17-37`, `badgeFavicon.ts` · V-06i, V-06b, V-06d |
| REQ-005 | ✅ | `useTabAlertDevices.ts:25-37` · V-07a (`useNotificationAlerts.focus.test.tsx`) |
| REQ-006 | ✅ | `nativeNotification.ts:8` · V-06b, V-06e |
| REQ-007 | ✅ | `useNotificationAlertClick.ts:9-13`, `nativeNotification.ts:9-12` · V-07b |
| REQ-008 | ✅ | `alertedMark.ts:9`, `useRemoteAlert.ts` · V-08a |
| REQ-009 | ✅ | `alertedMark.ts:20-22` · V-06a |
| REQ-010 | ✅ | `latestUnread` (`drizzleNotificationInboxDao.ts`) · V-06d |
| REQ-011 | ✅ | `NotificationAlertsSection.tsx`, `drizzleNotificationAlertsDao.ts:10` · V-10a, V-05b |
| REQ-012 | ✅ | `notificationsClient.ts:38-44`, `inboxService.ts:17-21` · V-10f, V-05c, V-11a |
| REQ-013 | ✅ | `NotificationAlertsSection.tsx:34,38` · V-10e |
| REQ-014 | ✅ | `useBrowserNotificationPermission.ts:23-26`, `notificationsCopy.ts` · V-10b–V-10d, V-11b |
| REQ-015 | ✅ | `useBrowserNotificationPermission.ts:28-31` · V-10b |
| REQ-016 | ✅ | `agentTextSplit.ts`, `telegramMessageNotice.ts:30-31`, `notificationEmailEvent.ts:12,14` · V-01a–c, V-01h, V-04a |
| REQ-017 | ✅ | `telegramMessageNotice.ts:34-35` · V-01h |
| REQ-018 | ❌ | Listas aninhadas lançam exceção e itens de lista ficam com Markdown cru (`agentTextTelegram.ts:17,26,39`) → B-1, B-2 |
| REQ-019 | ✅ | `telegramMessageQuestion.ts:21-46` · V-02a–c. Ver "O que depende de você" sobre a edição do rascunho de múltipla escolha |
| REQ-020 | ✅ | `telegramMessageNotice.ts:14-15,39-49` · V-01i |
| REQ-021 | 🟡 | Aviso e pergunta: `telegramSender.ts`, `telegramQuestionSending.ts:35-41` · V-03b, V-03c. A edição de resolução refaz em texto simples sem registrar `telegram_format_fallback` (`telegramResolutionSync.ts:26-32`) → M-1 |
| REQ-022 | ✅ | `telegramMessageResolution.ts:7`, `telegramResolutionSync.ts:26-32` · V-02d, V-03d |
| REQ-023 | ❌ | Mesmo defeito do conversor: `toPlainText` lança exceção com lista aninhada e o e-mail não sai; `toEmailHtml` deixa `**`, crases e `[x](url)` crus em `<li>` (`agentTextEmail.ts:17-18,27`, `agentTextPlain.ts:14,20`) → B-1, B-2 |
| NFR-01 | ✅ | aceito; sem prova automática do atraso real (§22) |
| NFR-02 | ✅ | `notification-inbox-load.test.ts:31` (1.000 itens, p95 ≤ 200 ms, agora com `latest` e `alerts`) |
| NFR-03 | ✅ | `routers/notifications.ts` (`protectedProcedure`, `ctx.principal`); `nativeNotification.ts:8` só título e assunto · V-05c, V-05e |
| NFR-04 | ✅ | `alertSound.ts` (2 × 0,2 s), `tabHighlight.ts:3` (1 s); rótulos nos switches · V-06j, V-06i |
| NFR-05 | ✅ | `agentTextTelegram.ts:6,26`, `agentTextEmail.ts:8,27`, `agentTextEscape.ts` · V-01f, V-04b, V-04c |
| US-01 cen. 1–4 | ✅ | V-06b, V-07b, V-06c, V-08a |
| US-02 cen. 1–4 | ✅ | V-10a, V-06f, V-10b, V-10c/V-06e |
| US-03 cen. 1 | ❌ | "Nenhum `**`" só vale fora de listas; um relatório com lista aninhada nem gera a mensagem → B-1, B-2 |
| US-03 cen. 2–4 | ✅ | V-01i, V-03b, V-02a |
| US-04 cen. 1 | ❌ | Mesmo motivo de REQ-023 → B-1, B-2 |
| US-04 cen. 2 | ✅ | V-04b |
| B-01 a B-04, B-06, B-09, B-10 | ✅ | V-08a, V-06h, V-06j, V-10d, V-06g, V-06g (sessão), V-07c |
| B-05 | ✅ | aceito (NFR-01), sem teste |
| B-07 | ✅ | V-01b, V-01c |
| B-08 | ✅ | V-01e (`<pre>` fechado; `**negr` sai literal, sem tag aberta) |
| Não muda: contador visível a cada 15 s e no foco | ✅ | `usePolling.ts:11-18` · V-09b; `NotificationBell.test.tsx` |
| Não muda: clique no sino marca lido e abre | ✅ | `useNotificationInbox.ts:23-28` sem mudança de lógica |
| Não muda: criação de itens e entregas, corte de 3.000 | ❌ | As regras não mudaram, mas a entrega de um texto com lista aninhada passou a lançar exceção em `notificationDispatcher.ts:46`, fora do `try` → B-1 |
| Não muda: mesmos botões e respostas no Telegram | ✅ | `telegramMessageQuestion.ts:57-62` · V-02a, `telegram-answer-callback*.test.ts` |
| Não muda: comandos e recusas em texto simples | 🟡 | Código não passa `format` (`telegramCommands.ts`, `telegramAnswerRefusal.ts`); `/start` provado por `toEqual` exato (`telegram-update-loop.test.ts:28`); recusas sem asserção sobre `parse_mode` → M-2 |
| Não muda: e-mail com assunto e links | ✅ | `notificationEmailEvent.ts:16-18` · V-04a |
| Não muda: texto cru no registro | ✅ | Nenhuma mudança em `notificationFanOut.ts`; formatação só em `buildOutgoingTelegram` e `buildEventEmail` |
| DEC-01 | ✅ | `usePolling` com `whenHidden`; `unreadCount` com `latest` e `alerts` |
| DEC-02 | ✅ | `alertedMark.ts` (Web Locks + `localStorage`, sem trava quando não há `navigator.locks`) |
| DEC-03 | ✅ | `alertSound.ts` (oscilador, retomada no primeiro `pointerdown`/`keydown`) |
| DEC-04 | ✅ | `0068_notification_alerts.sql`, `schema/notificationAlerts.ts` |
| DEC-05 | ✅ | `marked: ^16.4.2` em `packages/api/package.json`; renderizadores próprios; `readFlatFrontmatter` |
| DEC-06 | ✅ | `telegramSender.ts`, `telegramQuestionSending.ts:35-41`, `telegramResolutionSync.ts:26-32` |
| §14 migration 0068 | ✅ | SQL + rollback, `_journal.json` (idx 65, `when` crescente), `test/databaseMigrations.ts` · V-05g |
| §24 Histórico multicanal | ✅ | linha de 2026-12-10 em `docs/specs/notificacoes-multicanal/spec.md` |
| Fora de escopo (toast, push, WebSocket, escolha de som, resumo do relatório) | ✅ | nada disso no diff |
| V-01a–c, f, g, j · V-02a–d · V-03a–e · V-04a–c · V-05a–g · V-06a–j · V-07a–d · V-08a · V-09a–b · V-10a–f | ✅ | testes existem com os nomes ou casos da matriz e passam |
| V-01d, V-01h | 🟡 | Passam, mas as listas do caso não têm formatação inline nem aninhamento, por isso não pegaram B-1 e B-2 |
| V-03f | 🟡 | ver "Não muda: comandos e recusas" → M-2 |
| V-11a–b | ✅ | `e2e/notifications.spec.ts` |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Sem comentários (`code-standards.md`, "Comments") | ✅ | Único comentário novo: `apps/web/e2e/notifications.spec.ts:5`, que explica uma limitação externa (`chrome-headless-shell`), exceção prevista na regra |
| `.ts` até 100 linhas (`code-standards.md`, "File Size") | ❌ | `packages/api/test/notification-dispatch-telegram.test.ts` foi de 92 para 149 linhas → M-5. `schema.ts` (139) já passava antes (138) |
| Funções até 30 linhas (`code-standards.md`) | ✅ | nenhuma função nova acima do limite |
| Até 3 parâmetros (`code-standards.md`, "Parameters") | ❌ | `translateTelegramError(status, method, retryAfter?, description?)` passou a ter 4 → M-4 |
| Sem linhas em branco dentro de funções | ✅ | |
| Constantes nomeadas | ✅ | `TELEGRAM_TEXT_LIMIT`, `BLINK_INTERVAL_MS`, `TONE_*`, `INBOX_POLL_INTERVAL_MS` etc. |
| Sem segredos no código | ✅ | o "secret-like" do scanner (`test/support/telegramDispatchSetup.ts:35`) é uma assinatura de função de teste |
| Camadas (`layered-backend`): contrato em `application/`, implementação em `infra/` | ✅ | `NotificationAlertsDao` em `application/database/dao`, `DrizzleNotificationAlertsDao` em `infra/`; composição em `infra/*Composition.ts` |
| tRPC (`trpc-nextjs`): `protectedProcedure`, Zod `.strict()`, erros mapeados | ✅ | `routers/notifications.ts`, `schemas/notifications.ts` (refine: ao menos um campo) · V-05d |
| Pastas do Next (`nextjs-folder-structure`) | ✅ | tudo em `features/notifications/{alerts,hooks,components}`; `usePolling` continua compartilhado em `src/hooks` |
| E2E (`e2e-testing.md`): localizadores acessíveis, sem credenciais, independentes | ✅ | `getByRole("switch", { name })`, `seed.user()` por teste |
| Verificação proporcional (`AGENTS.md`, "Verificação") | ✅ | sem aumento de timeout ou redução de workers; `warmUpServer.ts` ganhou a rota da página |
| Dependência nova só com DEC | ✅ | `marked` está na DEC-05 |

## Achados

### B-1 (Bloqueante) — Lista aninhada faz o conversor lançar exceção e a entrega não sai
- **Onde:**
  - `packages/api/src/application/services/notifications/agentTextTelegram.ts:17` — `list(token: Tokens.List) { return renderList(token, this.parser.parseInline.bind(this.parser)); }`
  - `packages/api/src/application/services/notifications/agentTextTelegram.ts:39` — `parseInline(item.tokens)` recebe tokens de bloco (`list`, `paragraph`)
  - `packages/api/src/application/services/notifications/agentTextPlain.ts:14` — mesmo `renderList` com `parseInline`
  - `packages/api/src/application/services/notifications/agentTextPlain.ts:28`
  - `packages/api/src/application/services/notifications/notificationEmailEvent.ts:11` — `toPlainText(detail.body)` (o e-mail também não sai)
  - `packages/api/src/application/services/notifications/notificationDispatcher.ts:46` — `buildOutgoingMessage` roda fora do `try` da linha 48
- **Contra:** REQ-018, REQ-023, US-03 cen. 1, US-04 cen. 1, §9 ("criar o item do app e as entregas com as mesmas regras")
- **Problema:** `- a\n  - b` gera `Error: Token with "list" type was not found` em `toTelegramHtml` e `toPlainText`, porque `parseInline` não aceita tokens de bloco. A exceção sai de `buildTelegramNotice` e de `buildEventEmail`, antes do `try` do envio: a mensagem não sai, o `tick` é interrompido e as outras entregas do lote ficam para depois. Relatórios de review e de QA quase sempre têm listas aninhadas (por exemplo "- **Onde:**" seguido de "  - `path`"). Na sonda com os 386 `.md` de `docs/specs` e `docs/qa`, cortados em 3.000 caracteres como no envio real, 120 lançam exceção no Telegram e 120 no e-mail. Os testes não pegaram o problema porque V-01d e V-01h usam listas de um nível só.
- **Correção esperada:** as três saídas renderizam listas aninhadas sem exceção. No Telegram e no texto simples, o subitem fica numa linha própria, com recuo e "•" ou número. No e-mail, um `<ul>`/`<ol>` aninhado dentro do `<li>`. Os itens de lista "soltos" (com `paragraph`) também passam a funcionar. Nenhum texto do agente pode derrubar a montagem da mensagem: se um texto ainda assim fizer o conversor falhar, a entrega segue o caminho de falha normal (`handleSendFailure`) e não interrompe o `tick`.
- **Teste de regressão:** em `agentTextTelegram.test.ts` e `agentTextEmail.test.ts`, um caso com `- **Onde:**\n  - \`a.ts:1\`\n  - \`b.ts:2\`\n\n- item solto\n\n- outro` para `toTelegramHtml`, `toPlainText` e `toEmailHtml`, com a saída exata esperada. Em `telegramMessageNotice.test.ts` e `notificationEmailEvent.test.ts`, um relatório com frontmatter e uma seção "Achados" com lista aninhada gera a mensagem, sem exceção e sem `**`. Os três falham hoje com a exceção.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/notifications/agentTextTelegram.test.ts src/application/services/notifications/agentTextEmail.test.ts src/application/services/notifications/telegramMessageNotice.test.ts src/application/services/notifications/notificationEmailEvent.test.ts` → passa, com os casos novos.

### B-2 (Bloqueante) — Negrito, código e links ficam crus dentro de itens de lista
- **Onde:**
  - `packages/api/src/application/services/notifications/agentTextTelegram.ts:26` — `text(token) { return escapeAgentHtml(token.text); }` ignora `token.tokens`
  - `packages/api/src/application/services/notifications/agentTextEmail.ts:27` — mesmo `text`
  - `packages/api/src/application/services/notifications/agentTextPlain.ts:20` — `text(token) { return token.text; }`
- **Contra:** REQ-018 ("negrito, itálico, tachado e código em linha", "links clicáveis"), REQ-023, US-03 cen. 1 ("nem os caracteres `#`, `>` ou `**`"), V-01j ("sem `**`")
- **Problema:** dentro de uma lista, o `marked` entrega o conteúdo do item como token `text` de bloco, com a formatação em `token.tokens`. O renderizador próprio usa só `token.text`, por isso `- **CSV** — descrição` vira `• **CSV** — descrição` no Telegram e no texto simples, e `<li><p>**CSV** — descrição</p></li>` no e-mail. O mesmo vale para crases e `[x](https://…)`, que perdem o link. Na sonda, 136 dos 386 documentos têm itens de lista com Markdown cru. O defeito chega à pessoa em toda review: "- **Onde:**", "- **Contra:**" etc.
- **Correção esperada:** um token `text` com `tokens` é renderizado com `parseInline(tokens)`; sem `tokens`, o texto é escapado (Telegram e e-mail) ou mantido (texto simples), como hoje. Item com negrito, código e link sai como `• <b>CSV</b> — <code>x</code> <a href="https://a.b">y</a>` no Telegram, com `<strong>`/`<code>`/`<a>` no e-mail e sem marcação no texto simples. O escape do HTML do agente e o filtro de protocolos não mudam (NFR-05).
- **Teste de regressão:** em `agentTextTelegram.test.ts` e `agentTextEmail.test.ts`, `- **CSV** — \`x\` [y](https://a.b) [z](javascript:alert(1))` com a saída exata nas três funções, incluindo `<script>` dentro de um item (continua escapado). Os casos falham hoje porque `**` e `[y](` aparecem na saída.
- **Conferência:** a mesma de B-1 passa; e `grep -n "token.tokens" packages/api/src/application/services/notifications/agentText{Telegram,Email,Plain}.ts` mostra o tratamento nos três renderizadores.

### M-1 (Menor) — A volta ao texto simples na edição de resolução não registra `telegram_format_fallback`
- **Onde:**
  - `packages/api/src/application/services/notifications/telegramResolutionSync.ts:26-32` — o `catch` refaz em `format: "plain"` sem `this.log`
- **Contra:** REQ-021 ("registrar `telegram_format_fallback` no log"), §16 ("A edição de resolução usa o mesmo caminho")
- **Problema:** aviso e pergunta registram o evento pelo dispatcher. A edição de resolução refaz em texto simples sem deixar rastro, e §19 conta com o log para apontar defeitos do conversor.
- **Correção esperada:** depois do reenvio simples bem-sucedido, `this.log("telegram_format_fallback", { code: "resolution" })` ou um código equivalente, sem texto do agente (§18).
- **Teste de regressão:** em `test/telegram-resolution-sync.test.ts`, o caso que já usa `failParseMode("editMessageText")` passa a verificar o log `telegram_format_fallback` sem a resposta `<CSV>` nos campos.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-resolution-sync.test.ts` → passa com a asserção nova.

### M-2 (Menor) — V-03f não prova que as recusas saem sem `parse_mode`
- **Onde:**
  - `packages/api/test/telegram-answer-text.test.ts:23` — `toContainEqual(expect.objectContaining({ text: "Para responder, toque num botão…" }))`
  - `packages/api/test/telegram-answer-text.test.ts:31` — idem para "A resposta excede o limite…"
- **Contra:** V-03f, §9 ("os textos atuais em texto simples")
- **Problema:** `/start` já é provado pelo `toEqual` exato de `telegram-update-loop.test.ts:28`. As recusas usam `objectContaining`, que continuaria passando se elas fossem com `parse_mode: "HTML"`.
- **Correção esperada:** as asserções das recusas verificam também a ausência de `parse_mode`.
- **Teste de regressão:** o próprio caso ajustado. Ele falha se `telegramAnswerRefusal`/`telegramCommands` passarem `format: "html"`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-answer-text.test.ts` → passa; `grep -n "parse_mode" packages/api/test/telegram-answer-text.test.ts` → ao menos 1 linha.

### M-3 (Menor) — `sendFailure` com ramos duplicados e mudança silenciosa do `conflict`
- **Onde:**
  - `packages/api/src/application/services/notifications/notificationDispatchRetry.ts:28-33`
- **Contra:** clareza (`code-standards.md`, "Conditionals": no máximo 3 `if` encadeados); §9 (tentativas como hoje)
- **Problema:** `bad_format` e `conflict` são testados duas vezes (linhas 28-29 e 31). O `conflict`, que antes caía em `{ code: "network", transient: true }`, agora vira `rejected` não transitório, uma mudança que a spec não pediu. Na prática o `conflict` só sai do `getUpdates`.
- **Correção esperada:** um único ramo para `TelegramClientError`: `bad_format` vira `{ code: "rejected", transient: false }`, `conflict` mantém o comportamento anterior (`network`, transitório) e o resto devolve `error.failure`.
- **Teste de regressão:** não se aplica (refatoração). O comportamento de `bad_format` já está coberto por V-03c.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts` → passa; `grep -c "bad_format" packages/api/src/application/services/notifications/notificationDispatchRetry.ts` → `1`.

### M-4 (Menor) — `translateTelegramError` com 4 parâmetros
- **Onde:**
  - `packages/api/src/infra/notifications/telegramErrorTranslation.ts:5` — `translateTelegramError(status, method, retryAfter?, description?)`
  - `packages/api/src/infra/notifications/telegramBotClient.ts:45` — chamada
- **Contra:** `.claude/rules/code-standards.md`, "Parameters" (no máximo 3; acima disso, objeto de parâmetros)
- **Correção esperada:** um objeto, por exemplo `translateTelegramError({ status, method, retryAfter, description })`, sem mudar o mapeamento.
- **Teste de regressão:** não se aplica (refatoração). V-03e já cobre o mapeamento.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-bot-client.test.ts` → passa; `pnpm --dir packages/api typecheck` → sem erros.

### M-5 (Menor) — Arquivo de teste acima de 100 linhas
- **Onde:**
  - `packages/api/test/notification-dispatch-telegram.test.ts` — 149 linhas (eram 92 em `HEAD`)
- **Contra:** `.claude/rules/code-standards.md`, "File Size". As outras tarefas desta feature já dividiram os testes por esse limite (`useNotificationAlerts.*.test.tsx`, `NotificationsPage.alerts.test.tsx`).
- **Correção esperada:** mover os casos de formatação (V-03b, V-03c e "resends a question in plain text once…") para `test/notification-dispatch-telegram-format.test.ts`, reaproveitando `test/support/telegramDispatchSetup.ts`. Os dois arquivos ficam com até 100 linhas e sem perda de casos.
- **Teste de regressão:** não se aplica (refatoração).
- **Conferência:** `wc -l packages/api/test/notification-dispatch-telegram*.test.ts` → cada um ≤ 100; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts test/notification-dispatch-telegram-format.test.ts` → passa com o mesmo total de testes (11).

## O que depende de você
- **Decisão — formatação da pergunta de múltipla escolha depois de um toque:** ao marcar uma opção, `telegramAnswerService.ts:27-28` reedita a mensagem com o texto que o Telegram devolve no callback (`callback.text`, sem formatação) e sem `parse_mode`. A pergunta perde o negrito do título, do cabeçalho e das opções. Conteúdo e botões continuam certos. A spec não previu esse caso. Opções: (A) aceitar e registrar em §9/REQ-019 que a reedição do rascunho sai em texto simples; (B) remontar a pergunta formatada na reedição, o que exige guardar ou buscar o contexto do trabalho (projeto, número, título, endereço) junto da mensagem. Recomendação: A nesta Issue, porque B mexe no registro das mensagens de pergunta, e deixar B como sugestão fora do escopo.
- **Verificação manual (§22, sem prova automática):** num navegador real, o som audível e o bloqueio por autoplay antes do primeiro clique; a aparência e o clique da notificação nativa no sistema; o atraso com a aba oculta por mais de 5 min; e, num cliente real do Telegram, um aviso de review com o relatório formatado, depois da correção de B-1 e B-2.

## Falhas preexistentes
- `pnpm --dir packages/api test:integration` → `test/session-latency.test.ts` falhou na suíte completa (`inputP95Ms` 2.155 > 2.000) e passou isolado logo depois. O teste mede a latência das sessões de terminal, que esta feature não toca, e oscila com a carga da máquina: o Registro da task_03 já anota "latência acima de 2 s sob carga" na primeira execução completa. Não muda o veredito.

## Divergências entre o relatório do implementador e a evidência
- task_01, critérios de sucesso: "Todos os testes atribuídos implementados e passando" e REQ-018 dado como feito. Os testes passam, mas o conversor lança exceção com lista aninhada e deixa Markdown cru nos itens de lista (B-1, B-2). V-01d e V-01j foram escritos com listas de um nível sem formatação inline.
- task_02, 02.1: V-01h dado como prova de US-03 cen. 1 ("nenhum `**`"). O fixture não tem listas, e um relatório real de review sai com `**` nos itens ou nem sai (B-1, B-2).
- task_03, 03.3: V-03f dado como coberto pela execução de `telegram-update-loop.test.ts` e `telegram-answer-callback.test.ts`. Nenhum desses testes verifica `parse_mode` nas recusas (M-2).

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | high | B-1, B-2 | task_01, task_02 | — |
| 2 | backend | low | M-1, M-2, M-3, M-4, M-5 | task_03 | — |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos: o lote 1 só toca `agentText*`, `telegramMessageNotice*`, `notificationEmailEvent*` e `notificationDispatcher.ts`; o lote 2, `telegramResolutionSync.ts`, `notificationDispatchRetry.ts`, `telegramErrorTranslation.ts`, `telegramBotClient.ts` e testes de integração do Telegram).

### Lote 1 — Listas no conversor do texto do agente · backend · high

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes o relatório `docs/specs/alertas-e-formatacao-das-notificacoes/reviews/review-001.md` (achados B-1 e B-2), a spec (REQ-018, REQ-020, REQ-023, NFR-05, DEC-05) e `.claude/rules/code-standards.md`.
> 1. **B-2** (task_01 · 01.2 e 01.3) — `packages/api/src/application/services/notifications/agentTextTelegram.ts`, `agentTextEmail.ts`, `agentTextPlain.ts`: o renderizador `text` usa `this.parser.parseInline(token.tokens)` quando o token tem `tokens`; sem `tokens`, mantém o comportamento atual (escape no Telegram e no e-mail). Resultado: `- **CSV** — \`x\` [y](https://a.b)` vira `• <b>CSV</b> — <code>x</code> <a href="https://a.b">y</a>` no Telegram, `<li>` com `<strong>`, `<code>` e `<a>` no e-mail, e `• CSV — x y` no texto simples. Links `javascript:` continuam sem `href` e HTML do agente continua escapado. Teste: casos exatos nos três formatos em `agentTextTelegram.test.ts` e `agentTextEmail.test.ts`.
> 2. **B-1** (task_01 · 01.2/01.3, task_02 · 02.1/02.3) — mesmos três arquivos: listas aninhadas e itens soltos (com `paragraph`) renderizam sem exceção. No Telegram e no texto simples, o subitem vai em linha própria com recuo e "•" ou número; no e-mail, `<ul>`/`<ol>` aninhado no `<li>`. Use `this.parser.parse` para os tokens de bloco do item; `parseInline` só recebe tokens inline. Em `packages/api/src/application/services/notifications/notificationDispatcher.ts`, uma falha ao montar a mensagem (linha 46) não pode interromper o `tick`: a entrega segue `handleSendFailure` como falha não transitória e o lote continua. Testes: lista aninhada e itens soltos nos três formatos; em `telegramMessageNotice.test.ts` e `notificationEmailEvent.test.ts`, um relatório com frontmatter e seção "Achados" com lista aninhada gera a mensagem, com o veredito, sem `**` e sem exceção. Se acrescentar o teste do dispatcher, use o padrão de `test/notification-dispatch-telegram.test.ts` num arquivo novo, porque aquele já passa de 100 linhas (lote 2).
>
> Restrições: arquivos `.ts` com até 100 linhas (divida o renderizador se precisar, como `agentTextTelegramRenderer.ts`), funções com até 30 linhas, até 3 parâmetros, sem comentários, sem dependências novas, uma instância `new Marked({ renderer })` por saída. O texto continua cru no registro (DEC-06) e o corte de 3.000 não muda. Registre cada correção em `reviews/correcoes-001.md`.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/notifications`, `pnpm --dir packages/api typecheck`, `pnpm --dir packages/api test` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-telegram.test.ts test/notification-dispatch-channels.test.ts`. Não marque como concluído sem essa saída.

### Lote 2 — Acabamento do envio pelo Telegram · backend · low

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes o relatório `docs/specs/alertas-e-formatacao-das-notificacoes/reviews/review-001.md` (achados M-1 a M-5) e `.claude/rules/code-standards.md`.
> 1. **M-1** (task_03 · 03.3) — `packages/api/src/application/services/notifications/telegramResolutionSync.ts`: depois do reenvio em texto simples bem-sucedido, registre `telegram_format_fallback` com um código fixo (por exemplo `{ code: "resolution" }`), sem a resposta nem o texto do agente (REQ-021, §18). Teste: `test/telegram-resolution-sync.test.ts` verifica o log no caso que já usa `failParseMode("editMessageText")`. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-resolution-sync.test.ts` passa.
> 2. **M-2** (task_03 · 03.3) — `packages/api/test/telegram-answer-text.test.ts:23` e `:31`: as asserções das recusas verificam também que a mensagem não tem `parse_mode` (V-03f, §9). Conferência: o arquivo passa e `grep -n "parse_mode" packages/api/test/telegram-answer-text.test.ts` mostra ao menos uma linha.
> 3. **M-3** (task_03 · 03.2) — `packages/api/src/application/services/notifications/notificationDispatchRetry.ts:28-33`: um único ramo para `TelegramClientError`. `bad_format` vira `{ code: "rejected", transient: false }`, `conflict` volta ao comportamento anterior (`{ code: "network", transient: true }`) e o resto devolve `error.failure`. Conferência: `grep -c "bad_format" …/notificationDispatchRetry.ts` → `1`.
> 4. **M-4** (task_03 · 03.1) — `packages/api/src/infra/notifications/telegramErrorTranslation.ts:5` e a chamada em `telegramBotClient.ts:45`: troque os 4 parâmetros por um objeto, sem mudar o mapeamento. Conferência: `test/telegram-bot-client.test.ts` passa.
> 5. **M-5** (task_03 · 03.2) — `packages/api/test/notification-dispatch-telegram.test.ts` (149 linhas): mova os casos de formatação (V-03b, os dois V-03c e "resends a question in plain text once when Telegram rejects its HTML") para `packages/api/test/notification-dispatch-telegram-format.test.ts`. Os dois arquivos ficam com até 100 linhas e o total continua em 11 testes. Conferência: `wc -l packages/api/test/notification-dispatch-telegram*.test.ts` → cada um ≤ 100.
>
> Restrições: sem mudança de comportamento além de M-1 e da volta do `conflict` em M-3; arquivos até 100 linhas, funções até 30, até 3 parâmetros, sem comentários. Registre cada correção em `reviews/correcoes-001.md`.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/telegram-resolution-sync.test.ts test/telegram-answer-text.test.ts test/telegram-bot-client.test.ts test/notification-dispatch-telegram.test.ts test/notification-dispatch-telegram-format.test.ts`. Depois que os dois lotes terminarem, rode uma vez `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`). Não marque como concluído sem essa saída.
