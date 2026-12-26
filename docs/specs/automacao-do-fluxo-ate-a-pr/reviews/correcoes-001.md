# Correções da revisão 001

## Lote 1: autorização, guardas e validação

Os comandos rodam com `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts <arquivos>`.

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| B-2 | corrigido | `test/automation-router.test.ts`: V-02i com o controller real e duas máquinas; leitor, pessoa de fora e outra máquina recusados sem efeito; volta a passar quando a máquina é a certa | `test/automation-router.test.ts` → 5 de 5 passaram |
| B-1 | corrigido | `test/automation-criteria-start.test.ts`: V-08d, V-08e e V-08f com Postgres (chave repetida, não operadora, outra máquina, sessão alheia ou encerrada, automação ativa, chave de outro trabalho, falha só na gravação) | `test/automation-criteria-start.test.ts` → 8 de 8 passaram |
| B-4 | corrigido | `test/automation-start.test.ts` (V-02d, V-02e, V-02f), `test/automation-eligibility.test.ts` (V-02g) e `test/automation-controls.test.ts` (`update` com modelo fora do catálogo, base inválida ou vazia, Revisão nula e limite acima do máximo) | `test/automation-start.test.ts test/automation-eligibility.test.ts test/automation-controls.test.ts` → 41 de 41 passaram |
| B-3 | corrigido | `test/automation-step-guards.test.ts`: V-11e e V-11g com o passo real (posse, planejamento, tarefas ilegíveis, modelo fora do catálogo, outra máquina, pausa da operadora mantida, PR já aberta) | `test/automation-step-guards.test.ts` → 10 de 10 passaram |

### Defeitos encontrados e corrigidos durante o lote

- Com o clone vinculado e ainda não associado à máquina, a validação nova recusava a partida com "você ainda não vinculou o clone": o contexto do trabalho era lido antes da associação. Apareceu na V-14 (duas falhas seguidas). Teste: `automation-start.test.ts`, "V-02d starts with a linked clone not yet assigned to this machine", que falhou antes da correção.
- Com o modelo fora do catálogo na chegada da etapa, o motivo da pausa era o código `choice_invalid`. Agora é a mensagem do catálogo. Teste: V-11g.

### Verificação

| Comando | Resultado |
|---|---|
| Comando do lote (os 7 arquivos) | 7 arquivos, 78 testes passaram |
| `pnpm --dir packages/api typecheck` | exit 0 |
| Integração: automação, publicação, critérios, composição, avisos e exclusão (50 arquivos) | 213 passaram, 1 falhou (ver abaixo) |
| Unitários: `services/automation`, `services/publication`, `schemas/automation.test.ts` | 13 arquivos, 96 testes passaram |
| `e2e/automation.spec.ts` (V-14) | falhou 2 vezes pelo defeito do clone; passou depois da correção |
| `e2e/automation-direct.spec.ts` (V-15) | passou com o código final |

`packages/api` não tem script de lint. Nenhum arquivo de `apps/web` mudou neste lote.

### Para a operadora decidir (fora do lote 1, não corrigido)

- `test/task-publications-migration.test.ts` falha: o rollback da 0059 não remove `task_publications` porque a 0078, desta feature, criou uma chave estrangeira para ela. A revisão 001 não cita o ponto, e a Regressão vai encontrar a falha.
- Quando uma etapa não inicia porque o modelo saiu do catálogo, a automação já está nessa etapa. Por isso ela está travada para alteração, e a saída é cancelar ou o modelo voltar ao catálogo.
- Na Execução direta com critérios ainda pendentes, o botão "Automatizar até a PR" aparece porque o mesmo sinal serve ao cartão "Aprovar e automatizar". Enviar por ele é recusado com "Aprove os critérios de aceite antes de automatizar."

## Lote 2: condução, pausas, retomada e registros

`I` = `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts`; `U` = `pnpm --dir packages/api exec vitest run`.

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| B-5 | corrigido | `test/automation-retry-execution.test.ts`: V-05c, V-05d, V-08i e limite de uso no plano, com worker e serviços reais; na decisão pura, `retries: 1` pausa | `I test/automation-retry-execution.test.ts test/automation-retry-publication.test.ts` → 10 de 10 |
| B-7 | corrigido | `test/automation-retry-publication.test.ts`: V-05f pelo passo composto, com eventos reais, para código mudado, `unknown` e visto a partir da Publicação; "Retomar" libera mais uma repetição | `I test/automation-retry-publication.test.ts` → 5 de 5 |
| B-6 | corrigido | `automationDecision.test.ts`: V-01g na Regressão (limite 3 e limite 1) e quebra no limite de 1 | `U src/application/services/automation/automationDecision.test.ts` → 15 de 15 |
| B-8 | corrigido | `test/automation-pauses.test.ts` (V-04j) e `test/automation-controls-flow.test.ts` (V-05g), com o motor de revisão real; `automationStageDecision.test.ts` | `I test/automation-pauses.test.ts test/automation-controls-flow.test.ts` → 5 de 5 |
| B-9 | corrigido | `test/automation-direct-journey.test.ts`: V-08b e V-08h com o serviço real da revisão da execução | `I test/automation-direct-journey.test.ts test/execution-review-round-limit.test.ts` → 5 de 5 |
| B-11 | corrigido | `test/automation-worktree.test.ts`: publicação iniciada pelo passo grava `publication_id`, "Publicar de novo" mantém a pasta, e o id é recuperado pela chave | `I test/automation-worktree.test.ts` → 6 de 6 |
| B-10 | corrigido | `test/automation-pauses.test.ts`: um EV-29 por pausa, relevante, com `automationId` e motivo | `I test/automation-pauses.test.ts test/notification-relevance-automation.test.ts` → 3 de 3 |
| I-1 | corrigido | `automationDecision.test.ts`: QA, Regressão e Publicação abertos à mão são assumidos; `test/automation-controls-flow.test.ts` confere que não nasce segundo ciclo | `U src/application/services/automation/automationDecision.test.ts` → 15 de 15 |
| I-2 | corrigido | `automationStageDecision.test.ts` (Revisão parcial aceita), `automationExecutionDecision.test.ts` (plano concluído com tarefa aberta) e `test/automation-situation.test.ts` ("Falta: 04" lido do banco) | `U src/application/services/automation` → 64 de 64 |
| I-4 | corrigido | `test/automation-step-guards.test.ts`: recusa sem `fieldErrors` em português; `test/automation-step-failures.test.ts`: erro inesperado sem texto cru e motivo acima de 500 caracteres | `I test/automation-step-guards.test.ts` → 12 de 12 |
| I-3 | corrigido | `test/automation-journey-records.test.ts`: V-03e, os nove eventos com etapa, rodada, código e duração, sem conteúdo sensível; rodada em `retried` | `I test/automation-journey-records.test.ts` → 2 de 2 |

### O que mudou além dos locais listados

- O ciclo que falha passa a gravar `updatedAt` com a hora da falha, e não com o início do passo (`drizzleReviewCycleWorkerDao.ts`). Sem isso, um "Retomar" dado durante a rodada liberaria uma rodada extra sem pausar.
- Os eventos da automação usam o relógio da aplicação, o mesmo dos ciclos e do plano.
- "Retomar" com o plano já pausado retoma o plano em vez de mandar mensagem à sessão antiga. Sem isso, o worker podia agir entre a mudança da automação e a retomada do plano e deixar dois agentes na mesma pasta. Teste: `test/automation-retry-resumed-plan.test.ts`.
- Sessão interrompida pela própria operadora pausa como "Você parou a Execução", sem mensagem automática.
- Na Execução direta, a sessão encerrada ou que não abriu, com a revisão em aberto, pausa em vez de esperar sem fim. Uma sessão encerrada não volta pela automação: "Retomar" pausa de novo até existir uma sessão nova.
- A composição do passo repassa o `env` e as ferramentas do worker aos serviços das etapas.

### Casos antigos ajustados

- `automationDecision.test.ts`: o caso "regression fix below the limit" usava o estado `failed`, que é o defeito B-6. Agora usa `caveats`.
- `test/automation-direct-journey.test.ts`: a jornada usava o estado `completed`, que a revisão da execução não tem. Agora usa `implementing` e `approved`.

### Verificação

| Comando | Resultado |
|---|---|
| `U src/application/services/automation` | 9 arquivos, 64 testes passaram |
| `I` com os 10 arquivos do prompt do lote | 10 arquivos, 32 testes passaram |
| `pnpm --dir packages/api typecheck` | exit 0 |
| Unitários de `automation`, `review`, `plan-run`, `publication` e `execution-review` | 48 arquivos, 312 testes passaram (antes dos últimos ajustes na automação) |
| Integração de automação, revisão, QA, Regressão, revisão da execução, plano, publicação e worker | 570 testes, 569 passaram, 1 falhou (ver abaixo; antes dos últimos ajustes na automação) |
| Integração de automação, plano, limites de rodada e exclusão, com o código final | 42 arquivos, 168 testes passaram |
| `e2e/automation.spec.ts` (V-14) e `e2e/automation-direct.spec.ts` (V-15), num comando, com o código final | 2 de 2 passaram |

`packages/api` não tem script de lint. Nenhum arquivo de `apps/web` mudou neste lote.

### Para a operadora decidir (fora do lote 2, não corrigido)

- `test/execution-review-router.test.ts` (V-08g) falha: a feature passou a devolver `roundLimit` na revisão da execução e o caso não foi atualizado. A revisão 001 não cita o ponto, e a Regressão vai encontrar a falha.
- A falha do rollback da 0059, registrada no lote 1, continua aberta.

## Lote 3: testes que provam a condução

`I` = `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts`. Nenhum arquivo de produção mudou neste lote; só arquivos em `packages/api/test`.

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| B-12 | corrigido | Os arquivos do achado rodam com o passo, os serviços, os controllers e o Postgres reais; percursos com worker e agente roteirizado em `test/automation-{plan,pauses,retry,controls,guide,halts}-journey.test.ts`. IDs que faltavam: V-03d, V-04h, V-04i, V-05e, V-06f, V-06i, V-06j, V-06k e V-09f. Completados os que só cobriam parte: V-05c (`plan_waiting`), V-05d (limite na Revisão), V-05g (sessão encerrada), V-06g e V-06h (controllers reais), V-08g e V-08i | `grep` do achado → nenhuma saída. `I test/automation` → 35 arquivos, 159 passaram e 3 falhas esperadas (defeitos abaixo) |

### Cada caso falha com o defeito reintroduzido

Um defeito por vez no código de produção, restaurado em seguida (conferido por hash):

| Defeito reintroduzido | Casos que falharam |
|---|---|
| `sequence` não é reservada antes da chamada | V-07a (3), V-07c |
| Guarda lê o trabalho de outra máquina | V-11f |
| Pausa do sistema nunca é retomada sozinha | V-04h (2), V-04j (2) |
| Pausa da operadora é retomada sozinha | V-04h, V-06i |
| Opção de aceitar ressalvas ignorada | V-04i (limites 3 e 1) |
| Guia na fila ou em escrita não segura a volta | V-03d (3) |
| Início manual sempre aceito | V-06g |
| Início manual recusado com a automação pausada | V-06h |
| Duas repetições em vez de uma | V-05a, V-05b (2) |
| Pergunta não marca `needsAnswer` | V-05e |
| Pausar não pausa o plano | V-06j |
| Pausa sem aviso | V-09f |
| Limite de rodadas sem motivo próprio | V-04j |

### Como os casos ficaram

- O ID entrou no nome de cada caso reescrito. Os casos antigos continuam; `automation-step-guards` foi dividido com `automation-step-work`, e o caso da ordem dos critérios foi para `automation-criteria-order`, por causa do limite de 100 linhas.
- Parte dos casos semeia ciclos, rodadas e publicações no Postgres e roda o passo real, sem agente. A jornada direta (V-08g) é assim e encerra as sessões à mão; o percurso direto com agente é o `e2e/automation-direct.spec.ts`.
- Há três observadores que deixam a chamada real passar (`vi.spyOn`, na ordem dos critérios e em V-11f) e gatilhos no Postgres para provocar falhas no meio da volta.
- `test/automation-step-failures.test.ts` ainda usa uma situação fabricada. Ele não está na lista do achado.

### Verificação

| Comando | Resultado |
|---|---|
| `I test/automation` (depois da última mudança) | 35 arquivos, 159 passaram, 3 falhas esperadas |
| `pnpm --dir packages/api typecheck` | exit 0 |
| `pnpm --dir apps/web test:e2e e2e/automation.spec.ts e2e/automation-direct.spec.ts` | 2 de 2 passaram |

`packages/api` não tem script de lint.

### Defeitos novos revelados pelos testes (não corrigidos: o lote 3 não muda produção)

Cada um está num caso `it.fails`, que roda e passa enquanto o defeito existir. Quando for corrigido, o caso passa a falhar e deve virar `it`.

- **B-02, volta logo após a Execução.** A Revisão começa na mesma volta em que a Execução termina, antes de o guia de teste manual entrar na fila. Na volta seguinte os dois agentes rodam juntos na mesma pasta. O task_06 pede esperar uma volta depois do fim da etapa. Na rota direta não foi conferido. Caso: `automation-guide-journey.test.ts`, "V-03d known defect B-02".
- **P-7, sessão encerrada pela operadora.** Encerrar a sessão da Revisão ou da Regressão marca o ciclo como falha, e a automação repete a etapa abrindo outra sessão. A spec pede a pausa "Você parou <etapa>". Parar pelo botão da etapa funciona. QA usa o mesmo motor e não foi testado. Caso: `automation-halts-journey.test.ts`, "V-05g known defect P-7" (Revisão e Regressão).
- As falhas registradas nos lotes 1 e 2 (rollback da 0059 e `execution-review-router` V-08g) continuam abertas. Elas ficam fora de `test/automation` e não foram rodadas de novo neste lote.

## Lote 4: limites de arquivo, troca forçada e limpeza

`I` = `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts`.

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| M-2 | corrigido | `test/automation-transfer.test.ts`: troca forçada mantém código e motivo de cada pausa do sistema (`caveats` e mais 7), mantém quem pausou na pausa da operadora, pausa a automação em andamento uma única vez e não toca nas concluídas nem canceladas. 9 casos falhavam antes da correção | `I test/automation-transfer.test.ts` → 12 de 12 passaram |
| M-1 | corrigido | não se aplica (sem mudança de comportamento). Em `test/notification-relevance-waiting.test.ts` entraram os casos de rodada diferente, rodada ausente e ciclo ausente do EV-05, cuja consulta mudou de arquivo | `awk 'FNR==101{print FILENAME}'` nos 3 arquivos do achado → nenhuma saída (94, 81 e 97 linhas) |
| M-3 | corrigido | não se aplica | `grep -rnE "viewOf\(record: AutomationRecord\|AutomationSituationRows" packages/api/src` → nenhuma saída; `grep -n "automation_running" docs/specs/automacao-do-fluxo-ate-a-pr/spec.md` → 1 linha (364, §15) |

### Arquivos novos da divisão (M-1)

- `services/review/reviewedRoundRecorder.ts`: registro da rodada revisada, saído de `reviewStepTurn.ts`.
- `dao/issue-deletion/deletionGuardTriggers.ts`: gatilhos desligados na exclusão, saídos de `deletionPurge.ts`.
- `dao/notifications/reviewCycleRelevanceReads.ts`: relevância dos avisos de ciclo (EV-05, EV-10, EV-15), saída de `drizzleNotificationRelevanceDao.ts`.

### Verificação

| Comando | Resultado |
|---|---|
| Comando do lote (os 5 arquivos) | 5 arquivos, 19 testes passaram |
| `pnpm --dir packages/api typecheck` | exit 0 |
| `I test/automation test/work-transfer test/issue-deletion test/notification test/review- test/qa-cycle test/qa-round test/qa-review test/qa-start test/comprehension-issue-deletion` | 161 arquivos, 587 passaram, 3 falhas esperadas (os `it.fails` do lote 3) |
| Unitários de `services/review`, `services/automation`, `services/notifications` e `dao/issue-deletion` | 49 arquivos, 273 testes passaram |
| `pnpm --dir apps/web test:e2e e2e/work-transfer.spec.ts` (V-12) | 1 de 1 passou |

`packages/api` não tem script de lint. Nenhum arquivo de `apps/web` mudou neste lote. O e2e V-12 não tem automação ligada; a pausa na troca forçada está coberta só pelos testes de integração.

### Para a operadora decidir (fora do lote 4, não corrigido)

- `test/automation-start.test.ts` (criado nesta feature) tem 130 linhas, acima do limite de 100. O M-1 não o cita.
- Continuam abertos os itens dos lotes anteriores: os defeitos B-02 e P-7 (casos `it.fails`), o rollback da 0059 e o V-08g de `execution-review-router`. Os dois últimos ficam fora dos filtros acima e não foram rodados de novo.
