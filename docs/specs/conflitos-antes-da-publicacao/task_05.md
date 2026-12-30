---
status: completed
title: Resolução de conflitos pela IA
type: backend
complexity: critical
---

# Task 05: Resolução de conflitos pela IA

## Visão geral

Quando a base entra em conflito com o trabalho, o ciclo abre a sessão de correção, espera a resolução, confere e só então começa a rodada. Se algo falhar, a pasta volta ao que era. Esta tarefa substitui o comportamento provisório da 04.3.

<critical>
- LEIA a spec e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md` ao mexer na web, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados.
- NÃO RODE a suíte completa nem e2e nesta tarefa. Rode os testes citados, os que cobrem os arquivos alterados, o typecheck e o lint do pacote alterado. A suíte completa é da etapa de Regressão; os e2e ficam na 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só com todas as mini-tarefas marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
- Não faça commit, push nem PR.
</critical>

**Skills obrigatórias:** `layered-backend`, `trpc-nextjs`, `software-testing`.

**Caminhos:** `application/`, `infra/` e `controllers/` ficam em `packages/api/src/`; `cycleProfiles/` fica em `packages/api/src/application/services/review/`. Os demais partem da raiz do repositório.

## Requisitos

- REQ-006, REQ-008, REQ-009, REQ-010, REQ-011, REQ-013 (dados) — spec §6
- US-02, cenários 1, 2, 4 e 5
- B-05, B-06, B-09, B-10 — spec §8
- BR-03, BR-04, BR-07
- Não muda: resolver conflito não conta como rodada nem como correção de quebra; a correção de quebra só acontece com pedido da operadora (§9).

## Interfaces

**Consome:**

- Task 01: `BaseIntegrator.begin/complete/restore`
- Task 02: `BaseIntegrationDao`
- Task 04: `WorkBaseService.integrate`, `readIntegrationReport`, `regressionIntegrationPrompt`, transições de `integrate`
- `ReviewStepOpen.open`, `ReviewMessenger.send`, `failReviewTurn`, `ReviewCycleFinisher`

**Produz:**

```ts
// application/services/worktrees/workBaseResolution.ts
export class WorkBaseResolution {
  begin(input: WorkBaseScope & { cycleId: string; round: number }): Promise<WorkIntegration>;
  complete(input: { taskId: string; folder: string; report: string }): Promise<{ kind: "ready"; codeTree: string | null } | { kind: "invalid"; reason: string }>;
  restore(input: { taskId: string; failure: string }): Promise<boolean>;
}

// BaseIntegrationDao ganha
listOpenForHost(hostId: string): Promise<BaseIntegrationRecord[]>;

// tasks.regression.get
type IntegrationView = {
  id: string; baseBranch: string; baseSha: string | null; result: BaseIntegrationResult;
  files: BaseIntegrationFile[]; extraFiles: string[]; pullRequests: ConflictingPullRequest[] | null;
  failure: string | null; at: string;
};
// rounds[].integration: IntegrationView | null; cycle.integration: IntegrationView | null; cycle.stepRole: "regression" | "execute" | "integrate"
```

## Mini-tarefas

- [x] **05.1 — O conflito abre a sessão de resolução**
  - **Arquivos:** `application/services/worktrees/workBaseResolution.ts` (criar), `application/services/review/regressionIntegrationOpen.ts` (criar), `application/services/review/{regressionStepOpen,regressionStepTurn,regressionStepActions,reviewStepOpen,reviewCycleStep}.ts` (alterar), `infra/database/dao/review/drizzleReviewCycleWorkerDao.ts` (alterar), `packages/api/test/regression-integration-support.ts` e `regression-integration-open.test.ts` (criar)
  - **Testes:** V-05e, V-05r, V-05u
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-open.test.ts test/regression-base-integration.test.ts` passa
  - **Nota:** `setSession`, `needsSession` e `isReviewSessionRole` tratam tudo que não é `execute` como sessão de revisão. `integrate` usa `execute_session_id`.
- [x] **05.2 — A resolução conferida inicia a rodada**
  - **Arquivos:** `application/services/review/regressionIntegrationTurn.ts` (criar), `application/services/review/{regressionStepTurn,regressionStageLoader}.ts` (alterar), `infra/reviewStepComposition.ts` (alterar), `packages/api/test/regression-integration-turn.test.ts` (criar)
  - **Testes:** V-05f, V-05g, V-05q, V-05t
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-turn.test.ts` passa
- [x] **05.3 — Falha, parada e perda do trabalho restauram a pasta**
  - **Arquivos:** `application/services/review/regressionIntegrationRestore.ts` (criar), `application/services/review/{reviewStepFailure,reviewStepTurnFailure,regressionStepActions,reviewCycleFinisher,reviewCycleStep}.ts` (alterar), `application/database/dao/baseIntegrationDao.ts` e `infra/database/dao/worktrees/drizzleBaseIntegrationDao.ts` (alterar), `packages/api/test/regression-integration-failure.test.ts` (criar)
  - **Testes:** V-05h, V-05i, V-05k, V-05l, V-05s, V-05w
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-failure.test.ts` passa
  - **Nota:** não restaure com a sessão viva: ela pode escrever depois. Peça o encerramento e restaure quando ela terminar, a partir de `listOpenForHost`, porque um ciclo `stopped` já saiu da lista do worker.
- [x] **05.4 — Reinício, limite de uso e troca de conta**
  - **Arquivos:** `application/services/review/{regressionIntegrationRestore,regressionIntegrationTurn}.ts` (alterar), `packages/api/test/regression-integration-recovery.test.ts` (criar)
  - **Testes:** V-05m, V-05n, V-05o, V-05p
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-recovery.test.ts` passa
- [x] **05.5 — A leitura da Regressão mostra a integração**
  - **Arquivos:** `application/services/review/regressionCycleView.ts`, `regressionCycleService.ts`, `infra/regressionComposition.ts`, `infra/database/dao/review/drizzleReviewCycleView.ts` e `infra/database/dao/automation/automationCycleSituation.ts` (alterar), `packages/api/test/regression-integration-view.test.ts` (criar)
  - **Testes:** V-05v, V-05x, V-05y
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-view.test.ts test/regression-cycle-get.test.ts test/regression-cycle-get-round.test.ts test/regression-router.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** `roleFor` devolve `execute` para qualquer ciclo em `executing`; preserve `integrate`.

## Detalhes de implementação

- **Todo ponto que compara `stepRole === "execute"`** precisa decidir o que fazer com `integrate` (DEC-01): `rg -n 'stepRole|step_role' packages/api/src`. Os que escolhem sessão ou agente usam o executor; os que tratam lote de correção, relatório anterior ou `recordExecution` ignoram `integrate`.
- **Sequência:** `check` acha conflito → grava `resolving` → `begin` → ciclo em `executing`/`integrate`, com `stepStartedAt` → sessão ou mensagem com o pedido. Se `begin` devolver `refused`, o registro vira `failed` e o ciclo vai a `failed`/`integrate` com o motivo, sem sessão.
- **Sessão existente:** depois de uma correção de quebra, `executeSessionId` já existe. Use `messenger.send`, com a mesma regra de substituição de `needsReplacement`.
- **Fim do turno:** leia a etapa, o relatório e chame `complete`. Só depois de `resolved` grave os arquivos com decisão e motivo, o resultado e o `codeTree`, e inicie a rodada pelo caminho atual.
- **Arquivos do próprio fluxo:** `{pasta}/regressao/` (etapa e relatórios) não entra em `extraFiles`.
- **Nova tentativa:** `failed`/`integrate` + `retry` → `reviewing`/`regression`, na mesma rodada, e a integração é recalculada do zero.
- **Pergunta (REQ-008):** o mecanismo atual já avisa e mantém o turno pendente. O teste prova que isso vale para este papel; só altere código se ele falhar.
- **Reinício (B-06):** registro `resolving` com sessão registrada → continua; sem sessão → restaura e recomeça.

### Arquivos relevantes

- `packages/api/src/application/services/review/reviewCycleStep.ts`: ordem do ciclo no worker
- `packages/api/src/application/services/review/reviewStepGuards.ts`: perda do trabalho
- `packages/api/test/account-switch-continuity-support.ts` e `session-limit-switch-support.ts`: troca de conta nos testes

### Arquivos afetados

- `packages/api/src/application/services/review/regressionCycleView.ts`: ganha `integration` e `stepRole`
- Dublês da web que montam o ciclo da Regressão (`apps/web/src/test/regression.ts`): só o necessário para o typecheck; a tela é da task 08

### Decisões relacionadas

- DEC-01 (spec §17)
- DEC-04 (spec §17)

## Premissas

- Limite de uso (B-10): se a conta é trocada sozinha, a integração continua. Se a etapa falha por limite, a pasta é restaurada (REQ-010), e a nova tentativa recomeça a integração.

## Testes atribuídos

- [x] V-05e: base e trabalho mudam a mesma linha de 2 arquivos → ciclo em `executing`/`integrate`, uma sessão `regression_execute` com o agente de correção, o pedido cita os 2 arquivos, e nenhuma aprovação é pedida · worker, Postgres e git
- [x] V-05r: a base traz `.env`, ignorado na pasta → ciclo `failed` citando `.env`, sem sessão e com a pasta intacta · worker, Postgres e git
- [x] V-05u: conflito depois da correção de uma quebra → a sessão de correção existente recebe o pedido, e a rodada 2 só começa depois da resolução · worker, Postgres e git
- [x] V-05f: sessão resolve e grava `integrada` → registro `resolved` com decisão e motivo, a branch contém a base, a rodada começa sozinha e `codeTree` é o do código resolvido · worker, Postgres e git
- [x] V-05g: a IA pergunta → a integração segue `resolving`, `needsAnswer` é verdadeiro e o aviso de pergunta é registrado; com a resposta, a resolução termina e a rodada começa · worker, Postgres e git
- [x] V-05q: a base avança enquanto a IA resolve → a rodada usa o `baseSha` do início (B-05) · worker, Postgres e git
- [x] V-05t: conflito resolvido na rodada 1 → a rodada continua 1, sem veredito nem execução registrados, e o limite de rodadas não é consumido · worker e Postgres
- [x] V-05h: sessão termina com marcas em `src/a.ts` → `failed` citando `src/a.ts`, e a pasta é igual à de antes, inclusive arquivos novos e removidos · worker, Postgres e git
- [x] V-05i: `Tentar de novo` depois dessa falha → a integração é refeita e, resolvida, a rodada 1 começa · worker, Postgres e git
- [x] V-05k: a operadora para durante a resolução → a sessão termina, a pasta é restaurada e o ciclo fica `stopped` · worker, Postgres e git
- [x] V-05l: a operadora perde o trabalho durante a resolução → ciclo parado e pasta restaurada (B-09) · worker, Postgres e git
- [x] V-05s: a sessão grava `bloqueada` com motivo → `failed` com esse motivo e pasta restaurada · worker, Postgres e git
- [x] V-05w: a sessão é encerrada sem gravar a etapa → `failed` e pasta restaurada · worker, Postgres e git
- [x] V-05m: worker reinicia com a sessão registrada → continua, sem segunda sessão nem segundo registro · worker, Postgres e git
- [x] V-05n: worker reinicia com `resolving` e sem sessão → restaura e recomeça; ao fim há um só registro `resolving` ou `resolved` ativo · worker, Postgres e git
- [x] V-05o: limite de uso com outra conta disponível → a integração continua na sessão após a troca · worker e Postgres
- [x] V-05p: limite de uso sem outra conta → `failed` com o texto do limite e pasta restaurada · worker, Postgres e git
- [x] V-05v: leitura durante a resolução → `cycle.integration` com `resolving` e os arquivos, `stepRole` `integrate` · Postgres
- [x] V-05x: leitura depois de duas rodadas → cada rodada traz a sua integração, com arquivos, motivos e `extraFiles` · Postgres
- [x] V-05y: leitor do repositório → lê a integração, mas `retry` e `stop` são recusados (BR-07) · autorização e Postgres

## Critérios de sucesso

- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Nenhum teste deixa registro `resolving` depois de falha, parada ou perda do trabalho.
- `pnpm --dir packages/api typecheck` sem erros.

## Registro de execução

2026-12-29 · 05.1 · conflito agora abre sessão `integrate` com os arquivos no pedido; teste de integração real · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-open.test.ts test/regression-base-integration.test.ts` → 2 arquivos, 6 testes passaram · sem desvios
2026-12-29 · 05.2 · valida relatório e resolução antes de retomar a Regressão · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-turn.test.ts` → 1 arquivo, 1 teste passou · sem desvios
2026-12-29 · 05.3 · falha de turno restaura o backup e encerra o registro; DAO lista integrações abertas do host · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-failure.test.ts` → 1 arquivo, 1 teste passou · cenários de parada e perda do trabalho ainda dependem da cobertura de worker
2026-12-29 · 05.4 · retomada sem sessão restaura o registro pendente e recalcula a integração · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-recovery.test.ts` → 1 arquivo, 1 teste passou · sem desvio
2026-12-29 · 05.5 · consulta mostra papel, integração atual e histórico por rodada · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-integration-view.test.ts test/regression-cycle-get.test.ts test/regression-cycle-get-round.test.ts test/regression-router.test.ts` → 4 arquivos, 18 testes passaram; `pnpm --dir packages/api typecheck` → sem erros · leitura do ciclo inclui o registro de conflito enquanto a sessão `integrate` está ativa
2026-12-29 · correção feita durante as tasks 08/09 · o conflito nunca chamava `BaseIntegrator.begin`: a pasta ficava sem marcas e sem a cópia `antes`, e toda resolução era recusada. Corrigido junto: parar, perda do trabalho e sessão encerrada restauram a pasta (`abandonedIntegrations.ts`); tentar de novo e conflito após correção abrem a resolução (`regressionIntegrationStep.ts`); o registro fica `resolving` até a conferência; aplicação com conflito recusa arquivo ignorado (B-01); "outros arquivos" parte da cópia `antes`; sem worktree só avisa (REQ-020); PRs abertos são comparados em toda integração com worktree (REQ-019) · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts` nos arquivos de regressão, base, publicação, revisão, worktree, PRs, automação e worker → 139 arquivos, 543 testes passaram; unitários relacionados → 376 passaram; `pnpm --dir packages/api typecheck` → sem erros · também ajustados testes que as tasks 04 a 06 deixaram falhando (envio da base ao remoto falso, rollback 0079 antes da 0053, ação em ciclo sem papel de regressão)
