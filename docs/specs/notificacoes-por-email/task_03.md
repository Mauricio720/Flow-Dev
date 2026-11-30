---
status: completed
title: Despacho, adaptador do Resend e worker
type: backend
complexity: high
---

# Task 03: Despacho, adaptador do Resend e worker

## Visão geral
Entrega o caminho de saída: o `ResendEmailSender` por `fetch`, o despacho que reavalia cada linha vencida (vencimento, operadora, preferências, relevância) e envia com novas tentativas, e o worker `notifications:worker` incluído no `dev`. Depois desta tarefa, uma linha gravada pelo recorder vira e-mail.

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-008: enviar 2 min depois da transição, não antes.
- REQ-010, REQ-011, REQ-015: descartar com `operator_changed`, `disabled`, `group_off`, `no_address` ou `expired` (mais de 24 h), na ordem da §16 fluxo 2; relevância → `resolved`.
- REQ-012: erro temporário → até 3 tentativas, +1 min e depois +5 min.
- REQ-013: 3ª falha ou erro definitivo → `failed` e `last_failure_at`.
- REQ-014: envio entregue apaga `last_failure_at`.
- §15: tradução do Resend (429 → `rate_limited`, 5xx → `unavailable`, rede → `network`, temporários; 401/403 → `unauthorized`, 422/outro 4xx → `rejected`, definitivos); `Idempotency-Key`; variáveis `RESEND_API_KEY`, `NOTIFICATION_EMAIL_FROM`, `RESEND_API_URL` (padrão `https://api.resend.com`).
- §14: destino lido das preferências na hora; a confirmação vai ao `pending_email` atual.
- §19, NFR-03: logs `notification_sent`, `notification_discarded` (motivo), `notification_retry`, `notification_failed` (código) com `deliveryId`, `kind`, `taskId`, sem endereço; `notifications_disabled` na partida sem variáveis.
- §20: sem as variáveis, o worker descarta como `not_configured`.
- NFR-02: laço a cada 5 s, lote de 20.
- DEC-04, DEC-05.

## Interfaces
- **Consome:** `NotificationDeliveryDao`, `NotificationSettingsDao`, `buildEventEmail`, `buildConfirmationEmail`, `NOTIFICATION_CATALOG` (task_01); `NotificationRelevance` (task_02); claim atual via `IssueClaimDao`.
- **Produz:**
  - `OutgoingEmail`, `EmailSendFailure`, `interface EmailSender` (spec §15) em `application/notifications/emailSender.ts`; `EmailSendError` que carrega `EmailSendFailure`.
  - `ResendEmailSender` em `infra/notifications/resendEmailSender.ts`.
  - `createNotificationDispatcher({ deliveries, settings, relevance, sender, clock, log })` com `tick(): Promise<number>` em `application/services/notifications/notificationDispatcher.ts` (+ `notificationDispatchChecks.ts`, `notificationDispatchRetry.ts`).
  - `createProductionNotificationDispatcher()` em `infra/notificationComposition.ts`; `src/cli/notificationsWorker.ts`; script `notifications:worker`.
  - `InMemoryEmailSender` roteirizável em `packages/api/test/support/inMemoryEmailSender.ts` (usado também pela task_04).

## Mini-tarefas

- [x] **03.1 — Porta `EmailSender` e `ResendEmailSender`**
  - **Arquivos:** `src/application/notifications/emailSender.ts`, `src/infra/notifications/resendEmailSender.ts`, `resendErrorTranslation.ts` (criar), `test/resend-email-sender.test.ts` (criar, com servidor HTTP local em `node:http`)
  - **Testes:** V-11a, V-11b, V-11c, V-11d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/resend-email-sender.test.ts` passa
- [x] **03.2 — Despacho: checagens e envio**
  - **Arquivos:** `notificationDispatcher.ts`, `notificationDispatchChecks.ts` (criar), `test/support/inMemoryEmailSender.ts` (criar), `test/notification-dispatch.test.ts` (criar)
  - **Testes:** V-09a, V-09b, V-09c, V-09d, V-09e, V-09f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch.test.ts` passa
- [x] **03.3 — Novas tentativas, desistência e aviso de falha**
  - **Arquivos:** `notificationDispatchRetry.ts` (criar), `notificationDispatcher.ts` (alterar), `test/notification-dispatch-retry.test.ts` (criar)
  - **Testes:** V-10a, V-10b, V-10c, V-10d
  - **Pronto quando:** teste acima passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **03.4 — Composição, worker e logs**
  - **Arquivos:** `src/infra/notificationComposition.ts`, `src/cli/notificationsWorker.ts` (criar), `packages/api/package.json` (scripts `notifications:worker` e inclusão no `dev`), `apps/web/.env.example` se existir (variáveis novas, sem valores reais), `test/notification-worker.test.ts` (criar)
  - **Testes:** V-09g, V-09h
  - **Pronto quando:** teste acima passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Worker no molde de `src/cli/issueDeletionWorker.ts` (laço com `AbortController`, log JSON em stderr no `tick_failed`), com intervalo de 5 000 ms. `idempotencyKey` = id da linha. Ordem das checagens: exatamente a da §16 fluxo 2; não configurado é checado antes de tudo (`not_configured`). Linhas `address_confirmation` pulam operadora, preferências e relevância, e vão ao `pending_email` atual (se não houver mais pendente, `discarded/no_address`).

### Arquivos relevantes
- `packages/api/src/cli/issueDeletionWorker.ts`, `src/infra/issueDeletionComposition.ts`: molde de worker e composição.
- `apps/web/e2e/fakeGithub/fakeGithubServer.ts`: molde de servidor HTTP local.

### Arquivos afetados
- `packages/api/package.json`: novo script e `dev`.

### Decisões relacionadas
- DEC-01, DEC-04, DEC-05.

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-11a: `send` faz `POST {RESEND_API_URL}/emails` com `Authorization: Bearer <chave>`, `Idempotency-Key` e corpo `{ from, to: [to], subject, html, text }` · adaptador + servidor HTTP local
- [ ] V-11b: 200 `{ id: "re_1" }` → `{ providerId: "re_1" }` · idem
- [ ] V-11c: 429 → `rate_limited`, 500 → `unavailable`, conexão recusada → `network`, todos `transient: true` · idem
- [ ] V-11d: 401 e 403 → `unauthorized`, 422 → `rejected`, todos `transient: false` · idem
- [ ] V-09a: linha com `due_at = T+120 s`, relógio em T+119 s → nada enviado; em T+120 s → 1 e-mail enviado, `state = sent`, `sent_at` e `provider_id` gravados · despacho + Postgres + sender em memória + relógio
- [ ] V-09b: US-05 cen. 1, grupo do evento desligado → `discarded/group_off`; geral desligado → `discarded/disabled`; sem endereço confirmado → `discarded/no_address`; nada enviado · idem
- [ ] V-09c: B-01, claim liberado ou com outra operadora → `discarded/operator_changed` · idem
- [ ] V-09d: US-02 cen. 2 / US-03 cen. 4, relevância falsa → `discarded/resolved` · idem com relevância real (seed resolvido)
- [ ] V-09e: REQ-015 / B-03, linha com 24 h 1 min → `discarded/expired`; worker parado 3 h e volta → envia as ainda válidas, descarta as resolvidas · idem
- [ ] V-09f: endereço confirmado trocado depois do registro → o e-mail vai ao endereço confirmado atual; com novo pendente, ainda ao anterior (REQ-004) · idem
- [ ] V-09g: sem `RESEND_API_KEY` → linhas pendentes viram `discarded/not_configured` e sai `notifications_disabled` na partida · composição + Postgres
- [ ] V-09h: os logs `notification_sent`/`discarded`/`retry`/`failed` têm `deliveryId`, `kind`, `taskId` e não contêm o endereço · despacho com log capturado
- [ ] V-10a: 429, 429, 200 → `sent` na 3ª; `next_attempt_at` em +1 min e depois +5 min · despacho + sender roteirizado
- [ ] V-10b: B-04, 3× 429 → `failed`, `attempts = 3`, `last_failure_at` gravado, `last_error = rate_limited` · idem
- [ ] V-10c: 422 na 1ª → `failed` com `attempts = 1`, sem nova tentativa · idem
- [ ] V-10d: com `last_failure_at` gravado, o próximo envio entregue o apaga · idem

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- `pnpm --dir packages/api notifications:worker` sobe e encerra com SIGINT (registrar no log da execução a saída).
- `pnpm --dir packages/api test`, `test:integration` e `typecheck` verdes ao fechar.

## Registro de execução
- 03.1 — `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/resend-email-sender.test.ts` — passou (7 testes).
- 03.2 — `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch.test.ts` — passou (4 testes).
- 03.3 — `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-dispatch-retry.test.ts` — passou (2 testes); `pnpm --dir packages/api typecheck` — passou.
- 03.4 — `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-worker.test.ts` — passou (2 testes; worker encerrou em SIGINT); `pnpm --dir packages/api typecheck` — passou.
- Revalidação 03.4 — o teste do worker passou usando o script `pnpm notifications:worker` e SIGINT (2 testes); `pnpm --dir packages/api typecheck` — passou. `.env.local` temporário restaurado/removido.
- Gates da task_03 — `pnpm --dir packages/api test` — passou (175 arquivos, 1.113 testes); `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api test:integration` — passou (291 arquivos, 1.215 testes; 2 arquivos e 5 testes ignorados); `pnpm --dir packages/api typecheck` — passou.
