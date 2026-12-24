---
status: completed
title: Condução automática da Regressão no worker
type: backend
complexity: critical
---

# Task 04: Condução automática da Regressão no worker

## Visão geral
Liga o perfil da Regressão ao worker: abrir a sessão, gravar o código de referência, registrar a rodada, esperar a decisão, corrigir, rodar de novo, aceitar e avisar. É onde um desvio esquecido faria a Regressão se comportar como Revisão.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-010 e REQ-011 (condução): aprova sem quebra da feature; com quebra, espera a operadora.
- REQ-015 (condução): o pedido de correção leva as quebras a uma sessão de execução.
- REQ-016: ao fim da correção, DEVE começar outra rodada com a suíte completa, sem refazer Revisão nem QA.
- REQ-017: NÃO DEVE iniciar correção sem o pedido da operadora.
- REQ-018 (registro): o aceite grava quem aceitou e quando.
- REQ-022: aprovada, esperando decisão e falha DEVEM notificar pelos canais e preferências do QA.
- BR-04: a rodada vale para o código de quando começou; o aceite, para o do momento do aceite.
- B-07 e B-09. §19: o aceite registra ciclo, pessoa e estado anterior no log.
- Não muda (§9): Revisão e QA mantêm estados, rodadas, correção automática das primeiras ressalvas e avisos.

## Interfaces
- **Consome:** `regressionProfile`, `readRegressionReport` e `codeTree` (task 03); `WorkCodeService.current` e `createWorkCodeService` (task 02).
- **Produz:** ciclos de Regressão conduzidos pelo worker, com `state`, `round`, `codeTree`, `endedBy` e `endedAt` corretos; avisos `EV-25`, `EV-26` e `EV-27`; evento de log `cycle_accepted`; `regressionCycleWorkerWorld` em `packages/api/test/regression-cycle-support.ts`.

## Mini-tarefas

- [x] **04.1 — Abrir a sessão e aprovar uma suíte verde**
  - **Arquivos:** `cycleProfiles/engineProfile.ts`, `cycleTurnProfile.ts`, `reviewStageLoader.ts` (97 linhas: ponha o leitor em `regressionStageLoader.ts`, criar), `reviewStepOpen.ts`, `reviewCycleStep.ts`, `reviewStepTurn.ts`, `regressionStepTurn.ts` (criar), `infra/reviewStepComposition.ts`, `infra/database/dao/review/drizzleReviewCycleWorkerDao.ts` (`setSession`, `transition` com `codeTree`); `packages/api/test/regression-cycle-support.ts` e `regression-cycle-step.test.ts` (criar)
  - **Testes:** V-06c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-step.test.ts` passa
  - **Nota:** antes de editar, rode `rg -n 'kind (===|!==)|"qa_plan"' packages/api/src` e anote no registro o destino de cada ocorrência.
- [x] **04.2 — Esperar a decisão, corrigir e rodar de novo**
  - **Arquivos:** `caveatsAutoFix.ts`, `cycleTurnHandover.ts`, `reviewStepActions.ts` (já passa de 100 linhas: ponha as ações da Regressão em `regressionStepActions.ts`, criar), `regressionStepTurn.ts`; `packages/api/test/regression-cycle-rounds.test.ts` (criar)
  - **Testes:** V-06d, V-06e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-rounds.test.ts` passa
- [x] **04.3 — Falhas e nova tentativa**
  - **Arquivos:** `regressionStepTurn.ts`, `regressionStageLoader.ts`, `reviewRetryPrompt.ts`, `reviewStepFailure.ts` (só se o motivo citar o documento da Revisão); `packages/api/test/regression-cycle-failures.test.ts` (criar)
  - **Testes:** V-06f, V-06g, V-06h, V-06i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-failures.test.ts` passa
- [x] **04.4 — Código de referência e aceite**
  - **Arquivos:** `regressionStepActions.ts`, `regressionStepTurn.ts`, `reviewLog.ts`, `infra/database/dao/review/drizzleReviewCycleWorkerDao.ts` (`listForHost`); `packages/api/test/regression-cycle-accept.test.ts` (criar)
  - **Testes:** V-06j, V-06k, V-07g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-accept.test.ts` passa
  - **Nota:** `listForHost` só traz ciclos abertos ou `approved` com ação pendente. Aceitar mudanças num ciclo `accepted` exige incluí-lo, senão o pedido fica preso.
- [x] **04.5 — Avisos EV-25, EV-26 e EV-27**
  - **Arquivos:** `reviewNotification.ts`, `services/notifications/{notificationCatalog,notificationRelevanceCompleted,notificationRelevanceWaiting,notificationRelevanceFailures}.ts`, `infra/database/dao/notifications/{drizzleNotificationRelevanceDao,notificationChannelRelevanceReads}.ts`; testes: `notificationCatalog.test.ts`, `packages/api/test/notification-points-regression.test.ts` (criar), `packages/api/test/notification-relevance-regression.test.ts` (criar)
  - **Testes:** V-10a, V-10b, V-10c, V-10d, V-10e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/notifications/notificationCatalog.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-regression.test.ts test/notification-relevance-regression.test.ts` passam
- [x] **04.6 — Revisão e QA sem mudança**
  - **Arquivos:** nenhum novo; corrija aqui só regressões que as suítes atuais apontarem
  - **Testes:** V-08d
  - **Pronto quando:** `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` passam sem mudar a expectativa de nenhum teste de Revisão ou QA; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Caminhos sem prefixo são relativos a `packages/api/src/application/services/review/`; `services/` e `infra/` são relativos a `packages/api/src/application/` e `packages/api/src/`. Skill: `layered-backend`.

Fluxo no §16. Lista de desvios a tratar no §13, mais estes, vistos no código: `reviewCycleStep.needsSession`, `reviewStepOpen.openMissing`, `cycleTurnHandover`, `reviewStepActions.fix` e `retry`, `replacementPrompt`, `reviewRetryPrompt`, `reviewStepTurn.run` e `drizzleReviewCycleView.roleFor`. O último é usado pela leitura da task 05; se ela já o ajustou, não refaça.

- `code_tree` é gravado no início da rodada, antes de abrir a sessão ou de mandar a mensagem da rodada seguinte.
- A Regressão nunca chama `CaveatsAutoFix`. Deixe a recusa também dentro dele, para um uso futuro não reabrir a porta.
- Em `accept`, só chame `finish` se o ciclo ainda estava aberto: em `approved` e `accepted` as sessões já foram encerradas.
- Relatório acima de 1 MB chega como `too_large` do leitor de arquivos. O QA aceita a rodada sem conteúdo; a Regressão falha.

### Arquivos relevantes
- `qaStepTurn.ts`: molde do turno.
- `packages/api/test/{qa-cycle-support,qa-cycle-step,qa-cycle-handover,qa-cycle-failures}.ts` e `.test.ts`: moldes do mundo com agente roteirizado e relógio controlado.
- `packages/api/test/{notification-points-qa,notification-relevance-channels}.test.ts`: moldes dos avisos.

### Arquivos afetados
- Motor de ciclos, DAO do worker, catálogo e relevância de avisos.

### Decisões relacionadas
- DEC-01, DEC-02 e DEC-04 (§17). Risco do §21: "um desvio esquecido trata a Regressão como Revisão".

## Premissas
- "Tentar de novo" no papel da Regressão roda a suíte outra vez, então também regrava `code_tree`.
- Se o código não puder ser lido no início da rodada, `code_tree` fica nula e a rodada segue. A publicação trata isso como "não foi possível conferir" (B-06).
- EV-25 deixa de ser relevante quando uma publicação começa, como o EV-17 do QA.

## Testes atribuídos
- [x] V-06c: suíte verde → uma sessão `regression`, uma rodada aprovada com o relatório ligado, ciclo aprovado e sessões encerradas; ciclos seguintes do worker não repetem nada · worker, Postgres e arquivos; agente roteirizado
- [x] V-06d: 1 quebra da feature → estado `caveats`; após vários ciclos do worker sem decisão, nenhuma ação pendente e nenhuma sessão `regression_execute` · idem
- [x] V-06e: corrigir → sessão `regression_execute` recebe o relatório; ao gravar `regressao`, a rodada 2 começa na mesma sessão da Regressão, com o pedido da suíte completa, e termina aprovada; nenhum ciclo de Revisão ou QA é criado · idem
- [x] V-06f: `bloqueada` com motivo → falha com esse motivo; tentar de novo → mesma rodada, que termina aprovada · idem
- [x] V-06g: a operadora perde o trabalho durante a rodada → ciclo parado com o motivo e sessões encerradas · idem
- [x] V-06h: relatório acima de 1 MB → falha com o motivo, sem rodada aprovada · worker e arquivo real
- [x] V-06i: correção termina sem gravar a etapa → falha no papel de execução; tentar de novo → volta à correção, não à suíte · idem
- [x] V-06j: aceitar a partir de quebras, de falha sem resultado, de aprovada e de aceita → `accepted`, com pessoa e horário do pedido · worker e Postgres
- [x] V-06k: aceite → log `cycle_accepted` com ciclo, pessoa e estado anterior · worker, log capturado
- [x] V-07g: arquivo de código muda entre a rodada 1, a rodada 2 e o aceite → `code_tree` guarda o código do início de cada rodada e, no aceite, o do momento do aceite · worker, Postgres e git reais
- [x] V-10a: aprovada → só EV-25, uma vez na rodada · gravação no Postgres
- [x] V-10b: quebras → só EV-26, uma vez por rodada, já na primeira · gravação no Postgres
- [x] V-10c: falha por bloqueio, por relatório inválido e por sessão que não abre → só EV-27 · gravação no Postgres
- [x] V-10d: EV-26 após corrigir ou aceitar, EV-27 após tentar de novo e EV-25 após começar a publicação → deixam de ser relevantes · Postgres
- [x] V-10e: catálogo → EV-25 em `completed`, EV-26 em `waiting`, EV-27 em `failures`, com textos que citam a Regressão · catálogo público
- [x] V-08d: suítes atuais de Revisão e QA, incluindo a correção automática das primeiras ressalvas → verdes sem mudar expectativas · worker e Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- O registro traz a lista de todas as comparações com `kind` e papel, e o que foi feito em cada uma.
- `cycle_started`, `stage_read` e `cycle_finished` saem com `kind: regression`.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->
- 2026-12-23 · 04.1 · Auditoria `rg -n 'kind (===|!==)|"qa_plan"' packages/api/src`: `engineProfile` e `cycleTurnProfile` agora encaminham o perfil/regra de regression; `reviewCycleStep.needsSession`, roteamento do turno e `reviewStepOpen.openMissing` abrem regression como sessão de relatório; `ReviewStageLoader` legado continua só review/QA e o novo `RegressionStageLoader` valida relatório, captura artifact e recusa >1 MB; `DrizzleReviewCycleWorkerDao.setSession` guarda regression na coluna de sessão de review e `transition` persiste `codeTree`; `reviewStepTurn` legado não recebe regression, a nova `RegressionStepTurn` conduz aprovação verde; `reviewStepComposition` compõe os dois loaders e turns. Ocorrências de `cycleTurnHandover` e `reviewStepActions` ficam para 04.2; `reviewRetryPrompt` para 04.3; `reviewNotification` para 04.5; `drizzleReviewCycleView` para a task 05/API; `caveatsAutoFix` continua sem chamada pela regressão e receberá recusa explícita na 04.2. Os tipos/prompt/rules `qa_plan` e branches internas de QA permanecem específicos do QA. Teste V-06c: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-step.test.ts` → passou (1 teste). A primeira tentativa executou um único tick, antes do worker iniciar o runtime; incluí o segundo tick, seguindo o molde da suíte de QA, e a repetição passou.
- 2026-12-23 · 04.2 · Adicionadas ações de correção e repetição exclusivas da Regressão; a correção só inicia após pedido explícito, usa a seção sugerida e repete apenas o fluxo pedido. Ao gravar `etapa: regressao`, o worker recalcula `codeTree`, registra a rodada seguinte na mesma sessão da Regressão e envia novo pedido da suíte completa. A Regressão não passa por `CaveatsAutoFix`; a guarda retorna falso para esse kind. Extraídas retry/open helpers para manter arquivos de serviço abaixo de 100 linhas. Um primeiro teste confirmou as duas rodadas mas comparou a sessão da segunda contra a instância inicial ainda sem sessão; ajustei a expectativa para comparar os IDs gravados das rodadas. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-rounds.test.ts` → passou (2 testes); `pnpm --dir packages/api typecheck` → passou.
- 2026-12-23 · 04.3 · O worker agora encaminha `bloqueada`, relatório inválido, documento de execução ausente e relatório acima de 1 MB para `failed`, preservando `failure` e papel/rodada que falharam. O retry da Regression executa outra suíte na mesma rodada; falha em `execute` retoma a correção da rodada. V-06f–i passaram em `regression-cycle-failures.test.ts` (4 testes), incluindo perda de claim que usa remoção da claim porque o banco proíbe trocar o operador depois de atribuído. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-failures.test.ts` → passou.
- 2026-12-23 · 04.4 · Aceitar Regressão grava a árvore atual, operador, data e estado anterior no log `cycle_accepted`; o worker lista ciclos `accepted` com ação pendente. O finisher só é chamado para ciclos que ainda estavam abertos. V-06j/k e V-07g passaram em `regression-cycle-accept.test.ts` (6 testes), com mudança real de arquivo no checkout para provar nova impressão digital no aceite. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-accept.test.ts` → passou.
- 2026-12-23 · 04.5 · Avisos da Regressão usam EV-25/26/27, com relevância por estado/rodada e encerramento de EV-25 quando começa a publicação. V-10c confirmou que a falha de abertura de sessão de ciclo regression registra só EV-27; suprimi EV-13 genérico nesse caso. O teste de relevância percorre caveats→accepted→failed→reviewing→approved no mesmo ciclo, respeitando o índice de ciclo ativo. `pnpm --dir packages/api exec vitest run src/application/services/notifications/notificationCatalog.test.ts` → passou (3 testes); `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-regression.test.ts test/notification-relevance-regression.test.ts` → passou (4 testes).
- 2026-12-23 · 04.6 · Suítes finais sem alteração de expectativas de Revisão/QA: `pnpm --dir packages/api test` → passou (225 arquivos, 1.386 testes); `pnpm --dir packages/api test:integration` → passou (414 arquivos, 1.674 testes; 2 arquivos e 5 testes pulados já previstos); `pnpm --dir packages/api typecheck` → passou. O typecheck inicial da etapa apontou o estágio `regressao` indevidamente aceito como relatório e a data `acceptedAt` no tipo incompatível com os campos simples do logger; o loader agora falha para esse estágio e o log serializa a data em ISO. Reexecutei o teste de aceite `test/regression-cycle-accept.test.ts` (6 testes), typecheck e ambas as suítes completas; tudo passou.
