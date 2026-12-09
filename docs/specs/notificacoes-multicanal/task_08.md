---
status: completed
title: Página de preferências e conexão do Telegram
type: frontend
complexity: medium
---

# Task 08: Página de preferências e conexão do Telegram

## Visão geral
Fecha a feature na tela: os procedimentos `settings.updateChannel`, `telegram.createLink` e `telegram.unlink`, a grade canal × grupo e a seção Telegram da página Notificações, a jornada e2e da conexão com o Telegram falso e as atualizações de ambiente e documentação da §20 e §24.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-031: a página mostra a grade com as colunas E-mail, App e Telegram, as linhas Esperando você, Etapa concluída e Falhas, e um interruptor geral por coluna.
- REQ-032 (tela): mudar um interruptor salva a escolha por canal.
- REQ-033: sem e-mail confirmado ou sem Telegram conectado, a coluna aparece desabilitada com "Confirme seu e-mail" ou "Conecte o Telegram".
- REQ-034: sem o bot configurado, a página mostra "O Telegram não está configurado neste servidor" e esconde "Conectar Telegram".
- REQ-035 (tela): "A última mensagem do Telegram não foi entregue em <data>", como o aviso atual do e-mail.
- US-02 (tela): "Conectar Telegram" mostra o link válido por 15 min; conectado mostra "Conectado como @ana" e "Desconectar".
- NFR-05: cada célula da grade tem rótulo com canal e grupo.
- §15: `settings.updateChannel` substitui `settings.update`; `settings.get` ganha `channels` e `telegram`; `telegram.createLink` sem configuração → `PRECONDITION_FAILED telegram_not_configured`.
- §20/§24: `.env.e2e` com as variáveis do Telegram apontando para o falso; spec de e-mail com a linha no Histórico (DEC-06 revogada); esta spec com o número real da migration e os pontos de registro reais.
- Não muda (§9): a jornada atual do e-mail (`notifications.spec.ts`) continua verde.

## Interfaces
- **Consome:** `NotificationChannelPreferences` (task 01); `TelegramLinkService.createLink`/`unlink`, `readTelegramConfig` (tasks 03 e 05); `fakeTelegramServer` (task 03); router `notifications` com `inbox` (task 07).
- **Produz:** `notifications.settings.get()`, `notifications.settings.updateChannel({ channel, enabled?, groups? })`, `notifications.telegram.createLink()`, `notifications.telegram.unlink()` com as formas da §15; componentes `NotificationChannelGrid.tsx` e `NotificationTelegramSection.tsx`.

## Mini-tarefas

- [x] **08.1 — Procedimentos de preferências por canal e do Telegram**
  - **Arquivos:** `packages/api/src/routers/notifications.ts` (alterar), `packages/api/src/controllers/notificationSettingsController.ts` ou o controller atual de preferências (alterar), `packages/api/src/controllers/notificationTelegramController.ts` (criar), `packages/api/test/notifications-router-channels.test.ts` (criar), `packages/api/test/notifications-router.test.ts` (alterar só onde `settings.update` mudou)
  - **Testes:** V-12g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notifications-router-channels.test.ts test/notifications-router.test.ts` passa
- [x] **08.2 — Grade canal × grupo e seção Telegram na página**
  - **Arquivos:** `apps/web/src/features/notifications/components/NotificationChannelGrid.tsx`, `NotificationTelegramSection.tsx` e seus `.test.tsx` (criar), `NotificationsPage.tsx`, `NotificationsPage.test.tsx`, `NotificationStatus.tsx` (alterar), `NotificationSwitches.tsx` (substituir pela grade ou remover), `apps/web/src/features/notifications/hooks/useNotificationSettings.ts`, `notificationsClient.ts`, `notificationsCopy.ts`, `types.ts` (alterar)
  - **Testes:** V-12d, V-12e, V-12f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/notifications` passa; `pnpm --dir apps/web typecheck` sem erros
- [x] **08.3 — Jornada e2e da conexão com o Telegram e ambiente de e2e**
  - **Arquivos:** `apps/web/e2e/telegram-link.spec.ts` (criar), `apps/web/e2e/globalSetup.ts` ou `notificationWorkerSetup.ts` (alterar: sobe o Telegram falso), `apps/web/.env.e2e` (alterar: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_API_URL` do falso), `apps/web/e2e/notifications.spec.ts` (alterar só onde a página mudou)
  - **Testes:** V-15, V-13c
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web test:e2e e2e/telegram-link.spec.ts e2e/notifications.spec.ts` passam, sem `fixme` nem `skip`
- [x] **08.4 — Documentação da entrega**
  - **Arquivos:** `docs/specs/notificacoes-por-email/spec.md` (alterar: linha no Histórico apontando para a DEC-06 desta spec), `docs/specs/notificacoes-multicanal/spec.md` (alterar: número real da migration e pontos de registro reais na §13 e §14, linha no Histórico)
  - **Testes:** nenhum teste novo; a prova é a verificação final
  - **Pronto quando:** `pnpm lint`, `pnpm typecheck` e `pnpm build` verdes; `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration` e `pnpm --dir apps/web test` verdes (Definição de pronto §24)

## Detalhes de implementação
A página atual (`NotificationsPage.tsx`, `NotificationSwitches.tsx`, `NotificationStatus.tsx`) vira: e-mail (cadastro e confirmação como hoje), seção Telegram (não configurado / conectar / conectado com "Desconectar") e a grade. A coluna E-mail mostra os valores migrados (US-06 cen. 3). O link de conexão aparece com a validade e abre em nova aba. Depois de gerar o link, a página consulta `settings.get` periodicamente até `telegram.linked` (mesmo intervalo de 15 s do sino, ou mais curto enquanto o link está aberto), para mostrar "Conectado como …" sem recarregar.

### Arquivos relevantes
- `apps/web/src/features/notifications/components/NotificationsPage.tsx` e `NotificationsPage.test.tsx`.
- `apps/web/src/features/notifications/hooks/useNotificationSettings.ts`, `notificationsClient.ts`.
- `apps/web/e2e/notifications.spec.ts`, `fakeResend/`, `notificationWorkerSetup.ts`: molde do e2e com serviço falso.

### Arquivos afetados
- Router de notificações, controllers, componentes da página, ambiente de e2e, specs.

### Decisões relacionadas
- DEC-05 (preferências por canal), DEC-08 (link no texto).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-12g: `settings.get` de Ana (Falhas desligado no e-mail antes da entrega, sem Telegram) → `channels.email.groups.failures = false`, App tudo ligado, Telegram `available: false`; `updateChannel({ channel: "telegram", groups: { completed: false } })` devolve a mesma forma atualizada; `telegram.createLink` sem configuração → `PRECONDITION_FAILED` `telegram_not_configured`; `telegram.unlink` desfaz o vínculo; outra pessoa não altera as de Ana (US-06 cen. 3) · router + Postgres.
- [x] V-12d: `telegram.configured = false` → "O Telegram não está configurado neste servidor" e sem botão "Conectar Telegram" · componentes com Vitest.
- [x] V-12e: e-mail não confirmado → coluna E-mail desabilitada com "Confirme seu e-mail"; Telegram não conectado → coluna Telegram desabilitada com "Conecte o Telegram"; cada célula com rótulo como "Telegram, Etapa concluída"; o interruptor geral da coluna desabilita as três células (NFR-05).
- [x] V-12f: `channels.telegram.lastFailureAt` = 2026-12-08 10:00 → "A última mensagem do Telegram não foi entregue em <data formatada como o aviso do e-mail>".
- [x] V-15: na página Notificações, clicar "Conectar Telegram" → o falso entrega `/start <código>` do link mostrado → a página mostra "Conectado como @ana" com a coluna Telegram ligada → desligar "Etapa concluída" na coluna Telegram → recarregar mantém a escolha (US-02 cen. 1, US-06 cen. 1) · UI + API + Postgres de e2e + worker + Telegram falso.
- [x] V-13c: `e2e/notifications.spec.ts` (jornada atual do e-mail) continua verde.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, e2e sem `fixme` nem `skip`.
- Definição de pronto da spec (§24) comprovada por comando no Registro de execução.

## Registro de execução

- 08.1: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notifications-router-channels.test.ts test/notifications-router.test.ts test/notifications-unsubscribe.test.ts test/notification-channel-preferences.test.ts` e os demais testes que usam `support/notificationMail` — passou (7 arquivos, 21 testes); `pnpm --dir packages/api typecheck` — passou.
  - Fora dos arquivos listados: `notificationSettingsView.ts`, `notificationSettingsError.ts`, `telegramAccountService.ts`, `infra/notificationSettingsComposition.ts` (composição saiu de `notificationComposition.ts`), `schemas/notifications.ts`, suportes de teste; `notifications-unsubscribe.test.ts` trocou `service.update` por `updateChannel`.
  - Defeito das tarefas 01/04 corrigido, reproduzido antes em `notification-dispatch-retry.test.ts`: a tela lê a falha de envio do e-mail de `user_notification_channels`, mas o despacho gravava e limpava na tabela antiga, e o aviso nunca apareceria (`notificationLastFailure.ts`, `notificationDispatcher.ts`, `notificationDispatchRetry.ts`).
- 08.2: `pnpm --dir apps/web exec vitest run src/features/notifications` — passou (7 arquivos, 38 testes); `pnpm --dir apps/web typecheck` e `pnpm lint` — passaram.
  - A coluna Telegram sem vínculo aparece desabilitada com tudo marcado (US-06 cen. 3: conectar liga tudo). A introdução da página deixou de dizer que os e-mails levam só metadados.
  - Fora dos arquivos listados: `channelColumn.ts`, `hooks/useNotificationActions.ts`, `hooks/useTelegramInvite.ts` (consulta `settings.get` a cada 3 s enquanto o link está aberto), `NotificationEmailForm.tsx`, `test/setup.ts`, `test/notifications.ts`; `notificationSettingsView.ts` no backend (tipo de `available`).
- 08.3: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/telegram-link.spec.ts e2e/notifications.spec.ts` — 2 passed, 0 skipped; depois os três specs (`notifications`, `notification-bell`, `telegram-link`) juntos — 3 passed, 0 skipped.
  - `.env.e2e` é gerado pelo `e2e:prepare`: as variáveis do Telegram entraram em `packages/api/test/e2e/prepareE2eEnvironment.ts`, e `e2e/fixtures/serverEnvironment.ts` as força para o falso, para nenhum e2e usar um bot real.
  - Fora dos arquivos listados: `e2e/fakeTelegram/fakeTelegramServer.ts` (porta fixa e `POST /__updates`), `e2e/fixtures/{environment,serverEnvironment,fakeTelegram}.ts`.
- 08.4: histórico das duas specs atualizado (DEC-06 revogada; §13 com os pontos de registro reais; §14 com a migration 0065). Definição de pronto: `pnpm lint`, `pnpm typecheck` e `pnpm build` — passaram; `pnpm --dir packages/api test` — 189 arquivos, 1187 testes; `pnpm --dir apps/web test` — 165 arquivos, 954 testes; `pnpm --dir packages/api test:integration` — 347 arquivos e 1412 testes passaram, 2 arquivos e 5 testes pulados (os opt-in com o Claude Code real, `session-real-*.test.ts`).
  - A primeira execução da integração falhou em 2 testes de `session-interaction-migration.test.ts`: o rollback da 0048 não remove `task_terminal_requests` enquanto a 0065 (`telegram_question_messages`) depende dela. O teste agora desfaz a 0065 antes, como os outros testes de migration fazem com as posteriores; `pnpm lint` e `pnpm --dir packages/api typecheck` repetidos — passaram.
