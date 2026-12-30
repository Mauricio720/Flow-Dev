# Correções da revisão 001

## Lote 1: integrador da base seguro (2026-12-29)

Os caminhos partem de `packages/api/`. Toda Conferência usa `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts`, abreviado como `vitest-int`.

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| B-2 | corrigido | `test/base-integrator-begin.test.ts`: falha de escrita no meio, com e sem conflito, deixa conteúdo, `HEAD` e `git status` iguais; restauração que também falha é dita no motivo. `test/base-integrator-guard.test.ts`: colisões com ignorados e edição do mesmo tamanho feita logo após um commit | `vitest-int test/base-integrator-begin.test.ts` → 7 passaram |
| B-1 | corrigido | `test/base-integrator-restore.test.ts`: arquivo novo, commit, troca de branch, `HEAD` solto, merge inacabado, arquivo que vira pasta e o inverso, regra de ignorados alterada e queda depois de mover a branch. `test/base-integrator-restore-limits.test.ts`: arquivo da base que casa com regra de ignorados, nada a desfazer e os casos em que `restore` devolve `false`. `test/regression-integration-recovery.test.ts`: queda depois de `complete`, `restore` falso no registro, na leitura da Regressão e na retomada | `vitest-int test/base-integrator-restore.test.ts test/regression-integration-recovery.test.ts` → 16 passaram |
| B-3 | corrigido | `test/base-integrator-check.test.ts`: caminhos com acento, espaço e só números. `test/base-integrator-complete.test.ts`: marcas nesses caminhos e em arquivo não rastreado; arquivo removido pela resolução é aceito; `=======` sozinho é aceito | `vitest-int test/base-integrator-check.test.ts test/base-integrator-complete.test.ts` → 15 passaram |
| I-1 | corrigido | `test/base-integrator-complete.test.ts`: commit próprio sem conflito e conflito em mudança pendente → merge sem o conteúdo pendente. O caso oposto (conflito no commit próprio, V-04i) está em `test/base-integrator-resolution.test.ts` | `vitest-int test/base-integrator-complete.test.ts` → 8 passaram |
| I-4 | corrigido | `test/base-integrator-begin.test.ts`: colisão que vem depois de 3.000 arquivos é recusada em menos de 2 s. `test/base-integrator-check.test.ts`: V-02f mede também a aplicação | `vitest-int test/base-integrator-begin.test.ts test/base-integrator-check.test.ts` → 14 passaram |
| M-1 | corrigido | `test/base-integrator-begin.test.ts` e `test/base-integrator-complete.test.ts`: merge com e sem identidade no repositório | `vitest-int test/base-integrator-begin.test.ts test/base-integrator-complete.test.ts` → 15 passaram |

### O que mudou além do pedido nos achados

- **Edição não percebida (ligada a B-2 e B-02):** o índice temporário era copiado sem a data do original, e o git podia não ver uma edição do mesmo tamanho feita logo após um commit. A aplicação então sobrescrevia essa edição. `gitWorkSnapshot.ts` passa a preservar a data; o teste "sees a same-size edit" falha sem isso.
- **Ignorados:** a colisão agora é procurada na árvore que será escrita e cobre também pasta no lugar de arquivo, arquivo no lugar de pasta e link ignorado.
- **Testes divididos** para respeitar o limite de 100 linhas: `base-integrator-scenarios`, `base-integrator-guard`, `base-integrator-resolution` e `base-integrator-restore-limits`. Nenhum caso anterior saiu.
- **Texto de integração abandonada:** passa a ser "A integração foi interrompida.", porque a frase anterior afirmava a restauração mesmo quando ela falhava.
- **Restauração falha:** o motivo entra no registro e substitui o motivo mostrado na Regressão com falha ou parada (`regressionCycleView.ts`).

### Verificação do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` | sem erros |
| Sete arquivos do comando do lote 1 | 50 passaram |
| Unitários de `src/infra` e dos serviços `review`, `worktrees`, `publication` e `automation` | 629 passaram |
| Integração de base, regressão, publicação, worktree, PRs, automação, revisão, QA e código do trabalho (136 arquivos) | 579 passaram, 1 falhou |
| `test/qa-cycle-actions.test.ts` sozinho (V-06b, a falha acima) | 5 passaram: instável |
| `pnpm --dir apps/web e2e:prepare` e, em um só comando, `e2e/base-conflicts.spec.ts` e `e2e/regression-cycle.spec.ts` | 2 passaram |

Sem mudança em `apps/web`. `packages/api` não tem script de lint.

### Fora deste lote

- V-12 passou nesta execução, mas a corrida descrita em B-7 continua no teste (lote 4).
- De M-5 (lote 5), saíram com a reescrita os itens de `gitBaseIntegrator.ts`, `gitTreeApplication.ts`, `gitIntegrationRefs.ts` e o `createMergeCommit`. `changedPaths`, em `gitResolutionCheck.ts`, segue com 4 parâmetros.
- `gitCodeFingerprint.ts` copia o índice do mesmo jeito que o snapshot antigo. Visto por leitura, sem teste; o arquivo não foi alterado.

## Lote 2: regras e contratos da integração (2026-12-29)

Os comandos abaixo rodam em `packages/api`. "integração" é `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts`; "unitário" é `pnpm --dir packages/api exec vitest run`.

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| B-5 | corrigido | `publication-opened-check.test.ts` e `worktree-remove-backups.test.ts` (V-10j, git real): apagam nos dois momentos; recusa e publicação bloqueada mantêm; falha só é registrada; integração em `resolving` mantém a cópia | integração `test/publication-opened-check.test.ts test/worktree-remove.test.ts test/worktree-remove-backups.test.ts` → 14 passaram |
| I-2 | corrigido | `worktree-base-start.test.ts` (V-01a com o clone em `development` e `origin/HEAD` em outra) e `worktree-base-start-fallback.test.ts` (branch ausente no GitHub parte do commit local) | integração `test/worktree-base-start.test.ts test/worktree-base-start-fallback.test.ts` → 9 passaram |
| I-3 | corrigido | `regressionIntegrationPrompt.test.ts` (V-06d): os blocos do pedido são aceitos pelos leitores reais, com pasta e sem pasta | unitário `src/application/services/review/cycleProfiles/regressionIntegrationPrompt.test.ts` → 5 passaram |
| M-6 | corrigido | `regression-integration-turn.test.ts`: outro caminho, outra pasta, relatório antigo e sem integração aberta são recusados com motivo; o atual passa | integração `test/regression-integration-turn.test.ts` → 6 passaram |
| I-7 | corrigido | `publication-base-check.test.ts`: base igual à branch, recusada pelo git, vazia e longa demais, sem conferir nem gravar; base válida confere uma vez | integração `test/publication-base-check.test.ts test/publication-start.test.ts` → 16 passaram |
| I-6 | corrigido | `pull-request-conflicts.test.ts` (V-09b, V-09i e V-09d com git real e remoto `github`): uma busca da base, um `fetch` para todos os PRs, nenhuma referência criada, falha parcial | integração `test/pull-request-conflicts.test.ts` → 8 passaram |
| I-5 | corrigido | `automation-base-conflict.test.ts` (V-08, Postgres): sem worktree, seguido de `current` ou `unavailable` não conta; o mais recente com worktree conta | integração `test/automation-situation.test.ts test/automation-base-conflict.test.ts` → 10 passaram |
| I-8 | corrigido | `regression-integration-steps.test.ts` (V-05u com worker, Postgres e git, e com dublês): sessão utilizável recebe o pedido; terminada, falha ao abrir ou outra conta abrem outra | integração `test/regression-integration-steps.test.ts` → 8 passaram |
| M-3 | corrigido | `regressionRules.test.ts` (V-05k): `executing` avança; `reviewing` dá erro | unitário `src/application/services/review/cycleProfiles/regressionRules.test.ts` → 7 passaram |
| M-2 | corrigido | `regression-integration-flow.test.ts` (eventos em `resolved` e `failed`, `backupRef` e `mergedTree` lidos do banco), `base-integration-duration.test.ts` (relógio controlado) e `worktree-base-start-view.test.ts` (`start` nasce encerrado) | integração `test/regression-integration-flow.test.ts test/worktree-base-start-view.test.ts test/base-integration-duration.test.ts` → 11 passaram |

### O que mudou além do pedido

- `discard` das cópias agora apaga em um só comando git e lança erro quando falha; quem chama registra.
- **PRs (I-6):** se algum PR não puder ser comparado, os conflitos já achados aparecem; se nenhum foi achado, a tela diz que não conferiu.
- **Abertura da worktree (I-2):** com a branch do clone ausente no GitHub e sem `flowbase`, o Flow Dev agora consulta o GitHub antes de partir do commit local, e grava o registro `start`.
- O roteiro do agente falso ganhou `valueFromPrompt`, para o e2e gravar o `etapa.md` com o nome do relatório da integração atual.
- A regra de sessão utilizável foi para `sessionReplacement.ts`, usada pelas ações e pelo passo de integração.

Expectativas de testes que já existiam e mudaram, sem retirar casos: V-05i passa a usar sessão terminada para exigir sessão nova; V-01a, V-01b e V-10f publicam a branch atual do clone, não `main` com `flowbase` gravado à mão; `base-integrator-begin` e `-guard` esperam `backupRef` e `mergedTree`; dublês ajustados às assinaturas novas. O caso V-01e original foi para `worktree-base-start-fallback.test.ts`.

### Verificação do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` | sem erros |
| Unitários dos serviços `review`, `publication`, `automation` e `worktrees` | 313 passaram |
| Unitários de `src/infra` | 319 passaram |
| Integração de base, regressão, publicação, worktree, PRs, automação, revisão, QA, código do trabalho e abertura de sessão (152 arquivos) | 677 passaram |
| `pnpm --dir apps/web typecheck` e `eslint` do roteiro alterado | sem erros |
| e2e dos 7 specs, em um só comando | 3 passaram (`base-conflicts`, `automation-direct`, `work-transfer`), 4 falharam |
| `regression-cycle` sozinho | passou: instável |
| `publication`, `automation` e `worktree-choice` sozinhos | falharam de novo (abaixo) |

`packages/api` não tem script de lint.

### e2e que falham e ficam para a operadora decidir

| Spec | O que não apareceu a tempo | Tempo no servidor |
|---|---|---|
| `publication` (V-12) | a conversa da sessão de publicação, em 10 s | `tasks.publication.start`: 10,7 s e 13,5 s |
| `worktree-choice` (V-W22) | a conversa da primeira sessão, em 10 s | `tasks.terminal.open`: 14,1 s |
| `automation` (V-14) | "PR aberta", em 15 s | a automação ainda abria etapas quando o prazo acabou (`stage_started` da Regressão: 17,5 s) |

Evidência, com `GIT_TRACE2` em `publication` e `worktree-choice`: cada git dura cerca de 1 ms, mas o `next-server` leva de 0,23 s a mais de 2 s para iniciar cada um, e a abertura da sessão dispara cerca de 50 em sequência. A máquina estava com carga 7 a 10 em 8 núcleos.

- `publication` e `automation`: o lote não acrescenta comando git ao caminho de `publication.start`.
- `worktree-choice`: o I-2 acrescenta cerca de 1 s (a consulta ao GitHub pedida pelo REQ-001). A abertura passaria dos 10 s mesmo sem isso.
- O relatório review-001 já registrava `publication` e `automation` falhando por demora. Nenhum timeout foi aumentado.

### Fora deste lote

- `reviewStepOpen.ts` segue com 101 linhas e um tipo importado dentro da linha (M-5, lote 5); o lote não aumentou o arquivo.
- `test/worktree-base-start.test.ts`, citado em M-5 com 113 linhas, ficou com 80 ao receber os casos do I-2.

## Lote 3: testes de migrations antigas (2026-12-29)

Os comandos abaixo rodam em `packages/api`. "integração" é `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts`.

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| B-4 | corrigido | Os 3 casos já existentes, em `task-publications-migration.test.ts` e `terminal-tracking-migration.test.ts` (MIG-a e MIG-e): falhavam antes e passam ao desfazer a 0079 primeiro e reaplicá-la no fim | integração `test/task-publications-migration.test.ts test/terminal-tracking-migration.test.ts` → 3 passaram |

Nenhuma asserção saiu e `drizzle/` não foi alterado neste lote.

### Verificação do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` | sem erros |
| integração dos 31 arquivos `test/*migration*.test.ts` | 86 passaram |
| integração `test/notification-alerts-dao.test.ts` (também aplica migration) | passou |

Sem e2e: o lote só muda testes, nenhum fluxo. `packages/api` não tem script de lint.

## Lote 4: testes atribuídos e a jornada V-12 (2026-12-29)

Os comandos abaixo rodam em `packages/api`. "integração" é `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts`.

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| B-6 | corrigido | task_05: `regression-integration-worker-{open,question,restore,restart,limit,rounds,second-round,access}.test.ts` (worker, Postgres e git). task_06: `publication-base-{integration,retry,warnings}`, `publication-opened-integration`, `pull-request-listing` e `regression-integration-worker-pull-request` (serviço, Postgres e git, API do GitHub dublê). task_07: `automationBaseConflict.test.ts` (V-08c e V-08e) e `automation-base-journey.test.ts` (V-08d, V-08f e V-08h) | laço dos IDs → nenhuma saída; integração `test/regression-integration test/regression-base test/publication-base test/publication-opened test/pull-request test/automation-base` → 28 arquivos, 109 passaram |
| B-7 | corrigido | o próprio V-12: `baseConflictSteps.ts` repete a conferência da rodada até ela se manter e espera as sessões encerrarem antes de recarregar e publicar | `pnpm --dir apps/web exec playwright test e2e/base-conflicts.spec.ts --repeat-each=3 --workers=1` → 3 passaram |

### Defeitos do produto revelados pelos testes, e corrigidos

| Caso | Defeito | Correção |
|---|---|---|
| V-05m | Reiniciar o serviço no meio da integração marcava a etapa como falha e desfazia a resolução | a sessão de integração órfã recebe um pedido para continuar e é retomada (`integrationRestart.ts`); nesse caso não sai o aviso de sessão interrompida. As outras etapas seguem como antes. Queda da própria sessão, limite de uso e retomada impossível continuam falhando e restaurando |
| V-05l | Quando a operadora perdia o trabalho, a pasta não era restaurada | a restauração usa a pasta de quem iniciou o ciclo, não a de quem tem o trabalho agora |

A falha inicial do V-05i era do relógio do teste, não do produto. O mundo de teste passou a usar o horário real.

### Sensibilidade dos testes (mutação desfeita em seguida)

| Regra removida | Resultado |
|---|---|
| restauração que devolve a pasta | 5 casos de `worker-restore` falham |
| recusa do conflito na publicação | V-07b, c, e, f e h falham |
| leitura do conflito pela automação | V-08h falha |

### Verificação do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` | sem erros |
| Integração de publicação, PRs, automação, regressão, ciclo de revisão, sessões e migrations relacionadas (122 arquivos) | 521 passaram |
| Integração `test/session test/work- test/plan-run` | 406 passaram, 5 já marcados como pulados |
| Unitários dos serviços `review`, `publication`, `automation`, `terminal` e `worktrees` (81 arquivos) | 560 passaram |
| `pnpm --dir apps/web typecheck` e `eslint` dos dois arquivos de e2e | sem erros |
| `pnpm --dir apps/web e2e:prepare` e a Conferência do B-7 | 3 passaram, cerca de 32 s cada |

Na primeira execução da Conferência do B-7, só com a correção da rodada, 1 passou e 2 falharam. Numa, a troca de aba fechou o diálogo de publicação depois de o servidor já ter recusado (1,1 s). Na outra, a primeira do servidor, o teste chegou aos 90 s com chamadas de 5 a 27 s. A espera pelo fim das sessões foi acrescentada depois disso. Nenhum timeout foi aumentado.

### Para saber

- Os testes antigos que usam dublês continuam na suíte, por pedido de manter os casos existentes. Os IDs agora também são provados pelos testes reais. O V-05d antigo repete o V-05a.
- Aviso de PR (BR-06): quando o trabalho já conflita com a base, um PR aberto depois de a base avançar pode aparecer também com o arquivo da base, mesmo sem tê-lo alterado. O código segue o texto da BR-06; visto no V-06d, sem mudança neste lote.
- A tela volta para a aba do fluxo quando uma sessão encerrada fecha, e isso fecha um diálogo aberto. É anterior a este trabalho; só o e2e foi ajustado.

## Lote 5: aviso na rodada e limpeza (2026-12-29)

"integração" é `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts`.

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| M-4 | corrigido | `BaseIntegrationSummary.test.tsx` (V-11h): `pullRequests` nulo mostra o texto; lista vazia não mostra nada. `regression-integration-view-pull-requests.test.ts` (Postgres): só chega nulo à tela quando a comparação foi tentada; sem worktree ou com a base não conferida chega vazio; PRs gravados chegam como estão | `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/BaseIntegrationSummary.test.tsx` → 7 passaram; integração `test/regression-integration-view` → 2 arquivos, 6 passaram |
| M-5 | corrigido | não se aplica | `wc -l` dos arquivos do achado → o maior tem 94; `grep -n "^ *//" apps/web/e2e/fixtures/baseConflictSteps.ts` → nenhuma saída; `pnpm --dir packages/api typecheck` → sem erros |

### O que mudou

- **M-4:** no banco, `pullRequests` nulo vale tanto para comparação que falhou quanto para comparação que não foi feita. A leitura da rodada (`drizzleReviewCycleView.ts`) entrega nulo só para trabalho com worktree e base conferida; nos demais, lista vazia. O banco não mudou, a publicação também não, e a decisão sobre trabalho sem worktree continua com a operadora.
- **M-5:** tipos de `reviewStepOpen.ts` em `reviewStepOpenTypes.ts`; `blockRound` recebe um objeto de opções; `changedPaths` recebe a entrada; auxiliares de `review-cycles-migration.test.ts` em `review-cycles-migration-support.ts`, sem asserção a menos; os dois comentários de `baseConflictSteps.ts` viraram os nomes `reloadAfterSessionsEnd` e `retryOnStageWhileSessionsCloseIt`. Os demais locais do achado já tinham saído nos lotes 1 a 4.

### Verificação do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` | sem erros |
| `pnpm --dir apps/web lint` | 0 erros, 1 aviso antigo em `useConversationScroll.ts` |
| Unitários dos serviços `review`, `publication`, `automation`, `worktrees`, `terminal` e de `src/infra` | 147 arquivos, 879 passaram |
| `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` | 203 arquivos, 1296 passaram |
| integração `test/regression test/review- test/base- test/publication-base test/publication-opened test/pull-request test/automation-base` | 100 arquivos, 380 passaram |
| integração `test/qa- test/automation test/execution-review` | 81 arquivos, 359 passaram |
| `pnpm --dir apps/web e2e:prepare` e os 5 e2e em um só comando | `base-conflicts` e `regression-cycle` passaram; `automation-direct`, `automation` e `publication` falharam |
| `automation-direct`, `automation` e `publication`, cada um sozinho | os três passaram: instáveis |

As três falhas do lote foram elementos que não apareceram a tempo, com a carga da máquina entre 8 e 14 em 8 núcleos. `packages/api` não tem script de lint.

### Fora deste lote

Passam dos limites do `code-standards.md` e não estão na lista do M-5:

- Mais de 3 parâmetros: `regressionStepTurn.ts` (`failAndRestore`), `workBaseRecorder.ts` (`open`), `gitMergeCalculation.ts` (`calculateMerge`), `gitCommands.ts` (`execute`), `test/base-integrator-check.test.ts` (`branchCommit`) e os construtores de `workBaseService.ts` e `pullRequestConflicts.ts`.
- `import()` dentro da linha em `test/base-integrator-check.test.ts`.
