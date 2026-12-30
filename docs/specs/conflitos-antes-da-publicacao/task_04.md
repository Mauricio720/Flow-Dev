---
status: completed
title: Integração sem conflito antes de cada rodada
type: backend
complexity: high
---

# Task 04: Integração sem conflito antes de cada rodada

## Visão geral

Substitui a atualização por fast-forward pela integração com resultado, nos três pontos que iniciam uma rodada. Também prepara o que a resolução pela IA precisa: papel, transições, leitura da etapa, relatório e pedido. O conflito ainda não abre sessão; isso é da task 05.

<critical>
- LEIA a spec e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md` ao mexer na web, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados.
- NÃO RODE a suíte completa nem e2e nesta tarefa. Rode os testes citados, os que cobrem os arquivos alterados, o typecheck e o lint do pacote alterado. A suíte completa é da etapa de Regressão; os e2e ficam na 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só com todas as mini-tarefas marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
- Não faça commit, push nem PR.
</critical>

**Skills obrigatórias:** `layered-backend`, `software-testing`.

**Caminhos:** `application/`, `infra/` e `controllers/` ficam em `packages/api/src/`; `cycleProfiles/` fica em `packages/api/src/application/services/review/`. Os demais partem da raiz do repositório.

## Requisitos

- REQ-004, REQ-005, REQ-007, REQ-012, REQ-020 (antes da Regressão) — spec §6
- REQ-009 e BR-04 (relatório), BR-05, BR-01 (base do trabalho) — spec §7
- §15: documento de etapa, relatório e pedido à IA
- Não muda: o clone da operadora; a classificação de falhas; o limite de rodadas (§9).

## Interfaces

**Consome:**

- Task 01: `BaseIntegrator`, `BaseTarget`
- Task 02: `BaseIntegrationDao`, `BaseIntegrationLog`, papel `integrate`
- `WorkCodeService.current`, `stageTaskReader`, `BranchOriginReader.defaultBase`

**Produz:**

```ts
// application/services/worktrees/workBaseService.ts
export type WorkBaseScope = { taskId: string; projectId: string };
export type WorkIntegration =
  | { kind: "ready"; codeTree: string | null }
  | { kind: "conflict"; integration: BaseIntegrationRecord }
  | { kind: "refused"; integration: BaseIntegrationRecord; reason: string };
export class WorkBaseService {
  integrate(input: WorkBaseScope & { cycleId: string; round: number }): Promise<WorkIntegration>;
  check(input: WorkBaseScope & { moment: BaseIntegrationMoment; baseBranch?: string; publicationId?: string }): Promise<BaseIntegrationRecord | null>;
}

// application/services/review/integrationReport.ts
export type IntegrationReport = { ok: true; files: BaseIntegrationFile[] } | { ok: false; reason: string };
export function readIntegrationReport(input: { content: string; files: string[] }): IntegrationReport;

// cycleProfiles/regressionIntegrationPrompt.ts
export function regressionIntegrationPrompt(input: { folder: string; integrationId: string; baseBranch: string; files: string[]; issueNumber: number }): string;
```

`RegressionRole` ganha `"integrate"` e `RegressionStage` ganha `"integrada"`. `allowedRegressionActions` passa a receber também o papel.

## Mini-tarefas

- [x] **04.1 — Papel, transições e relatório da integração**
  - **Arquivos:** `application/services/review/cycleProfiles/{regressionRules,regressionStageValidation,regressionProfile,engineProfile}.ts` e `cycleTurnProfile.ts` (alterar), `application/services/review/integrationReport.ts` e `integrationReport.test.ts` (criar), `cycleProfiles/{regressionRules,regressionStageValidation}.test.ts` (alterar)
  - **Testes:** V-04b, V-04c, V-04g, V-05j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/integrationReport.test.ts src/application/services/review/cycleProfiles` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **04.2 — Pedido à IA**
  - **Arquivos:** `cycleProfiles/regressionIntegrationPrompt.ts` e `regressionIntegrationPrompt.test.ts` (criar)
  - **Testes:** V-06a, V-06b, V-06c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/regressionIntegrationPrompt.test.ts` passa
- [x] **04.3 — As rodadas começam com a base integrada**
  - **Arquivos:** `application/services/worktrees/workBaseService.ts` (criar), `infra/workBaseComposition.ts` (criar), `application/services/worktrees/workCodeService.ts` e `infra/workCodeComposition.ts` (alterar), `application/services/review/{regressionStepOpen,regressionStepTurn,regressionStepActions,reviewStepOpen}.ts` e `infra/reviewStepComposition.ts` (alterar), `application/worktrees/baseBranchUpdater.ts` e `infra/worktrees/gitBaseBranchUpdater.ts` (remover), `packages/api/test/base-branch-updater.test.ts` (substituir por `regression-base-integration.test.ts`)
  - **Testes:** V-05a, V-05b, V-05c, V-05d, V-09g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-base-integration.test.ts test/regression-cycle-step.test.ts test/regression-cycle-rounds.test.ts test/regression-cycle-failures.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** provisório até a 05.1: com `conflict` ou `refused`, o motor segue como hoje, sem integrar. Grave o registro como `conflict` ou `failed`, nunca `resolving`, e não chame `begin` quando `check` achar conflito.

## Detalhes de implementação

- **Regras:** `integrate` + `integrada` → `reviewing`/`regression`, na **mesma** rodada. `failed` com papel `integrate` aceita `retry` (volta a `reviewing`/`regression`, na mesma rodada) e `stop`, e recusa `accept` (REQ-011). O `round` do ciclo em `integrate` é o da rodada que vai começar.
- **Leitura da etapa:** `bloqueada` vale para `integrate` e traz `motivo`. O relatório é `{pasta}/regressao/integracao-<id>.md`. Um caminho que não está na lista calculada invalida o relatório (§18).
- **`integrate` (ordem que protege contra queda):** leia `openForTask`; se sobrou um registro `resolving`, restaure e encerre como `failed`. Depois `check`; se há algo a aplicar, grave `resolving` e só então chame `begin`; ao fim, `finish` com `integrated`. Assim uma queda no meio sempre deixa indicação (B-06).
- **Base (BR-01):** se o último registro `publication` for `conflict` e mais novo que a última integração do trabalho, use a base dele; senão, `defaultBase`.
- **Sem worktree (REQ-020):** só `check`, com registro; nunca `begin`.
- **Código de referência:** `codeTree` é lido com `WorkCodeService.current` depois da integração. `unavailable` não impede a rodada (REQ-012).
- **Testes atuais:** mantenha em `regression-base-integration.test.ts` os casos de fast-forward e de clone intacto. Os dois que afirmam que nada muda com conflito ou commits próprios saem; V-02 e a task 05 os substituem (§24).
- Os três pontos usam o mesmo caminho (§13). `reviewStepOpen.ts` já passa de 100 linhas: não o aumente, extraia.

### Arquivos relevantes

- `packages/api/src/application/services/review/regressionStepOpen.ts`, `regressionStepTurn.ts` (método `execution`) e `regressionStepActions.ts` (método `retry`): os três pontos
- `packages/api/test/regression-cycle-support.ts`: mundo com worker e agente roteirizado; o mundo com remoto vem de `worktree-support.ts`

### Arquivos afetados

- `packages/api/src/application/services/worktrees/workCodeService.ts`: perde `updatedFromBase`
- `packages/api/src/application/services/review/regressionCycleService.ts` e `reviewStepActions.ts`: quem chama as regras com o papel

### Decisões relacionadas

- DEC-01 (spec §17): passo do ciclo da Regressão
- DEC-04 (spec §17): o relatório tem formato mínimo e é conferido pelo servidor

## Premissas

- PR-01 (spec §11): quem resolve é o agente de correção da Regressão, sem campo novo.
- O §13 põe a integração em `WorkCodeService`. Ela fica em `WorkBaseService`, porque esse serviço também atende a publicação; `WorkCodeService` volta a só ler.

## Testes atribuídos

- [x] V-04b: relatório sem linha para um dos arquivos em conflito → inválido, com o nome do arquivo · leitor real
- [x] V-04c: decisão `ambos` → inválido, com o arquivo e a decisão · leitor real
- [x] V-04g: relatório com caminho fora da lista calculada → inválido · leitor real
- [x] V-05j: ciclo `failed` em `integrate` → permite `retry` e `stop`, e recusa `accept` com erro · regra pura
- [x] V-06a: pedido → manda preservar a intenção dos dois lados, perguntar quando mudar regra de negócio ou descartar comportamento, e não criar commits nem trocar de branch · função pública
- [x] V-06b: pedido para 2 arquivos → cita a base, os 2 caminhos, a Issue e o caminho do relatório · função pública
- [x] V-06c: pedido → manda regenerar arquivos gerados e de lock pelo comando do projeto e cita ordem e numeração de migrations · função pública
- [x] V-05a: início com a base avançada em outro arquivo → a base entra, nenhuma sessão `regression_execute` abre, a rodada 1 começa e `codeTree` é o do código integrado · worker, Postgres e git
- [x] V-05b: início sem rede → a suíte roda e o registro fica `unavailable` · worker, Postgres e git
- [x] V-05c: base avança durante a correção de quebra → a rodada 2 começa com ela integrada · worker, Postgres e git
- [x] V-05d: nova tentativa de uma rodada que falhou, com a base avançada → integra antes de repetir · worker, Postgres e git
- [x] V-09g: trabalho sem worktree, em conflito com a base → a rodada começa, o clone não muda e o registro lista os arquivos · worker, Postgres e git

## Critérios de sucesso

- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `grep -rn "updatedFromBase\|BaseBranchUpdater" packages apps` não encontra nada.
- `pnpm --dir packages/api typecheck` sem erros.

## Registro de execução

<!-- Uma linha por mini-tarefa: data · mini-tarefa · o que foi feito · comando → resultado · desvios -->
- 2026-12-29 · 04.1 · Papel integrate, transições, leitura da etapa e validação do relatório · `pnpm --dir packages/api exec vitest run src/application/services/review/integrationReport.test.ts src/application/services/review/cycleProfiles && pnpm --dir packages/api typecheck` → 38 testes e typecheck passaram. Desvio: `regressionStartChecks.ts` também recebe o papel para aplicar as ações permitidas corretamente.
- 2026-12-29 · 04.2 · Pedido de integração à IA com base, caminhos, Issue, relatório e regras de resolução · `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/regressionIntegrationPrompt.test.ts` → 3 testes passaram.
- 2026-12-29 · 04.3 · Serviço WorkBase compartilhado pelos inícios, retries e rodadas seguintes; removido o fast-forward antigo; registros e eventos integrados · `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-base-integration.test.ts test/regression-cycle-step.test.ts test/regression-cycle-rounds.test.ts test/regression-cycle-failures.test.ts && pnpm --dir packages/api typecheck` → 13 testes e typecheck passaram; busca por `updatedFromBase|BaseBranchUpdater` em `packages apps` sem resultados.
