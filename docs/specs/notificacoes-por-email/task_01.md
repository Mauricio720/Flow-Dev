---
status: completed
title: Base de dados, catálogo e modelos de e-mail
type: backend
complexity: medium
---

# Task 01: Base de dados, catálogo e modelos de e-mail

## Visão geral
Cria as duas tabelas da feature com rollback, seus DAOs, e as regras puras de que todo o resto depende: o catálogo EV-01–16, a validação do endereço e os modelos do e-mail. Nada é chamado ainda por serviços existentes.

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §14: migration `0064_notifications` com rollback, tabelas `user_notification_settings` e `notification_deliveries`, check do pendente, `occurrence_key` unique, índice parcial `(next_attempt_at) where state = 'pending'`, cascata de `users` e `tasks`.
- REQ-005: SE o endereço tiver formato inválido ou mais de 254 caracteres, ENTÃO DEVE recusar com "Informe um e-mail válido".
- §7 Endereço: minúsculas, sem espaços nas pontas, `local@domínio` com ponto no domínio.
- §7 Catálogo: EV-01–16 com grupo (`waiting` | `completed` | `failures`) e assunto exatos.
- REQ-021, REQ-022, DEC-06, NFR-03, NFR-05 (e-mail): só os campos de `content` e do catálogo; PT; HTML e texto; botão é link com texto; texto simples com o endereço por extenso.

## Interfaces
- **Consome:** `users`, `tasks` do schema Drizzle (`packages/api/src/infra/database/schema/`); `BETTER_AUTH_URL`.
- **Produz:**
  - `NotificationEventCode = "EV-01" | … | "EV-16"`; `NotificationGroup = "waiting" | "completed" | "failures"`; `NOTIFICATION_CATALOG: Record<NotificationEventCode, { group; subject; action }>` em `application/services/notifications/notificationCatalog.ts`.
  - `normalizeNotificationEmail(raw: string): string | null` em `application/services/notifications/notificationEmailAddress.ts`.
  - `buildEventEmail({ code, content, links }): { subject; html; text }` e `buildConfirmationEmail({ link }): { subject; html; text }` em `notificationEmailEvent.ts` / `notificationEmailConfirmation.ts`; `content = { projectName; issueNumber; issueTitle; pullRequestUrl? }`; `links = { work; settings; unsubscribe }`.
  - Portas `NotificationDeliveryDao` (`insertIgnoringDuplicate`, `claimDue(now, limit)` com `for update skip locked`, `markSent`, `markDiscarded(id, reason)`, `scheduleRetry`, `markFailed`, `countConfirmationsSince(userId, since)`) e `NotificationSettingsDao` (`get(userId)`, `upsertPending`, `confirm`, `updateSwitches`, `findByUnsubscribeHash`, `setLastFailure`, `clearLastFailure`) em `application/database/dao/`, com implementações Drizzle em `infra/database/dao/notifications/`.

## Mini-tarefas

- [x] **01.1 — Migration, schema e DAOs**
  - **Arquivos:** `packages/api/drizzle/0064_notifications.sql` e `0064_notifications_rollback.sql` (criar), `drizzle/meta/_journal.json` (alterar), `src/infra/database/schema/notifications.ts` (criar) e o índice do schema, `src/application/database/dao/notificationDeliveryDao.ts`, `notificationSettingsDao.ts` (criar), `src/infra/database/dao/notifications/*.ts` (criar), `test/databaseMigrations.ts` (registrar `0064_notifications`), `test/notifications-migration.test.ts` e `test/notification-daos.test.ts` (criar)
  - **Testes:** V-01e, V-01f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notifications-migration.test.ts test/notification-daos.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** confirme que `0064` continua livre (`ls packages/api/drizzle`); espelhe `0063_review_fix_batches(.sql|_rollback.sql)` e `test/review-fix-batches-migration.test.ts`.
- [x] **01.2 — Catálogo de eventos e validação do endereço**
  - **Arquivos:** `src/application/services/notifications/notificationCatalog.ts`, `notificationEmailAddress.ts` e seus `.test.ts` (criar)
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-12a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/notifications` passa
- [x] **01.3 — Modelos de e-mail (evento e confirmação)**
  - **Arquivos:** `src/application/services/notifications/notificationEmailEvent.ts`, `notificationEmailConfirmation.ts`, `notificationEmailLayout.ts` e testes (criar)
  - **Testes:** V-12b, V-12c, V-12d, V-12e, V-12f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/notifications` passa; typecheck sem erros

## Detalhes de implementação
Padrão de migration/rollback e registro nos testes: `0063_review_fix_batches`. Padrão de DAO (porta em `application/database/dao`, Drizzle em `infra/database/dao/<domínio>/`): `reviewFixBatchDao.ts`. O endereço de destino não é coluna de `notification_deliveries` (§14). `last_error` guarda só o código.

### Arquivos relevantes
- `packages/api/drizzle/0063_review_fix_batches*.sql`: molde de migration e rollback.
- `packages/api/test/databaseMigrations.ts`: lista `FEATURE_MIGRATIONS` onde a nova entra.
- `packages/api/src/infra/database/schema/`: schemas Drizzle existentes.

### Arquivos afetados
- Os listados nas mini-tarefas.

### Decisões relacionadas
- DEC-01 (fila no banco), DEC-03 (endereço próprio), DEC-06 (só metadados).

## Premissas
- Número `0064`, a conferir (spec §14, §21).

## Testes atribuídos
- [ ] V-01a: `"ana@empresa.com"` → `"ana@empresa.com"` · regra pura
- [ ] V-01b: `"ana@empresa"` e `"ana.empresa.com"` → `null` (o serviço mostra "Informe um e-mail válido") · regra pura
- [ ] V-01c: endereço de 255 caracteres → `null`; de 254 válido → aceito · regra pura
- [ ] V-01d: `"  Ana@Empresa.COM "` → `"ana@empresa.com"` · regra pura
- [ ] V-01e: migration aplica e rollback remove as duas tabelas; `pending_email` sem `pending_token_hash` viola o check; apagar `tasks`/`users` apaga as linhas em cascata · Postgres real
- [ ] V-01f: `insertIgnoringDuplicate` com a mesma `occurrence_key` 2× deixa 1 linha; `claimDue` em duas transações concorrentes não devolve a mesma linha (skip locked); só `pending` com `next_attempt_at <= now` · Postgres real
- [ ] V-12a: cada EV-01–16 tem o grupo e o assunto exatos da tabela §7 (ex.: EV-08 → `completed`, "a execução terminou, você pode iniciar a review") · regra pura
- [ ] V-12b: assunto = `"Flow Dev · #41 Exportar relatório: o agente fez uma pergunta"` para EV-02 · regra pura
- [ ] V-12c: botão "Abrir o trabalho" aponta para `${BETTER_AUTH_URL}/projects/<projectId>/work/<taskId>`, e o texto simples traz o mesmo endereço por extenso · regra pura
- [ ] V-12d: URL do PR aparece só em EV-11; ausente nos outros 15 · regra pura
- [ ] V-12e: rodapé com o motivo, link `/settings/notifications` e "Desativar estes e-mails" → `/notifications/unsubscribe?token=…`, em HTML e texto · regra pura
- [ ] V-12f: um `content` com campo extra (ex.: `question: "segredo"`) e o endereço da destinatária não aparecem em `subject`, `html` nem `text` · regra pura

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Migration e rollback aplicados no banco de teste.
- `pnpm --dir packages/api test`, `test:integration` e `typecheck` verdes ao fechar a tarefa.

## Registro de execução
- 01.1 — `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notifications-migration.test.ts test/notification-daos.test.ts` — passou (3 testes, incluindo check constraint, cascatas, deduplicação, due filtering e skip locked); `pnpm --dir packages/api typecheck` — passou.
- 01.2 — `pnpm --dir packages/api exec vitest run src/application/services/notifications` — passou (3 arquivos, 7 testes).
- 01.3 — `pnpm --dir packages/api exec vitest run src/application/services/notifications` — passou (4 arquivos, 8 testes); `pnpm --dir packages/api typecheck` — passou.
- Fechamento 01 — `pnpm --dir packages/api test` — passou (175 arquivos, 1.113 testes); `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api test:integration` — passou (285 arquivos, 1.186 testes; 2 arquivos e 5 testes ignorados); `pnpm --dir packages/api typecheck` — passou.
