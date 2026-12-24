---
status: completed
title: Tipo Regressão no motor: banco, relatório, regras e pedidos
type: backend
complexity: high
---

# Task 03: Tipo Regressão no motor: banco, relatório, regras e pedidos

## Visão geral
Acrescenta `regression` aos tipos de ciclo, com a migration 0073, e escreve o perfil da Regressão: leitura do relatório, leitura da etapa, transições e pedidos. Também ajusta os desvios fora do worker que hoje só conhecem Revisão e QA. O worker passa a usar o perfil na task 04.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §14: `kind`, `step_role` e `purpose` aceitam os valores novos; `code_tree` nula em Revisão e QA; nenhuma linha existente muda.
- REQ-009: o pedido DEVE mandar rodar a suíte completa uma vez, classificar cada falha conforme BR-02 e não alterar código.
- REQ-010 e REQ-011 (regra): sem quebra da feature, aprovada; com ao menos uma, espera a decisão.
- REQ-013: relatório ausente, antigo, sem tabela ou contraditório DEVE virar falha com o motivo.
- REQ-014 (leitura): bloqueada DEVE trazer o motivo informado pela sessão.
- REQ-015 (pedido): a correção aplica as sugestões e repete só os testes que falharam.
- BR-02, B-01 e a tabela de estados do §7.
- Não muda (§9): Revisão, QA e gatilhos do teste manual.

## Interfaces
- **Consome:** `applyMigration` e `FEATURE_MIGRATIONS` (`packages/api/test/databaseMigrations.ts`), `isSafeRelativePath` e `wasUpdatedDuringStep` (`reviewStageReader.ts`), `CycleProfile`.
- **Produz** (relativo a `packages/api/src/application/services/review/`):
  - `ReviewCycleKind = "review" | "qa" | "regression"`; `CycleStepRole` com `"regression"`; `SESSION_PURPOSES` com `"regression"` e `"regression_execute"`; `ReviewCycleRecord.codeTree: string | null`; `ReviewCycleNext.codeTree?: string | null`
  - `readRegressionReport(markdown: string): { ok: true; counts: RegressionCounts } | { ok: false; reason: string }`, com `RegressionCounts = { feature: number; base: number; unstable: number }`, em `regressionReport.ts`
  - `regressionProfile` em `cycleProfiles/regressionProfile.ts`, com `stageDocumentPath`, `readStage`, `rules: { allowedActions, applyAction, applyStage }` e `prompts: { run, rerun, fix }`
  - `RegressionStage = "aprovada" | "quebras" | "bloqueada" | "regressao"`

## Mini-tarefas

- [x] **03.1 — Migration 0073 e rollback**
  - **Arquivos:** `packages/api/drizzle/0073_regression_cycles.sql` e `0073_regression_cycles_rollback.sql` (criar), `packages/api/drizzle/meta/_journal.json`, `packages/api/drizzle/MIGRATION.md`, `src/infra/database/schema/tasks/{reviewCycles,terminal}.ts`, `packages/api/test/databaseMigrations.ts`, `packages/api/test/regression-cycles-migration.test.ts` (criar)
  - **Testes:** V-13a, V-13b, V-13c, V-13d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycles-migration.test.ts` passa
  - **Nota:** a última entrada do journal é a 0072, com `when` 1795800000013. A 0073 precisa de um valor maior. A 0071 está reservada pela Issue #52: não a crie.
- [x] **03.2 — Tipos novos e desvios fora do worker**
  - **Arquivos:** `reviewCycleTypes.ts`, `application/terminal/sessionPurposeKind.ts`, `application/database/dao/{reviewCycleDao,reviewCycleWorkerDao}.ts`, `services/terminal/{launchSessionInput,terminalEventIngestion}.ts`, `infra/database/dao/terminal/lockedSessionFolder.ts`, `infra/database/dao/issue-deletion/deletionWork.ts` e `application/database/dao/issueDeletionDao.ts` (se o tipo estiver lá), `apps/web/src/features/issues/assigned-work/sessionDialogCopy.ts`; testes: `terminalEventIngestionPlan.test.ts`, `packages/api/test/manual-test-trigger-cycles.test.ts`, `packages/api/test/manual-test-guides-migration.test.ts`, `packages/api/test/regression-isolation.test.ts` (criar)
  - **Testes:** V-08a, V-08b, V-08c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/terminal/terminalEventIngestionPlan.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-isolation.test.ts test/manual-test-trigger-cycles.test.ts test/manual-test-guides-migration.test.ts` e `pnpm typecheck` passam
  - **Nota:** `manual-test-guides-migration.test.ts` insere todos os `SESSION_PURPOSES` e depois reaplica a 0066; exclua os dois novos ali, como já faz com `execution_review`. No web, os rótulos são "Regressão" e "Correção da Regressão".
- [x] **03.3 — Leitura do relatório e da etapa**
  - **Arquivos:** `regressionReport.ts`, `cycleProfiles/regressionStageDocumentPath.ts`, `cycleProfiles/regressionStageValidation.ts` (criar), com `regressionReport.test.ts` e `cycleProfiles/regressionStageValidation.test.ts` (criar)
  - **Testes:** V-03a, V-03b, V-03c, V-03d, V-03e, V-03f, V-03g, V-03h, V-03i, V-03j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/regressionReport.test.ts src/application/services/review/cycleProfiles/regressionStageValidation.test.ts` passa
- [x] **03.4 — Transições e ações por estado**
  - **Arquivos:** `cycleProfiles/regressionRules.ts` e `cycleProfiles/regressionRules.test.ts` (criar)
  - **Testes:** V-04a, V-04b, V-04c, V-04d, V-04e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/regressionRules.test.ts` passa
- [x] **03.5 — Pedidos e perfil**
  - **Arquivos:** `cycleProfiles/regressionPrompts.ts`, `cycleProfiles/regressionProfile.ts` e `cycleProfiles/regressionPrompts.test.ts` (criar)
  - **Testes:** V-06a, V-06b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/regressionPrompts.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Caminhos sem prefixo são relativos a `packages/api/src/application/services/review/`; `application/` e `infra/` são relativos a `packages/api/src/`. Skill: `layered-backend`.

O formato do documento de etapa, do relatório e os textos obrigatórios dos pedidos estão no §15. Pontos que o pedido da Regressão precisa conter, além de REQ-009 e BR-02 na ordem: caminho do relatório `{pasta}/regressao/<AAAA-MM-DD>-rodada-N.md`; o molde do relatório; esperar a suíte terminar antes de encerrar a resposta; comparar com a base numa cópia temporária fora da pasta do trabalho e removê-la ao fim; sem suíte, dizer isso no relatório e gravar `aprovada`; como gravar `bloqueada` e `motivo:`. O pedido de correção proíbe enfraquecer, pular ou apagar teste, commit, push e PR.

O caminho do relatório só vale se estiver dentro de `{pasta}/regressao/`, terminar em `.md`, não for de rodada anterior e tiver sido atualizado durante a etapa.

`cycleAction`, `cycleProfile` e `turnTransition` tratam tudo que não é `qa` como Revisão. Ligá-los ao perfil novo é da task 04; aqui basta o typecheck passar sem um `as` que esconda o tipo novo.

### Arquivos relevantes
- `cycleProfiles/{qaRules,qaStageValidation,qaPrompts,qaProfile}.ts`: moldes diretos.
- `execution-review/executionReviewReport.ts`: molde do leitor de tabela.
- `packages/api/drizzle/0061_qa_cycles.sql` e o rollback: molde da migration.
- `infra/database/dao/drizzleManualTestTriggerDao.ts` e `assigned-issues/reviewProgressReads.ts`: já filtram por `kind`; V-08a e V-08c protegem isso.

### Arquivos afetados
- Schema, tipos do ciclo, finalidades de sessão, exclusão de Issue e rótulos do terminal.

### Decisões relacionadas
- DEC-01 (terceiro tipo no motor) e DEC-04 (o servidor confere o veredito), §17.

## Premissas
- O veredito gravado na rodada reaproveita os valores atuais: `approved` para aprovada e `caveats` para quebras.
- As sessões de Regressão não ativam skill do Flow Dev; as edições em Markdown delas não recebem a marca de tarefa do plano, como no QA.

## Testes atribuídos
- [ ] V-13a: aplicar a 0073 sobre ciclos de Revisão e QA existentes → linhas iguais, `code_tree` nula; ciclo e sessões de Regressão passam a ser aceitos · Postgres
- [ ] V-13b: `kind`, `step_role` e `purpose` inválidos → recusados pela restrição certa; segundo ciclo ativo no mesmo trabalho → recusado pelo índice único · Postgres
- [ ] V-13c: rollback com ciclo, rodada e sessões de Regressão gravados → só eles somem, Revisão e QA ficam, `code_tree` deixa de existir e as restrições antigas voltam; reaplicar funciona · Postgres
- [ ] V-13d: entrada da 0073 no journal → `when` maior que o de todas as anteriores · arquivo real do journal
- [ ] V-08a: ciclo de Regressão encerrado com sessão de correção → nenhum pedido de instruções de teste manual; o mesmo cenário em QA continua gerando · Postgres
- [ ] V-08b: edição de `.md` na pasta das tarefas por sessões `regression` e `regression_execute` → sem a marca de tarefa do plano, e a pasta de captura é a do ciclo · regra pura e Postgres
- [ ] V-08c: Regressão mais nova que a Revisão e o QA → "última Revisão", "último QA" e o progresso da lista Em andamento continuam os mesmos · Postgres
- [ ] V-03a: `aprovada` com 2 linhas `base` e 1 `instavel` → aprovada, contagem 0, 2 e 1 · leitor sem dublê
- [ ] V-03b: `quebras` com 1 `feature`, 2 `base`, 1 `instavel` e a seção `### F-01` → quebras, contagem 1, 2 e 1 · leitor
- [ ] V-03c: `aprovada` com 1 linha `feature` → falha com motivo de contradição · leitor
- [ ] V-03d: `quebras` sem nenhuma linha `feature` → falha com motivo de contradição · leitor
- [ ] V-03e: relatório sem a tabela de falhas → falha com o motivo · leitor
- [ ] V-03f: linha `feature` sem a seção em "Correções sugeridas" → falha que cita o ID · leitor
- [ ] V-03g: relatório ausente, não atualizado na etapa, de rodada anterior ou fora de `{pasta}/regressao/` → falha com o motivo · leitor da etapa
- [ ] V-03h: `bloqueada` com `motivo:` → motivo informado; sem `motivo:` → "motivo não informado" · leitor da etapa
- [ ] V-03i: tabela só com cabeçalho e resumo dizendo que não há suíte (B-01) → aprovada, contagem zero · leitor
- [ ] V-03j: classificação desconhecida em uma linha → falha que cita a linha, em vez de ignorá-la · leitor
- [ ] V-04a: cada um dos sete estados → aceita só as ações da tabela do §7; as demais dão `review_action_invalid` · regra pura
- [ ] V-04b: em andamento + `aprovada`, `quebras` ou `bloqueada` → aprovada e encerrada, esperando decisão, ou falha · regra pura
- [ ] V-04c: corrigir a partir de quebras → executando na mesma rodada; `regressao` → em andamento com rodada + 1 · regra pura
- [ ] V-04d: aceitar a partir de quebras, falha, aprovada e aceita → aceita e encerrada, com a mesma rodada · regra pura
- [ ] V-04e: tentar de novo após falha da suíte e após falha da correção → volta ao papel que falhou, na mesma rodada; parar em andamento, corrigindo ou em falha → parada · regra pura
- [ ] V-06a: pedido da rodada 1 e o da rodada 2 → suíte completa uma vez, as três classificações na ordem de BR-02, proibição de alterar código, espera pelo fim da suíte e os caminhos da pasta do trabalho; pasta insegura → `invalid_path` · função pública
- [ ] V-06b: pedido de correção → cita o relatório, manda repetir só os testes que falharam, proíbe enfraquecer, pular ou apagar teste e manda gravar `etapa: regressao` · função pública

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Testes atuais de Revisão, QA e exclusão de Issue continuam verdes sem mudar expectativas.
- `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration` e `pnpm --dir apps/web test` verdes uma vez, ao final; `pnpm typecheck` sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->
- 2026-12-23 · 03.1 · Adicionada 0073, rollback, schema e journal. Teste de migração cobre preservação de Revisão/QA, restrições de kind/role/purpose, ciclo ativo único, rollback seletivo e reaplicação. Duas primeiras execuções revelaram incompatibilidade do Drizzle atual ao consultar o schema depois do rollback (coluna removida); ajustei o teste para semear antes do rollback e usar SQL bruto durante o estado legado. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycles-migration.test.ts` → passou (4 testes).
- 2026-12-23 · 03.2 · Acrescentados kind/role/purpose, `codeTree`, captura da pasta de ciclo, isolamento de atribuição de plano e rótulos. `manualTestTriggerDao` continua limitado a Review/QA porque sua consulta já filtra esses dois pares; o teste novo prova que Regression não gera gatilho e que QA permanece. Removidos os casts de papel no fallback legado de `cycleAction`/`turnTransition`, com rejeição explícita para papel ainda não suportado ali. Os três comandos “Pronto quando” passaram: ingestion plan (9), integração de isolamento/gatilho/migration (7) e `rtk proxy pnpm typecheck` (API + web).
- 2026-12-23 · 03.3 · Criados leitor do relatório e validador da etapa da Regressão, com teste de classificação desconhecida, presença de tabela, correção por ID, contradições, artefato antigo/ausente/fora da pasta e motivo de bloqueio. `pnpm --dir packages/api exec vitest run src/application/services/review/regressionReport.test.ts src/application/services/review/cycleProfiles/regressionStageValidation.test.ts` → passou (10 testes).
- 2026-12-23 · 03.4 · Criadas regras puras de ação e transição da Regressão. A primeira execução expôs que V-04d exige aceitar também de aprovada/aceita; incluí essa ação e ajustei a tabela esperada do teste. `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/regressionRules.test.ts` → passou (5 testes).
- 2026-12-23 · 03.5 · Criados os pedidos de rodada, repetição e correção, o perfil integrado da Regressão e testes de requisito de execução, classificação, caminhos e proteção dos testes. O primeiro typecheck encontrou a assinatura antiga do motivo de etapa (`ReviewRole`) e o tipo derivado de contagens; substituí por tipos explícitos e validei os estágios. `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/regressionPrompts.test.ts` → passou (3 testes); `pnpm --dir packages/api typecheck` → passou.
- 2026-12-23 · 03.3 (reforço) · Ajustado o leitor para recusar linha com classificação desconhecida mesmo quando outra linha da mesma tabela é válida. Reexecutados o “Pronto quando” de 03.3 (10 testes) e `pnpm --dir packages/api typecheck` → passaram.
- 2026-12-23 · Verificação final · `pnpm --dir packages/api test` → passou (225 arquivos, 1386 testes). `pnpm --dir packages/api test:integration` → 407 passaram, 2 arquivos/5 testes ignorados; a única falha foi `test/session-latency.test.ts` com P95 de entrada de 2608 ms e, na repetição, 2144 ms (limite 2000 ms). O teste isolado passou (1 teste). `pnpm --dir apps/web test` teve seis falhas de tempo/estado atrasado quando concorria com outras suítes; os quatro arquivos afetados passaram isolados (18 testes). `rtk proxy pnpm typecheck` → passou (API + web).
- 2026-12-23 · Verificação final (nova execução sem concorrência) · `pnpm --dir packages/api test:integration` → passou (408 arquivos, 1657 testes; 2 arquivos/5 testes ignorados). `pnpm --dir apps/web test` → passou (236 arquivos, 1316 testes). `pnpm --dir packages/api test` e `rtk proxy pnpm typecheck` continuam verdes.
