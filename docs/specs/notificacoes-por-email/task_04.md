---
status: completed
title: Preferências, confirmação e router
type: backend
complexity: medium
---

# Task 04: Preferências, confirmação e router

## Visão geral
Entrega o serviço de preferências (salvar endereço, confirmar por link, interruptores, desativar pelo rodapé) e o router tRPC `notifications`, que a página da task_06 consome.

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001, REQ-002, REQ-003, REQ-004, REQ-006, REQ-017, REQ-018, REQ-019.
- §7 Confirmação: link novo invalida os anteriores; a confirmação é enfileirada com `due_at = now` (sem os 2 min).
- §7 Desativar pelo rodapé: só o interruptor geral; grupos mantidos.
- §16 fluxo 3; §18: `notifications.settings.*` é `protectedProcedure` e usa só `ctx`; `unsubscribe` é `publicProcedure`.
- NFR-04: tokens ≥ 128 bits (`crypto.randomBytes(32)`), guardados só como hash SHA-256; `unsubscribe_token_hash` criado na primeira linha.
- B-08.

## Interfaces
- **Consome:** `NotificationSettingsDao`, `NotificationDeliveryDao.countConfirmationsSince` e `insertIgnoringDuplicate`, `normalizeNotificationEmail` (task_01).
- **Produz:**
  - `NotificationSettingsView = { configured; state: "none" | "pending" | "confirmed"; email; pendingEmail; enabled; groups: { waiting; completed; failures }; lastFailureAt }`.
  - `createNotificationSettingsService({ settings, deliveries, clock, generateToken, configured })` com `get`, `saveEmail`, `resendConfirmation`, `confirm`, `update`, `unsubscribe` em `application/services/notifications/notificationSettingsService.ts` (+ `notificationConfirmation.ts`, `notificationTokens.ts`).
  - Erros: `invalid_email` → `BAD_REQUEST`, limite → `TOO_MANY_REQUESTS`, `no_pending` → `PRECONDITION_FAILED`, `invalid_link` → `BAD_REQUEST`.
  - Router `notifications` (`settings.get`, `settings.saveEmail`, `settings.resendConfirmation`, `settings.confirm`, `settings.update`, `unsubscribe`) em `src/routers/notifications.ts`, registrado em `src/routers/index.ts`; controller em `src/controllers/`.

## Mini-tarefas

- [x] **04.1 — Serviço: endereço, limite e confirmação**
  - **Arquivos:** `notificationSettingsService.ts`, `notificationConfirmation.ts`, `notificationTokens.ts` (criar), `test/notification-settings-service.test.ts` (criar)
  - **Testes:** V-02a, V-02b, V-02c, V-02d, V-02e, V-02f, V-02g, V-02h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-settings-service.test.ts` passa
- [x] **04.2 — Interruptores e router `notifications.settings.*`**
  - **Arquivos:** `notificationSettingsService.ts` (`update`), `src/controllers/notificationSettingsController.ts`, `src/routers/notifications.ts`, `src/routers/index.ts`, `src/infra/notificationComposition.ts` (criar ou estender), `test/notifications-router.test.ts` (criar)
  - **Testes:** V-02i, V-13a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notifications-router.test.ts` passa
- [x] **04.3 — Desativação pelo rodapé (`notifications.unsubscribe`)**
  - **Arquivos:** `notificationSettingsService.ts` (`unsubscribe`), `src/routers/notifications.ts`, `test/notifications-unsubscribe.test.ts` (criar)
  - **Testes:** V-13b, V-13c
  - **Pronto quando:** teste acima passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Router no molde de `src/routers/agentAccounts.ts` (procedimentos protegidos + controller preguiçoso via `lazyController.ts`). `configured` = presença de `RESEND_API_KEY` e `NOTIFICATION_EMAIL_FROM`; sem configuração, `saveEmail` e `resendConfirmation` recusam com `PRECONDITION_FAILED not_configured` (REQ-020 do lado do servidor).

### Arquivos relevantes
- `packages/api/src/routers/agentAccounts.ts`, `src/trpc.ts`: `protectedProcedure`, `publicProcedure`, mapeamento de erros.
- `packages/api/test/agent-accounts-router.test.ts`: molde de teste de router com Postgres.

### Arquivos afetados
- `src/routers/index.ts`: registra `notifications`.

### Decisões relacionadas
- DEC-03 (endereço próprio por link).

## Premissas
- Se `notificationComposition.ts` já existir (task_03 antes), estenda; senão crie e a task_03 estende.

## Registro de execução
- 04.1 — `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-settings-service.test.ts` — passou (9 testes).
- 04.2 — `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notifications-router.test.ts` — passou (2 testes); `pnpm --dir packages/api typecheck` — passou.
- 04.3 — `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notifications-unsubscribe.test.ts` — passou (2 testes); `pnpm --dir packages/api typecheck` — passou.
- Gates da task_04 — `pnpm --dir packages/api test` — passou (175 arquivos, 1.113 testes); `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api test:integration` — passou (294 arquivos, 1.228 testes; 2 arquivos e 5 testes ignorados); `pnpm --dir packages/api typecheck` — passou.

## Testes atribuídos
- [ ] V-02a: US-01 cen. 1, sem endereço, salva `ana@empresa.com` → estado `pending`, `pendingEmail = ana@empresa.com`, 1 linha `address_confirmation` com `due_at = now` · serviço + Postgres + relógio
- [ ] V-02b: US-01 cen. 2, confirma 3 h depois com a conta dona → `state = confirmed`, `email = ana@empresa.com`, pendente limpo, mesmo token de novo → `invalid_link` · idem
- [ ] V-02c: US-01 cen. 3, token de 25 h → `invalid_link`, endereço não confirmado · idem
- [ ] V-02d: token de outra conta → `invalid_link`, nada muda nas duas contas · idem
- [ ] V-02e: B-08, salva A e depois B → token de A → `invalid_link`; token de B confirma B · idem
- [ ] V-02f: REQ-006, 6º pedido de link em 1 h → `TOO_MANY_REQUESTS`; 61 min depois do 1º, aceita · idem
- [ ] V-02g: US-01 cen. 4, confirmado `ana@empresa.com`, salva `ana@pessoal.com` → `email` segue `ana@empresa.com` até confirmar · idem
- [ ] V-02h: REQ-017, primeira confirmação → `enabled` e os três grupos `true`; o banco guarda só hashes (nenhuma coluna com o token em claro) · idem
- [ ] V-02i: REQ-018, `update({ groups: { completed: false } })` → `get` devolve `completed: false`, demais inalterados · router + Postgres
- [ ] V-13a: `settings.*` sem sessão → `UNAUTHORIZED`; o input não aceita id de usuário; `get` de B não mostra dados de A · router + Postgres
- [ ] V-13b: US-05 cen. 2, `unsubscribe` com token válido → `{ done: true }`, `enabled = false`, grupos inalterados, sem login · router + Postgres
- [ ] V-13c: `unsubscribe` com token desconhecido → `BAD_REQUEST invalid_link`, nada muda · idem

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- `pnpm --dir packages/api test`, `test:integration` e `typecheck` verdes ao fechar.

## Registro de execução
