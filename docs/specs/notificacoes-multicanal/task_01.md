---
status: completed
title: Dados, catálogo e preferências por canal
type: backend
complexity: high
---

# Task 01: Dados, catálogo e preferências por canal

## Visão geral
Cria a base que todas as outras tarefas consomem: a migration `0065_notification_channels` com as tabelas novas e a cópia das preferências do e-mail, os eventos EV-17 a EV-21 no catálogo, os tipos `NotificationChannel`, `NotificationDetail` e o contrato `ChannelSender`, e o serviço de preferências por canal. Nada aparece na tela ainda; a tela antiga continua lendo as preferências do e-mail pela linha `email` nova.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001: O sistema DEVE tratar EV-17 a EV-21 da §7 como parte do catálogo, com grupo e assunto da tabela da §7 (spec §6, §7).
- REQ-032 (parte do serviço): QUANDO a pessoa mudar um interruptor, o sistema DEVE salvar a escolha por canal (spec §6).
- §14: migration `0065_notification_channels` com `user_notification_channels`, `notification_deliveries.channel` e unicidade (`channel`, `occurrence_key`), `notification_inbox`, `user_telegram_links`, `telegram_link_codes`, `telegram_question_messages`, `telegram_poll_state`, com rollback.
- §7: ausência de preferência do App vale tudo ligado; a do Telegram vale desligado; desativar pelo rodapé do e-mail continua desligando só a coluna E-mail.
- Não muda (§9): cadastro, confirmação, troca de e-mail e link de desativação seguem a spec de e-mail.

## Interfaces
- **Consome:** `NOTIFICATION_CATALOG`, `NotificationEventCode`, `NotificationGroup` (`notificationCatalog.ts`); `notificationSettingsService.ts`; `drizzleNotificationSettingsDao.ts`; schema `infra/database/schema/notifications.ts`.
- **Produz:**
  - `NotificationEventCode` com `"EV-17"` a `"EV-21"` e as entradas do catálogo (assuntos da §7: "o QA aprovou o trabalho", "o QA terminou com ressalvas", "o QA falhou", "a conta de IA atingiu o limite de uso", "a sessão foi interrompida").
  - `type NotificationChannel = "email" | "app" | "telegram"`; `type ExternalNotificationChannel = "email" | "telegram"`.
  - `type NotificationDetail` exatamente como na spec §15; `WorkNotificationEvent.detail?: NotificationDetail`.
  - `interface ChannelSender { send(message: ChannelMessage): Promise<{ providerId: string }> }` e `type ChannelSendFailure` (§15) em `packages/api/src/application/notifications/channelSender.ts`; `EmailSender` passa a ser compatível com ele.
  - Tabelas drizzle exportadas: `userNotificationChannels`, `notificationInbox`, `userTelegramLinks`, `telegramLinkCodes`, `telegramQuestionMessages`, `telegramPollState`, e `notificationDeliveries.channel`.
  - `NotificationChannelPreferences`: `readChannels(userId) → Record<NotificationChannel, { enabled; groups: Record<NotificationGroup, boolean>; lastFailureAt: Date | null }>` e `updateChannel(userId, { channel, enabled?, groups? })`.

## Mini-tarefas

- [x] **01.1 — Migration 0065, schema drizzle e cópia das preferências**
  - **Arquivos:** `packages/api/drizzle/0065_notification_channels.sql` (criar), `packages/api/drizzle/0065_notification_channels_rollback.sql` (criar), `packages/api/drizzle/meta/_journal.json` (alterar), `packages/api/src/infra/database/schema/notifications.ts` (alterar), `packages/api/src/infra/database/schema/notificationChannels.ts` e `telegram.ts` (criar, para não passar de 100 linhas), `packages/api/test/notification-channels-migration.test.ts` (criar)
  - **Testes:** V-12a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-channels-migration.test.ts test/notifications-migration.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** confirme que 0065 é o próximo número livre e que o `when` do journal é maior que o da 0064 (ver commit a88a62e).
- [x] **01.2 — Catálogo EV-17–21, tipos de canal e de detalhe, contrato `ChannelSender`**
  - **Arquivos:** `packages/api/src/application/services/notifications/notificationCatalog.ts` (alterar), `notificationCatalog.test.ts` (alterar), `packages/api/src/application/notifications/channelSender.ts` (criar), `packages/api/src/application/notifications/emailSender.ts` (alterar), tipo do evento no recorder (`workNotificationRecorder.ts`, só o tipo)
  - **Testes:** REQ-001 (o teste do catálogo existente passa a conferir grupo e assunto de EV-17 a EV-21 contra a §7)
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/notifications/notificationCatalog.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **01.3 — Preferências por canal: leitura, gravação e desativação pelo rodapé**
  - **Arquivos:** `packages/api/src/infra/database/dao/notifications/drizzleNotificationChannelsDao.ts` (criar), `packages/api/src/application/services/notifications/notificationChannelPreferences.ts` (criar), `notificationSettingsService.ts` (alterar: a desativação e a leitura do e-mail passam pela linha `email`), `packages/api/test/notification-channel-preferences.test.ts` (criar)
  - **Testes:** V-12b, V-12h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-channel-preferences.test.ts test/notification-settings-service.test.ts test/notifications-unsubscribe.test.ts` passa

## Detalhes de implementação
Espelhe a migration `0064_notifications.sql` e seu rollback, e o teste `test/notifications-migration.test.ts` (aplica, confere, desfaz). O backfill é um `insert … select` de `user_notification_settings` para a linha `email`. O rollback remove as linhas `channel = 'telegram'` de `notification_deliveries` antes de derrubar a coluna e restaurar a unicidade de `occurrence_key`. As colunas antigas de `user_notification_settings` ficam (não as remova).

### Arquivos relevantes
- `packages/api/drizzle/0064_notifications.sql` e `_rollback.sql`: molde da migration.
- `packages/api/src/infra/database/schema/notifications.ts`: tabelas atuais.
- `packages/api/src/infra/database/dao/notifications/drizzleNotificationSettingsDao.ts`: leitura atual das preferências.
- `packages/api/src/application/services/notifications/notificationSettingsService.ts`: regra atual do e-mail e da desativação.

### Arquivos afetados
- Schema e DAO de notificações; journal do drizzle; catálogo.

### Decisões relacionadas
- DEC-05 (spec §17): uma linha por canal, colunas antigas deixam de ser lidas.
- DEC-01: a unicidade passa a ser por canal.

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-12a: banco com `user_notification_settings` de Ana (Falhas desligado, `last_failure_at` preenchido) → após 0065, a linha `email` de Ana tem `notify_failures = false` e o mesmo `last_failure_at`; entregas existentes ficam `channel = 'email'`; inserir duas entregas com a mesma `occurrence_key` em canais diferentes é aceito e no mesmo canal é recusado; o rollback remove as entregas `telegram`, as tabelas novas e restaura a unicidade antiga · Postgres de teste.
- [ ] V-12b: Ana sem linhas de App e Telegram → `readChannels` devolve App ligado nos três grupos e Telegram desligado; `updateChannel({ channel: "telegram", groups: { completed: false } })` muda só essa célula; a linha `email` preservada (US-06 cen. 3) · serviço + Postgres.
- [ ] V-12h: link de desativação do rodapé → só a coluna `email` fica `enabled = false`; App e Telegram intactos · serviço + Postgres.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Migration aplica e desfaz no banco de teste; suítes atuais de preferências e desativação verdes.
- `pnpm --dir packages/api typecheck` e `pnpm lint` sem erros; nenhum arquivo `.ts` acima de 100 linhas.

## Registro de execução
- 01.3: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-channel-preferences.test.ts test/notification-settings-service.test.ts test/notifications-unsubscribe.test.ts` — passou (3 arquivos, 11 testes). `pnpm --dir packages/api typecheck` e `pnpm lint` — passaram; todos os novos arquivos TypeScript conferidos têm menos de 100 linhas.
- Fora dos arquivos da mini-tarefa: `application/database/dao/notificationChannelsDao.ts` define o contrato persistente exigido pelo layered-backend; `notificationComposition.ts`, `test/support/notificationMail.ts` e `test/notifications-router.test.ts` injetam o novo serviço; `test/notifications-unsubscribe.test.ts` valida V-12h. `drizzleNotificationDeliveryDao.ts` passou a usar a chave única por canal já introduzida na migration, necessária para o e-mail de confirmação continuar funcionando.
- 01.2: `pnpm --dir packages/api exec vitest run src/application/services/notifications/notificationCatalog.test.ts` — passou (1 arquivo, 3 testes); `pnpm --dir packages/api typecheck` — passou.
- 01.1: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-channels-migration.test.ts test/notifications-migration.test.ts` — passou (2 arquivos, 3 testes); `pnpm --dir packages/api typecheck` — passou. Atualizei `test/databaseMigrations.ts` para aplicar 0065 nos bancos de integração e adaptei `test/notifications-migration.test.ts` para exercitar a estrutura histórica 0064; ambos são necessários porque o schema ORM passou a incluir a coluna nova.
