---
status: completed
title: Limite de rodadas nos motores das etapas
type: backend
complexity: high
---

# Task 03: Limite de rodadas nos motores das etapas

## Visão geral
Faz a Revisão, o QA e a revisão da execução direta consultarem o limite antes de começar outra correção. Sem automação, o limite é nulo e tudo segue como hoje. A Regressão não muda aqui: o motor dela já para nas quebras, e quem decide é a automação (task 02).

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- NÃO RODE A SUÍTE COMPLETA nem e2e fora da mini-tarefa 09.3. Rode só os testes citados, o typecheck e, em `apps/web`, o lint. A suíte completa é da etapa de Regressão.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-016: ENQUANTO houver automação ativa, SE uma rodada não aprovar e tiver número igual ou maior que o limite, ENTÃO o sistema NÃO DEVE começar outra correção.
- B-07: com limite 1, nem a correção automática das ressalvas acontece.
- B-08: um ciclo assumido na rodada 5 com limite 3 termina a rodada em curso e para.
- Não muda (§9): sem automação ativa, a Revisão e o QA seguem as regras atuais e a revisão da execução continua sem limite; a correção automática das primeiras ressalvas continua existindo.

## Interfaces
- **Consome (task 01):** `AutomationDao.roundLimitFor(taskId): Promise<number | null>`; coluna `task_review_cycles.failure_code`; `automation-support.ts`.
- **Produz:**
  - `S/automation/roundLimit.ts`: `type RoundLimitReader = Pick<AutomationDao, "roundLimitFor">`, `reachedRoundLimit(input: { round: number; limit: number | null }): boolean` e `ROUND_LIMIT_FAILURE = "round_limit"`
  - `ReviewCycleRecord.failureCode: "round_limit" | null` e `ReviewCycleNext.failureCode?: "round_limit" | null`
  - `ExecutionReviewView.roundLimit: number | null`, preenchido só quando a revisão está `blocked` por limite

## Mini-tarefas

- [x] **03.1 — Revisão para na rodada do limite**
  - **Arquivos:** `S/automation/roundLimit.ts` (criar), `S/review/reviewStepTurn.ts`, `S/review/reviewRoundLimit.ts` (criar), `application/database/dao/{reviewCycleDao,reviewCycleWorkerDao}.ts`, `I/database/dao/review/drizzleReviewCycleWorkerDao.ts`, `I/reviewStepComposition.ts`, `packages/api/test/review-round-limit.test.ts` (criar)
  - **Testes:** V-04a, V-04b, V-04c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-round-limit.test.ts test/review-cycle-rounds.test.ts test/review-fix-batches-flow.test.ts` passa
- [x] **03.2 — QA e correção automática das ressalvas**
  - **Arquivos:** `S/review/{qaStepTurn,caveatsAutoFix}.ts`, `S/review/caveatsAutoFix.test.ts`, `I/reviewStepComposition.ts`, `packages/api/test/qa-round-limit.test.ts` (criar)
  - **Testes:** V-04d, V-04e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/caveatsAutoFix.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-round-limit.test.ts test/qa-cycle-rounds.test.ts test/review-cycle-auto-fix.test.ts` passam
- [x] **03.3 — "Tentar de novo" depois do limite segue a reprovação comum**
  - **Arquivos:** `S/review/{reviewStepRetry,reviewStepActions}.ts`, `packages/api/test/review-round-limit-retry.test.ts` (criar)
  - **Testes:** V-04f, V-04g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-round-limit-retry.test.ts test/review-cycle-retry.test.ts test/review-cycle-retry-agents.test.ts test/qa-cycle-retry-agents.test.ts test/review-fix-batches-failure.test.ts` passa
- [x] **03.4 — Revisão da execução direta bloqueia no limite**
  - **Arquivos:** `S/execution-review/{executionReviewRoundRecord,executionReviewRules,executionReviewStepTypes,executionReviewView,executionReviewReader}.ts`, `I/{executionReviewStepComposition,executionReviewComposition}.ts`, `S/execution-review/{executionReviewRules,executionReviewView}.test.ts`, `packages/api/test/execution-review-round-limit.test.ts` (criar)
  - **Testes:** V-08a, V-08b, V-08c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/execution-review` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-round-limit.test.ts test/execution-review-step-loop.test.ts test/execution-review-decide.test.ts` passam; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
S = `packages/api/src/application/services`, I = `packages/api/src/infra`. Caminhos sem prefixo são relativos a `packages/api/src`. Skill: `layered-backend`.

Na reprovação com o limite atingido (§16, "Limite numa reprovação"):
1. A rodada é gravada com o veredito, como hoje.
2. Em vez de `executing`, o ciclo vai para `failed`, com `step_role = execute`, `failure_code = round_limit`, `failure` com o texto de P-3 e `step_started_at` nulo. Com horário preenchido, o motor releria o turno já terminado.
3. Nenhum lote, sessão ou mensagem de correção nasce.
4. O aviso de falha é gravado por `recordReviewFailure`; a retenção durante a automação é da task 04.

Pontos fáceis de errar:
- `transition` do DAO deve gravar `failure_code = next.failureCode ?? null`, para o código não sobreviver a outra falha.
- `reviewStepTurn.ts` tem 96 linhas, e `qaStepTurn.ts`, 88: extraia a decisão para `reviewRoundLimit.ts` em vez de crescer o arquivo.
- Hoje o `retry` com `step_role = execute` procura um lote em andamento e, sem ele, abre a sessão com o relatório inteiro. Depois do limite nenhum lote foi criado: com `failure_code = round_limit`, a Revisão usa `continueExecution` (que planeja os lotes por tipo), e o QA, `handoverExecution`.
- Na revisão da execução, veredito `pending` no limite leva a `blocked`, com o veredito da rodada mantido em `pending`. `afterRecorded` hoje retorna cedo com `pending`: nesse caso ele precisa registrar o log `execution_review.blocked` e o EV-24.
- `CaveatsAutoFix.request` recusa quando a rodada atual já atingiu o limite.

### Arquivos relevantes
- `packages/api/test/review-cycle-world.ts` e `review-switch-support.ts`: ciclo com agente roteirizado.
- `packages/api/test/execution-review-step-support.ts`: revisão da execução com agente roteirizado.
- `S/review/reviewStepHandover.ts` (`continueExecution`) e `S/review/cycleTurnHandover.ts` (`handoverExecution`).

### Arquivos afetados
- `S/review/{reviewStepTurn,qaStepTurn,caveatsAutoFix,reviewStepRetry}.ts`, `S/execution-review/executionReviewRoundRecord.ts`.

### Decisões relacionadas
- DEC-02 (§17): o limite fica no motor porque o passo só veria a reprovação depois de a correção começar.

## Premissas
- O limite vale também com a automação pausada (§15, "Porta do limite"). Por isso "Tentar de novo" numa pausa por P-3 dá exatamente mais uma rodada.
- "Corrigir" pedido pela operadora nas ressalvas não consulta o limite: é decisão dela.

## Testes atribuídos
- [ ] V-04a: automação com limite 3 e Revisão reprovada na rodada 3 → ciclo `failed`, `step_role` `execute`, `failure_code` `round_limit`, rodada 3 com veredito `rejected` e nenhuma sessão ou lote de correção · serviço de sessões, Postgres, agente roteirizado
- [ ] V-04b: reprovada na rodada 2 de 3 → a correção começa como hoje; ciclo assumido na rodada 5 com limite 3, reprovado → igual a V-04a (B-08) · serviço de sessões, Postgres
- [ ] V-04c: sem automação, e com automação `cancelled` → reprovação na rodada 7 começa a correção, e `failure_code` fica nulo (§9) · serviço de sessões, Postgres
- [ ] V-04d: QA reprovado na rodada do limite → mesmo estado de V-04a, sem mensagem para a sessão de correção · serviço de sessões, Postgres
- [ ] V-04e: limite 1 e primeira rodada com ressalvas, na Revisão e no QA → o ciclo fica em `caveats`, sem correção automática (B-07); limite 3 → a correção automática das primeiras ressalvas acontece · motores e Postgres
- [ ] V-04f: "Tentar de novo" depois do limite da Revisão, com relatório de dois tipos → os lotes por tipo são criados com os modelos configurados, `failure_code` volta a nulo, a rodada seguinte abre; nova reprovação → para no limite outra vez · serviço de sessões, Postgres
- [ ] V-04g: "Tentar de novo" depois do limite do QA → a correção recebe o relatório da última rodada, e o reteste abre a rodada seguinte · serviço de sessões, Postgres
- [ ] V-08a: limite 3 e critério pendente na rodada 3 → revisão da execução `blocked`, veredito `pending`, nenhuma mensagem de correção, `roundLimit: 3` e ações `accept` e `guide` na leitura · motor e Postgres
- [ ] V-08b: depois do limite, "Orientar correção" → `fixing` e rodada 4; "Aceitar pendências" → `accepted` · motor e Postgres
- [ ] V-08c: sem automação, rodada 7 pendente → continua corrigindo, e `roundLimit` nulo; bloqueio comum do revisor → `roundLimit` nulo · motor e Postgres

## Critérios de sucesso
- As 4 mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e os 10 testes passando.
- As suítes atuais citadas em cada mini-tarefa passam sem alterar o que elas esperam.
- Typecheck de `packages/api` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
- 03.1 — `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-round-limit.test.ts test/review-cycle-rounds.test.ts test/review-fix-batches-flow.test.ts` — passou (3 arquivos, 10 testes).
- 03.2 — `pnpm --dir packages/api exec vitest run src/application/services/review/caveatsAutoFix.test.ts` — passou (1 arquivo, 7 testes); `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-round-limit.test.ts test/qa-cycle-rounds.test.ts test/review-cycle-auto-fix.test.ts` — passou (3 arquivos, 9 testes).
- 03.3 — `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-round-limit-retry.test.ts test/review-cycle-retry.test.ts test/review-cycle-retry-agents.test.ts test/qa-cycle-retry-agents.test.ts test/review-fix-batches-failure.test.ts` — passou (5 arquivos, 14 testes).
- 03.4 — `pnpm --dir packages/api exec vitest run src/application/services/execution-review` — passou (5 arquivos, 22 testes); `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-round-limit.test.ts test/execution-review-step-loop.test.ts test/execution-review-decide.test.ts` — passou (3 arquivos, 13 testes); `pnpm --dir packages/api typecheck` — passou.
- O suporte de integração `test/execution-review-step-support.ts` também injeta o DAO de automação real para validar o limite na rodada; o arquivo não estava na lista inicial da mini-tarefa, mas é necessário para reproduzir a execução com o mesmo wiring da aplicação.
- `review/cycleTurnHandover.ts` teve o tipo da dependência reduzido ao que `handoverExecution` usa, permitindo reutilizar o handover de QA no retry sem montar dublês de dependências não usadas.
