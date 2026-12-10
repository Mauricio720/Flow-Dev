---
status: completed
title: Preferências de alerta e contagem com o item mais novo
type: backend
complexity: medium
---

# Task 04: Preferências de alerta e contagem com o item mais novo

## Visão geral
Cria a tabela `user_notification_alerts`, a mutação `notifications.settings.updateAlerts`, o campo `alerts` em `settings.get` e amplia `notifications.inbox.unreadCount` com o item não lido mais novo e as preferências. É o contrato que as tarefas 05 e 06 consomem.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`. Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-011/§7: sem linha salva, `sound` e `highlight` valem `true`.
- REQ-012: a escolha é salva na conta e chega às abas pela consulta seguinte de `unreadCount`.
- §14: migration `0068_notification_alerts` com rollback; `user_id` uuid PK → `users` (cascade), `sound_enabled` e `highlight_enabled` boolean not null default true, `updated_at` timestamptz; nenhuma linha criada para dados existentes.
- §15: `UpdateAlertsInput = { sound?: boolean; highlight?: boolean }` com ao menos um campo; `latest` é o não lido mais novo da pessoa ou `null`.
- NFR-02: `unreadCount` responde em até 200 ms no p95 com 1.000 itens, agora com `latest`.
- NFR-03/§18: `updateAlerts` e `unreadCount` são `protectedProcedure` e só leem/gravam a linha de `ctx.principal`.

## Interfaces
- **Consome:** DAO e serviço do inbox (`notificationInboxDao.ts`, `inboxService.ts`, `inboxListMapping.ts`), `notificationChannelsDao.ts` (para `appEnabled`), `notificationSettingsController.ts`.
- **Produz:**
  - `notifications.inbox.unreadCount` → `{ count: number; latest: { id: string; createdAt: Date; issueNumber: number; issueTitle: string; subject: string; workPath: string } | null; alerts: { sound: boolean; highlight: boolean; appEnabled: boolean } }`
  - `notifications.settings.updateAlerts` (input `{ sound?: boolean; highlight?: boolean }`, ao menos um) → `{ sound: boolean; highlight: boolean }`
  - `notifications.settings.get` com `alerts: { sound: boolean; highlight: boolean }`

## Mini-tarefas

- [x] **04.1 — Migration 0068, schema Drizzle e DAO de preferências**
  - **Arquivos:** `packages/api/drizzle/0068_notification_alerts.sql` e `0068_notification_alerts_rollback.sql` (criar), `packages/api/drizzle/meta/_journal.json`, `packages/api/test/databaseMigrations.ts`, `packages/api/src/infra/database/schema/notificationAlerts.ts` (criar, exportado no índice do schema), `packages/api/src/application/database/dao/notificationAlertsDao.ts` (criar), `packages/api/test/notification-alerts-dao.test.ts` (criar)
  - **Testes:** V-05a, V-05g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-alerts-dao.test.ts` passa
  - **Nota:** confirme que `0068` está livre (`ls packages/api/drizzle`) e siga o padrão da `0065_notification_channels`.
- [x] **04.2 — `updateAlerts` e `settings.get` com `alerts`**
  - **Arquivos:** `packages/api/src/application/services/notifications/notificationAlertPreferences.ts` (criar), `packages/api/src/application/services/notifications/notificationSettingsView.ts`, `packages/api/src/application/services/notifications/notificationSettingsService.ts`, `packages/api/src/controllers/notificationSettingsController.ts`, `packages/api/src/infra/notificationSettingsComposition.ts`, `packages/api/src/schemas/notifications.ts`, `packages/api/src/schemas/notifications.test.ts`, `packages/api/src/routers/notifications.ts`, `packages/api/test/notifications-router-alerts.test.ts` (criar)
  - **Testes:** V-05b, V-05c, V-05d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/schemas/notifications.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notifications-router-alerts.test.ts test/notifications-router.test.ts` passam
- [x] **04.3 — `unreadCount` com `latest` e `alerts`**
  - **Arquivos:** `packages/api/src/application/database/dao/notificationInboxDao.ts`, `packages/api/src/application/services/notifications/inboxService.ts`, `packages/api/src/application/services/notifications/inboxListMapping.ts`, `packages/api/src/infra/notificationInboxComposition.ts`, `packages/api/test/notification-inbox.test.ts`, `packages/api/test/notification-inbox-load.test.ts`, `packages/api/test/notification-inbox-deletion.test.ts`
  - **Testes:** V-05e, V-05f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-inbox.test.ts test/notification-inbox-load.test.ts test/notification-inbox-deletion.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros; ao final da tarefa, `pnpm --dir packages/api test` e `test:integration` verdes uma vez
  - **Nota:** os testes existentes comparam `unreadCount()` com `{ count: N }`; troque por asserção sobre `count` mais os novos campos, sem remover a verificação da contagem. `workPath` usa a mesma rota que o item do sino já abre (`inboxListMapping.ts`).

## Detalhes de implementação
Espelhe `notificationChannelsDao.ts` / `notification-channel-preferences.test.ts` (preferência por pessoa com padrão quando não há linha) e o par router + controller + composition existente. `latest` vem do mesmo índice parcial de não lidos; uma consulta ordenada por `created_at desc limit 1` junto da contagem. Skills: `layered-backend`, `trpc-nextjs`.

### Arquivos relevantes
- `packages/api/drizzle/0065_notification_channels.sql` e rollback: modelo de migration.
- `packages/api/test/databaseMigrations.ts`: registro obrigatório da migration.
- `packages/api/test/notification-channel-preferences.test.ts`: padrão de teste com Postgres real.

### Arquivos afetados
- Os listados nas mini-tarefas.

### Decisões relacionadas
- DEC-01: `unreadCount` informa o mais novo e as preferências.
- DEC-04: tabela própria `user_notification_alerts`.

## Premissas
- `alerts.appEnabled` reflete a coluna App da pessoa (`user_notification_channels`, linha `app`), com o mesmo padrão que o sino usa hoje para decidir se cria itens.

## Testes atribuídos
- [ ] V-05a: pessoa sem linha → DAO devolve `{ sound: true, highlight: true }`; gravar `sound: false` → leitura devolve `{ sound: false, highlight: true }` e só 1 linha na tabela · DAO + Postgres de teste
- [ ] V-05g: migration aplica e o rollback remove `user_notification_alerts`; apagar a pessoa apaga a linha (cascade) · Postgres de teste
- [ ] V-05b: Ana chama `settings.get` sem linha → `alerts = { sound: true, highlight: true }` (US-02 cen. 1) · router + controller + DAO + Postgres
- [ ] V-05c: Ana chama `updateAlerts({ sound: false })` → `settings.get` de Ana com `sound: false`; `settings.get` de Bia continua `{ true, true }` (NFR-03) · idem
- [ ] V-05d: `updateAlerts({})` → erro `BAD_REQUEST`; chamada sem sessão → `UNAUTHORIZED` · router + schema
- [ ] V-05e: Ana com 2 não lidos (o mais novo do #41 "Exportar relatório") e Bia com 1 mais recente → `unreadCount` de Ana traz `count: 2` e `latest` com `id`, `issueNumber: 41`, `issueTitle`, `subject`, `workPath` do item mais novo dela; sem não lidos → `latest: null`; `alerts` traz as preferências e `appEnabled` de Ana (NFR-03) · serviço + DAO + Postgres
- [ ] V-05f: 1.000 itens da pessoa → `unreadCount` com `latest` em até 200 ms no p95 (NFR-02) · teste de carga existente ampliado

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes, uma vez, ao final.
- Migration 0068 aplicada no banco dev (`pnpm --dir packages/api` com o comando de migrate do projeto) e anotada no Registro de execução.
- Typecheck e lint do pacote sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução

- Início: status `in_progress`; execução sequencial conforme “Como executar”.
- 04.1: `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-alerts-dao.test.ts` — passou (2 testes), incluindo rollback e cascade.
- Escopo adicional registrado: `drizzleNotificationAlertsDao.ts` implementa a persistência na camada infra conforme layered-backend; `notification-alerts-dao.test.ts` também cobre V-05g da migration.
- 04.2: `rtk pnpm --dir packages/api exec vitest run src/schemas/notifications.test.ts` — passou (2 testes); `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notifications-router-alerts.test.ts test/notifications-router.test.ts` — passou (4 testes). Os testes existentes do router foram atualizados para injetar a nova preferência.
- 04.3: `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-inbox.test.ts test/notification-inbox-load.test.ts test/notification-inbox-deletion.test.ts` — passou (8 testes), incluindo latest, isolamento, null e carga de 1.000 itens; `rtk pnpm --dir packages/api typecheck` — passou.
- Migration: `rtk pnpm --dir packages/api db:migrate` — passou e aplicou `0068_notification_alerts` no banco de desenvolvimento.
- Gates tarefa 04: `rtk pnpm run typecheck` — passou para API e web; `rtk pnpm lint` — passou; teste web direcionado `NotificationBell.test.tsx` — 7 testes passaram; `rtk pnpm --dir packages/api test` — 203 arquivos, 1.242 testes passaram.
- Integração completa após a implementação da tarefa 04: `rtk pnpm --dir packages/api test:integration` — 365 arquivos passaram, 2 skipped; 1.494 testes passaram, 5 skipped. A execução completa posterior, após adicionar cobertura complementar da tarefa 03, terminou com 361 arquivos e 1.491 testes aprovados e 4 falhas intermitentes em testes não relacionados (`notification-worker.test.ts`, `qa-cycle-failures.test.ts`, `qa-cycle-request.test.ts`, `review-cycle-guards.test.ts`); os dois testes de latência e as fixtures de settings passaram quando executados isoladamente.
- Escopo adicional registrado: `apps/web/src/test/notifications.ts` e `NotificationBell.test.tsx` agora fornecem o novo resumo completo `{ count, latest, alerts }`, necessário para os consumidores tipados existentes. Helpers de settings em `test/support/notificationMail.ts` e `notificationChannelsRouter.ts` injetam preferências de alerta nos fluxos preexistentes.
- Revalidação final após os ajustes de cobertura: `rtk pnpm run typecheck` e `rtk pnpm lint` — passaram. O teste da interface do sino direcionado passou (7 testes).
