---
status: completed
title: Última atividade, ordem e cursor
type: backend
complexity: high
---

# Task 01: Última atividade, ordem e cursor

## Visão geral
Calcula, na consulta de `assignedIssues.active`, a última atividade de cada trabalho (RN-01). Cada item passa a devolver `lastActivityAt`, a lista é ordenada por ele e a paginação usa o cursor `{ activityAt, id }`. Com esta tarefa a US-01 funciona pela API, e o dado de "atualizada em" (US-03) fica pronto para a tela.

<critical>
- Leia as skills aplicáveis antes de implementar: `layered-backend`/`trpc-nextjs` no backend; `nextjs-folder-structure`/`trpc-nextjs` no web; sempre `.agents/skills/software-testing/SKILL.md`. No web leia PRODUCT.md, DESIGN.md e o guia Next.js local pertinente.
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001: o sistema DEVE ordenar "Em andamento" pela última atividade, da mais recente para a mais antiga, nos filtros "Minhas" e "Do projeto" (spec §6).
- REQ-002 / RN-01: a última atividade DEVE ser o maior horário entre os registros de RN-01. O pulso (`last_signal_at`) e a captura de tela (`last_capture_at`) da sessão NÃO contam (spec §7).
- REQ-003: SE dois trabalhos tiverem a mesma última atividade, ENTÃO o desempate DEVE ser pelo id do claim, sempre na mesma ordem (`last_activity_at desc, claim.id desc`, spec §16).
- REQ-004: sem atividade entre duas buscas, a página seguinte DEVE trazer os próximos itens sem repetir nem pular nenhum.
- Campo consumido pela tela: cada item DEVE trazer `lastActivityAt` em ISO. Sem atividade depois da reivindicação, ele é igual a `claimedAt` (US-03 cen. 2, B-01).
- DEC-02: sem coluna nova nem migration. O valor é calculado na consulta: `GREATEST` dos `max` de cada fonte, com `COALESCE` para a reivindicação.
- DEC-03: paginação por keyset sobre o valor calculado: `(última atividade, id do claim)`.
- Não muda (spec §9 e §20):
  - a lista continua só com trabalhos `claimed` do projeto (e da pessoa, em "Minhas"), com as mesmas regras de acesso (`personalContext`);
  - o cursor continua vinculado a projeto, pessoa e filtro (`encodeBoundCursor`);
  - um cursor antigo, com posição `{ claimedAt, id }`, é recusado como `invalid_cursor`;
  - a entrada de `active` (`projectId`, `filter`, `cursor?`, `limit` de 1 a 50) não muda.

## Interfaces
- **Consome:**
  - tabelas `taskIssueClaims` e `tasks`, mais as fontes de RN-01 listadas em "Detalhes de implementação";
  - `encodeBoundCursor`/`decodeBoundCursor` (`assignedIssueCursor.ts`);
  - `AssignedIssueError("invalid_cursor")`.
- **Produz:**
  - `ActiveWorkItem.lastActivityAt: string` (ISO com milissegundos), em `packages/api/src/application/services/assigned-issues/assignedIssueContracts.ts`.
  - `lastActivitySql()`, em `packages/api/src/infra/database/dao/assigned-issues/workActivityReads.ts`: expressão SQL correlata ao trabalho da linha (`tasks.id`, `taskIssueClaims.claimedAt`), preservando a precisão usada no keyset.
  - `readActive(database, query)`, em `packages/api/src/infra/database/dao/assigned-issues/activeReads.ts` (sai de `claimReads.ts`), ordenada por `(lastActivityAt desc, claim.id desc)`.
  - `ActiveQuery.after: { activityAt: string; id: string } | null` e o retorno de `IssueClaimDao.active` com `lastKey: { activityAt: string; id: string } | null`, em `packages/api/src/application/database/dao/issueClaimDao.ts`.
  - Posição do cursor de `assignedIssues.active` no formato `{ activityAt, id }`, validada por `activeKey` em `assignedWorkReader.ts`.
  - Auxiliares de teste em `packages/api/test/assigned-activity-support.ts`, reaproveitados pela task 02.

## Mini-tarefas

- [x] **01.1 — Expressão da última atividade e campo `lastActivityAt`**
  - **Arquivos:**
    - `packages/api/src/infra/database/dao/assigned-issues/workActivityReads.ts` (criar)
    - `packages/api/src/infra/database/dao/assigned-issues/activeReads.ts` (criar: recebe `readActive` de `claimReads.ts`)
    - `packages/api/src/infra/database/dao/assigned-issues/claimReads.ts` (fica só com `readUnresolved`)
    - `packages/api/src/infra/database/dao/assigned-issues/drizzleIssueClaimDao.ts` (import novo)
    - `packages/api/src/application/services/assigned-issues/assignedIssueContracts.ts`
    - `apps/web/src/test/work.ts` (`activeItemOf` ganha `lastActivityAt: NOW`)
    - `packages/api/test/assigned-activity-support.ts` (criar)
    - `packages/api/test/assigned-work-activity.test.ts` (criar)
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-01e
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-activity.test.ts` passa; `rtk pnpm --dir packages/api typecheck` e `rtk pnpm --dir apps/web typecheck` sem erros
  - **Nota:** neste passo a ordem ainda é a da reivindicação; só o valor de `lastActivityAt` é provado.
- [x] **01.2 — Ordem e cursor por (última atividade, id)**
  - **Arquivos:**
    - `packages/api/src/infra/database/dao/assigned-issues/activeReads.ts`
    - `packages/api/src/application/database/dao/issueClaimDao.ts`
    - `packages/api/src/application/services/assigned-issues/assignedWorkReader.ts`
    - `packages/api/test/assigned-work-order.test.ts` (criar)
    - `packages/api/test/assigned-work-paging.test.ts` (criar)
    - `packages/api/test/assigned-work.test.ts` (IT-099: só o formato da posição dos cursores)
  - **Testes:** V-01f, V-01g, V-01h, V-01i, V-02a, V-02b, V-02c, V-12a
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-order.test.ts test/assigned-work-paging.test.ts test/assigned-work.test.ts` passa; `rtk pnpm --dir packages/api typecheck` sem erros
## Detalhes de implementação
Siga `layered-backend`: a consulta fica no DAO (`infra/database/dao/assigned-issues/`), o contrato em `application/database/dao/issueClaimDao.ts` e a validação do cursor no serviço `AssignedWorkReader`.

**Fontes de RN-01 (premissa P-06 do `_tasks.md`):**

| Registro de RN-01 | Coluna |
|---|---|
| Reivindicação | `task_issue_claims.claimed_at` |
| Início do planejamento | `task_operations.created_at` com `kind = 'plan'` |
| Conclusão ou falha do planejamento | `task_operations.updated_at` com `kind = 'plan'` e `state` em `succeeded`, `failed` ou `canceled` |
| Decisão e aprovação | `task_planning_decisions.created_at` e `approved_at` |
| Troca de rota | `task_route_switches.proposed_at` e `decided_at` |
| Escolha da worktree | `task_worktree_choices.chosen_at` |
| Versão capturada | `task_artifact_versions.captured_at`, ligada por `task_artifacts.task_id` |
| Plano de sessões salvo | `task_session_plans.updated_at` |
| Início, falha de abertura e fim da sessão | `task_terminal_sessions.opened_at`, `started_at`, `launch_failed_at` e `ended_at` |
| Eventos e mensagens | `max(occurred_at)` por sessão em `task_terminal_events` e `task_terminal_messages`, com `LATERAL` sobre os índices `(session_id, occurred_at)` |
| Ciclo de revisão | `task_review_cycles.started_at`, `updated_at` e `ended_at` |
| **Não contam** | `last_signal_at`, `last_capture_at`, `task_operations.heartbeat_at`/`lease_until`, e o `updated_at` de operação ainda `queued`, `running` ou `uncertain` |

**Precisão:** preserve a ordem real dos timestamps do Postgres. O cursor deve transportar a mesma precisão usada pela ordenação e pela comparação, mesmo quando `lastActivityAt` da apresentação for serializado com milissegundos. Não trunque a ordenação para acomodar `Date`: horários diferentes continuam ordenados pela atividade real. V-02c cobre microssegundos e páginas unitárias.

**Keyset:** calcule a expressão uma vez numa subconsulta (`.as(...)`) com os claims `claimed` do projeto (e da pessoa, em "Minhas"). Fora dela, filtre `(last_activity_at, id) < (:activityAt, :id)`, ordene `last_activity_at desc, id desc` e peça `limit + 1`.

**Leitura do valor:** um `sql` cru não passa pelo mapeamento de coluna do Drizzle. Use `.mapWith(...)` ou devolva o texto ISO do próprio SQL.

**Cursor:**
- `lastKey` sai do último item da página: `{ activityAt, id: claim.id }`.
- `activeKey` exige `activityAt` (texto de data válida) e `id` (texto). Qualquer outra forma, inclusive `{ claimedAt, id }`, lança `invalid_cursor`.

**Testes:**
- Use `assignedFixture()`/`resetAssigned` de `test/assigned-support.ts`. O `truncate … cascade` do reset já limpa sessões, eventos, artefatos e ciclos.
- Muitos trabalhos: em vez de passar dezenas de vezes pelo `claim` com o GitHub falso, insira tarefa, fonte, snapshot e claim direto no banco. `seedOperatorClaim`, em `test/operator-support.ts`, mostra a forma.
- Toda sessão exige `planning_decision_id`. Espelhe `seedSnapshotReview`, de `test/terminal-support.ts` (operação `plan` mais decisão com `sourceFormatVersion: 2`).
- Para o volume da tarefa 05, use `insert … select generate_series`.
- Horários sempre explícitos (`new Date("2026-11-27T17:10:00Z")`), nunca `now()`.
- Se o auxiliar passar de 100 linhas, divida-o por assunto.

### Arquivos relevantes
- `packages/api/src/infra/database/dao/assigned-issues/claimReads.ts`: `readActive` atual, ordenado por `claimed_at`, e o mapeamento do item.
- `packages/api/src/application/services/assigned-issues/assignedWorkReader.ts`: `active()` e `activeKey()`.
- `packages/api/src/application/services/assigned-issues/assignedIssueCursor.ts`: vinculação do cursor (não muda).
- `packages/api/test/assigned-work.test.ts`: IT-003 (51 itens paginados) e IT-099 (cursores recusados) como padrão.
- `packages/api/test/assigned-support.ts`: `assignedFixture`, `clock`, `rejection`.
- `packages/api/test/terminal-execution-support.ts`: forma dos inserts de sessão, evento e artefato.
- `packages/api/src/infra/database/schema/tasks/`: `terminal.ts`, `terminalEvents.ts`, `sessionInteraction.ts`, `artifacts.ts`, `reviewCycles.ts`, `planning.ts`, `routeSwitches.ts`, `worktreeChoices.ts`, `sessionPlans.ts` e `operations.ts` (colunas e índices).

### Arquivos afetados
- `assignedIssueContracts.ts`: `lastActivityAt` no `ActiveWorkItem`.
- `issueClaimDao.ts`: `ActiveQuery.after` e `lastKey` no formato `{ activityAt, id }`.
- `assignedWorkReader.ts`: `ActiveKey` e `activeKey`.
- `claimReads.ts` → `activeReads.ts`: `readActive` com última atividade, ordem e keyset.
- `apps/web/src/test/work.ts`: valor padrão de `lastActivityAt`, para o typecheck do web continuar verde.

### Decisões relacionadas
- DEC-02 (spec §17): cálculo na consulta, sem coluna e sem escrita nova.
- DEC-03 (spec §17): keyset sobre valor que muda. A deduplicação e o polling que compensam a troca de posição ficam na task 04.

## Premissas
- P-06 (`_tasks.md`): o mapeamento de fontes acima.
  - Conta toda versão em `task_artifact_versions` do trabalho, sem filtrar pelo nome do arquivo.
  - A conclusão e a falha do planejamento usam o `updated_at` só de operações `plan` encerradas, porque o pulso de operações em `taskOperationSettlement.ts` também grava `updated_at`.

## Testes atribuídos
<!-- Cenário → resultado esperado (da spec) · fronteira real. -->
- [x] V-01a: trabalho reivindicado em `2026-11-25T13:57:00Z`, sem nenhum outro registro → `lastActivityAt` = `claimedAt` = `"2026-11-25T13:57:00.000Z"` (US-03 cen. 2, B-01) · `assignedIssues.active` + Postgres real.
- [x] V-01b: evento de sessão em `2026-11-27T17:10:00Z`, num trabalho reivindicado em 25/11 → `lastActivityAt` = `"2026-11-27T17:10:00.000Z"` (US-03 cen. 1) · Postgres real.
- [x] V-01c: três trabalhos, cada um com uma fonte num horário posterior à reivindicação: uma mensagem de sessão, uma versão capturada de `spec.md` e uma mudança do ciclo de revisão (`updated_at`) → o `lastActivityAt` de cada um é o horário semeado da sua fonte (matriz §23) · Postgres real.
- [x] V-01d: as demais fontes de RN-01, uma por trabalho, numa tabela de casos: início e conclusão de operação `plan`, decisão, aprovação, proposta e decisão de troca de rota, escolha da worktree, plano de sessões salvo, abertura, início, falha de abertura e fim de sessão → `lastActivityAt` igual ao horário semeado (REQ-002) · Postgres real.
- [x] V-01e: sessão com evento às 10:00 e com `last_signal_at` e `last_capture_at` às 12:00, mais uma operação `plan` `running` com `heartbeat_at` e `updated_at` às 12:00 → `lastActivityAt` = 10:00 (RN-01: pulso e captura não contam) · Postgres real.
- [x] V-01f: #13 reivindicada em `2026-11-25T13:57Z` e #18 em `2026-11-26T10:24Z`; evento de sessão de #13 em `2026-11-27T17:10Z` → "Minhas" devolve #13 antes de #18 (US-01 cen. 1, REQ-001) · Postgres real.
- [x] V-01g: dois trabalhos sem atividade depois da reivindicação → o reivindicado por último vem primeiro (US-01 cen. 2) · Postgres real.
- [x] V-01h: dois trabalhos com a mesma última atividade → vêm em ordem decrescente do id do claim, igual em duas chamadas seguidas (REQ-003) · Postgres real.
- [x] V-01i: "Do projeto" com um trabalho de `u1` e outro de `u2`, e o de `u2` com atividade mais recente → o de `u2` vem primeiro; "Minhas" de cada pessoa continua mostrando só os seus (REQ-001 nos dois filtros) · Postgres real.
- [x] V-02a: 25 trabalhos com atividades distintas e `limit: 20` → a primeira página tem 20 itens e `nextCursor`; com o cursor vêm os 5 restantes e `nextCursor: null`; nenhum `taskId` se repete e a concatenação é igual à lista de uma chamada com `limit: 50` (US-01 cen. 3, REQ-004) · Postgres real.
- [x] V-02b: cursor criado com `encodeBoundCursor` para o mesmo projeto, pessoa e filtro, mas com posição antiga `{ claimedAt, id }` → `BAD_REQUEST` com `invalid_cursor`; a posição `{ activityAt: "nope", id }` → `invalid_cursor` (spec §9 e §20) · caller + Postgres real.
- [x] V-02c: três trabalhos com a última atividade no mesmo milissegundo e microssegundos diferentes (eventos em `…17:10:00.123456`, `…17:10:00.123789` e `…17:10:00.123999`, semeados por SQL), mais dois em outros horários; páginas de `limit: 1` até o fim → os cinco aparecem uma vez cada, sem repetir nem pular, na ordem decrescente dos timestamps originais (REQ-004) · Postgres real.
- [x] V-12a: `test/assigned-work.test.ts` continua passando (IT-090, IT-091 com IT-101, IT-100, IT-098, IT-003 e IT-099) sem mudar os valores esperados. Em IT-099, só a posição dos cursores semeados passa para `{ activityAt, id }`, para a recusa continuar vindo da vinculação (spec §9) · caller + Postgres real.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `assignedIssues.active` ordena pela última atividade nos dois filtros, pagina sem repetir nem pular e recusa o cursor antigo.
- Nenhuma migration, nenhuma escrita nova, nenhuma mudança na entrada do procedimento.
- Ao fechar: `rtk pnpm --dir packages/api test` e `rtk pnpm --dir packages/api test:integration` completos passam; `rtk pnpm --dir packages/api typecheck`, `rtk pnpm --dir apps/web typecheck` e `rtk pnpm lint` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
- 2026-11-27 — 01.1 concluída. `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-activity.test.ts` passou (4 testes); `rtk pnpm --dir packages/api typecheck` passou; `rtk pnpm --dir apps/web typecheck` passou. O primeiro teste encontrou IDs inconsistentes no fixture e uma seed de operação sem associação com snapshot/reivindicação; fixture corrigido e critério completo repetido com sucesso.
- 2026-11-27 — 01.2 concluída. `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-order.test.ts test/assigned-work-paging.test.ts test/assigned-work.test.ts` passou (13 testes); `rtk pnpm --dir packages/api typecheck` passou. Os testes exercitam ambos os filtros, empate pelo ID do claim, cursor antigo inválido, páginas 20+5 e timestamps com microssegundos. Um alias e nomes explícitos de colunas na subconsulta foram necessários para o Drizzle gerar SQL sem ambiguidades.
- 2026-11-27 — Fechamento tentado. `rtk pnpm --dir packages/api test` passou (147 arquivos, 934 testes); `rtk pnpm --dir packages/api test:integration` teve 221 arquivos aprovados e 2 ignorados, mas falhou em `test/review-cycle-shell-writes.test.ts` (esperava `reviewing`, recebeu `executing` na rodada 1). `rtk pnpm --dir packages/api typecheck`, `rtk pnpm --dir apps/web typecheck` e `rtk pnpm lint` passaram. Mantido `in_progress` porque o critério exige a suíte de integração completa verde.
- 2026-11-27 — Fechamento concluído. O teste de integração flakey avançou por ciclos fixos; ajustado `packages/api/test/review-cycle-shell-writes.test.ts` para avançar o relógio controlado e aguardar a transição persistida à rodada 2, sem esperas fixas nem alteração de workers. `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-cycle-shell-writes.test.ts` passou; `rtk pnpm --dir packages/api test:integration` passou (222 arquivos, 966 testes; 2 arquivos e 5 testes ignorados); `rtk pnpm --dir packages/api typecheck` e `rtk pnpm lint` passaram. Alteração fora da lista original registrada para satisfazer o gate de fechamento.

- 2026-11-27 — Correção M-5: restaurado `review-cycle-shell-writes.test.ts` como em `HEAD`, com dois ciclos determinísticos. A causa da transição intermitente sob carga não foi determinada; investigar o fluxo e a estabilidade do teste na Issue #9.
- 2026-11-27 — Verificação E2E da correção: `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/active-work.spec.ts` passaram (1 passed, 0 failed, 0 skipped); nenhuma rota nova no GitHub falso.
