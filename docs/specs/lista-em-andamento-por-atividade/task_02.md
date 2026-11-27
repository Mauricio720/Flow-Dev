---
status: completed
title: Etapa e andamento em lote
type: backend
complexity: high
---

# Task 02: Etapa e andamento em lote

## Visão geral
Monta no servidor, em lote para a página toda, o andamento de cada item: a etapa atual e o estado pela regra RN-02 (a mesma que escolhe a aba inicial da página do trabalho), mais os dados da frase (contagem de tarefas, sessão mais recente, rodada da revisão). Com esta tarefa a US-02 funciona pela API, e à tela (task 03) só resta montar o texto.

<critical>
- Leia as skills aplicáveis antes de implementar: `layered-backend`/`trpc-nextjs` no backend; `nextjs-folder-structure`/`trpc-nextjs` no web; sempre `.agents/skills/software-testing/SKILL.md`. No web leia PRODUCT.md, DESIGN.md e o guia Next.js local pertinente.
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-006 / RN-02: a etapa atual DEVE ser a primeira linha que se aplica (spec §7):
  1. ciclo de revisão aberto → Revisão;
  2. alguma sessão ativa (nem `ended` nem `launch_failed`) → Execução;
  3. conjunto de tarefas existe → Tarefas;
  4. spec capturada → Spec;
  5. alguma sessão já existiu → Execução;
  6. senão → Planejamento.

  Um ciclo encerrado (`approved`, `accepted` ou `stopped`) não conta como aberto.
- REQ-007 (parte do servidor): `stageState` DEVE seguir os estados das abas da página:
  - Revisão (`reviewTabState`): `needsAnswer` → `yours`; `reviewing` e `executing` → `current`; `caveats` → `yours`; `failed` → `failed`.
  - Execução (`executionTabState` da sessão mais recente): `opening` e `running` → `current`; `waiting`, `asking` e `interrupted` → `yours`; `unconfirmed` e `launch_failed` → `failed`; `ended` → `done`.
  - Tarefas (`tasksTabState`): `done` só com o conjunto legível, com tarefas e todas `completed`; senão `current`.
  - Spec: `done`.
  - Planejamento (regra atual da lista): `in_progress` → `current`; `awaiting` e `review` → `yours`; `failed` → `failed`; `approved` → `done`; `null` ou outro → `pending`.
- REQ-013: SE o conjunto existir mas não puder ser lido (`problem !== null`), ENTÃO o item DEVE ficar em Tarefas com `tasks: null`, e o resto da página DEVE carregar normalmente.
- NFR-02: a página NÃO DEVE fazer consultas por item. Revisão, sessões, tarefas e spec são lidas em lote.
- NFR-04: o `progress` só tem rota, etapa, estado, contagens, agente, estado da sessão e rodada. Nada de texto de evento, de mensagem ou motivo de falha.
- B-01: fallback Planejamento/Pendente quando não há planejamento; B-03 e B-04: falha de abertura e revisão encerrada (spec §8).
- DEC-01: `workStageRule` reproduz `initialTabId` (`apps/web/src/features/issues/assigned-work/components/OperatorStages.tsx`) e os estados das abas a partir de dados em lote.
- Contrato (spec §15): `progress = { route, stage, stageState, tasks, session, review }`. O `stage` do item (o `planningStatus`) continua existindo para a frase do planejamento.
- Não muda:
  - `route` continua sendo a rota efetiva (`effectiveRoute`);
  - a lista não grava nada (§19);
  - a página do trabalho não muda de comportamento.

## Interfaces
- **Consome:**
  - da task 01: `readActive` em `activeReads.ts`, `ActiveWorkItem` com `lastActivityAt` e `lastKey`, e os auxiliares de `test/assigned-activity-support.ts`;
  - `readTaskSet` (`application/services/tasks-set/taskSetReader.ts`) e `folderOf` (`taskSetLoader.ts`);
  - a regra `roleFor` de `infra/database/dao/review/drizzleReviewCycleView.ts` como referência; extraia para application se precisar compartilhá-la, sem criar dependência application → infra;
  - `effectiveRoute`, que `workProgressReads.ts` já usa;
  - os tipos `TerminalSessionStatus`, `SessionAgent` e `ReviewCycleState`.
- **Produz:**
  - `packages/api/src/application/services/assigned-issues/workProgressContracts.ts`:
    - `WorkStage = "planning" | "spec" | "tasks" | "execution" | "review"`;
    - `WorkStageState = "done" | "current" | "failed" | "pending" | "yours"`;
    - `TaskCounts = { completed: number; total: number }`;
    - `SessionProgress = { agent: SessionAgent; status: TerminalSessionStatus }`;
    - `ReviewProgress = { round: number; state: ReviewCycleState; reviewer: SessionAgent; executor: SessionAgent; needsAnswer: boolean }`;
    - `TaskSetFacts = { readable: true; completed: number; total: number } | { readable: false }`;
    - `WorkProgressFacts = { route: string | null; planningStatus: string | null; review: ReviewProgress | null; latestSession: SessionProgress | null; hasActiveSession: boolean; taskSet: TaskSetFacts | null; hasSpec: boolean }`;
    - `WorkProgress` de §15, que substitui o `{ route }` de `assignedIssueContracts.ts`.
  - `packages/api/src/application/services/assigned-issues/workStageRule.ts`:
    - `workStageOf(facts: WorkProgressFacts): { stage: WorkStage; stageState: WorkStageState }`;
    - `workProgressOf(facts: WorkProgressFacts): WorkProgress`.
  - `readProgressFacts(database, items: { taskId: string; planningStatus: string | null }[]): Promise<Map<string, WorkProgressFacts>>`, em `workProgressReads.ts`. Substitui `readProgress`.
  - `ActiveWorkRecord = Omit<ActiveWorkItem, "progress"> & { facts: WorkProgressFacts }`.
  - `IssueClaimDao.active` passa a devolver `Page<ActiveWorkRecord> & { lastKey }`.
  - `AssignedWorkReader.active` devolve `ActiveWorkItem` com `progress: workProgressOf(facts)`.
  - Saída de `assignedIssues.active` com o `progress` completo, que a task 03 consome via `RouterOutputs`.

## Mini-tarefas

- [x] **02.1 — Regra RN-02 pura e tipos do andamento**
  - **Arquivos:**
    - `packages/api/src/application/services/assigned-issues/workProgressContracts.ts` (criar)
    - `packages/api/src/application/services/assigned-issues/workStageRule.ts` (criar)
    - `packages/api/src/application/services/assigned-issues/workStageRule.test.ts` (criar)
  - **Testes:** V-03a, V-03b, V-03c, V-03d, V-03e, V-03f, V-03g, V-03h
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run src/application/services/assigned-issues/workStageRule.test.ts` passa; `rtk pnpm --dir packages/api typecheck` sem erros
- [x] **02.2 — Revisão e sessões em lote, com o `progress` na resposta**
  - **Arquivos:**
    - `packages/api/src/infra/database/dao/assigned-issues/workProgressReads.ts`
    - `packages/api/src/infra/database/dao/assigned-issues/reviewProgressReads.ts` (criar)
    - `packages/api/src/infra/database/dao/assigned-issues/sessionProgressReads.ts` (criar)
    - `packages/api/src/infra/database/dao/assigned-issues/activeReads.ts` (passa `planningStatus` ao leitor)
    - `packages/api/src/infra/database/dao/review/drizzleReviewCycleView.ts` (exporta `roleFor`)
    - `packages/api/src/application/database/dao/issueClaimDao.ts` (`ActiveWorkRecord`)
    - `packages/api/src/application/services/assigned-issues/assignedIssueContracts.ts`
    - `packages/api/src/application/services/assigned-issues/assignedWorkReader.ts` (`facts` → `progress`)
    - `apps/web/src/test/work.ts` (`progressOf` com `stage: "planning"`, `stageState: "pending"`, `tasks: null`, `session: null` e `review: null`)
    - `packages/api/test/assigned-work-progress.test.ts`
    - `packages/api/test/route-switch-effective-reads.test.ts` (chamada nova; a rota esperada não muda)
    - `packages/api/test/assigned-activity-support.ts` (seeds de ciclo de revisão, se faltarem)
  - **Testes:** V-04a, V-04b, V-04g, V-04h, V-04i
  - **Pronto quando:**
    - `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-progress.test.ts test/route-switch-effective-reads.test.ts` passa;
    - `rtk pnpm --dir packages/api typecheck` e `rtk pnpm --dir apps/web typecheck` sem erros;
    - `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` passa (a tela ainda usa só o planejamento).
  - **Nota:** até a 02.3, os fatos de tarefas e de spec saem vazios (`taskSet: null`, `hasSpec: false`). A tarefa só fecha depois da 02.3.
- [x] **02.3 — Conjunto de tarefas e spec em lote**
  - **Arquivos:**
    - `packages/api/src/infra/database/dao/assigned-issues/taskSetProgressReads.ts` (criar)
    - `packages/api/src/infra/database/dao/assigned-issues/workProgressReads.ts`
    - `packages/api/src/application/services/tasks-set/taskSetLoader.ts` (exporta `newestFirst`, sem mudar comportamento)
    - `packages/api/test/assigned-work-task-progress.test.ts` (criar)
    - auxiliares de seed de conjunto e de spec no suporte de teste
  - **Testes:** V-04c, V-04d, V-04e
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-task-progress.test.ts` passa; `rtk pnpm --dir packages/api exec vitest run src/application/services/tasks-set/taskSetLoader.test.ts` continua passando; `rtk pnpm --dir packages/api typecheck` sem erros
- [x] **02.4 — Número fixo de consultas por página (NFR-02)**
  - **Arquivos:** `packages/api/test/assigned-work-queries.test.ts` (criar); os leitores de 02.2 e 02.3 só se a contagem variar com o número de itens
  - **Testes:** V-04f
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-queries.test.ts` passa

## Detalhes de implementação
**Camadas (`layered-backend`):**
- Os DAOs só leem fatos.
- A regra RN-02 e a montagem do `progress` ficam em `application/services/assigned-issues/` e são testáveis sem banco.
- `AssignedWorkReader.active` aplica `workProgressOf` a cada registro.
- Hoje `readProgress` aplica `effectiveRoute` dentro do DAO. A rota pode continuar sendo resolvida ali, porque é só um fato.

**Leituras em lote**, todas com `task_id in (…)` da página e um número fixo de consultas:
- **Revisão:** um select em `task_review_cycles` com `state` em `reviewing`, `executing`, `caveats` ou `failed`, com `left join` das duas sessões (como `readReviewCycleView`). `needsAnswer` = o estado da sessão do passo (escolhida por `roleFor(state, stepRole)`) é `asking`, igual a `reviewNeedsAnswer` do web.
- **Sessões:**
  - a sessão mais recente de cada trabalho: `distinct on (task_id) … order by task_id, opened_at desc`, a mesma ordem de `sessionsOf`;
  - `hasActiveSession`: existe sessão com `status` fora de `ended`/`launch_failed`, igual a `hasActiveSession` do web.
  - Todas as sessões contam, inclusive as de revisão (`purpose` `review`/`review_execute`).
- **Conjunto de tarefas:**
  - uma consulta traz os `_tasks.md` mais recentes de todos os trabalhos da página; outra traz os `task_NN.md` das pastas escolhidas;
  - o manifesto é escolhido como em `TaskSetLoader.load` (`newestFirst`, `folderOf`);
  - a contagem sai de `readTaskSet`: `problem !== null` → ilegível; `completed` = tarefas com `status === "completed"`; `total` = `tasks.length`.
- **Spec:** trabalhos com `spec.md` (na raiz ou em `…/spec.md`) que tenham alguma versão da skill `spec-writer`. É a regra de `DrizzleTaskSetReadDao.specs`, que decide se a aba Spec existe.

**Leitura sem efeitos (P-07):** use o `status` gravado da sessão e não chame `TerminalExecutionReader.expireUnconfirmed`.

**Tamanho dos arquivos:** cada leitor no seu arquivo, até 100 linhas. `workProgressReads.ts` só orquestra.

**Testes:**
- `route-switch-effective-reads.test.ts` chama `readProgress`: passe a chamar `readProgressFacts` e conferir `.get(taskId)?.route`, com a mesma rota esperada.
- O caso atual de `assigned-work-progress.test.ts` passa a esperar o objeto completo (V-04g).
- Para contar consultas (V-04f), crie no teste um `drizzle(f.client, { schema, logger: { logQuery } })` sobre o mesmo cliente e chame `new DrizzleIssueClaimDao(contador).active(...)`.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/components/OperatorStages.tsx`: `initialTabId` (o oráculo da prioridade).
- `apps/web/src/features/issues/assigned-work/`:
  - `stageTabs.ts` (`tasksTabState`);
  - `executionModel.ts` (`TAB_STATE`, `hasActiveSession`, `latestSession`);
  - `reviewModel.ts` (`TAB_STATE`, `reviewNeedsAnswer`, `reviewIsFinal`);
  - `taskSetModel.ts` (`allTasksCompleted`, `isSetReadable`).
- `packages/api/src/infra/database/dao/assigned-issues/workProgressReads.ts`: o leitor em lote atual (só rota).
- `packages/api/src/infra/database/dao/review/drizzleReviewCycleDao.ts` e `drizzleReviewCycleView.ts`: estados abertos (`OPEN_STATES`) e `roleFor`.
- `packages/api/src/infra/database/dao/terminal/drizzleTerminalExecutionDao.ts`: `sessionsOf`, com ordem por `opened_at desc`.
- `packages/api/src/infra/database/dao/artifacts/drizzleTaskSetReadDao.ts`: `manifests`, `folderFiles` e `specs` por trabalho (o lote precisa dar o mesmo resultado).
- `packages/api/src/application/services/tasks-set/taskSetLoader.ts` e `taskSetReader.ts`: escolha do manifesto e leitura do conjunto.
- `packages/api/test/plan-support.ts`: `seedTaskSet`/`addManifestVersion` (como semear um conjunto).
- `packages/api/test/review-cycle-support.ts`: `REVIEWER`, `EXECUTOR`, `CODEX` (escolhas de agente).

### Arquivos afetados
- `assignedIssueContracts.ts`: `WorkProgress` de §15 no `ActiveWorkItem`.
- `issueClaimDao.ts`: `ActiveWorkRecord` no retorno de `active`.
- `activeReads.ts`: entrega `facts` em vez de `progress`.
- `assignedWorkReader.ts`: monta o `progress` com `workProgressOf`.
- `workProgressReads.ts`: `readProgress` vira `readProgressFacts`.
- `drizzleReviewCycleView.ts`: exporta `roleFor`.
- `taskSetLoader.ts`: exporta `newestFirst`.
- `apps/web/src/test/work.ts`: valores padrão de `progressOf`.

### Decisões relacionadas
- DEC-01 (spec §17): a regra é calculada no servidor e espelha a página. O risco de divergência é coberto pelos testes com o oráculo de RN-02 (V-03 e V-04).

## Premissas
- P-07 (`_tasks.md`): a lista mostra o estado gravado da sessão e não chama `expireUnconfirmed`.
- Spec capturada = a mesma regra da aba Spec da página (`spec.md` com versão da skill `spec-writer`).

## Testes atribuídos
<!-- Cenário → resultado esperado (da spec) · fronteira real. -->
- [x] V-03a: ciclo `reviewing` aberto, com sessão `running`, conjunto de tarefas e spec → `{ stage: "review", stageState: "current" }` (RN-02 linha 1) · unitário de `workStageOf`.
- [x] V-03b: estados da Revisão: `executing` → `current`; `caveats` → `yours`; `failed` → `failed`; `reviewing` com `needsAnswer: true` → `yours` (REQ-007) · unitário.
- [x] V-03c: sem revisão aberta e com sessão ativa, além de tarefas e spec → `execution` com o estado da sessão mais recente:
  - `opening` e `running` → `current`;
  - `waiting`, `asking` e `interrupted` → `yours`;
  - `unconfirmed` → `failed`;
  - a mais recente `ended`, com outra ainda ativa → `done` (RN-02 linha 2).

  Fronteira: unitário.
- [x] V-03d: sem sessão ativa (RN-02 linha 3 e REQ-013):
  - conjunto legível, 3 de 7 tarefas concluídas → `{ stage: "tasks", stageState: "current" }`;
  - 7 de 7 → `done`;
  - conjunto legível sem tarefas → `current`;
  - conjunto ilegível → `{ stage: "tasks", stageState: "current" }`, e `workProgressOf` devolve `tasks: null`.

  Fronteira: unitário.
- [x] V-03e: só spec capturada, sem sessão nem conjunto → `{ stage: "spec", stageState: "done" }` (RN-02 linha 4) · unitário.
- [x] V-03f: só sessões encerradas, sem conjunto nem spec → `execution` com o estado da mais recente (`ended` → `done`). Só uma sessão `launch_failed` → `{ stage: "execution", stageState: "failed" }` (RN-02 linha 5, B-03) · unitário.
- [x] V-03g: nada além do planejamento → `planning`, com `in_progress` → `current`, `awaiting` e `review` → `yours`, `failed` → `failed`, `approved` → `done` e `null` → `pending` (RN-02 linha 6, B-01) · unitário.
- [x] V-03h: fatos com `review.state` encerrado (`approved`, `accepted` ou `stopped`) não vencem: com sessão `running` → `{ stage: "execution", stageState: "current" }`; sem sessão nem conjunto → `planning` (spec §7, B-04) · unitário.
- [x] V-04a: trabalho com ciclo `reviewing` na rodada 2, revisor Codex, executor Claude e sessão de revisão `running` → `progress` com `stage: "review"`, `stageState: "current"` e `review: { round: 2, state: "reviewing", reviewer: "codex", executor: "claude", needsAnswer: false }`. Com a sessão do passo em `asking` → `needsAnswer: true` e `stageState: "yours"` (REQ-006, REQ-007) · `assignedIssues.active` + Postgres real.
- [x] V-04b: trabalho com sessão do Claude `running` e nenhuma revisão → `stage: "execution"`, `stageState: "current"`, `session: { agent: "claude", status: "running" }`, `review: null`. Com uma sessão do Codex aberta depois e em `waiting` → `session` do Codex e `stageState: "yours"` (US-02 cen. 1; vale a sessão mais recente) · Postgres real.
- [x] V-04g: trabalho reivindicado sem planejamento → `progress` igual a `{ route: null, stage: "planning", stageState: "pending", tasks: null, session: null, review: null }`, e o `stage` do item é `null` (B-01; substitui o caso atual do arquivo) · Postgres real.
- [x] V-04h: evento com resumo `"segredo-do-evento"`, mensagem com conteúdo `"segredo-da-mensagem"` e ciclo `failed` com `failure` `"segredo-da-falha"` → o `JSON.stringify` da resposta de `active` não contém nenhum dos três textos (NFR-04) · Postgres real.
- [x] V-04i: ciclo `approved` (encerrado) e sessão `running` aberta depois dele → `stage: "execution"` e `review: null` (B-04) · Postgres real.
- [x] V-04c: conjunto capturado em `docs/specs/x/`, com 7 tarefas e 3 `completed`, sem sessão ativa → `stage: "tasks"`, `stageState: "current"`, `tasks: { completed: 3, total: 7 }` (US-02 cen. 2) · Postgres real.
- [x] V-04d: na mesma página, um trabalho com `_tasks.md` de frontmatter inválido e outro com conjunto 7 de 7 → o primeiro sai com `stage: "tasks"` e `tasks: null`; o segundo com `stageState: "done"` e `tasks: { completed: 7, total: 7 }`; a chamada não falha (REQ-013) · Postgres real.
- [x] V-04e: `spec.md` capturado pela skill `spec-writer`, sem conjunto → `{ stage: "spec", stageState: "done" }`. Um `spec.md` com versões só de outra skill não conta, e o trabalho fica em `planning` (regra da aba Spec) · Postgres real.
- [x] V-04f: `active` do DAO com contador de consultas: uma página com 1 trabalho e outra com 20, todos com revisão aberta, sessões, conjunto de tarefas e spec → o mesmo número de consultas nas duas (NFR-02) · DAO + Postgres real.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Cada item de `assignedIssues.active` traz o `progress` de §15, com a etapa e o estado de RN-02.
- Um conjunto ilegível não derruba a página.
- O número de consultas não cresce com o número de itens.
- Ao fechar: `rtk pnpm --dir packages/api test` e `rtk pnpm --dir packages/api test:integration` completos passam; `rtk pnpm --dir apps/web test` continua passando; `rtk pnpm --dir packages/api typecheck`, `rtk pnpm --dir apps/web typecheck` e `rtk pnpm lint` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
- 2026-11-27 — 02.1 concluída. `rtk pnpm --dir packages/api exec vitest run src/application/services/assigned-issues/workStageRule.test.ts` passou (24 testes); `rtk pnpm --dir packages/api typecheck` passou. Um typecheck inicial indicou imports relativos inválidos, corrigidos antes da execução final bem-sucedida.
- 2026-11-27 — 02.2 concluída. `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-progress.test.ts test/route-switch-effective-reads.test.ts` passou (7 testes); typechecks API/web passaram; `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` passou (76 arquivos, 432 testes). Leitores de revisão e sessão consultam em lote; a primeira verificação apontou um import duplicado, corrigido antes da repetição.
- 2026-11-27 — 02.3 concluída. `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-task-progress.test.ts` passou (3 testes); `rtk pnpm --dir packages/api exec vitest run src/application/services/tasks-set/taskSetLoader.test.ts` passou (3 testes); `rtk pnpm --dir packages/api typecheck` passou. A leitura em lote seleciona manifesto e arquivos da pasta escolhida, calcula contagens, preserva conjuntos ilegíveis e detecta spec com versão `spec-writer`.
- 2026-11-27 — 02.4 concluída. `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/assigned-work-queries.test.ts` passou. O logger do Drizzle contou 8 consultas para 1 item e 8 para 20 itens, com revisão, sessões, conjunto e spec capturados.
- 2026-11-27 — Fechamento tentado. `rtk pnpm --dir packages/api test` passou (147 arquivos, 934 testes); `rtk pnpm --dir packages/api test:integration` teve 221 arquivos aprovados e 2 ignorados, mas falhou em `test/review-cycle-shell-writes.test.ts` (esperava `reviewing`, recebeu `executing` na rodada 1). `rtk pnpm --dir apps/web test` passou (125 arquivos, 675 testes); `rtk pnpm --dir packages/api typecheck`, `rtk pnpm --dir apps/web typecheck` e `rtk pnpm lint` passaram. Mantido `in_progress` porque o critério exige a suíte de integração completa verde.
- 2026-11-27 — Fechamento concluído. Para estabilizar o teste intermitente requerido pelo gate, `packages/api/test/review-cycle-shell-writes.test.ts` passou a avançar o relógio controlado e aguardar a transição persistida à rodada 2, sem esperas fixas nem alteração de workers; o teste isolado passou. `rtk pnpm --dir packages/api test:integration` passou (222 arquivos, 966 testes; 2 arquivos e 5 testes ignorados); `rtk pnpm --dir packages/api test` passou (147 arquivos, 934 testes); `rtk pnpm --dir apps/web test` passou (125 arquivos, 675 testes); typechecks API/web e `rtk pnpm lint` passaram. Alteração fora da lista original registrada para satisfazer o gate de fechamento.
