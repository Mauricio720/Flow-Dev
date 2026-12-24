---
status: completed
title: Posse do trabalho conferida em todo início de execução
type: backend
complexity: critical
---

# Task 02: Posse do trabalho conferida em todo início de execução

## Visão geral
Implementa a dona do trabalho: quem inicia a primeira execução assume, e nenhuma outra máquina consegue inserir execução, mesmo em corrida. É a garantia de integridade da feature; as tasks seguintes só acrescentam recusa cedo, troca e tela.

<critical>
- LEIA a spec (`spec.md`, nesta pasta), `AGENTS.md`, `.claude/rules/code-standards.md` e as skills indicadas em "Detalhes de implementação" antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados; concorrência sincronizada por transação, nunca por espera fixa.
- NÃO rode a suíte completa nem o e2e completo: isso é da etapa de Regressão. Rode só os testes citados aqui, os que cobrem diretamente os arquivos que você alterou, e o typecheck e o lint dos pacotes alterados (`packages/api` não tem script de lint). Não aumente `testTimeout` nem defina `TEST_DATABASE_URL`.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001: QUANDO uma máquina iniciar uma execução de um trabalho sem dona, DEVE torná-la a dona.
- REQ-002: SE duas iniciarem ao mesmo tempo, DEVE aceitar só uma e recusar a outra.
- REQ-003: SE a tentativa que assumiu falhar antes de criar sessão ou outra execução, DEVE deixar o trabalho de novo sem dona.
- NFR-01: a posse é conferida no servidor, na mesma transação que cria a execução.
- Invariantes (spec §7): no máximo uma dona; só a troca muda uma dona existente; encerrar sessões não libera a posse.

## Interfaces
- **Consome:** `taskMachines`, `test/two-machines-support.ts` (task 01).
- **Produz:**
  - `type MachineClaim = { taskId: string; hostId: string; actorId: string | null }`;
  - `claimOrCheckMachine(database: Database, claim: MachineClaim): Promise<void>` em `src/infra/database/dao/machines/claimOrCheckMachine.ts`; recebe a transação aberta e lança `TaskError("work_on_other_machine", { machine })`;
  - `WorkMachineDao` (`src/application/database/dao/workMachineDao.ts`): `find(taskId): Promise<WorkMachineRecord | null>`, `claim(claim): Promise<{ claimed: boolean }>` (mesma recusa), `releaseUnused({ taskId, hostId }): Promise<boolean>`; `WorkMachineRecord = { taskId: string; hostId: string; version: number }`;
  - `machineName(hostId: string, comparedTo?: string): string` em `src/application/services/machines/machineName.ts`: nome do computador, com ` (usuário)` só quando os dois computadores têm o mesmo nome;
  - `WorkMachineClaims.during<T>(claim: MachineClaim, work: () => Promise<T>): Promise<T>` em `src/application/services/machines/workMachineClaims.ts`: assume, executa e, se `work` falhar e a posse foi assumida aqui, chama `releaseUnused`;
  - motivo `work_on_other_machine` (PRECONDITION_FAILED), com mensagem que traz o nome da dona.

## Mini-tarefas

- [x] **02.1 — DAO da posse, nome da máquina e erro**
  - **Arquivos:** `packages/api/src/application/database/dao/workMachineDao.ts`, `src/infra/database/dao/machines/{claimOrCheckMachine,drizzleWorkMachineDao}.ts`, `src/application/services/machines/{machineName,machineErrorCatalog,workMachineLog}.ts` e `machineName.test.ts` (criar), `src/application/services/tasks/{taskErrors,taskErrorMessage}.ts`, `src/controllers/taskErrorMapper.ts`, `test/work-machine-claim.test.ts` (criar)
  - **Testes:** V-01c, V-01d, V-03e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-claim.test.ts` e `pnpm --dir packages/api exec vitest run src/application/services/machines` passam; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** o log emite `work_machine.claimed` quando a linha nasce.
- [x] **02.2 — Sessão e sucessão de conta conferem a posse ao inserir**
  - **Arquivos:** `src/infra/database/dao/terminal/{drizzleTerminalSessionDao,terminalSessionWrites,drizzleSessionSuccessionDao}.ts`, `test/work-machine-claim.test.ts`, `test/work-machine-insert-guards.test.ts` (criar)
  - **Testes:** V-01a, V-01b, V-02f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-claim.test.ts test/work-machine-insert-guards.test.ts test/session-succession-dao.test.ts test/terminal-open.test.ts test/terminal-session-choice.test.ts` passa
  - **Nota:** a chamada é a primeira instrução da transação, antes de travar sessão, para não haver impasse. Vale também para a reabertura (`relaunch`) de uma sessão que falhou. Uma chamada repetida com a mesma `requestKey` continua devolvendo a sessão existente. Sessão sem `hostId` (runtime `terminal`) não confere posse.
- [x] **02.3 — Plano, ciclo, publicação e guia conferem a posse ao inserir**
  - **Arquivos:** `src/infra/database/dao/plans/drizzlePlanRunDao.ts`, `dao/review/drizzleReviewCycleDao.ts`, `dao/publication/drizzlePublicationDao.ts`, `dao/drizzleManualTestGuideDao.ts`, `src/application/services/plan-run/planRunCreation.ts` se o tratamento de erro precisar, `test/work-machine-insert-guards.test.ts`
  - **Testes:** V-02g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-insert-guards.test.ts test/plan-run-dao.test.ts test/review-cycle-dao.test.ts test/publication-dao.test.ts test/manual-test-guide-dao.test.ts` passa
  - **Nota:** `PlanRunDao.restart` é um `UPDATE` que põe o plano para rodar com o `hostId` de quem chama, então também confere. A recusa não pode ser confundida com os conflitos de unicidade que esses DAOs já tratam.
- [x] **02.4 — Assumir antes de preparar a pasta e liberar se falhar**
  - **Arquivos:** `src/application/services/machines/workMachineClaims.ts` (criar), `src/controllers/{terminalSessionController,terminalControllerTypes}.ts`, `src/application/services/terminal/sessionLauncher.ts`, `src/application/services/publication/publicationService.ts`, `src/infra/{terminalComposition,publicationComposition}.ts`, `test/work-machine-claim-release.test.ts` (criar)
  - **Testes:** V-01e, V-01f, V-01g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-claim-release.test.ts test/terminal-open.test.ts test/terminal-open-guards.test.ts test/worktree-open.test.ts test/publication-start.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** só a abertura de sessão e a publicação mexem em pasta ou branch antes de inserir; plano e ciclos se resolvem pela conferência do DAO.

## Detalhes de implementação
Skills: `layered-backend`. Algoritmo: spec §16 "Iniciar execução" e DEC-01: `INSERT … ON CONFLICT DO NOTHING`, depois leitura com `FOR SHARE`. `releaseUnused` apaga a linha só se for desta máquina e o trabalho não tiver sessão, plano iniciado, ciclo, publicação ou guia, numa única transação que trava a linha.

### Arquivos relevantes
- `src/application/services/worktrees/worktreeErrorCatalog.ts`: formato do catálogo de erros.
- `src/application/services/worktrees/worktreeLog.ts`: formato do log.
- `test/session-succession-support.ts`, `test/worktree-support.ts`: montagem dos cenários.

### Arquivos afetados
- Testes existentes que usam `hostId` diferentes para o mesmo trabalho passam a ser recusados. Ajuste o cenário para uma dona só; não afrouxe a trava. Rode os que mudar.

### Decisões relacionadas
- DEC-01 (spec §17): a linha da posse é sempre a primeira travada.

## Premissas
- A spec cita seis pontos de inserção; reiniciar um plano entrou por ter o mesmo efeito.

## Testes atribuídos
Fronteira real: serviços e DAOs com Postgres de teste, duas conexões na corrida, git real nas pastas.
- [ ] V-01a: trabalho sem dona, `casa` abre a primeira sessão → `task_machines` com `casa`, versão 1, e a sessão criada
- [ ] V-01b: `casa` e `notebook` inserem ao mesmo tempo (a primeira transação fica aberta até a segunda estar esperando) → uma sessão no banco; a outra recebe `work_on_other_machine` com o nome da vencedora
- [ ] V-01c: `releaseUnused` com sessão, plano, ciclo, publicação ou guia existente (um caso para cada) → devolve falso e a dona fica
- [ ] V-01d: `releaseUnused` chamado por `notebook` quando a dona é `casa` → não apaga
- [ ] V-01e: abertura que falha ao preparar a worktree, em trabalho sem dona → erro original para a pessoa e nenhuma linha em `task_machines`
- [ ] V-01f: a mesma falha com uma sessão encerrada já existente na máquina → a dona continua
- [ ] V-01g: abertura em `notebook` com a dona `casa` → recusa antes da preparação; nenhuma worktree nem branch criada no clone de `notebook`
- [ ] V-02f: com dona `casa`, criar, reabrir e suceder sessão com `hostId` de `notebook`, direto no DAO → recusa e nenhuma sessão nova ou alterada
- [ ] V-02g: com dona `casa`, criar e reiniciar plano, criar ciclo (review, qa, regression), publicação e guia por `notebook`, direto no DAO → recusa em cada um e nenhuma linha criada ou alterada
- [ ] V-03e: `machineName("casa:ana", "notebook:ana")` → `casa`; `machineName("casa:ana", "casa:bia")` → `casa (ana)`

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `grep` por `insert(` nas seis tabelas de execução mostra `claimOrCheckMachine` em cada ponto.
- Typecheck dos pacotes alterados (e lint de `apps/web`, se alterado) sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com resultado, desvios. -->
- 02.1 (2026-12-24): contrato e DAO de posse, atomic claim/check, releaseUnused, nome, erro e log inicial. Teste de claim + machineName — passou; `pnpm --dir packages/api typecheck` — passou.
- 02.2 (2026-12-24): sessões e sucessões conferem a posse antes de inserir/alterar a sessão. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-claim.test.ts test/work-machine-insert-guards.test.ts test/session-succession-dao.test.ts test/terminal-open.test.ts test/terminal-session-choice.test.ts` — passou (5 arquivos, 17 testes).
- 02.3 (2026-12-24): plano (início e reinício), ciclo, publicação e guia conferem posse na transação. Testes direcionados — passou (5 arquivos, 14 testes); typecheck API — passou.
- 02.4 (2026-12-24): posse assumida antes da preparação de worktree/sessão e publicação; falha libera posse não usada. Testes direcionados — passou (5 arquivos, 33 testes); typecheck API — passou.
