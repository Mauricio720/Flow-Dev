---
status: completed
title: API da Regressão: início, leitura, ações e conteúdo
type: backend
complexity: high
---

# Task 05: API da Regressão: início, leitura, ações e conteúdo

## Visão geral
Expõe `tasks.regression` com `get`, `start`, `request` e `content`, no molde de `tasks.qa`. Cobre a entrada nas duas rotas, a exclusão com Revisão e QA, as permissões e a situação do código em relação à aprovação.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-007: com a revisão aprovada ou aceita e nenhum ciclo em andamento, DEVE permitir à operadora iniciar, escolhendo quem roda e quem corrige.
- REQ-008: com ciclo em andamento ou revisão não terminada, DEVE recusar e dizer o motivo.
- REQ-012 (dados): resultado, contagem por classificação e relatório por rodada.
- REQ-018 (dados): quem aceitou e quando.
- BR-05: ações só para a operadora do trabalho; leitura pelo acesso ao repositório.
- B-02, B-03, B-04, B-05 e B-06 (leitura).

## Interfaces
- **Consome:** `regressionProfile.rules.allowedActions`, `readRegressionReport`, `ReviewCycleRecord.codeTree` (task 03); `WorkCodeService.current` (task 02); `requireReviewChoices`, `resolveQaBase`.
- **Produz:** os procedimentos de `tasks.regression` com exatamente os tipos do §15; `createProductionRegressionController()` em `packages/api/src/infra/regressionComposition.ts`; erros `regression_cycle_active`, `regression_gate_closed` e `regression_cycle_changed`; motivo `regression_active` no gate do QA.

## Mini-tarefas

- [x] **05.1 — Iniciar, com exclusão entre os três ciclos**
  - **Arquivos:** `services/review/regressionCycleService.ts` e `services/review/regressionStartChecks.ts` (criar), `services/review/{qaStartChecks,qaStartBase,reviewStartChecks}.ts`, `services/tasks/{taskErrors,taskErrorMessage}.ts`, `src/controllers/taskErrorMapper.ts`; no web, `qaGateCopy.ts`, `qaCopy.ts`, `qaFailure.ts` e `reviewFailure.ts`; `packages/api/test/regression-api-support.ts` e `regression-cycle-start.test.ts` (criar)
  - **Testes:** V-05a, V-05b, V-05c, V-05d, V-05e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-start.test.ts test/qa-cycle-coordination.test.ts` e `pnpm typecheck` passam
  - **Nota:** `resolveQaBase` lança `qa_gate_closed`. A Regressão precisa de `regression_gate_closed`: receba o motivo por parâmetro, sem duplicar a regra.
- [x] **05.2 — Ler o estado e a situação do código**
  - **Arquivos:** `services/review/regressionCycleService.ts`, `services/review/regressionCycleView.ts` (criar), `application/database/dao/reviewCycleDao.ts`, `infra/database/dao/review/{drizzleReviewCycleDao,drizzleReviewCycleView}.ts`; `packages/api/test/regression-cycle-get.test.ts` (criar)
  - **Testes:** V-05f, V-07h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-get.test.ts` passa
- [x] **05.3 — Pedir ações e ler o conteúdo da rodada**
  - **Arquivos:** `services/review/{regressionCycleService,regressionContentService}.ts`, `services/review/qaRetryAgents.ts` (reaproveitar a troca de agente), `packages/api/test/regression-cycle-request.test.ts` e `regression-content.test.ts` (criar)
  - **Testes:** V-05g, V-05h, V-05i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-request.test.ts test/regression-content.test.ts` passa
- [x] **05.4 — Router, controller e permissões**
  - **Arquivos:** `src/schemas/regression.ts`, `src/routers/regression.ts`, `src/controllers/regressionCycleController.ts`, `src/infra/regressionComposition.ts` (criar), `src/routers/tasks.ts` (98 linhas: extraia algo se passar de 100); `packages/api/test/regression-router.test.ts` (criar)
  - **Testes:** V-05j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-router.test.ts` passa; `pnpm typecheck` sem erros

## Detalhes de implementação
Caminhos com `services/`, `application/` e `infra/` são relativos a `packages/api/src/application/` (o primeiro) e `packages/api/src/`. Os arquivos do web ficam em `apps/web/src/features/issues/assigned-work/`. Skills: `layered-backend` e `trpc-nextjs`.

- `gate.reason` tem quatro valores e segue a ordem: ciclo aberto (`review_active`, `qa_active`, `regression_active`), depois revisão não terminada (`review_not_approved`).
- `cycle.code` só faz sentido em `approved` e `accepted`: compare `codeTree` com o código atual. Iguais → `current`; diferentes → `changed`; qualquer um dos dois nulo → `unknown`. Nos demais estados, devolva `current` sem chamar o git, porque a tela consulta a cada 3 segundos.
- `requireNoCycle` (QA) e `requireNoActiveCycle` (Revisão) tratam o que não é QA como Revisão; os dois precisam devolver `regression_cycle_active`.
- `qaCycleService.ts` está com 99 linhas: não cresça esse arquivo.

### Arquivos relevantes
- `services/review/qaCycleService.ts`, `src/controllers/qaCycleController.ts`, `src/routers/qa.ts`, `src/schemas/qa.ts`, `src/infra/qaComposition.ts`: moldes.
- `packages/api/test/{qa-cycle-start,qa-cycle-coordination,qa-start-execution-review,qa-cycle-request}.test.ts`: moldes dos testes.

### Arquivos afetados
- Checagens de início de Revisão e QA, catálogo de erros, router de tarefas e mensagens do web.

### Decisões relacionadas
- DEC-01 e DEC-02 (§17); permissões no §18.

## Premissas
- `endedBy` devolve o nome da pessoa, porque a tela mostra o nome (US-04, cenário 2), como `removedByName` na publicação.
- A spec não cria erro para sessões abertas sem confirmação. Reaproveite `qa_sessions_open`, com `count`; o texto da confirmação é da tela.
- Ação fora da tabela do §7 continua sendo `review_action_invalid`.

## Testes atribuídos
- [x] V-05a: inicia com revisão aprovada e com revisão aceita na rota com tarefas, e com a revisão da execução aprovada na rota direta → ciclo `regression` na pasta certa, com quem roda e quem corrige escolhidos · router, serviço e Postgres
- [x] V-05b: sem revisão, com revisão parada e com revisão da execução bloqueada → `regression_gate_closed`, nenhum ciclo criado · idem
- [x] V-05c: iniciar Regressão com Revisão ou QA abertos → `review_cycle_active` ou `qa_cycle_active`; iniciar Revisão, QA ou outra Regressão com Regressão aberta → `regression_cycle_active` · idem
- [x] V-05d: dois inícios simultâneos → um único ciclo; a mesma `requestKey` repetida → o mesmo `cycleId` · idem
- [x] V-05e: sessões abertas sem confirmação → recusa com a quantidade; com confirmação → inicia · idem
- [x] V-05f: `get` antes de iniciar, com cada tipo de ciclo aberto e após um aceite → gate com o motivo certo, escolhas da última Regressão como padrão, e nome e data de quem aceitou · idem
- [x] V-05g: ação com `revision` antiga → `regression_cycle_changed`; ação não permitida no estado → `review_action_invalid`; nada muda no ciclo · idem
- [x] V-05h: tentar de novo trocando quem roda ou quem corrige → escolha nova gravada e só a sessão correspondente solta · idem
- [x] V-05i: `content` de uma rodada com 1 quebra, 2 da base e 1 instável → relatório e contagem 1, 2 e 1; rodada sem relatório → nulos; ciclo de outro trabalho → não encontrado · idem
- [x] V-05j: leitor do repositório → lê `get` e `content`; `start` e cada ação de `request` → recusados sem mudar nada; pessoa sem acesso → não lê · router e autorização reais
- [x] V-07h: ciclo aprovado → `current`; código muda durante a rodada (B-02) ou depois → `changed`; QA novo sem mudar código (B-03) → `current`; pasta sem git (B-06) → `unknown` · serviço, Postgres e git reais

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Os tipos inferidos de `tasks.regression` no web são os do §15.
- `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration` e `pnpm --dir apps/web test` verdes uma vez, ao final.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->
- 2026-12-23 · 05.1 · `RegressionCycleService.start` e `regressionStartChecks` (revisão/execução revisada, ciclo aberto, sessões, agentes, checkout); `regression_cycle_active`/`regression_gate_closed`/`regression_cycle_changed` no catálogo, mensagens e mapper; QA e Revisão devolvem `regression_cycle_active` e o gate do QA ganha `regression_active`; `resolveQaBase` recebe o motivo por parâmetro. `requireStageCheckout` passou para `qaStartChecks` para o QA e a Regressão não duplicarem a conferência do checkout. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-start.test.ts test/qa-cycle-coordination.test.ts` → passou (16 testes); `pnpm typecheck` → passou.
- 2026-12-23 · 05.2 · `get` devolve gate, padrões da última Regressão e o ciclo no formato do §15 (`regressionCycleView`), com o nome de quem encerrou (`viewRegression`) e a situação do código só em `approved`/`accepted`. `roleFor` passou a mapear a Regressão. `seedCycle` dos testes aceita `regression`. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-get.test.ts` → passou (10 testes).
- 2026-12-23 · 05.3 · `request` confere ciclo e revisão, a ação permitida e a troca de agente (`qaRetryAgentChange`); `content` devolve relatório e contagem (DAO novo `regressionContentDao`, fora da lista de arquivos). Decisões: em `approved`/`accepted` o servidor só aceita `accept` com o código mudado (tabela do §7); "Rodar de novo" é um novo `start`, como no diagrama do §12, por isso `retry` é recusado nesses estados. Para a troca de agente funcionar no worker, mudei `regressionStepActions` (cada nova tentativa avança `attempt`, senão a chave de abertura devolve a sessão antiga) e `regressionStepTurn` (sem sessão da Regressão, não envia mensagem; o próximo ciclo do worker abre outra). Teste novo `regression-cycle-retry-agents.test.ts` falhou sem a correção do `attempt` ("Ciclo não chegou ao estado approved") e passa com ela. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-cycle-request.test.ts test/regression-content.test.ts` → passou.
- 2026-12-23 · 05.4 · `tasks.regression` (`get`, `start`, `request`, `content`) com schema, controller, router e `createProductionRegressionController`. `tasks.ts` passaria de 100 linhas: os routers de Revisão, QA, Regressão e revisão da execução foram para `routers/stageCycleRouters.ts` (fora da lista de arquivos). Quem não tem acesso ao repositório recebe `repository_authorization_needed`, como nas outras leituras. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/regression-router.test.ts` → passou (7 testes); `pnpm typecheck` → passou.
- 2026-12-23 · Fechamento · `pnpm --dir packages/api test` → passou (225 arquivos, 1.386 testes). `pnpm --dir packages/api test:integration` → na primeira execução só falhou `session-account-codex-limit.test.ts` V-07d (limite de conta do Codex, sem relação; passa isolado e já falhava sob carga antes desta feature); a segunda execução completa passou (420 arquivos, 1.720 testes; 2 arquivos e 5 testes pulados). `pnpm --dir apps/web test` → passou (236 arquivos, 1.316 testes). Tipos inferidos de `tasks.regression` conferidos no web: `gate.reason` saía como `string`, então `qaGateReason` ganhou o retorno `CycleGateReason`; reexecutados os testes de início/leitura (38) e `pnpm typecheck` → passaram. No cliente, `endedAt` chega como texto porque o tRPC do projeto não usa transformer.
