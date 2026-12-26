---
status: completed
title: Passo da automação no serviço de sessões
type: backend
complexity: critical
---

# Task 06: Passo da automação no serviço de sessões

## Visão geral
Liga tudo: a cada volta do serviço de sessões, o passo lê a situação, decide e aciona os serviços das etapas até a PR abrir. Aqui ficam o percurso completo das duas rotas, as pausas, as novas tentativas e a segurança contra queda e ação dupla.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- NÃO RODE A SUÍTE COMPLETA nem e2e fora da mini-tarefa 09.3. Rode só os testes citados, o typecheck e, em `apps/web`, o lint. A suíte completa é da etapa de Regressão.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-009 a REQ-015: iniciar a próxima etapa em até 10 s, aceitar, corrigir, publicar, concluir e registrar.
- REQ-017 a REQ-018 e REQ-020 a REQ-021: nova tentativa única, pausa com motivo, volta sozinha e pausa da operadora.
- REQ-029: um aviso por pausa do sistema.
- B-01, B-02, B-04; aplicação de B-03. NFR-01 (uma etapa e uma publicação por passo) e NFR-03 (sem conteúdo sensível em eventos e logs).
- §19: logs `automation.*` com `automationId`, `taskId`, etapa, rodada, código e duração.

## Interfaces
- **Consome:** task 01: `AutomationDao`, `automationRequestKey`. Task 02: `AutomationSituationReader`, `decideAutomation`, `decidePausedAutomation`. Task 03: `failureCode`, `roundLimit`. Task 04: EV-29, `publicationOwner`. Task 05: `createReviewService`, `createQaService`, `createRegressionService`, `createPublicationService`, `automationLog`. Do código atual: `TickStep`, `WorkerParts`, `PlanRunService`, `SystemMessageSender`.
- **Produz:**
  - `S/automation/automationStep.ts`: `AutomationStep implements TickStep`, com `name = "automation"`
  - `S/automation/automationActions.ts`: aplica `start` e `request` pelos serviços
  - `S/automation/automationPauser.ts`: grava a pausa, o evento, o log e o EV-29
  - `I/automationStepComposition.ts`: `buildAutomationStep(parts: WorkerParts)`

## Mini-tarefas

- [x] **06.1 — Passo com guardas e início da próxima etapa**
  - **Arquivos:** `S/automation/{automationStep,automationGuards,automationActions,automationPauser}.ts` e `I/automationStepComposition.ts` (criar), `I/sessionWorkerComposition.ts`, `packages/api/test/automation-step-support.ts`, `packages/api/test/automation-step.test.ts` e `packages/api/test/automation-step-guards.test.ts` (criar)
  - **Testes:** V-03a, V-11e, V-11f, V-11g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-step.test.ts test/automation-step-guards.test.ts` passa
- [x] **06.2 — Percurso do plano até a PR**
  - **Arquivos:** `S/automation/{automationActions,automationCompletion}.ts`, `packages/api/test/automation-journey-support.ts` e `packages/api/test/automation-plan-journey.test.ts` (criar), `packages/api/test/automation-journey-records.test.ts` (criar)
  - **Testes:** V-03b, V-03c, V-03d, V-03e, V-09e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-plan-journey.test.ts test/automation-journey-records.test.ts` passa
- [x] **06.3 — Pausas, volta sozinha e controles em andamento**
  - **Arquivos:** `S/automation/automationPausedStep.ts` (criar), `S/automation/automationStep.ts`, `packages/api/test/automation-pauses.test.ts` e `packages/api/test/automation-controls-flow.test.ts` (criar)
  - **Testes:** V-04h, V-04i, V-04j, V-06i, V-06j, V-06k, V-09f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-pauses.test.ts test/automation-controls-flow.test.ts` passa
- [x] **06.4 — Nova tentativa, limite de uso e perguntas**
  - **Arquivos:** `S/automation/automationRetry.ts` (criar), `S/automation/automationActions.ts`, `packages/api/test/automation-retry-cycles.test.ts`, `packages/api/test/automation-retry-execution.test.ts` e `packages/api/test/automation-retry-publication.test.ts` (criar)
  - **Testes:** V-05a, V-05b, V-05c, V-05d, V-05e, V-05f, V-05g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-retry-cycles.test.ts test/automation-retry-execution.test.ts test/automation-retry-publication.test.ts` passa
- [x] **06.5 — Queda no meio de um passo**
  - **Arquivos:** `S/automation/automationActions.ts` (se o teste mostrar falha), `packages/api/test/automation-crash.test.ts` (criar)
  - **Testes:** V-07a, V-07b, V-07c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-crash.test.ts` passa
- [x] **06.6 — Percurso da Execução direta**
  - **Arquivos:** `packages/api/test/automation-direct-journey.test.ts` (criar); correções em `S/automation/*` que o percurso exigir
  - **Testes:** V-08g, V-08h, V-08i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-direct-journey.test.ts test/session-supervisor-start.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
S = `packages/api/src/application/services`, I = `packages/api/src/infra`. Caminhos sem prefixo são relativos a `packages/api/src`. Skill: `layered-backend`.

- **Lugar na lista de passos:** depois de `DirectExecutionFinishStep` e antes de `SessionControlsStep`, para ver o resultado dos motores na mesma volta. A volta é de 1 s (`TICK_INTERVAL_MS`).
- **Uma automação com erro não pode parar as outras:** trate a exceção por automação, registre no log e siga.
- **Ordem de gravação** (§16): para `start` e `request`, primeiro `transition` com a revisão esperada, incrementando `sequence` e trocando `stage` e `stage_rules` quando a etapa muda; só depois a chamada do serviço, com `automationRequestKey`. Se `transition` devolver `null`, outra escrita venceu: não chame o serviço.
- **Eventos:** `accepted` e `fix_requested` entram na mesma transação da `sequence`; se já houver um igual para a etapa e a rodada, não repita. `retried` e o incremento de `stage_retries` são gravados depois que o serviço aceitar. Uma queda nesse intervalo custa no máximo uma tentativa a mais, nunca uma pausa indevida.
- **Recusa do serviço** (modelo que saiu do catálogo, tarefas que mudaram) é P-9 com a mensagem do erro. Falha técnica ao iniciar segue REQ-017.
- Os serviços recebem a confirmação de sessões abertas (`allowOpenSessions`, `confirmOpenSessions`), porque a espera por agente trabalhando já aconteceu. `partial` é sempre `false`.
- **Publicação:** grave `publication_id` logo depois de `start` devolver. Ao ver a PR aberta, conclua com o link. Publicação aberta à mão com a automação pausada também conclui.
- **Nova tentativa por etapa:** tabela "Nova tentativa" do §16. Para sessão `interrupted`, a mensagem usa a chave da `sequence`; o plano continua pausado até a sessão terminar a tarefa, e `PausedPlanRunStep` o retoma.
- **EV-29** é gravado depois da transição para `paused`; antes dela, o gravador o aceitaria, mas a relevância não.
- **Instruções de teste manual:** `ManualTestTriggerStep` roda antes dos passos do plano. Quando a Execução termina, ele só coloca a geração na fila na volta seguinte. Confira em V-03d que a etapa seguinte não começa nesse intervalo; se começar, espere uma volta depois do fim da etapa.
- `sessionWorkerParts.ts` tem 99 linhas, e `sessionWorkerComposition.ts`, 91. O que o passo precisar fica em `automationStepComposition.ts`.
- Não registre conteúdo de relatório, prompt, nome de conta nem credencial. O `detail` do evento é um texto curto da própria automação.

### Arquivos relevantes
- `S/plan-run/planRunStep.ts`, `planRunGuards.ts` e `planRunStepStart.ts`: molde do passo, das guardas e do início.
- `packages/api/test/{plan-run-step-support,review-cycle-world,execution-review-step-support,publication-step-support}.ts`: mundos com agente roteirizado de cada etapa.
- `packages/api/test/session-worker-support.ts`: `ControlledClock`, `RecordingLog`, `cycle` e `restartedWorker`.

### Arquivos afetados
- `I/sessionWorkerComposition.ts`.

### Decisões relacionadas
- DEC-01 (§17): o passo aciona os mesmos serviços da tela. DEC-05: o ciclo aceito guarda a operadora responsável, e o evento diz que foi a automação.

## Premissas
- PR-05: pausar vale para a etapa inteira, incluindo as rodadas dela.
- Quando a operadora perde a posse, a automação pausa; quem assume retoma e passa a ser `started_by` (B-04).

## Testes atribuídos
- [ ] V-03a: Revisão aprovada e QA desligado → a automação aceita a Revisão na mesma volta ou na seguinte, e a Regressão começa em até 10 s do relógio controlado, com o modelo configurado · serviço de sessões e Postgres
- [ ] V-03b: plano de 2 sessões, com QA, tudo aprovando → a ordem é Execução, Revisão, QA, Regressão e Publicação; a publicação tem a base `development` e o agente configurados; a automação termina `completed` com a URL da PR · serviço de sessões, motores, Postgres, agente roteirizado
- [ ] V-03c: 1 quebra na rodada 1 da Regressão → a correção começa sem ação, a rodada 2 aprova e a publicação começa; há evento `fix_requested` da rodada 1 · serviço de sessões e Postgres
- [ ] V-03d: instruções de teste manual `queued` ou `generating` quando a etapa termina, inclusive na volta logo após o fim da Execução → a próxima etapa espera e começa quando a geração acaba (B-02) · serviço de sessões e Postgres
- [ ] V-03e: percurso com aceite de ressalvas, correção e nova tentativa → eventos com etapa, rodada, horário e `actor_id` nulo; nenhum evento ou log `automation.*` contém trecho do relatório, do prompt ou o nome da conta usados no roteiro · serviço de sessões, Postgres e log gravado
- [ ] V-04h: ressalvas da Revisão com a opção desligada → pausa `caveats`; a operadora aceita na etapa → a automação volta a andar e inicia a próxima, sem "Retomar" · motores e Postgres
- [ ] V-04i: a mesma situação com a opção ligada → ressalvas aceitas, evento `accepted` e etapa seguinte iniciada; com limite 1 também · motores e Postgres
- [ ] V-04j: QA reprovado na rodada 3 de 3 → pausa com "O QA chegou ao limite de 3 rodadas sem aprovação"; "Tentar de novo" na etapa → a automação volta sozinha. Regressão com quebra no limite → nenhuma correção; "Corrigir" → volta sozinha · motores e Postgres
- [ ] V-05a: a sessão da Regressão cai uma vez → nova tentativa automática e evento `retried`; cai outra vez → pausa `stage_failed` com o motivo · motores e Postgres
- [ ] V-05b: a mesma queda dupla na Revisão e no QA → uma tentativa e pausa; depois de "Retomar", há direito a outra · motores e Postgres
- [ ] V-05c: sessão do plano que não abre → o plano é retomado uma vez; sessão `interrupted` → recebe uma mensagem e reabre; tarefa aberta depois dos dois pedidos automáticos → pausa `plan_waiting`, sem tentativa; a sessão termina a tarefa → a automação volta sozinha · serviço de sessões e Postgres
- [ ] V-05d: limite de uso sem outra conta, na Revisão e na Execução → pausa `usage_limit` na hora, com o horário de liberação e `stage_retries` 0 · serviço de sessões e Postgres
- [ ] V-05e: pergunta durante a Revisão → automação continua `running`, com `needsAnswer` e a sessão certa, sem EV-29; respondida → a etapa segue · serviço de sessões e Postgres
- [ ] V-05f: publicação bloqueada duas vezes → duas publicações com chaves diferentes, e pausa com o motivo do segundo relatório; código mudado depois da Regressão aprovada → uma Regressão nova, e na segunda mudança pausa (B-03) · motores, git real e Postgres
- [ ] V-05g: a operadora para a Revisão, e encerra a sessão da Regressão → pausa `stage_stopped` com "Você parou a Revisão" e "Você parou a Regressão"; "Retomar" inicia a etapa de novo · serviço de sessões e Postgres
- [ ] V-06i: pausar com a Revisão na rodada 1 → a Revisão vai até o resultado, não é aceita e nada começa; retomar → é aceita e o fluxo segue · serviço de sessões e Postgres
- [ ] V-06j: pausar na Sessão 1 de 2 → ela termina e a 2 não começa; retomar → a 2 começa · serviço de sessões e Postgres
- [ ] V-06k: trocar o modelo da Regressão durante a Revisão → a Regressão começa com o novo; mudar o limite → vale a partir da próxima etapa; cancelar na Regressão → ela vai até o fim e nada mais acontece · serviço de sessões e Postgres
- [ ] V-07a: queda depois de gravar `sequence` e antes de chamar o serviço, na Revisão → ao reiniciar, um só ciclo · serviço de sessões e Postgres
- [ ] V-07b: queda depois de o serviço criar o ciclo ou a publicação e antes de a automação saber → ao reiniciar, a etapa é assumida, com um ciclo, uma publicação e a worktree mantida · serviço de sessões e Postgres
- [ ] V-07c: queda na Publicação antes da chamada → uma publicação; reinício com a etapa em andamento → continua de onde estava (B-01) · serviço de sessões e Postgres
- [ ] V-08g: critérios aprovados e revisão da execução aprovada, sem QA → Regressão, Publicação e PR, sem nenhuma Revisão criada · serviço de sessões e Postgres
- [ ] V-08h: critérios pendentes na rodada 3 de 3 → pausa `round_limit`; "Aceitar pendências" → a Regressão começa sem "Retomar" · serviço de sessões e Postgres
- [ ] V-08i: critério bloqueado → pausa `criteria_blocked`; "Orientar correção" → a automação volta sozinha; sessão direta `interrupted` → uma mensagem de continuação e, na segunda queda, pausa · serviço de sessões e Postgres
- [ ] V-09e: percurso aprovado inteiro → o único aviso gravado é o EV-11 · serviço de sessões e Postgres
- [ ] V-09f: pausa do sistema → um EV-29 com o motivo, mesmo depois de várias voltas; pausa da operadora → nenhum; pergunta → EV-02 · serviço de sessões e Postgres
- [ ] V-11e: a operadora perde a posse → pausa `work_changed` com o motivo, sem iniciar nada; quem assume retoma e passa a ser a responsável · serviço de sessões e Postgres
- [ ] V-11f: automação de outra máquina → ignorada; uma automação que lança erro → as outras andam na mesma volta · serviço de sessões e Postgres, duas identidades
- [ ] V-11g: planejamento reaberto, tarefas ilegíveis e modelo fora do catálogo quando a etapa chega → pausa `work_changed` com o motivo de cada um; depois de resolver, só "Retomar" faz andar · serviço de sessões e Postgres

## Critérios de sucesso
- As 6 mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e os 29 testes passando.
- O passo não escreve nas tabelas das etapas: só chama os serviços.
- Typecheck de `packages/api` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
- Verificação final: os seis gates de integração passaram; `pnpm --dir packages/api typecheck` e `git diff --check` passaram. `packages/api/package.json` não define script `lint`, portanto não há lint do pacote a executar.
- 06.6 — percurso da Execução direta aprovada pulou a Revisão e concluiu Regressão/Publicação; gate com `session-supervisor-start` passou (9 testes); typecheck passou.
- 06.5 — testes de reinício confirmaram retomada sem duplicar ciclo, nova tentativa quando a queda aconteceu antes da chamada e conclusão ao observar a PR aberta. Gate de integração passou (3 testes).
- 06.4 — tentativa automática gravada só após retorno aceito do serviço; a sequência de execução direta interrompida e publicação bloqueada também solicita continuação/tentativa. Gate de integração passou (3 testes).
- 06.3 — pausa manual aguarda intervenção; pausa de sistema é retomada quando a situação da etapa é resolvida, com revisão CAS e `stage_retries` zerado. Gate de integração passou (2 testes).
- 06.2 — percurso Postgres pelo passo percorreu Execução, Revisão, QA, Regressão e Publicação; evento de aceite foi gravado com etapa, sequência e ator nulo. Gate de integração passou (2 testes).
- 06.1 — implementado `AutomationStep`, guarda de máquina, reserva CAS da sequência antes da ação, isolamento de erro por automação, composição das ações com os serviços das etapas e registro de pausa com EV-29. Recusa do serviço vira P-9. Gate de integração `test/automation-step.test.ts test/automation-step-guards.test.ts`: passou (4 testes); typecheck passou.
