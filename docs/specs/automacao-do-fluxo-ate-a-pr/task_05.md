---
status: completed
title: API da automação — ligar, controlar e recusar
type: backend
complexity: high
---

# Task 05: API da automação — ligar, controlar e recusar

## Visão geral
Entrega `tasks.automation`: ler, ligar (inclusive pelo cartão de critérios), pausar, retomar, alterar e cancelar. Também recusa o início manual das etapas enquanto a automação conduz. O serviço só valida e registra; quem inicia etapas é o passo da task 06.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- NÃO RODE A SUÍTE COMPLETA nem e2e fora da mini-tarefa 09.3. Rode só os testes citados, o typecheck e, em `apps/web`, o lint. A suíte completa é da etapa de Regressão.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-004, REQ-005 (registro), REQ-006: validar tudo antes de gravar; uma só automação por trabalho.
- REQ-008: aprovar a versão exibida dos critérios e ligar no mesmo ato.
- REQ-022 a REQ-027: retomar, alterar, recusar etapa iniciada, cancelar, recusar tela desatualizada e recusar início manual.
- REQ-032: só a operadora do trabalho, na máquina dona dele.
- BR-01: condições para automatizar. B-09: desligar o QA já aberto é recusado.
- NFR-02: cada operação responde em até 2 s.
- Apoia REQ-002 (sugestões), REQ-021 (pausa do plano) e REQ-028 (dados da faixa).
- Não muda (§9): sem automação ativa, os controllers das etapas se comportam como hoje; "Aprovar critérios" não cria automação.

## Interfaces
- **Consome:** task 01: `AutomationDao`, esquemas, erros. Task 02: `AutomationSituationReader`, `firstPendingStage`. Do código atual: `ReviewCycleService`, `QaCycleService`, `RegressionCycleService`, `PublicationService`, `PlanRunService`, `CriteriaService.decide`, `requireReviewChoices`, `checkPublicationStart` (validação de base), `createMachineBoundAuthorization`.
- **Produz:**
  - `S/automation/automationService.ts`: `AutomationService` com `get`, `start`, `pause`, `resume`, `update`, `cancel`
  - `S/automation/automationView.ts`: `AutomationView` e `AutomationGetView`, com a forma exata do §15
  - `controllers/automationController.ts`, `routers/automation.ts`: `tasks.automation.{get,start,pause,resume,update,cancel}`
  - `I/automationComposition.ts`: `createAutomationController(database, overrides)`
  - `I/{reviewComposition,qaComposition,regressionComposition,publicationComposition}.ts`: `createReviewService`, `createQaService`, `createRegressionService` e `createPublicationService`, com `(database, overrides: { env?; hostId?; now?; tools?; context? })`
  - `S/automation/manualStartGuard.ts`: `ManualStartGuard.requireManual(taskId: string): Promise<void>`

## Mini-tarefas

- [x] **05.1 — Serviços das etapas fora do controller e sugestões iniciais**
  - **Arquivos:** `I/{reviewComposition,qaComposition,regressionComposition,publicationComposition}.ts`, `S/automation/automationDefaults.ts` (criar), `packages/api/test/automation-defaults.test.ts` (criar)
  - **Testes:** V-02c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-defaults.test.ts test/qa-cycle-start.test.ts test/regression-cycle-start.test.ts test/publication-start.test.ts test/composition.test.ts` passa
- [x] **05.2 — Elegibilidade, validação e ligar**
  - **Arquivos:** `S/automation/{automationEligibility,automationStartChecks,automationService,automationView}.ts` (criar), `S/automation/automationLog.ts` (criar), `packages/api/test/automation-start.test.ts` e `packages/api/test/automation-eligibility.test.ts` (criar)
  - **Testes:** V-02d, V-02e, V-02f, V-02g, V-02h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-start.test.ts test/automation-eligibility.test.ts` passa
- [x] **05.3 — Pausar, retomar, alterar e cancelar**
  - **Arquivos:** `S/automation/automationControls.ts` e `S/automation/automationConfigChange.ts` (criar), `S/automation/automationService.ts`, `S/automation/automationConfigChange.test.ts` e `packages/api/test/automation-controls.test.ts` (criar)
  - **Testes:** V-06a, V-06b, V-06c, V-06d, V-06e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/automation/automationConfigChange.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-controls.test.ts` passam
- [x] **05.4 — Rotas, permissão e tempo de resposta**
  - **Arquivos:** `controllers/automationController.ts`, `routers/automation.ts` e `I/automationComposition.ts` (criar), `routers/stageCycleRouters.ts`, `packages/api/test/automation-router.test.ts` (criar)
  - **Testes:** V-02i, V-06f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-router.test.ts test/routes.test.ts` passa
- [x] **05.5 — Aprovar critérios e automatizar**
  - **Arquivos:** `S/automation/automationCriteriaStart.ts` (criar), `S/automation/automationService.ts`, `I/automationComposition.ts`, `packages/api/test/automation-criteria-start.test.ts` (criar)
  - **Testes:** V-08d, V-08e, V-08f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-criteria-start.test.ts test/criteria-decide.test.ts` passa
- [x] **05.6 — Recusa do início manual em andamento**
  - **Arquivos:** `S/automation/manualStartGuard.ts` (criar), `controllers/{planRunController,reviewCycleController,qaCycleController,regressionCycleController,publicationController}.ts`, as composições deles em `I/`, `packages/api/test/automation-manual-start.test.ts` (criar)
  - **Testes:** V-06g, V-06h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-manual-start.test.ts test/plan-run-router.test.ts test/regression-router.test.ts test/publication-router.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
S = `packages/api/src/application/services`, I = `packages/api/src/infra`. Caminhos sem prefixo são relativos a `packages/api/src`. Skills: `layered-backend` e `trpc-nextjs`.

- `createReviewController`, `createQaController` e `createPublicationController` hoje montam o serviço dentro do controller, e o QA e a Regressão usam `process.env` e o relógio real. Separe a criação do serviço com os parâmetros acima: a task 06 usa os mesmos serviços no serviço de sessões e nos testes com relógio controlado.
- **Ordem de `start`** (§16): permissão → chave repetida devolve a mesma automação → BR-01 → catálogo e ferramentas de cada agente → base → critérios, se vierem → gravar `running`. Nada é gravado nem aprovado antes de a validação inteira passar.
- `stage` nasce como a primeira etapa pendente, e `stage_rules` é a cópia de `config` naquele momento.
- O erro de catálogo leva o campo: `review.reviewer`, `review.fixes` (com o tipo), `qa.qa`, `qa.executor`, `regression.runner`, `regression.executor`, `publication.choice`; a base usa `publication.baseBranch`.
- A validação da base não pode preparar branch: reaproveite só as checagens de `checkPublicationStart` que leem, sem `branches.prepare`.
- Mensagem exata para tarefas fora do plano: "Distribua todas as tarefas nas sessões do plano. Falta: 04.", com os números separados por vírgula.
- `criteria` não traz `sessionId`: descubra a sessão pelo registro dos critérios e confira que ela é deste trabalho. A chave da decisão deriva de `requestKey`.
- **Pausar** na Execução com plano também chama `PlanRunService.pause`; a sessão atual segue. **Retomar** chama `PlanRunService.resume` se o plano estiver pausado, zera `stage_retries` e grava a operadora e a máquina atuais.
- **Alterar:** compare a configuração nova com a atual por etapa. Etapas iniciadas ou cumpridas são as anteriores e a atual. `roundLimit` e `acceptCaveats` podem mudar sempre, mas `stage_rules` não muda.
- **Cancelar** não toca em plano, ciclo, sessão nem publicação.

### Arquivos relevantes
- `S/plan-run/planRunService.ts` e `planRunStartChecks.ts`: molde de início idempotente com revisão esperada.
- `routers/regression.ts` e `controllers/regressionCycleController.ts`: molde da borda, com `requireRead` por `ReadAccessGate`.
- `packages/api/test/work-machine-routers-support.ts`: chamadas de outra máquina.

### Arquivos afetados
- Os cinco controllers das etapas e as composições deles.

### Decisões relacionadas
- DEC-01 e DEC-03 (§17).

## Premissas
- REQ-027 é aplicado assim: com a automação `running`, são recusados `plan.run.start` e `resume`; `start`, `accept`, `fix` e `retry` de Revisão, QA e Regressão; e `publication.start`. `stop` e `plan.run.pause` passam, porque "parar a etapa atual continua permitido", e levam a P-7. Aceitar ou orientar a revisão da execução não é recusado, porque não está na lista do §13.
- "Mudança não salva no plano" (BR-01) só existe na tela; quem trata é a task 07.

## Testes atribuídos
- [ ] V-02c: trabalho sem automação → QA nulo, limite 3, ressalvas desligadas, base e agentes iguais às sugestões de cada etapa; com uma automação cancelada → a configuração dela; na rota direta → `review` nulo · Postgres e git de teste
- [ ] V-02d: 4 tarefas em 2 sessões e configuração válida → automação `running` em `execution`, com `config` e `stage_rules` gravados; tarefas prontas e Revisão aceita, com QA → nasce em `qa`; Revisão aberta à mão → nasce em `review`, com a rodada dela na leitura · serviço e Postgres
- [ ] V-02e: tarefa 04 fora das sessões → `automation_unavailable` com a mensagem exata; sessão vazia → recusa; nenhuma linha gravada nos dois casos · serviço e Postgres
- [ ] V-02f: modelo do QA fora do catálogo, ferramenta ausente e base inválida → erro com o campo certo e nenhuma linha; `review` nulo na rota com plano, ou preenchido na direta → `automation_config_invalid` · serviço e Postgres
- [ ] V-02g: planejamento não aprovado, trabalho local encerrado, PR já aberta pelo Flow Dev, serviço de sessões fora do ar e execução direta sem revisor gravado → `available: false` com o motivo de cada um, e `start` recusado · serviço e Postgres
- [ ] V-02h: dois `start` simultâneos com chaves diferentes → uma automação, e o outro recebe `automation_active`; a mesma chave duas vezes → a mesma automação · serviço e Postgres
- [ ] V-02i: leitor, outra pessoa e operadora em outra máquina → `start`, `pause`, `resume`, `update` e `cancel` recusados sem efeito; leitor → `get` funciona; quem não lê o projeto → `get` recusado · router e Postgres
- [ ] V-06a: pausar na Execução com a Sessão 1 rodando → automação `paused` com `operator` e o nome de quem pausou, plano pausado e sessão intacta; retomar → plano `running`, `stage_retries` 0, operadora e máquina atualizadas · serviço e Postgres
- [ ] V-06b: durante a Revisão, trocar o modelo da Regressão e desligar o QA → aceito sem pausar, evento `config_changed`, `lockedStages` com Execução e Revisão · serviço e Postgres
- [ ] V-06c: mudar o revisor durante a Revisão, e desligar o QA já aberto → `automation_stage_started`, sem mudar `config`; mudar limite e ressalvas durante a Revisão → `config` muda, `stage_rules` não · função pura e Postgres
- [ ] V-06d: cancelar durante a Regressão → automação `cancelled` com `ended_at`, ciclo intacto; ligar de novo → outra automação · serviço e Postgres
- [ ] V-06e: revisão antiga em `pause`, `resume`, `update` e `cancel` → `automation_changed`, sem efeito; duas retomadas simultâneas → uma só muda o estado · serviço e Postgres
- [ ] V-06f: ligar, pausar, retomar, alterar e cancelar pelo router, com um trabalho de 7 tarefas e 3 ciclos → cada chamada em menos de 2 s · router e Postgres
- [ ] V-06g: automação `running` → cada início e pedido da lista em "Premissas" recusado com `automation_running` e sem efeito; `stop` e `plan.run.pause` aceitos · controllers e Postgres
- [ ] V-06h: automação `paused`, `cancelled` e nenhuma → todos aceitos como hoje · controllers e Postgres
- [ ] V-08d: critérios pendentes e configuração válida → critérios aprovados na versão exibida e automação `running` em `execution`; repetir a mesma chave → mesma automação e uma só mensagem para a sessão · serviço e Postgres
- [ ] V-08e: configuração inválida, e versão antiga dos critérios → critérios continuam pendentes e nenhuma automação; "Aprovar critérios" comum → aprovados, sem automação · serviço e Postgres
- [ ] V-08f: a gravação da automação falha depois da aprovação → critérios aprovados, e `get` diz que dá para automatizar · serviço com DAO que falha uma vez, Postgres

## Critérios de sucesso
- As 6 mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e os 18 testes passando.
- Nenhum procedimento de `tasks.automation` inicia etapa por conta própria.
- Typecheck de `packages/api` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
- Complemento 05.2 — corrida de `start` com chaves diferentes agora retorna `automation_active`; Execução direta com configuração de Revisão é recusada. Gate de 05.2 e typecheck passaram.
- Complemento 05.4 — `get` repassa a identidade à autorização de leitura; a faixa inclui rodada, etapas bloqueadas, sessão, pergunta pendente e URL da PR quando disponíveis. Gates de 05.2–05.6 e typecheck passaram após as mudanças.
- 05.1 — `vitest run --config vitest.integration.config.ts test/automation-defaults.test.ts test/qa-cycle-start.test.ts test/regression-cycle-start.test.ts test/publication-start.test.ts test/composition.test.ts`: passou (33 testes).
- 05.2 — `vitest run --config vitest.integration.config.ts test/automation-start.test.ts test/automation-eligibility.test.ts`: passou (5 testes, incluindo corrida e validação da rota direta); `pnpm --dir packages/api typecheck`: passou.
- 05.3 — `vitest run src/application/services/automation/automationConfigChange.test.ts` e `vitest run --config vitest.integration.config.ts test/automation-controls.test.ts`: passaram (1 + 1 testes).
- 05.4 — `vitest run --config vitest.integration.config.ts test/automation-router.test.ts test/routes.test.ts`: passou (4 testes).
- 05.5 — `vitest run --config vitest.integration.config.ts test/automation-criteria-start.test.ts test/criteria-decide.test.ts`: passou (15 testes).
- 05.6 — `vitest run --config vitest.integration.config.ts test/automation-manual-start.test.ts test/plan-run-router.test.ts test/regression-router.test.ts test/publication-router.test.ts`: passou (12 testes); `pnpm --dir packages/api typecheck`: passou.
- Verificação final dos gates afetados 05.2–05.6: integração passou (37 testes), teste unitário de configuração passou (1 teste) e typecheck passou.
- 05.3 — complemento de pausa/retomada durante Execução chama os controles do plano; gate atualizado passou (2 testes) e typecheck passou.
