---
status: completed
title: Avisos, worktree e troca de máquina
type: backend
complexity: high
---

# Task 04: Avisos, worktree e troca de máquina

## Visão geral
Ajusta o que está em volta das etapas para conviver com a automação: retém os avisos intermediários, cria o aviso de pausa, mantém a worktree depois da PR automática e trata a troca de máquina e a exclusão da Issue. Não depende do passo da automação: os testes semeiam a automação pronta.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- NÃO RODE A SUÍTE COMPLETA nem e2e fora da mini-tarefa 09.3. Rode só os testes citados, o typecheck e, em `apps/web`, o lint. A suíte completa é da etapa de Regressão.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-030: ENQUANTO a automação estiver em andamento, o sistema DEVE enviar sobre o trabalho só os avisos de pergunta, de pausa da automação e de PR aberta.
- REQ-031: QUANDO a automação abrir a PR, o sistema DEVE manter a worktree e o trabalho local abertos até "Remover worktree", inclusive depois de "Publicar de novo".
- B-05: a troca de máquina é recusada com a automação em andamento; pausada, ela acompanha o trabalho.
- B-10: excluir a Issue apaga a automação.
- Apoia REQ-029 (o aviso é emitido na task 06).
- Não muda (§9): PR que a automação não publicou continua removendo a worktree; sem automação, todos os avisos seguem como hoje.

## Interfaces
- **Consome (task 01):** `AutomationDao.findActive`, `automationRequestKey`, tabela `task_automations`, `automation-support.ts`.
- **Produz:**
  - Aviso `EV-29`: grupo `waiting`, assunto "a automação pausou", `refs: { automationId }`, ocorrência `${automationId}:${revision}` e o motivo em `detail`
  - `S/notifications/automationNotificationHold.ts`: `automationHolds(code: NotificationEventCode, running: boolean): boolean`
  - `AutomationDao.publicationOwner(input: { taskId: string; publicationId: string; requestKey: string }): Promise<{ automationId: string } | null>`
  - `TransferBlockerKind` ganha `"automation"`, com o rótulo "Automação em andamento"

## Mini-tarefas

- [x] **04.1 — EV-29 e retenção no gravador**
  - **Arquivos:** `S/notifications/{notificationCatalog,workNotificationRecorder}.ts`, `S/notifications/automationNotificationHold.ts` (criar), `I/workNotificationComposition.ts`, `S/notifications/{notificationCatalog,workNotificationRecorder}.test.ts`, `packages/api/test/automation-notification-hold.test.ts` (criar)
  - **Testes:** V-09a, V-09b, V-09c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/notifications/notificationCatalog.test.ts src/application/services/notifications/workNotificationRecorder.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-notification-hold.test.ts test/notification-recorder.test.ts` passam
- [x] **04.2 — Relevância do EV-29**
  - **Arquivos:** `S/notifications/notificationRelevanceWaiting.ts`, `I/database/dao/notifications/automationRelevanceReads.ts` (criar), `I/database/dao/notifications/drizzleNotificationRelevanceDao.ts`, `packages/api/test/notification-relevance-automation.test.ts` (criar)
  - **Testes:** V-09d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-relevance-automation.test.ts test/notification-relevance-waiting.test.ts` passa
- [x] **04.3 — Worktree mantida depois da PR automática**
  - **Arquivos:** `S/publication/publicationWorktreeCleanup.ts`, `application/database/dao/automationDao.ts`, `I/database/dao/automation/automationPublicationOwner.ts` (criar), `I/database/dao/automation/drizzleAutomationDao.ts`, `I/worktreeComposition.ts`, `packages/api/test/automation-worktree.test.ts` (criar)
  - **Testes:** V-10a, V-10b, V-10c, V-10d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-worktree.test.ts test/worktree-auto-removal.test.ts` passa
- [x] **04.4 — Troca de máquina e exclusão da Issue**
  - **Arquivos:** `S/machines/{transferTypes,transferCopy}.ts`, `I/database/dao/machines/{transferBlockersReader,transferStages}.ts`, `I/database/dao/issue-deletion/deletionPurge.ts` (se a ordem de exclusão exigir), `packages/api/test/automation-transfer.test.ts` e `packages/api/test/issue-deletion-automation.test.ts` (criar)
  - **Testes:** V-11a, V-11b, V-11c, V-11d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/automation-transfer.test.ts test/issue-deletion-automation.test.ts test/work-transfer-stages.test.ts test/work-transfer-blockers.test.ts test/issue-deletion-purge.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
S = `packages/api/src/application/services`, I = `packages/api/src/infra`. Caminhos sem prefixo são relativos a `packages/api/src`. Skill: `layered-backend`.

- Retenção (DEC-04): com automação `running`, o gravador aceita só EV-02, EV-11 e EV-29. Automação pausada não retém nada. Se a consulta falhar, grava como hoje; ela não pode cair no `catch` geral, que descarta o aviso.
- O gravador é usado no serviço de sessões e nos controllers. A consulta entra em `createWorkNotificationRecorderFor`, sem mudar quem o chama.
- **De quem é a PR:** a publicação pode terminar antes de `publication_id` ser gravado, se o serviço cair entre abrir a publicação e registrar o id. Ao reiniciar, o passo da publicação roda antes do da automação e a limpeza apagaria a worktree. Por isso `publicationOwner` reconhece a publicação por `publication_id` **ou** por `request_key` igual a `automationRequestKey` da automação com a `sequence` atual.
- "Publicar de novo" é uma publicação manual. A worktree fica se qualquer publicação aberta do trabalho foi de uma automação.
- Troca de máquina: a automação `running` entra em `READERS`. `moveStages` leva a automação ativa para a máquina nova, junto das outras etapas.
- A troca forçada (dona fora do ar) pode encontrar a automação `running`: ela passa a `paused` com `pause_code = work_changed` e o motivo da troca.
- `drizzleNotificationRelevanceDao.ts` já tem 100 linhas; a leitura nova fica em arquivo próprio, como `executionReviewRelevanceReads.ts`.

### Arquivos relevantes
- `packages/api/test/worktree-auto-removal.test.ts` e `publication-regression-support.ts`: publicação com git real em pasta temporária.
- `packages/api/test/work-transfer-support.ts` e `two-machines-support.ts`: duas identidades de máquina.
- `packages/api/test/issue-deletion-seed.ts`: exclusão com todos os registros do trabalho.

### Arquivos afetados
- `S/notifications/workNotificationRecorder.ts`, `S/publication/publicationWorktreeCleanup.ts`, `I/database/dao/machines/{transferBlockersReader,transferStages}.ts`.

### Decisões relacionadas
- DEC-04 (§17): retenção num só ponto; evento novo nasce retido.

## Premissas
- A spec não trata a troca forçada com a automação em andamento; aqui ela pausa por P-9, como as etapas que a troca forçada já interrompe.
- PR-03: o EV-22 (instruções de teste manual prontas) também é retido.

## Testes atribuídos
- [ ] V-09a: automação `running` e um evento de cada código do catálogo → só EV-02, EV-11 e EV-29 viram item no sino e entrega · gravador e Postgres
- [ ] V-09b: automação `paused`, `cancelled` ou `completed`, e trabalho sem automação → todos os códigos gravados como hoje · gravador e Postgres
- [ ] V-09c: a consulta da automação falha → o aviso é gravado como hoje; EV-29 tem grupo `waiting` e o assunto "a automação pausou" · gravador com DAO que falha; catálogo
- [ ] V-09d: EV-29 com a automação `paused` na mesma pausa → relevante; depois de retomar, cancelar ou concluir → não; dois registros da mesma pausa → um aviso; pausa seguinte → outro · Postgres
- [ ] V-10a: PR aberta pela automação → a pasta e a branch continuam no disco, o trabalho local segue aberto e a remoção pela operadora funciona · git real e Postgres
- [ ] V-10b: publicação com a chave derivada da automação e `publication_id` ainda nulo → a worktree também fica · git real e Postgres
- [ ] V-10c: "Publicar de novo" depois da PR automática → a worktree continua · git real e Postgres
- [ ] V-10d: PR aberta à mão sem automação, e com automação cancelada que não publicou → a worktree é removida, como hoje · git real e Postgres
- [ ] V-11a: trazer o trabalho com a automação `running` e a dona no ar → recusa que cita "Automação em andamento" · serviço e Postgres, duas máquinas
- [ ] V-11b: com a automação `paused` → a troca acontece, e `host_id` da automação é o da máquina nova · serviço e Postgres, duas máquinas
- [ ] V-11c: troca forçada com a automação `running` → automação `paused` com `work_changed` na máquina nova · serviço e Postgres, duas máquinas
- [ ] V-11d: excluir a Issue com automação, eventos e publicação ligada a ela → tudo apagado, sem violar chave estrangeira (B-10) · Postgres

## Critérios de sucesso
- As 4 mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e os 12 testes passando.
- Typecheck de `packages/api` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
- 04.2 — `vitest run --config vitest.integration.config.ts test/notification-relevance-automation.test.ts test/notification-relevance-waiting.test.ts`: passou (6 testes).
- 04.3 — `vitest run --config vitest.integration.config.ts test/automation-worktree.test.ts test/worktree-auto-removal.test.ts`: passou (8 testes; worktree e branch reais).
- 04.4 — `vitest run --config vitest.integration.config.ts test/automation-transfer.test.ts test/issue-deletion-automation.test.ts test/work-transfer-stages.test.ts test/work-transfer-blockers.test.ts test/issue-deletion-purge.test.ts`: passou (25 testes); `pnpm --dir packages/api typecheck`: passou.
- 04.1 — `pnpm --dir packages/api exec vitest run src/application/services/notifications/notificationCatalog.test.ts src/application/services/notifications/workNotificationRecorder.test.ts` e o gate de integração indicado: passaram (9 unitários, 3 integração).
