---
status: completed
title: Caixa do app e sino
type: frontend
complexity: medium
---

# Task 07: Caixa do app e sino

## Visão geral
Entrega o objetivo 1: o serviço e os procedimentos `notifications.inbox.*`, a resolução automática e a limpeza de 30 dias no worker, e o sino no cabeçalho com contador e painel. Depende só do registro multicanal (task 02) e pode rodar em paralelo com a task 04.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-007: logada, o cabeçalho mostra o sino com o número de não lidos, atualizado a cada 15 s, e "9+" acima de 9.
- REQ-008: o painel lista os itens dos últimos 30 dias, do mais novo ao mais antigo, 20 por vez com "Carregar mais", com assunto, projeto, momento relativo e marca de não lido ou "Resolvido".
- REQ-009: clicar num item o marca como lido e abre a tela do trabalho.
- REQ-010: "Marcar todas como lidas" marca todos os itens da pessoa.
- REQ-011: QUANDO o "Cancela se" de um item de Esperando você ocorrer, marcá-lo resolvido e lido em até 20 s (Falhas e Etapa concluída não viram lidos sozinhos).
- REQ-012: apagar itens com mais de 30 dias (até 500 por volta).
- REQ-013: painel vazio → "Nada por aqui. Avisaremos quando um trabalho precisar de você."
- NFR-03: outra pessoa nunca vê itens que não são dela. NFR-05: rótulo "Notificações, N não lidas", teclado, Esc fecha. NFR-06: contador em até 200 ms p95 com 1.000 itens.
- B-09 (cascata ao apagar o trabalho), B-11 (App desligada não esconde não lidos).

## Interfaces
- **Consome:** tabela `notification_inbox` e `drizzleNotificationInboxDao.insertIfAbsent` (task 02); `isStillRelevant` com adaptador de forma — se a task 04 ainda não estiver pronta, use a relevância atual para EV-01–16 e acrescente EV-17–21 quando ela fechar (ver Premissas).
- **Produz:**
  - `notifications.inbox.unreadCount() → { count }`, `inbox.list({ cursor? }) → { items: { id; code; subject; projectName; issueNumber; issueTitle; workPath; createdAt; readAt; resolvedAt }[]; nextCursor }`, `inbox.markRead({ id }) → { count }`, `inbox.markAllRead() → { count }` (§15), todos `protectedProcedure`.
  - `InboxMaintenance.runOnce(now)`: resolve até 100 itens de Esperando você e apaga até 500 com mais de 30 dias.
  - `NotificationBell` em `apps/web/src/features/notifications/components/NotificationBell.tsx`, montado em `ShellHeader.tsx`.

## Mini-tarefas

- [x] **07.1 — Serviço da caixa e procedimentos `inbox.*`**
  - **Arquivos:** `packages/api/src/application/services/notifications/inboxService.ts`, `inboxListMapping.ts` (criar), `packages/api/src/infra/database/dao/notifications/drizzleNotificationInboxDao.ts` (alterar: `list`, `countUnread`, `markRead`, `markAllRead`), `packages/api/src/controllers/notificationInboxController.ts` (criar), `packages/api/src/routers/notifications.ts` (alterar: sub-router `inbox`), `packages/api/test/notification-inbox.test.ts` (criar)
  - **Testes:** V-05a, V-05b, V-05c, V-05f, V-05g, V-05h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-inbox.test.ts test/notifications-router.test.ts` passa
- [x] **07.2 — Resolução e limpeza no worker**
  - **Arquivos:** `packages/api/src/application/services/notifications/inboxMaintenance.ts` (criar), `drizzleNotificationInboxDao.ts` (alterar: `listUnresolvedWaiting(limit)`, `resolve`, `deleteOlderThan(limit)`), `packages/api/src/cli/notificationsWorker.ts` (alterar: chama a manutenção no laço de 5 s), `packages/api/test/notification-inbox-maintenance.test.ts` (criar)
  - **Testes:** V-05d, V-05e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-inbox-maintenance.test.ts test/notification-worker.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **07.3 — Sino e painel no cabeçalho**
  - **Arquivos:** `apps/web/src/features/notifications/components/NotificationBell.tsx`, `NotificationBellPanel.tsx`, `NotificationBellItem.tsx` e seus `.test.tsx` (criar), `apps/web/src/features/notifications/hooks/useNotificationInbox.ts` (criar), `apps/web/src/features/notifications/notificationsCopy.ts` (alterar), `apps/web/src/features/projects/project-shell/components/ShellHeader.tsx` e `ShellHeader.test.tsx` (alterar)
  - **Testes:** V-05i, V-05j, V-05k
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/notifications/components/NotificationBell src/features/projects/project-shell/components/ShellHeader.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros
- [x] **07.4 — Jornada e2e do sino**
  - **Arquivos:** `apps/web/e2e/notification-bell.spec.ts` (criar), seeds/fixtures necessárias em `apps/web/e2e/fixtures/` (alterar)
  - **Testes:** V-14
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web test:e2e e2e/notification-bell.spec.ts` passam, sem `fixme` nem `skip`
  - **Nota:** leia a skill `e2e-environment`; o worker de notificações sobe por `e2e/notificationWorkerSetup.ts` e o de sessões por `sessionWorkerSetup.ts`.

## Detalhes de implementação
§16 passo 4 e DEC-09. Paginação por cursor (`created_at`, `id`) com 20 itens; filtros sempre por `ctx.user.id`. `markRead` de item alheio responde como inexistente (`NOT_FOUND`). O contador usa o índice parcial `where read_at is null`. O sino espelha o padrão de `features/issues/assigned-work/activeRefresh.ts` (consulta a cada 15 s). O momento relativo usa "agora" para menos de 1 min. "Resolvido" aparece quando `resolvedAt` existe.

### Arquivos relevantes
- `packages/api/src/routers/notifications.ts` e `test/notifications-router.test.ts`: router atual e molde de teste.
- `apps/web/src/features/issues/assigned-work/activeRefresh.ts`: consulta periódica.
- `apps/web/src/features/projects/project-shell/components/ShellHeader.tsx`: onde o sino entra.
- `apps/web/src/features/notifications/notificationsClient.ts`, `notificationsCopy.ts`: cliente e textos atuais.
- `apps/web/e2e/notifications.spec.ts`: jornada atual do e-mail, molde.

### Arquivos afetados
- Caixa (serviço, DAO, controller, router), worker, componentes do sino, cabeçalho.

### Decisões relacionadas
- DEC-02 (tabela própria), DEC-09 (consulta de 15 s).

## Premissas
- Se 07.2 rodar antes da task 04 terminar, a resolução usa a relevância atual (EV-01–EV-16); a task 04 acrescenta EV-17–21 à mesma função e o teste V-05d desta tarefa passa a cobrir EV-21 só depois dela (registrar no Registro de execução).

## Testes atribuídos
- [x] V-05a: Ana com 25 itens (1 de 31 dias) → 1ª página com 20 do mais novo ao mais antigo e `nextCursor`; 2ª página com 4; o de 31 dias não aparece (US-01 cen. 4) · serviço + router + Postgres.
- [x] V-05b: Bruno chama `inbox.list` → não vê itens de Ana; `inbox.markRead({ id: <item de Ana> })` → `NOT_FOUND` e o item segue não lido.
- [x] V-05c: Ana com 3 não lidos e Bruno com 2 → `markAllRead` de Ana devolve `{ count: 3 }` e o contador de Bruno continua 2.
- [x] V-05f: 1.000 itens de Ana → `unreadCount` devolve o número certo e o plano da consulta usa o índice parcial; 20 medições com p95 abaixo de 200 ms (NFR-06).
- [x] V-05g: trabalho apagado → seus itens somem da caixa (B-09).
- [x] V-05h: Ana com 2 não lidos desliga a coluna App → `unreadCount` continua 2 e a lista continua mostrando-os (B-11).
- [x] V-05d: EV-02 cuja pergunta foi respondida → após `runOnce`, `resolved_at` e `read_at` preenchidos (B-01, US-01 cen. 3); EV-21 com a sessão continuada → `resolved_at` preenchido e `read_at` continua nulo (US-05 cen. 3); limite de 100 por volta · manutenção + Postgres, relógio injetado.
- [x] V-05e: itens com 31 e 29 dias → só o de 31 é apagado; com 600 vencidos, a 1ª volta apaga 500.
- [x] V-05i: contador 3 → botão com rótulo "Notificações, 3 não lidas" e o número "3"; contador 12 → "9+"; nova consulta a cada 15 s com timer falso · componentes com Vitest.
- [x] V-05j: painel vazio → "Nada por aqui. Avisaremos quando um trabalho precisar de você."; abre pelo teclado e fecha com Esc devolvendo o foco ao sino.
- [x] V-05k: item "#41 Exportar relatório: o agente fez uma pergunta" com projeto e "agora" → clicar chama `markRead` e navega para `workPath`; item com `resolvedAt` mostra "Resolvido"; "Marcar todas como lidas" chama `markAllRead` e zera o contador; "Carregar mais" pede a página seguinte.
- [x] V-14: sessão roteirizada faz uma pergunta → o sino mostra "1" → clicar no item leva à tela do trabalho e o contador volta a "0" → responder na tela → o item aparece "Resolvido" (US-01 cen. 1 e 2) · UI + API + Postgres de e2e + workers de sessão e de notificações.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, inclusive o e2e sem `fixme`.
- `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm lint` sem erros.

## Registro de execução

- 07.1: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-inbox.test.ts test/notification-inbox-load.test.ts test/notification-inbox-deletion.test.ts test/notifications-router.test.ts` — passou (4 arquivos, 9 testes); `pnpm --dir packages/api typecheck` — passou. `markRead`/`markAllRead` devolvem quantos itens passaram a lidos. Contador e lista consideram só os últimos 30 dias.
  - Fora dos arquivos listados: `notificationInboxDao.ts` (contrato), `inboxRetention.ts`, `infra/notificationInboxComposition.ts`, `schemas/notifications.ts`, `test/support/notificationInbox.ts`; V-05f e V-05g ficaram em `notification-inbox-load.test.ts` e `notification-inbox-deletion.test.ts` (limite de 100 linhas; V-05g usa a exclusão real do trabalho).
- 07.2: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts` com `notification-inbox-maintenance`, `notification-worker`, `notification-relevance-{channels,waiting,review,rest}`, `notification-inbox`, `notification-dispatch-channels` e `notification-dispatch` — passou (9 arquivos, 39 testes); `pnpm --dir packages/api typecheck` — passou.
  - A resolução olha os grupos Esperando você e Falhas, e só Esperando você vira lido: o §16 fala só em Esperando você, mas V-05d e o foco de revisão 5 exigem `resolved_at` no EV-21. A volta continua de onde a anterior parou, para 100 itens pendentes não esconderem os seguintes.
  - Limpeza e resolução em `drizzleNotificationInboxMaintenanceDao.ts` (limite de 100 linhas), com `listUnresolved` no lugar de `listUnresolvedWaiting`.
  - Dois defeitos das tarefas 04 corrigidos fora dos arquivos listados, reproduzidos por teste antes: (1) `createNotificationRelevance` devolvia `false` para EV-17 a EV-21, então o despacho os descartaria sempre (`notificationRelevance{Waiting,Completed,Failures}.ts`); (2) EV-20 exigia sessão `ended`, mas o limite deixa a sessão `interrupted` ou `launch_failed` (`drizzleNotificationRelevanceDao.ts`, `notificationChannelRelevanceReads.ts`). `notification-relevance-channels.test.ts` passou a exercitar o serviço, não só o DAO.
- 07.3: `pnpm --dir apps/web exec vitest run src/features/notifications src/features/projects/project-shell src/features/agent-accounts` — passou (10 arquivos, 49 testes); `pnpm --dir apps/web typecheck` — passou.
  - O link de preferências continua no cabeçalho com o texto "Notificações"; o ícone passou de sino para balão (`MessageIcon`) e o rótulo estreito de "E-mail" para "Avisos", para não haver dois sinos. O sino mostra "0" em tom neutro quando não há não lidos.
  - Fora dos arquivos listados: `hooks/useUnreadCount.ts`, `hooks/useInboxList.ts`, `formatRelativeMoment.ts`, `types.ts`, `components/icons.tsx`, `test/setup.ts`, `test/notifications.ts`; correção de um erro de typecheck da task 03 em `e2e/fakeTelegram/fakeTelegramServer.ts`.
- 07.4: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/notification-bell.spec.ts` — 1 passed, 0 failed, 0 skipped. O Chromium do Playwright 1.63 não estava na máquina (`pnpm exec playwright install chromium`). Script novo da sessão em `e2e/fixtures/sessionScript.ts`.
- Fechamento: `pnpm lint` e `pnpm typecheck` — passaram.
