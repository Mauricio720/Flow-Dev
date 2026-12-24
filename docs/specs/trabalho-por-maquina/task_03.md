---
status: completed
title: Ações bloqueadas fora da dona
type: backend
complexity: high
---

# Task 03: Ações bloqueadas fora da dona

## Visão geral
Faz cada ação da tabela da seção 7 ser recusada cedo, com o nome da dona, sem afetar leitura, interromper, encerrar e Telegram. Também entrega à tela a informação de qual máquina é a dona.

<critical>
- LEIA a spec (`spec.md`, nesta pasta), `AGENTS.md`, `.claude/rules/code-standards.md` e as skills indicadas em "Detalhes de implementação" antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados; concorrência sincronizada por transação, nunca por espera fixa.
- NÃO rode a suíte completa nem o e2e completo: isso é da etapa de Regressão. Rode só os testes citados aqui, os que cobrem diretamente os arquivos que você alterou, e o typecheck e o lint dos pacotes alterados (`packages/api` não tem script de lint). Não aumente `testTimeout` nem defina `TEST_DATABASE_URL`.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-004: ENQUANTO houver dona, DEVE recusar, vindas de outra máquina, as ações bloqueadas da seção 7, com o nome da dona.
- REQ-005: DEVE permitir a leitura em qualquer máquina.
- REQ-007: DEVE permitir que a operadora interrompa ou encerre, de outra máquina, uma sessão aberta na dona.
- REQ-008: DEVE aceitar a resposta pelo Telegram, qualquer que seja a máquina do bot.
- Não muda (spec §9): na dona, tudo igual; sem dona, planejamento e escolha de worktree em qualquer máquina, sem assumir a posse; exclusão de issue e notificações em qualquer máquina.

## Interfaces
- **Consome:** `WorkMachineDao`, `machineName`, `work_on_other_machine` (task 02); `WorkAuthorization.requireOperate`.
- **Produz:**
  - `MachineBoundAuthorization` (`src/application/services/machines/machineBoundAuthorization.ts`), com `requireOperate(input, options?): Promise<WorkScope>` e `requireRead`, na mesma forma de `WorkAuthorization`; só confere, nunca assume;
  - `createMachineBoundAuthorization(database, { hostId?, authorization? })` em `src/infra/machineComposition.ts`;
  - `type MachineView = { state: "none" | "here" | "other"; name: string | null; version: number; transferable: boolean }`, no campo `machine` de `assignedIssues.byTask`;
  - `control: "full" | "stop_only" | "none"` na linha do tempo da sessão, no lugar de `canControl`.

## Mini-tarefas

- [x] **03.1 — Autorização presa à máquina nas ações de sessão**
  - **Arquivos:** `packages/api/src/application/services/machines/machineBoundAuthorization.ts` e `src/infra/machineComposition.ts` (criar), `src/infra/{terminalComposition,terminalAttachmentComposition,sessionInteractionComposition,executionReviewComposition,notificationComposition}.ts`, `src/controllers/sessionInteractionController.ts`, `test/work-machine-session-actions.test.ts` (criar)
  - **Testes:** V-02a, V-03b, V-03c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-session-actions.test.ts test/session-send.test.ts test/session-control.test.ts test/session-answer.test.ts test/session-decision.test.ts test/terminal-attachment-routes.test.ts test/telegram-answer-callback.test.ts` passa
  - **Nota:** `SessionInteractionController` recebe dois controles: o preso à máquina para `send` e o atual para `interrupt` e `end`. A composição do Telegram pede `createSessionControllers` sem a trava, por opção explícita. A recusa emite `work_machine.refused` com ação e dona.
- [x] **03.2 — Plano, ciclos, publicação, worktree e guia**
  - **Arquivos:** `src/infra/{planComposition,planRunComposition,reviewComposition,qaComposition,regressionComposition,publicationComposition,worktreeComposition,manualTestComposition}.ts`, `src/application/services/tasks-set/planAuthorization.ts` se o tratamento de erro precisar, `test/work-machine-stage-actions.test.ts` (criar)
  - **Testes:** V-02b, V-02c, V-02d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-stage-actions.test.ts test/plan-run-router.test.ts test/review-cycle-request.test.ts test/qa-cycle-request.test.ts test/regression-router.test.ts test/publication-router.test.ts test/worktree-choice.test.ts test/manual-test-open.test.ts` passa
  - **Nota:** `requirePlanOperator` e `ManualTestController.requireOperator` convertem erros; `work_on_other_machine` precisa chegar à pessoa intacto. A remoção automática da worktree após a publicação roda no worker da dona e não muda.
- [x] **03.3 — Planejamento e contas**
  - **Arquivos:** `src/infra/{planningComposition,agentAccountComposition}.ts`, `src/application/services/agent-accounts/{workAccountService,accountFailoverService}.ts`, `src/controllers/{agentAccountErrorMapper,accountFailoverErrorMapper}.ts` se precisar, `test/work-machine-planning-accounts.test.ts` (criar)
  - **Testes:** V-02e, V-02h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-planning-accounts.test.ts test/planning-commands.test.ts test/planning-replan.test.ts test/work-accounts-router.test.ts test/account-failover-router.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** só `set` e a troca automática de conta são bloqueados; ler as escolhas e resolver a conta na abertura continuam. O worker de planejamento (`createPlanningWorkerController`) mantém a autorização atual (DEC-02).
- [x] **03.4 — Visão da máquina no trabalho**
  - **Arquivos:** `src/application/services/assigned-issues/assignedWorkReader.ts`, `src/application/services/machines/machineView.ts` (criar), `src/infra/assignedIssuesComposition.ts`, `apps/web/src/test/work.ts`, `test/work-machine-read.test.ts` (criar)
  - **Testes:** V-02i, V-03a, V-03f, V-03g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-read.test.ts test/assigned-lookup.test.ts test/issue-deletion-queue.test.ts` passa; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros
  - **Nota:** `transferable` é verdadeiro só para a operadora, com a dona em outra máquina e o trabalho não encerrado (B-04). `viewerCanOperate` não muda de significado.
- [x] **03.5 — `control` na linha do tempo, de ponta a ponta**
  - **Arquivos:** `src/controllers/sessionTimelineController.ts`, `src/infra/sessionInteractionComposition.ts`, `apps/web/src/features/issues/assigned-work/{sessionTimelineModel,sessionTimelineModel.test}.ts`, `components/SessionConversation.tsx` e os testes que usam `canControl` (`CodexSessionReadOnly`, `SessionConversation`, `SessionConversationWorking`), `apps/web/src/test/session.ts`, `packages/api/test/work-machine-timeline.test.ts` (criar)
  - **Testes:** V-03d, V-11a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-timeline.test.ts test/session-timeline.test.ts test/session-timeline-access.test.ts` e `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/sessionTimelineModel.test.ts src/features/issues/assigned-work/components/SessionConversation.test.tsx src/features/issues/assigned-work/components/SessionConversationWorking.test.tsx src/features/issues/assigned-work/components/CodexSessionReadOnly.test.tsx` passam; `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** em `stop_only` a tela mostra só Interromper e Encerrar, sem campo de mensagem nem resposta a perguntas.

## Detalhes de implementação
Skills: `layered-backend`, `trpc-nextjs`; `nextjs-folder-structure` na 03.5. Inventário das ações: spec §7, conferido contra as `mutation` de `src/routers/{terminal,session,plan,review,qa,regression,publication,worktree,manualTest,executionReview,taskPlanning,workAccounts}.ts` e a rota `apps/web/src/app/api/terminal-attachments/route.ts`.

Continuam com a autorização atual: `interrupt`, `end`, Telegram, worker de planejamento, leituras (incluindo limites de uso e `workAccounts.get`), exclusão de issue e a troca (task 06).

### Arquivos relevantes
- `src/application/services/assigned-issues/workAuthorization.ts`: não recebe a regra (DEC-02).
- `src/application/services/terminal/sessionControlAuthorization.ts`: recebe a autorização por parâmetro; não precisa mudar.

### Decisões relacionadas
- DEC-02 (spec §17): cada composição declara de que lado está.

## Premissas
- P-02 (spec §11): planejamento, edição do plano e contas também ficam bloqueados fora da dona.
- A prévia da abertura (`terminal.preflight`) fica bloqueada junto com a abertura; a tela não a chama fora da dona.

## Testes atribuídos
Fronteira real: routers e rota de anexos com Postgres de teste e duas máquinas. Em cada recusa, confira motivo `work_on_other_machine`, o nome `casa` e que nada foi criado ou alterado.
- [ ] V-02a: em `notebook`, com dona `casa`: abrir sessão, enviar mensagem, anexar arquivo (rota HTTP), responder pergunta, decidir permissão, troca de rota, critérios e revisão da execução (aceitar e orientar) → recusadas
- [ ] V-02b: salvar o plano; iniciar, pausar e continuar → recusadas
- [ ] V-02c: iniciar e agir em Revisão, QA e Regressão → recusadas
- [ ] V-02d: abrir o projeto para testar, publicar, escolher e remover worktree → recusadas
- [ ] V-02e: iniciar, repetir, replanejar, escolher rota e aprovar o planejamento; escolher conta e ligar a troca automática → recusadas
- [ ] V-02h: trabalho sem dona, em `notebook`: planejar e escolher worktree → aceitas e o trabalho continua sem dona
- [ ] V-02i: a dona passa de `casa` para `notebook` com a página de `casa` aberta → a ação seguinte de `casa` é recusada com `notebook` e a próxima leitura traz `machine.state = "other"` (B-10)
- [ ] V-03a: em `notebook`: ler trabalho, linha do tempo, documentos e consumo → respondem; `machine = { state: "other", name: "casa", transferable: true }`; em `casa`, `state: "here"`; sem dona, `none`
- [ ] V-03b: em `notebook`, a operadora interrompe e encerra uma sessão de `casa` → pedidos gravados na sessão; o worker de `casa` a encerra; outra pessoa é recusada
- [ ] V-03c: resposta pelo Telegram com o bot em `notebook` e a sessão em `casa` → aceita e a pergunta fica respondida
- [ ] V-03d: `control`: operadora na dona ou sem dona → `full`; operadora fora da dona → `stop_only`; quem só lê → `none`
- [ ] V-03f: excluir a issue a partir de `notebook` com dona `casa` → pedido aceito como hoje
- [ ] V-03g: membro que só lê e trabalho encerrado → `transferable: false`
- [ ] V-11a: conversa com `control: "stop_only"` → mostra Interromper e Encerrar, sem campo de mensagem nem botões de resposta

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Toda `mutation` do inventário aparece em V-02a a V-02e ou na lista de ações permitidas.
- Typecheck dos pacotes alterados (e lint de `apps/web`, se alterado) sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com resultado, desvios. -->
- 03.1 (2026-12-24): adicionada autorização presa à máquina, com recusa registrada; envio de mensagem, anexos, rota/critérios e revisão de execução usam a trava, controles de interrupção/encerramento e Telegram mantêm autorização atual. Testes direcionados — passou (7 arquivos, 38 testes).
- 03.2 (2026-12-24): autorização da dona aplicada a plano/ciclos/publicação/worktree/guia; suportes de teste alinhados com a identidade da composição. Testes direcionados — passou (8 arquivos, 30 testes); typecheck API — passou.
- 03.3 (2026-12-24): mutações de planejamento/contas e failover automático protegidas; leitura de opções e resolução de conta mantidas. Testes direcionados — passou (5 arquivos, 20 testes); typecheck API — passou.
- 03.4 (2026-12-24): leitura de `assignedIssues.byTask` inclui `machine` com estado, nome, versão e transferibilidade, sem alterar `viewerCanOperate`; teste de leitor/modelo passou (3 arquivos, 9 testes), typecheck API e web passaram.
- 03.5 (2026-12-24): linha do tempo retorna `control` (`full`, `stop_only`, `none`); conversa com `stop_only` exibe apenas Interromper/Encerrar. Testes API passaram (3 arquivos, 10 testes), web (4 arquivos, 31 testes), typechecks API/web passaram e lint web passou (0 erros, 1 warning preexistente em `useConversationScroll.ts`).
