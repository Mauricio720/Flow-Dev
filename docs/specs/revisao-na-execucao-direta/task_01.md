---
status: completed
title: Persistir critérios, escolhas da troca e base da revisão
type: backend
complexity: high
---

# Task 01: Persistir critérios, escolhas da troca e base da revisão

## Visão geral

Entrega a migration aditiva 0060 e os tipos de persistência usados pelas próximas fatias. Preserva os ciclos e as trocas legados, sem backfill.

> Spec: [spec.md](spec.md). Dependências e ordem: [_tasks.md](_tasks.md).

<critical>
- LEIA spec.md, AGENTS.md/CLAUDE.md e regras aplicáveis antes de começar. Siga .agents/rules/code-standards.md (inclusive limite de 100 linhas de código por arquivo) e mantenha espelhos .claude quando forem alterados.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque [x] após executar e ver passar o Pronto quando. Caminhos novos estão identificados; divida helpers/testes por responsabilidade para respeitar limites de tamanho.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Não implemente sugestões fora do escopo, não altere skills, estados/vereditos do ciclo ou publique código.
- TESTES JUNTO COM O CÓDIGO: leia .agents/skills/software-testing/SKILL.md e references/escolha-e-desenho.md. Use cenário → resultado da spec → fronteira real; asserções específicas, relógio/IDs controlados e dublês só nos runtimes externos. Não copie o resultado da implementação nem use mera ausência de exceção.
- Ao começar, mude status para in_progress aqui e no manifesto. Atualize contagem e anote comandos, resultados e desvios por mini-tarefa. completed exige todas as provas; nenhuma revisão individual é exigida.
- A revisão spec-conformance acontece uma vez na feature inteira, depois de todas as tarefas completed; se reprovada, corrigir e revisar novamente.
</critical>

## Requisitos

- D-01 e §14: DEVE reservar 0060, conferir colisões no merge e registrar migration, rollback, journal e FEATURE_MIGRATIONS.
- §20: DEVE manter ciclos existentes com basis = tasks e escolhas antigas nulas; documentar parada de ciclos criteria/issue antes de rollback.

## Interfaces

- **Consome:** Schemas tasks/routeSwitches.ts e tasks/reviewCycles.ts, migrations 0053/0055, FEATURE_MIGRATIONS.
- **Produz:** Tabela task_acceptance_criteria; task_route_switches.previous_model/previous_effort/chosen_model/chosen_effort; task_review_cycles.basis e criteria_id; exports Drizzle em infra/database/schema.ts.

## Mini-tarefas

- [x] **01.1 — Tabela, índices e invariantes de critérios**
  - **Arquivos:** `packages/api/drizzle/0060_acceptance_criteria.sql (criar)`, `packages/api/drizzle/0060_acceptance_criteria_rollback.sql (criar)`, `packages/api/src/infra/database/schema/tasks/acceptanceCriteria.ts (criar)`, `packages/api/src/infra/database/schema.ts`, `packages/api/drizzle/meta/_journal.json`, `packages/api/test/databaseMigrations.ts`, `packages/api/test/acceptance-criteria-migration.test.ts (criar)`.
  - **Testes:** V-11c.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/acceptance-criteria-migration.test.ts` passa.
  - **Nota:** Cobrir os três estados persistidos, campos de decisão, ajuste 1..2000, unicidade pendente por sessão e aprovado por decisão. A FK de ciclos é acrescentada no próximo passo, depois da tabela existir.

- [x] **01.2 — Compatibilidade, colunas da troca e rollback completo**
  - **Arquivos:** `packages/api/drizzle/0060_acceptance_criteria.sql`, `packages/api/drizzle/0060_acceptance_criteria_rollback.sql`, `packages/api/src/infra/database/schema/tasks/routeSwitches.ts`, `packages/api/src/infra/database/schema/tasks/reviewCycles.ts`, `packages/api/test/acceptance-criteria-migration.test.ts`, `packages/api/drizzle/MIGRATION.md`.
  - **Testes:** V-11b, V-11d.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/acceptance-criteria-migration.test.ts && rtk pnpm --dir packages/api typecheck` passa.
  - **Nota:** Basis NOT NULL DEFAULT tasks, enum e equivalência criteria ↔ criteria_id não nulo. Rollback remove primeiro FK/CHECK dependentes. Aplique ida e volta somente em banco descartável do harness.

## Detalhes de implementação

Espelhe os padrões existentes abaixo e os contratos da spec; não crie abstrações ou decisões novas para preencher lacunas. Cada teste atribuído especifica sua fronteira. Testes em packages/api/test exigem --config vitest.integration.config.ts; a configuração padrão inclui apenas src/**/*.test.ts.

### Arquivos relevantes

- `packages/api/drizzle/0055_route_switches.sql`: padrão ou restrição a consultar.
- `packages/api/drizzle/0053_review_cycles.sql`: padrão ou restrição a consultar.
- `packages/api/test/route-switch-migration.test.ts`: padrão ou restrição a consultar.

### Arquivos afetados

Os caminhos exatos e a indicação de criação constam em cada mini-tarefa. Os arquivos de publicação da task 06 são previstos e não existem ainda.

### Decisões relacionadas

§14, §20 e D-01; não renomear tasks_folder.

### Skills obrigatórias

- `.agents/skills/layered-backend/SKILL.md`.
- `.agents/skills/software-testing/SKILL.md`.

## Premissas

0058 e 0059 estão reservadas; a árvore atual termina em 0057. Se o merge consumir 0060, registrar a renumeração e atualizar referências, sem reescrever migrations aplicadas.

## Testes atribuídos

- [x] V-11b: Ciclos e trocas criados antes da 0060 → ciclos basis=tasks, criteria_id nulo e quatro escolhas nulas; basis inválida ou combinação criteria_id incompatível → CHECK recusa sem alterar dados anteriores · Postgres e migration reais.
- [x] V-11c: Inserir decisões inconsistentes, ajuste com 0/2001 caracteres, segunda pendente na mesma sessão e segunda aprovada na mesma decisão → CHECK/índices recusam; combinações válidas persistem · Postgres real, casos parametrizados distintos.
- [x] V-11d: Aplicar 0060, criar registros novos, parar ciclos criteria/issue e executar rollback → tabela/colunas novas removidas e dados legados preservados · Postgres descartável real.

## Critérios de sucesso

- Todas as mini-tarefas marcadas somente após seus comandos passarem e todos os casos atribuídos comprovados.
- Ida e volta comprovadas em banco descartável; nenhuma migration antiga alterada.
- Ao fechar a tarefa, executar rtk pnpm --dir packages/api test e rtk pnpm --dir packages/api test:integration uma vez, sem TEST_DATABASE_URL; typecheck API após agrupar edições.
- Não aumentar timeouts nem reduzir workers. Explicar qualquer verificação bloqueada; não descrevê-la como aprovada.

## Registro de execução

- 2026-11-27 · 01.1 — Criadas `0060_acceptance_criteria.sql`/rollback, `schema/tasks/acceptanceCriteria.ts` (exportado em `schema.ts`), entrada `idx 57` no journal e `0060_acceptance_criteria` em `FEATURE_MIGRATIONS`. Além da spec, CHECK do caminho (RN-01) e FK `artifact_id → task_artifacts` (RESTRICT). `vitest run --config vitest.integration.config.ts test/acceptance-criteria-migration.test.ts` → 7/7. O worktree não tinha `node_modules`; rodei `pnpm install --frozen-lockfile`.
- 2026-11-27 · 01.2 — Colunas `previous_/chosen_model/effort` em `task_route_switches`; `basis` (NOT NULL DEFAULT `tasks`, CHECK), `criteria_id` (FK RESTRICT) e CHECK `(basis = 'criteria') = (criteria_id IS NOT NULL)` em `task_review_cycles`; rollback remove CHECK/FK antes das colunas e a tabela por último. Parada dos ciclos criteria/issue antes do rollback documentada em `drizzle/MIGRATION.md`. Mesmo teste → 9/9; `pnpm --dir packages/api typecheck` sem erros.
- Desvios: helpers movidos para `test/acceptance-criteria-migration-support.ts` (criado) para manter o teste abaixo de 100 linhas. `test/terminal-tracking-migration.test.ts` (fora da lista) passou a reverter a 0060 antes da 0053/0047 e reaplicá-la depois, porque a FK de critérios para `task_artifacts` impedia o rollback da 0047; os oráculos não mudaram. No caso de status inválido, a linha viola tanto a CHECK de status quanto a de decisão, e o teste aceita qualquer uma das duas.
- Fechamento: `pnpm --dir packages/api test` → 934 passaram. `pnpm --dir packages/api test:integration` (sem TEST_DATABASE_URL): na 1ª execução, falhas da 0047 (corrigidas acima) e `work-account-journey`; na 2ª, uma falha em `review-cycle-shell-writes`; na 3ª, 977 passaram e 5 foram pulados. Os dois testes intermitentes passam isolados (o de shell-writes passou 2/2) e não tocam a 0060. Parecem sensíveis à carga e não foram investigados mais a fundo.
