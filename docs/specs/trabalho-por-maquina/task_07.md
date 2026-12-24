---
status: completed
title: Contenção da máquina que perdeu a posse
type: backend
complexity: high
---

# Task 07: Contenção da máquina que perdeu a posse

## Visão geral
Cuida do caso em que a troca foi forçada e a máquina antiga volta com o agente ainda rodando: ela para o próprio agente, e nada do que ela tentar gravar altera o trabalho.

<critical>
- LEIA a spec (`spec.md`, nesta pasta), `AGENTS.md`, `.claude/rules/code-standards.md` e as skills indicadas em "Detalhes de implementação" antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados; concorrência sincronizada por transação, nunca por espera fixa.
- NÃO rode a suíte completa nem o e2e completo: isso é da etapa de Regressão. Rode só os testes citados aqui, os que cobrem diretamente os arquivos que você alterou, e o typecheck e o lint dos pacotes alterados (`packages/api` não tem script de lint). Não aumente `testTimeout` nem defina `TEST_DATABASE_URL`.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-019: QUANDO uma máquina que perdeu a posse voltar, DEVE parar os agentes dela nesse trabalho e ignorar documentos e resultados que ela tentar gravar.

## Interfaces
- **Consome:** `taskMachines`; `SessionHandleRegistry` (`ids`, `get`, `delete`), `RequestCancellation`; `WorkTransferDao.transfer` (task 06), que incrementa as `revision`.
- **Produz:** `OwnershipFenceStep` (`TickStep`, nome `ownership_fence`) e `OwnedSessionsDao.lostSessionIds({ sessionIds, hostId }): Promise<string[]>`, com as sessões finais ou de trabalho de outra dona.

## Mini-tarefas

- [x] **07.1 — Passo que abandona agentes sem posse**
  - **Arquivos:** `packages/api/src/application/services/terminal/ownershipFenceStep.ts`, `src/application/database/dao/ownedSessionsDao.ts`, `src/infra/database/dao/machines/drizzleOwnedSessionsDao.ts` (criar), `src/infra/sessionWorkerComposition.ts`, `test/work-machine-fence.test.ts` (criar)
  - **Testes:** V-07a, V-07d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-fence.test.ts test/session-controls.test.ts test/session-recovery.test.ts test/session-shutdown.test.ts` passa
  - **Nota:** é o primeiro passo depois do sinal de vida. Tire a sessão do registro antes de abandonar o agente, para a saída dele não virar "interrompida". Cancele os pedidos em memória. Log `work_machine.fenced`.
- [x] **07.2 — Gravações atrasadas da máquina antiga são ignoradas**
  - **Arquivos:** `src/infra/database/dao/artifacts/drizzleArtifactCaptureDao.ts`, `test/work-machine-late-writes.test.ts` (criar)
  - **Testes:** V-07b, V-07c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-late-writes.test.ts test/artifact-capture.test.ts test/artifact-capture-flow.test.ts test/plan-capture.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** a captura confere a posse dentro da transação de `withCaptureLock` e devolve `null`, como já faz para sessão inexistente. Trabalho sem linha de posse continua capturando.

## Detalhes de implementação
Skills: `layered-backend`. Fluxo: spec §16 "Máquina antiga que volta". Se V-07c mostrar uma gravação que não confere `revision`, acrescente a conferência nesse DAO e registre o desvio.

### Arquivos relevantes
- `src/application/services/terminal/orphanRecovery.ts`: passo parecido, com suas dependências.
- `test/session-worker-support.ts`: `workerWorld`, `restartedWorker`, `cycle`.

### Decisões relacionadas
- DEC-04 (spec §17): entre a queda e a volta, o agente antigo ainda altera arquivos no disco dele; isso é aceito e avisado na tela.

## Premissas
Nenhuma.

## Testes atribuídos
Fronteira real: worker de `casa` com Postgres de teste; agente roteirizado que continua vivo durante a troca.
- [x] V-07a: troca forçada com agente vivo em `casa`; no ciclo seguinte do worker de `casa` → agente abandonado, sessão continua encerrada com a nota da troca, sem nota de interrupção nem aviso novo
- [x] V-07b: `casa` tenta capturar um documento depois da troca → nenhuma versão nova; em trabalho da própria `casa` → versão criada
- [x] V-07c: transições de `casa` com a `revision` anterior à troca em plano, ciclo, publicação e guia → nenhuma altera o registro
- [x] V-07d: outro trabalho de `casa` com agente rodando no mesmo ciclo → o agente continua

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Depois da volta de `casa`, o registro de agentes dela não tem sessão do trabalho trazido.
- Typecheck dos pacotes alterados (e lint de `apps/web`, se alterado) sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com resultado, desvios. -->
- 07.1 (2026-12-24): `OwnershipFenceStep` é o primeiro passo depois do sinal de vida; tira do registro, abandona o agente e cancela os pedidos. `vitest ... test/work-machine-fence.test.ts test/session-controls.test.ts test/session-recovery.test.ts test/session-shutdown.test.ts` — passou (4 arquivos, 12 testes); typecheck API — sem erros.
- 07.2 (2026-12-24): a captura, dentro da transação de `withCaptureLock`, devolve `null` quando o trabalho tem dona diferente da máquina da sessão; sessão sem `host_id` (terminal antigo) e trabalho sem posse continuam capturando. A leitura da posse não trava a linha, para não cruzar a ordem de travas da troca. V-07c passou sem mudar DAO: plano, ciclo, publicação e guia já conferem `revision`. `vitest ... test/work-machine-late-writes.test.ts test/artifact-capture.test.ts test/artifact-capture-flow.test.ts test/plan-capture.test.ts` — passou (4 arquivos, 19 testes); typecheck API — sem erros.
