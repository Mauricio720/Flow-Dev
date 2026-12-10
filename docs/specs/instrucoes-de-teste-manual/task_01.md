---
status: completed
title: Dados das gerações (migration 0066 e DAO)
type: backend
complexity: high
---

# Task 01: Dados das gerações (migration 0066 e DAO)

## Visão geral
Cria a tabela `task_manual_test_guides`, acrescenta `manual_test` à constraint de propósito das sessões e entrega o DAO que cria, enfileira, promove e conclui gerações. É o contrato de dados de que todas as outras tarefas de backend dependem.

<critical>
- LEIA a spec ([spec.md](spec.md)) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §14 (spec): tabela `task_manual_test_guides` com os campos, tipos e índices listados (únicos parciais de `queued` e `generating` por `task_id`, `(task_id, created_at DESC)`, `(host_id, state)`).
- §14: a constraint `task_terminal_sessions_purpose_check` DEVE manter os oito valores da 0061 e acrescentar `manual_test`.
- §20: rollback em `0066_manual_test_guides_rollback.sql` apaga as sessões `manual_test`, a tabela e restaura a constraint.
- REQ-005 (parte de dados): no máximo uma `queued` e uma `generating` por trabalho, garantido pelo banco.
- §7.2: transições `queued → generating → ready | failed`; `ready`/`failed` não mudam mais.
- Não muda (§9): nenhuma tabela existente muda além da constraint.

## Interfaces
- **Consome:** padrão de `packages/api/drizzle/0061_qa_cycles.sql` e `0059_task_publications.sql`; `SESSION_PURPOSES` em `packages/api/src/application/terminal/sessionPurposeKind.ts`.
- **Produz:**
  - `SESSION_PURPOSES` com `"manual_test"` acrescentado.
  - Tipos em `packages/api/src/application/database/dao/manualTestGuideDao.ts`:
    `ManualTestGuideState = "queued" | "generating" | "ready" | "failed"`;
    `ManualTestGuideTrigger = "tasks_completed" | "direct_finished" | "review_fixed" | "qa_fixed"`;
    `ManualTestPrepare = { url: string | null; steps: string[] }`;
    `ManualTestGuideRecord` (campos do §14 em camelCase).
  - Interface `ManualTestGuideDao` com: `insert(input)` (devolve o registro ou `null` quando o índice único recusa), `attachSession({ id, sessionId, revision })`, `finishReady({ id, content, prepare, revision })`, `finishFailed({ id, reason, revision })`, `promoteQueued(taskId)` (devolve o registro promovido a `generating` ou `null`), `findLatest(taskId)`, `findLatestReady(taskId)`, `findFirst(taskId)`, `listGeneratingByHost(hostId)`.
  - Implementação Drizzle em `packages/api/src/infra/database/dao/drizzleManualTestGuideDao.ts` (siga o nome usado pelos DAOs vizinhos se a convenção for outra).

## Mini-tarefas

- [x] **01.1 — Migration 0066, rollback e propósito `manual_test`**
  - **Arquivos:** `packages/api/drizzle/0066_manual_test_guides.sql` (criar), `packages/api/drizzle/0066_manual_test_guides_rollback.sql` (criar), `packages/api/drizzle/meta/_journal.json` e `packages/api/test/databaseMigrations.ts` (registrar, como a 0065), schema Drizzle da tabela (onde ficam os das tabelas de ciclo), `packages/api/src/application/terminal/sessionPurposeKind.ts`, `packages/api/test/manual-test-guides-migration.test.ts` (criar)
  - **Testes:** V-12a, V-12b, V-12c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-guides-migration.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **01.2 — DAO: inserir, anexar sessão, concluir e ler**
  - **Arquivos:** `packages/api/src/application/database/dao/manualTestGuideDao.ts` (criar), `packages/api/src/infra/database/dao/drizzleManualTestGuideDao.ts` (criar), `packages/api/test/manual-test-guide-dao.test.ts` (criar)
  - **Testes:** DAO-01, DAO-02, DAO-03
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-guide-dao.test.ts` passa
- [x] **01.3 — DAO: fila e promoção**
  - **Arquivos:** os dois arquivos do DAO acima, `packages/api/test/manual-test-guide-dao.test.ts`
  - **Testes:** DAO-04, DAO-05
  - **Pronto quando:** o mesmo teste passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** `promoteQueued` muda `queued` para `generating` numa única instrução condicionada a não haver `generating` no trabalho; o índice parcial é a garantia final.

## Detalhes de implementação
Espelhe `publicationDao.ts`/`taskPublicationDao.ts` (concorrência otimista por `revision`) e a migration da 0061 (tabela de ciclo com `on delete cascade` em `task_id`). Arquivos `.ts` com até 100 linhas: separe consultas de escrita e de leitura se passar disso.

### Arquivos relevantes
- `packages/api/drizzle/0061_qa_cycles.sql` e `_rollback`: constraint de propósito com os oito valores atuais.
- `packages/api/test/task-publications-migration.test.ts`, `packages/api/test/notification-channels-migration.test.ts`: molde do teste de migration.
- `packages/api/test/publication-dao.test.ts`: molde do teste de DAO.

### Arquivos afetados
- `packages/api/src/application/terminal/sessionPurposeKind.ts`: `manual_test` em `SESSION_PURPOSES`.

### Decisões relacionadas
- DEC-02 e DEC-03 (spec §17): conteúdo e preparo no banco; idempotência pelos índices.

## Premissas
- A migration 0062 não existe nesta branch (é da Issue #25); 0066 é o número reservado pela spec.

## Testes atribuídos
- [ ] V-12a: inserir sessões com cada um dos oito propósitos atuais e com `manual_test` → todas aceitas; um propósito desconhecido → violação da constraint · Postgres de teste
- [ ] V-12b: inserir uma segunda geração `queued` (e uma segunda `generating`) para o mesmo trabalho → violação de índice único · Postgres de teste
- [ ] V-12c: aplicar o rollback (com uma sessão `manual_test` existente) e reaplicar a 0066 → rollback apaga a sessão e a tabela; constraint volta aos oito valores; reaplicação funciona · Postgres de teste
- [ ] DAO-01: `insert` de `generating` e `attachSession` → `findLatest` devolve o registro com `sessionId`; `insert` de outra `generating` no mesmo trabalho → `null` · Postgres
- [ ] DAO-02: `finishReady` com conteúdo e preparo → `findLatestReady` devolve conteúdo, `prepare` e `finishedAt`; `finishFailed` posterior com a revision antiga → não altera · Postgres
- [ ] DAO-03: `findFirst` devolve a geração mais antiga do trabalho (agente, modelo, esforço da primeira) · Postgres
- [ ] DAO-04: com uma `generating` e uma `queued`, concluir a `generating` e chamar `promoteQueued` → a `queued` vira `generating` com `startedAt`; segunda chamada → `null` · Postgres
- [ ] DAO-05: `promoteQueued` com `generating` ainda ativa → `null`, nada muda · Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Rollback e reaplicação da 0066 funcionam no Postgres de teste.
- Typecheck do pacote sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · id · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-09 · 01.3 · Promoção condicional da fila com proteção do índice parcial; testes DAO-04/05 e typecheck. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-guide-dao.test.ts` passou (5 testes); `pnpm --dir packages/api typecheck` passou.
- 2026-12-09 · 01.2 · Contrato e implementação Drizzle para inserir, anexar sessão, concluir e ler; teste Postgres para DAO-01/02/03. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-guide-dao.test.ts` passou (3 testes).
- 2026-12-09 · 01.1 · Migration aditiva, rollback, schema, catálogo de propósito e teste Postgres para V-12a/b/c. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-guides-migration.test.ts` passou (1 teste); `pnpm --dir packages/api typecheck` passou. A primeira tentativa ocorreu antes de `pnpm install --frozen-lockfile` por ausência de `node_modules`; após instalar pelo lockfile, ambas as verificações passaram.
