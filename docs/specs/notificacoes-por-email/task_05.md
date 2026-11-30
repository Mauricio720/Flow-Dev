---
status: completed
title: Pontos de registro nas transições
type: backend
complexity: high
---

# Task 05: Pontos de registro nas transições

## Visão geral
Liga o `WorkNotificationRecorder` (task_02) aos serviços que já fazem cada transição do catálogo EV-01–16, sempre depois do sucesso da transição. Depois desta tarefa, cada evento real do trabalho grava uma linha em `notification_deliveries`.

<critical>
- LEIA a spec e as regras do projeto (AGENTS.md/CLAUDE.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §7 Catálogo, coluna "Quando registra", para EV-01 a EV-16, com a `occurrence` de §7 "Ocorrência única" (sessão e pedido, ciclo e rodada, execução do plano, publicação, versão capturada).
- §7 Ações da própria operadora não notificam: parar a review, pausar o plano, aceitar a review.
- DEC-02: o registro acontece no serviço que faz a transição, depois do sucesso, e nunca lança (NFR-01, já garantido pelo recorder).
- §9: transições com o mesmo resultado, ordem e tempo; o recorder entra por injeção, com `NOOP_WORK_NOTIFICATION_RECORDER` nas composições de teste existentes.
- Definição de pronto: atualizar a §13 da spec com os pontos de registro reais.

## Interfaces
- **Consome:** `WorkNotificationRecorder`, `WorkNotificationEvent`, `NOOP_WORK_NOTIFICATION_RECORDER`, `createWorkNotificationRecorder` (task_02).
- **Produz:** dependência opcional `notifications: WorkNotificationRecorder` nos serviços alterados abaixo, ligada ao recorder real nas composições de produção (`infra/*Composition.ts`).

## Mini-tarefas

- [x] **05.1 — Planejamento (EV-01, EV-12)**
  - **Arquivos:** `packages/api/src/controllers/planningWorkerOutcome.ts` e a composição do worker de planejamento (alterar), `test/notification-points-planning.test.ts` (criar)
  - **Testes:** V-05a, V-05b, V-05c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-planning.test.ts` passa; `pnpm --dir packages/api exec vitest run src/controllers/planningWorkerOutcome.test.ts` segue verde
- [x] **05.2 — Sinais de sessão e cartões (EV-02, EV-03, EV-04, EV-13)**
  - **Arquivos:** `src/application/services/terminal/sessionSignals.ts` (ou o serviço que aplica o sinal), `criteriaService.ts`, `routeSwitchService.ts`, o ponto que grava `launch_failed` (alterar), `test/notification-points-session.test.ts` (criar)
  - **Testes:** V-06a, V-06b, V-06c, V-06g
  - **Pronto quando:** teste acima passa; `sessionSignals.test.ts` segue verde
- [x] **05.3 — Fins de turno com captura (EV-06, EV-07, EV-09)**
  - **Arquivos:** `src/application/services/terminal/artifactCaptureService.ts` e/ou `sessionRecorder.ts` (alterar, conforme onde o fim de turno é tratado), `test/notification-points-turn-end.test.ts` (criar), `spec.md` §13 (registrar o arquivo real)
  - **Testes:** V-06d, V-06e, V-06f, V-06h
  - **Pronto quando:** teste acima passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **05.4 — Review, plano e publicação (EV-05, EV-08, EV-10, EV-11, EV-14, EV-15, EV-16)**
  - **Arquivos:** `src/application/services/review/reviewStepTurn.ts`, `reviewStepFailure.ts`, `plan-run/planRunCompleter.ts`, `plan-run/planRunPauser.ts`, `publication/publicationSessionOutcome.ts` e suas composições (alterar), `test/notification-points-review-plan-publication.test.ts` (criar)
  - **Testes:** V-07a, V-07b, V-07c, V-07d, V-07e, V-07f, V-07g, V-07h, V-07i
  - **Pronto quando:** teste acima passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Cada ponto chama `notifications.record({ code, projectId, taskId, occurrence, refs, content })` depois de gravar a transição, sem `await` dentro da transação da transição. Os testes usam o recorder real com Postgres e conferem a linha gravada (`kind`, `occurrence_key`, `refs`). Se um arquivo passar de 100 linhas, extraia o registro num helper `<serviço>Notification.ts`.

### Arquivos relevantes
- Spec §13 (lista de pontos), §15 (`WorkNotificationEvent`).
- Testes existentes de cada serviço: molde para o seed de trabalho, claim e sessão.

### Arquivos afetados
- Os serviços listados nas mini-tarefas e suas composições em `src/infra/`.

### Decisões relacionadas
- DEC-02.

## Premissas
- A spec não nomeia o arquivo exato do "fim de turno" de EV-06/EV-07/EV-09; a 05.3 localiza o ponto (captura de artefatos / gravação do turno) e registra o arquivo real no Registro de execução e na §13 da spec.

## Testes atribuídos
- [x] V-05a: planejamento termina com rota recomendada → 1 linha EV-01 para a operadora do claim · `planningWorkerOutcome` + Postgres
- [x] V-05b: planejamento falha sem nova tentativa agendada → 1 linha EV-12 · idem
- [x] V-05c: planejamento falha com nova tentativa automática agendada → nenhuma linha · idem
- [x] V-06a: sessão do trabalho passa a `asking` → EV-02 com ocorrência sessão+pedido; segunda pergunta depois de responder → segunda linha (B-02) · serviço de sinais + Postgres
- [x] V-06b: cartão de critérios de aceite criado na rota direta → EV-03 · `criteriaService` + Postgres
- [x] V-06c: cartão de troca de rota criado → EV-04 · `routeSwitchService` + Postgres
- [x] V-06g: sessão do trabalho grava `launch_failed` → EV-13 · serviço da sessão + Postgres
- [x] V-06d: fim de turno do agente de spec com versão nova da spec capturada → EV-06 com ocorrência da versão · captura + Postgres
- [x] V-06e: fim de turno do agente de tarefas com versão nova do manifesto → EV-07 · idem
- [x] V-06f: rota direta, critérios aprovados, turno com edição de arquivo → EV-09 no 1º fim de turno; 2º fim de turno da mesma sessão → nenhuma linha nova · idem
- [x] V-06h: fim de turno sem captura nova → nenhuma linha · idem
- [x] V-07a: review termina com ressalvas → EV-05 com ocorrência ciclo+rodada · `reviewStepTurn` + Postgres
- [x] V-07b: review aprovada → EV-10 · idem
- [x] V-07c: review entra em falha → EV-15 · `reviewStepFailure` + Postgres
- [x] V-07d: plano conclui todos os itens → EV-08 com ocorrência da execução do plano · `planRunCompleter` + Postgres
- [x] V-07e: plano pausado pelo sistema → EV-14 · `planRunPauser` + Postgres
- [x] V-07f: plano pausado pela operadora → nenhuma linha · idem
- [x] V-07g: publicação abre o PR → EV-11 com `content.pullRequestUrl` · `publicationSessionOutcome` + Postgres
- [x] V-07h: publicação bloqueada → EV-16 · idem
- [x] V-07i: operadora aceita a review ou para a review → nenhuma linha · serviços de aceite/parada + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Testes existentes dos serviços alterados seguem verdes sem mudar asserções de transição (§9).
- §13 da spec atualizada com os pontos reais.
- `pnpm --dir packages/api test`, `test:integration` e `typecheck` verdes ao fechar.

## Registro de execução

- 05.1 (2026-11-30): EV-01/EV-12 ligados por decorador `infra/notifications/notifyingPlanningWorkerDao.ts` (em vez de alterar `planningWorkerOutcome.ts`, que só classifica erros): `complete` registra EV-01 com `decisionId` lido pela operação; `fail` registra EV-12 com `operationId`; `requeue` não registra. Composição em `infra/planningComposition.ts`.
- Correção de lacuna da task_02: o recorder gravava `content: {}`, mas o despachante exige `projectName/issueNumber/issueTitle`. Recorder agora recebe `contents` (`NotificationContentDao`, impl. `drizzleNotificationContentDao.ts`) e `event.content.pullRequestUrl`; fábrica de produção em `infra/workNotificationComposition.ts`; helpers de teste em `test/support/notificationPoints.ts`.
- `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-planning.test.ts` → 3 passam; `src/controllers/planningWorkerOutcome.test.ts` e `taskPlanningWorkerController.test.ts` → 17 passam.

- 05.2 (2026-11-30): EV-02 no `SessionRequestBroker` (depois de `transition(request_opened)` com `to === "asking"`; ocorrência `sessão:pedido`); EV-03 em `CriteriaService.propose` e EV-04 em `RouteSwitchService.insertProposal` (depois do insert; ocorrência = id do cartão); EV-13 em `DrizzleTerminalSessionDao.markLaunchFailed` (cobre `sessionStarter`, `sessionExit` e `terminalOpenSteps`, nas composições `terminalComposition` e `sessionWorkerParts`). `sessionSignals.ts` não mudou (só a tabela de transições). `CriteriaDao.readProposalContext` passou a devolver `session.projectId`. Detectores em `sessionDetectorParts.ts`.
- `vitest run --config vitest.integration.config.ts test/notification-points-session.test.ts` → 4 passam; `vitest run src/application/services/terminal` → 206 passam (inclui `sessionSignals.test.ts`).

- 05.3 (2026-11-30): o fim de turno que captura versões é `ArtifactCaptureService.capture` (`application/services/terminal/artifactCaptureService.ts`), chamado pelo hook `stop`/`captureStop` e pelo fim de sessão. Ele agora devolve ao fim do lock (fora da transação) as versões criadas para `CaptureNotificationPoints.afterCapture` (`application/services/notifications/captureNotificationPoints.ts`): EV-06 = versão nova com skill `spec-writer`; EV-07 = versão nova de `_tasks.md` com skill `spec-to-tasks`; EV-09 = gatilho `stop`, sessão de propósito `route` com critérios aprovados (`task_acceptance_criteria.status = approved` da própria sessão) e ao menos um `file_edit` depois da aprovação (ocorrência = sessão, logo uma por sessão). Fatos lidos por `DrizzleNotificationCaptureFactsDao`. Composição em `terminalEventComposition.ts`.
- `vitest run --config vitest.integration.config.ts test/notification-points-turn-end.test.ts` → 4 passam; `artifact-capture*.test.ts` → 16 passam; `pnpm --dir packages/api typecheck` sem erros.

- 05.4 (2026-11-30): EV-05/EV-10 em `ReviewStepTurn.review` (helper `review/reviewNotification.ts`, ocorrência ciclo+rodada); EV-15 nos três pontos que gravam `failed` (`ReviewStepFailure.persist`, `failReviewTurn` em `reviewStepTurnFailure.ts`; ocorrência ciclo+rodada+revisão); EV-08 em `PlanRunCompleter.complete`; EV-14 em `PlanRunPauser.pause` (só a pausa do sistema passa por ele; a da operadora é `PlanRunService.pause`, sem registro); EV-11/EV-16 em `PublicationFinisher.finish` e `launchPublication` (falha ao abrir a sessão) via `publication/publicationNotification.ts`. `publicationSessionOutcome.ts` é função pura e não mudou. Composições: `reviewStepComposition`, `planRunStepComposition`, `publicationStepComposition`, `publicationComposition`; `WorkerParts` ganhou `notifications`. Aceitar/parar a review não passam por nenhum ponto (testado).
- Testes: o arquivo de V-07g/h foi separado em `test/notification-points-publication.test.ts` para respeitar o limite de 100 linhas. `notification-points-review-plan-publication.test.ts` → 8 passam; `notification-points-publication.test.ts` → 2 passam.
- Fechamento da tarefa: `pnpm --dir packages/api typecheck` sem erros; `pnpm --dir packages/api test` → 175 arquivos / 1113 testes passam; `pnpm --dir packages/api test:integration` → 299 arquivos passam (2 pulados já existentes) / 1249 testes passam. Spec §13 atualizada.
- Observações para a revisão final: (1) o token de confirmação e o de desativação que vão no link são o próprio hash guardado no banco (`notificationConfirmation.ts` e `buildOutgoingEmail`), então quem lê o banco consegue usar o link, o que contraria a intenção de NFR-04; vem da task_03/04, não foi alterado aqui. (2) EV-13 e EV-16 podem sair juntos quando a abertura da sessão de publicação falha.
