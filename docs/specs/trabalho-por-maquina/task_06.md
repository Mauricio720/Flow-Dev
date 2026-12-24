---
status: completed
title: Trazer o trabalho para esta máquina
type: backend
complexity: critical
---

# Task 06: Trazer o trabalho para esta máquina

## Visão geral
Implementa a troca de dona: a prévia com avisos e bloqueios, a preparação do git e a transação única que encerra o que restou, passa as etapas e muda a dona. Ao final, a nova máquina continua o trabalho de onde o GitHub está.

<critical>
- LEIA a spec (`spec.md`, nesta pasta), `AGENTS.md`, `.claude/rules/code-standards.md` e as skills indicadas em "Detalhes de implementação" antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados; concorrência sincronizada por transação, nunca por espera fixa.
- NÃO rode a suíte completa nem o e2e completo: isso é da etapa de Regressão. Rode só os testes citados aqui, os que cobrem diretamente os arquivos que você alterou, e o typecheck e o lint dos pacotes alterados (`packages/api` não tem script de lint). Não aumente `testTimeout` nem defina `TEST_DATABASE_URL`.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-009, REQ-010: DEVE recusar a troca com algo em andamento e a dona com sinal; sem sinal, DEVE permitir a forçada.
- REQ-011 (dados dos avisos), REQ-012, REQ-013, REQ-014, REQ-015: prévia, busca, falha de rede, branch ausente e divergência.
- REQ-016, REQ-017, REQ-018: continuar etapas paradas sem refazer; encerrar sessões restantes com a nota; parar processos num estado retomável.
- REQ-020, REQ-021, REQ-022: passar para worktree; voltar contas de outra máquina ao login padrão; recusar se a dona mudou.
- REQ-024: sem pasta válida nesta máquina, recusar com o atalho para configurá-la.
- "Em andamento": lista completa na spec §7.

## Interfaces
- **Consome:** `WorkMachineDao`, `machineName` (task 02); `MachineView`, `createMachineBoundAuthorization` (task 03); `RemoteBranchReader`, `WorktreeTransferPreparer` (task 04).
- **Produz:**
  - `tasks.machine.preview({ projectId, taskId }) → TransferPreview` e `tasks.machine.transfer(TransferInput) → MachineView`, com os tipos exatos da spec §15;
  - `SessionHostDao.presence(hostId): Promise<{ online: boolean; lastSeenAt: Date | null }>`, idade calculada em SQL, limite de 120 s;
  - `TransferBlockersReader.read(database, taskId): Promise<TransferBlocker[]>`, usado na prévia e de novo dentro da transação;
  - `WorkTransferDao.transfer(input): Promise<TransferOutcome>`, a transação da spec §16, passo 4;
  - `transferNote(name)`: "O trabalho foi trazido para <máquina>. Esta sessão foi encerrada." e `transferReason(name)`: "O trabalho foi trazido para <máquina>.";
  - motivos `machine_transfer_active` e `machine_changed` (CONFLICT), `machine_branch_missing` e `machine_branch_diverged` (PRECONDITION_FAILED).

## Mini-tarefas

- [x] **06.1 — Sinal de vida pelo relógio do banco**
  - **Arquivos:** `packages/api/src/infra/database/dao/terminal/drizzleSessionHostDao.ts`, `src/application/terminal/sessionInteractionPorts.ts`, `test/work-machine-presence.test.ts` (criar), `test/session-control-dao.test.ts`
  - **Testes:** V-05b, V-05c, V-05d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-presence.test.ts test/session-control-dao.test.ts` passa
- [x] **06.2 — O que está em andamento**
  - **Arquivos:** `src/application/services/machines/transferTypes.ts`, `src/infra/database/dao/machines/transferBlockersReader.ts` (criar), `test/work-transfer-support.ts` e `test/work-transfer-blockers.test.ts` (criar)
  - **Testes:** V-05a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-transfer-blockers.test.ts` passa
- [x] **06.3 — Transação da troca: posse, sessões, modo e contas**
  - **Arquivos:** `src/application/database/dao/workTransferDao.ts`, `src/infra/database/dao/machines/{drizzleWorkTransferDao,transferSessions,transferSettings}.ts`, `src/application/services/machines/transferCopy.ts` (criar), `test/work-transfer-transaction.test.ts` (criar)
  - **Testes:** V-05e, V-05f, V-05g, V-06g, V-06e, V-06j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-transfer-transaction.test.ts` passa
  - **Nota:** trava `task_machines` com `FOR UPDATE` antes de tudo e refaz sinal e bloqueios ali dentro. `ended_at` recebe `last_signal_at`.
- [x] **06.4 — Transação da troca: plano, ciclos, publicação e guia**
  - **Arquivos:** `src/infra/database/dao/machines/{transferStages,drizzleWorkTransferDao}.ts`, `test/work-transfer-stages.test.ts` (criar)
  - **Testes:** V-06d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-transfer-stages.test.ts test/work-transfer-transaction.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** o novo `host_id` vai para o plano, o último ciclo de cada tipo e a publicação mais recente, sempre com `revision + 1`.
- [x] **06.5 — Serviço, router e prévia**
  - **Arquivos:** `src/application/services/machines/{workTransferService,workTransferPreview}.ts`, `src/controllers/workMachineController.ts`, `src/routers/{machine,tasks}.ts`, `src/schemas/` (entradas), `src/infra/machineComposition.ts`, `machineErrorCatalog.ts`, `taskErrors.ts`, `test/work-transfer-service.test.ts` e `test/work-transfer-preview.test.ts` (criar)
  - **Testes:** V-05h, V-05i, V-05j, V-05k, V-05l, V-08d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-transfer-service.test.ts test/work-transfer-preview.test.ts test/routes.test.ts` passa; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros
  - **Nota:** prévia e troca exigem a operadora, sem exigir a posse. Se a dona já é esta máquina, responde sucesso antes de qualquer git. Logs `work_machine.transferred` e `work_machine.transfer_refused`, sem URL.
- [x] **06.6 — Continuar as etapas na nova dona**
  - **Arquivos:** `src/infra/database/dao/drizzleManualTestTriggerDao.ts`, `test/work-transfer-continuation.test.ts` e `test/work-transfer-guide.test.ts` (criar); outros arquivos só se um caso revelar uma etapa presa à pasta ou ao `host_id` antigo
  - **Testes:** V-06a, V-06b, V-06c, V-06f, V-06h, V-06i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-transfer-continuation.test.ts test/work-transfer-guide.test.ts test/manual-test-trigger-step.test.ts test/manual-test-trigger-cycles.test.ts test/manual-test-trigger-switched-session.test.ts` passa
  - **Nota:** as duas máquinas usam pastas diferentes de propósito: o caminho gravado numa sessão de `casa` não existe em `notebook`. O gatilho do guia passa a exigir que a dona seja a máquina do worker; ajuste os cenários dos testes existentes, que não têm linha de posse.

## Detalhes de implementação
Skills: `layered-backend`, `trpc-nextjs`. Fluxo e ordem da transação: spec §16 "Troca". Regras e textos: spec §7.

A preparação do git roda fora da transação (DEC-03). Uma recusa tardia deixa a worktree no disco, e a tentativa seguinte a reaproveita.

### Arquivos relevantes
- `src/infra/database/dao/terminal/drizzleSessionSuccessionDao.ts` e `successionOwnerRelinks.ts`: transação que já mexe em sessão, ciclo, publicação e guia.
- `src/infra/database/dao/terminal/drizzleSessionRequestDao.ts`: `cancelPending`.
- `test/plan-run-step-support.ts`, `test/review-cycle-world.ts`, `test/publication-step-support.ts`: worker com runtime roteirizado.

### Decisões relacionadas
- DEC-01, DEC-03 e DEC-05 (spec §17).

## Premissas
- **Sinal (DEC-05):** `coalesce(last_seen_at, heartbeat_at)`; o segundo vem do relógio da máquina e só vale enquanto ela não mandou sinal depois da atualização.
- **Quando é forçada (REQ-010):** `force` só é exigido se houver algo em andamento e a dona estiver sem sinal. Sem nada em andamento, a troca é a comum, mesmo com a dona desligada.
- **Revisão da execução direta:** não tem `host_id`; suas sessões abertas já bloqueiam a troca, e na forçada elas são encerradas. A pessoa segue abrindo uma nova sessão na nova dona.

## Testes atribuídos
Fronteira real: serviço, DAOs e worker de `notebook` com Postgres de teste e git com bare local; agente roteirizado.
- [x] V-05a: um caso para cada item: sessão abrindo, rodando, perguntando, parada e sem confirmação; interrompida com mensagem na fila; plano rodando; ciclo revisando, corrigindo e com ação pendente; publicação em curso; guia na fila e sendo gerado → bloqueio com `kind` e texto do que está em andamento. Sessão interrompida sem fila, plano pausado e ciclo com ressalvas ou falha → sem bloqueio
- [x] V-05b: último sinal há 119 s → com sinal; há 120 s → sem sinal
- [x] V-05c: relógio da dona 10 min adiantado e 10 min atrasado → a presença segue só o relógio do banco
- [x] V-05d: máquina sem linha de sinal → sem sinal (B-11)
- [x] V-05e: `version` antiga → `machine_changed` com a dona atual, nada alterado
- [x] V-05f: `notebook` e uma terceira máquina trazem ao mesmo tempo → uma consegue e a outra recebe `machine_changed` com a dona nova (B-02)
- [x] V-05g: uma sessão abre em `casa` depois da preparação e antes da transação → `machine_transfer_active`, dona `casa`, sessão intacta e a worktree pronta reaproveitada na nova tentativa (B-03)
- [x] V-05h: sem sessão aberta e 3 commits enviados → a worktree de `notebook` tem os 3 commits, a dona é `notebook` e uma ação em `casa` é recusada; repetir a chamada responde sucesso sem nova versão, nota ou encerramento (B-01)
- [x] V-05i: algo em andamento com sinal → recusa mesmo com `force`; sem sinal e sem `force` → recusa e `forceable: true`; sem sinal e com `force` → troca feita
- [x] V-05j: trabalho encerrado → `work_closed`; quem não é a operadora → recusa; nos dois a dona não muda (B-04)
- [x] V-05k: GitHub fora do ar → `machine_remote_unavailable`; branch ausente sem `withoutRemote` → `machine_branch_missing`, e com ele a troca acontece; branch divergente e atrasada com mudanças → `machine_branch_diverged` com a pasta; em toda recusa a dona continua `casa`
- [x] V-05l: prévia → dona, sinal, bloqueios, situação da branch e avisos `interrupted_sessions`, `switches_to_worktree` e `accounts_reset` só quando se aplicam
- [x] V-08d: `notebook` sem pasta configurada ou com pasta inválida → prévia com `checkoutReady: false` e troca recusada com `checkout_missing` ou `checkout_invalid`
- [x] V-06a: plano pausado em `casa` com uma sessão concluída → em `notebook`, continuar abre só a próxima, na pasta de `notebook`
- [x] V-06b: ciclo com falha e ciclo com ressalvas → repetir e corrigir em `notebook` abrem sessão nova lá, mantendo as rodadas anteriores
- [x] V-06c: publicação bloqueada → publicar de novo em `notebook` funciona
- [x] V-06d: forçada com cada processo rodando → plano `paused`, ciclo `failed` sem ação pendente, publicação `blocked`, guia `failed`, todos com o motivo da troca, `revision` maior e `host_id` de `notebook` onde a spec pede
- [x] V-06e: contas escolhidas em `casa` e em `notebook` para provedores diferentes → só a de `casa` volta ao login padrão
- [x] V-06f: troca com sessão do plano e ciclo terminados → o worker de `notebook` não cria guia, e o de `casa` também não
- [x] V-06g: sessão interrompida com pergunta pendente → encerrada com `machine_transfer`, `ended_at` igual ao último sinal, pergunta cancelada e a nota gravada
- [x] V-06h: item do plano cuja sessão foi encerrada pela troca → aparece encerrado, com tarefas em aberto, e abre de novo em `notebook` (B-06)
- [x] V-06i: Regressão aprovada em `casa` com código não enviado → em `notebook` a publicação mostra "código mudou" (B-07)
- [x] V-06j: trabalho "Sem worktree" → passa para worktree, mesmo já tendo sessões; linha ausente é criada

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `tasks.machine.preview` e `tasks.machine.transfer` respondem com os tipos da spec §15.
- Typecheck dos pacotes alterados (e lint de `apps/web`, se alterado) sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com resultado, desvios. -->
- 06.1 (2026-12-24): `beat` grava `last_seen_at` com `now()` do banco e `presence` calcula a idade em SQL. `vitest ... test/work-machine-presence.test.ts test/session-control-dao.test.ts` — passou (2 arquivos, 10 testes); typecheck API — sem erros.
- 06.2 (2026-12-24): tipos, textos e leitor de bloqueios; `transferCopy.ts` foi criado aqui porque os rótulos dos bloqueios moram nele. `vitest ... test/work-transfer-blockers.test.ts` — passou (18 testes); typecheck API — sem erros.
- 06.3 (2026-12-24): transação com `FOR UPDATE` na posse, encerramento de sessões, perguntas e fila, nota, modo worktree e contas. `vitest ... test/work-transfer-transaction.test.ts` — passou (6 testes); typecheck API — sem erros. O reaproveitamento da worktree em V-05g é conferido no teste do serviço (06.5).
- 06.4 (2026-12-24): parada dos processos e passagem de plano, último ciclo de cada tipo e publicação mais recente. Decisões: o plano forçado fica pausado por quem trouxe (sem retomada automática), o ciclo com falha recebe `stepStartedAt` da troca para o turno antigo não ser reprocessado, e uma ação pendente num ciclo com ressalvas é só descartada. `vitest ... test/work-transfer-stages.test.ts test/work-transfer-transaction.test.ts` — passou (2 arquivos, 8 testes); typecheck API — sem erros.
- 06.5 (2026-12-24): serviço da troca, prévia, `tasks.machine.preview`/`transfer` e logs. Desvios: para ficar no limite de 100 linhas há `transferContext.ts`, `transferBranchSource.ts`, `transferActiveError.ts` e a composição em `infra/workTransferComposition.ts`; a leitura da pasta verificada saiu do `TerminalOpenGuard` para `verifiedCheckoutReader.ts`, usada pelos dois; os logs da troca ficaram na interface `WorkTransferLog`. `vitest ... test/work-transfer-service.test.ts test/work-transfer-preview.test.ts test/routes.test.ts` — passou (3 arquivos, 13 testes); `terminal-open-guards`, `terminal-preflight`, `terminal-open` — 23 passando; typecheck API e web — sem erros.
- 06.6 (2026-12-24): o gatilho do guia exige que a dona seja a máquina do worker. Os casos V-06b revelaram etapas presas às sessões da dona anterior: a troca agora solta `review_session_id` e `execute_session_id` e sobe `attempt` no último ciclo de cada tipo, para o fluxo já existente abrir sessão nova (as rodadas continuam com as sessões delas). V-06h: o plano continua pausando quando o item ficou encerrado com tarefas em aberto, como já faz; o item é aberto de novo pela ação de sempre. Os casos V-06c e V-06i ficaram em `test/work-transfer-publication.test.ts`. `vitest ... test/work-transfer-continuation.test.ts test/work-transfer-guide.test.ts test/work-transfer-publication.test.ts test/manual-test-trigger-step.test.ts test/manual-test-trigger-cycles.test.ts test/manual-test-trigger-switched-session.test.ts` (com `work-transfer-stages` e `work-transfer-service`) — passou (8 arquivos, 26 testes); `manual-test-trigger-execution-review` e `regression-isolation` — passando; typecheck API — sem erros.
