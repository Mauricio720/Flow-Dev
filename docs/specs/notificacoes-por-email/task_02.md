---
status: completed
title: Registro de eventos e regras de relevância
type: backend
complexity: high
---

# Task 02: Registro de eventos e regras de relevância

## Visão geral
Entrega a porta `WorkNotificationRecorder`, que grava uma ocorrência para a operadora do claim sem nunca derrubar a transição, e as regras "Cancela se" de cada evento, lidas do estado atual no banco. São os dois contratos que o despacho (03) e os pontos de registro (05) consomem.

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-007: QUANDO ocorrer uma transição do catálogo, DEVE registrar para a operadora daquele momento, uma única vez por ocorrência.
- REQ-016, NFR-01: registrar nunca lança para quem chamou; a falha vira o log `notification_record_failed` (sem endereço).
- §16 fluxo 1: sem operadora no claim, não grava; `due_at = now + 120 s`; `next_attempt_at = due_at`.
- REQ-009 e coluna "Cancela se" da §7 para EV-01–16.
- B-02, B-05.
- Não muda (§9): a transição tem o mesmo resultado com o recorder que lança.

## Interfaces
- **Consome:** `NotificationDeliveryDao.insertIgnoringDuplicate`, `NOTIFICATION_CATALOG` (task_01); `IssueClaimDao`/`ClaimRecord.operatorUserId` (`application/database/dao/issueClaimDao.ts`); DAOs de leitura existentes de planejamento, sessão, critérios, troca de rota, review, plano e publicação.
- **Produz:**
  - `WorkNotificationEvent` e `interface WorkNotificationRecorder { record(event): Promise<void> }` exatamente como na spec §15, em `application/services/notifications/workNotificationRecorder.ts`; `occurrence_key = "<code>:<taskId>:<occurrence>"`.
  - `createWorkNotificationRecorder({ deliveries, claims, clock, log })`.
  - `NotificationRelevance { isStillRelevant(delivery): Promise<boolean> }` com uma regra por código, em `notificationRelevance.ts` + `notificationRelevanceWaiting.ts`, `…Completed.ts`, `…Failures.ts` (cada uma ≤ 100 linhas), e o DAO de leitura `NotificationRelevanceDao` em `infra/database/dao/notifications/`.
  - `NOOP_WORK_NOTIFICATION_RECORDER` para composições de teste que não ligam notificações.

## Mini-tarefas

- [x] **02.1 — Recorder com ocorrência única e erro engolido**
  - **Arquivos:** `src/application/services/notifications/workNotificationRecorder.ts` (+ `.test.ts`), `test/notification-recorder.test.ts` (criar)
  - **Testes:** V-03a, V-03b, V-03c, V-03d, V-04
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-recorder.test.ts` e o unitário passam
  - **Nota:** V-04 usa um serviço de transição real (ex.: `planRunCompleter`) com um recorder que lança, injetado; se a injeção ainda não existir, o teste chama o recorder pelo wrapper de segurança `recordSafely` que a task_05 usará.
- [x] **02.2 — Relevância de EV-01 a EV-08**
  - **Arquivos:** `notificationRelevance.ts`, `notificationRelevanceWaiting.ts`, `notificationRelevanceCompleted.ts` (criar), `infra/database/dao/notifications/drizzleNotificationRelevanceDao.ts` (criar), `test/notification-relevance-waiting.test.ts` (criar)
  - **Testes:** V-08a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-relevance-waiting.test.ts` passa
- [x] **02.3 — Relevância de EV-09 a EV-16 e trabalho apagado**
  - **Arquivos:** `notificationRelevanceCompleted.ts` (estender), `notificationRelevanceFailures.ts` (criar), `test/notification-relevance-rest.test.ts` (criar)
  - **Testes:** V-08b, V-08c
  - **Pronto quando:** teste acima passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
`refs` guarda o que cada regra precisa (sessão e pedido, ciclo e rodada, execução do plano, publicação, versão). Cada regra compara o estado atual com `refs`, como nos exemplos: EV-02 cancela se a sessão de `refs.sessionId` saiu de "perguntando"; EV-06 cancela se há mensagem da operadora depois de `created_at` ou se a geração de tarefas começou. Os seeds dos testes reaproveitam os helpers de `packages/api/test/*-support.ts` (ex.: `artifact-capture-support.ts`, suportes de review e plano).

### Arquivos relevantes
- `packages/api/src/application/services/assigned-issues/workAuthorization.ts` e `workStageRule.ts`: como o código atual resolve a operadora e a etapa.
- `packages/api/src/application/database/dao/{reviewCycleDao,planRunDao,publicationDao,criteriaDao,routeSwitchDao,taskPlanningDao,sessionTimelineDao}.ts`: leituras para as regras.

### Arquivos afetados
- Os listados nas mini-tarefas.

### Decisões relacionadas
- DEC-01 (nova checagem na hora de enviar), DEC-02 (registro depois do sucesso, sem transação compartilhada).

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-03a: mesmo evento (EV-02, sessão S, pedido P) registrado 2× → 1 linha em `notification_deliveries` · recorder + Postgres
- [ ] V-03b: B-02, EV-02 com pedido P2 depois de P1 → 2 linhas · recorder + Postgres
- [ ] V-03c: trabalho sem operadora no claim → 0 linhas · recorder + Postgres
- [ ] V-03d: relógio em T → `due_at = T + 120 s`, `user_id` = operadora do claim, `state = pending`, `attempts = 0` · recorder + Postgres
- [ ] V-04: DAO de inserção que lança → `record` resolve sem erro, a transição real termina com o mesmo estado de quando não há recorder, e sai um log `notification_record_failed` sem endereço · serviço real + recorder com DAO que lança
- [ ] V-08a: para cada EV-01–08, seed ainda pendente → `true`; seed resolvido conforme a coluna "Cancela se" (ex.: EV-01 rota aprovada; EV-03 cartão ajustado; EV-05 ciclo fora de "ressalvas"; EV-08 review começou) → `false` · regras + Postgres
- [ ] V-08b: para cada EV-09–16, pendente → `true`; resolvido → `false`; EV-11 sempre `true` · regras + Postgres
- [ ] V-08c: B-05, trabalho apagado → a linha some por cascata · Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Uma regra de relevância por código EV-01–16, cada uma com caso pendente e resolvido.
- `pnpm --dir packages/api test`, `test:integration` e `typecheck` verdes ao fechar.

## Registro de execução
- 02.1 — `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-recorder.test.ts` — passou (1 teste); `pnpm --dir packages/api exec vitest run src/application/services/notifications/workNotificationRecorder.test.ts` — passou (2 testes); `pnpm --dir packages/api typecheck` — passou.
- 02.2 — `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-relevance-waiting.test.ts` — passou (7 testes); `pnpm --dir packages/api typecheck` — passou.
- 02.3 — `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-relevance-rest.test.ts` — passou (7 testes); `pnpm --dir packages/api typecheck` — passou.
- Gates da task_02 — `pnpm --dir packages/api test` — passou (175 arquivos, 1.113 testes); `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api test:integration` — passou (287 arquivos, 1.200 testes; 2 arquivos e 5 testes ignorados); `pnpm --dir packages/api typecheck` — passou.
