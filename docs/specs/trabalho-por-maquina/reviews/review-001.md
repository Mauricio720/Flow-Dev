---
title: "Revisão de conformidade 001: Um trabalho por máquina, com troca explícita"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 4
---

# Revisão de conformidade 001: Um trabalho por máquina, com troca explícita

> **Data:** 2026-12-24 · **Escopo:** feature inteira (tasks 01 a 08, mudanças não commitadas) · **Intervalo:** `e3f3885...` árvore de trabalho
> **Spec:** `docs/specs/trabalho-por-maquina/spec.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `software-testing`, `e2e-environment`

## Veredito: REPROVADO

A troca de máquina, a contenção da antiga, o git e as telas estão conformes. A trava, porém, falta em duas ações da seção 7 (agir na Revisão e responder perguntas), uma leitura quebra fora da dona e outra passou a mostrar o nome da conta de IA a quem só lê. Os testes que pegariam isso não existem ou não passam pelas rotas, embora as tasks 01 a 03 estejam `completed`.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 5 | 3 | 4 | 2 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `tasks_status.py docs/specs/trabalho-por-maquina` | 8/8 tarefas, 29/29 mini-tarefas, validação OK | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 3 arquivos longos confirmados (M-2); 4 avisos de "placeholder" são a palavra "todo" | — |
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 0 erros, 1 aviso em `useConversationScroll.ts:10` (não alterado) | ✅ |
| API integração, 34 arquivos criados ou alterados (`vitest.integration.config.ts`) | exit 0 · 127 passed | ✅ |
| API integração, 20 arquivos existentes que cobrem o código alterado | exit 0 · 91 passed | ✅ |
| API unidade, 12 arquivos (máquinas, worktrees, git, projetos) | exit 0 · 71 passed | ✅ |
| Web unidade, 13 arquivos | exit 0 · 103 passed | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 · banco migrado até a 0075 | ✅ |
| `test:e2e` `work-transfer`, `worktree-choice`, `publication` e `regression-cycle`, um arquivo por vez | exit 0 · 1 passed em cada, nenhum pulado | ✅ |
| `test:e2e session-conversation.spec.ts` (4 testes em paralelo) | exit 1 · 4 failed, todos por estourar 30 s | ❌ (preexistente) |
| Os mesmos 4 testes, um por vez com `-g` | exit 0 · 1 passed em cada | ✅ |
| Experimento: `git fetch <remoto> refs/heads/X:refs/remotes/<remoto>/X` com a branch reescrita | `[rejected] (non-fast-forward)`, exit 1 | ❌ (I-2) |
| Experimento: `git ls-remote` por HTTPS sem credencial | `could not read Username for …`, exit 128 | ❌ (M-1) |

A suíte completa e o e2e completo não rodaram: ficam para a Regressão. `packages/api` não tem script de lint. B-1 a B-4 e I-1 foram confirmados pela leitura do caminho completo no código, não por um teste, porque esta revisão não cria arquivos de teste.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001, REQ-002, NFR-01 | 🟡 | `claimOrCheckMachine` nas transações de sessão, sucessão, plano, ciclo, publicação e guia; falta a prova da corrida (B-5) |
| REQ-003 | 🟡 | Liberação implementada; V-01e só com dublês, V-01f ausente (B-5) |
| REQ-004 | ❌ | Agir na Revisão (B-1) e responder pergunta ou permissão (B-2) sem trava; anexo recusado sem o nome (I-1) |
| REQ-005 | ❌ | `executionReview.get` falha fora da dona (B-3) |
| REQ-006 | ✅ | `WorkMachineNotice`; V-11b a V-11d |
| REQ-007, REQ-008 | 🟡 | Interromper, encerrar e Telegram usam a autorização sem trava, como em DEC-02; faltam V-03b e V-03c (B-5) |
| REQ-009 a REQ-011 | ✅ | V-05a a V-05l, V-11e a V-11k |
| REQ-012, REQ-014, REQ-020 | ✅ | V-04a a V-04h; nenhum `reset`, `--force` ou `stash` |
| REQ-013 | 🟡 | Recusa sem mudar a dona; motivo errado sem credencial (M-1) |
| REQ-015 | 🟡 | Divergência local recusada; branch reescrita no GitHub vira "falha do git" (I-2) |
| REQ-016 a REQ-018, REQ-021, REQ-022 | ✅ | `transferStages.ts`, transação com `FOR UPDATE`; V-05e a V-05g, V-06a a V-06j |
| REQ-019 | ✅ | `OwnershipFenceStep` e guarda na captura; V-07a a V-07d |
| REQ-023, REQ-024 | ✅ | V-08a a V-08d |
| REQ-025 a REQ-027 | ✅ | V-09a a V-09g; abertura automática sempre com `acceptHeadBase: false` |
| REQ-028, REQ-029 | 🟡 | O SQL da 0075 segue a seção 14; V-10a a V-10f ausentes (B-5) |
| NFR-02 | ✅ | V-04j |
| NFR-03 | 🟡 | Nenhuma URL exposta; classificação incompleta (M-1) |
| NFR-04 | ✅ | V-11k |
| US-01 | ❌ | Cenário 3 falha para agir na Revisão e responder perguntas |
| US-02, US-03 | 🟡 | Jornada passa no e2e; I-2 atinge a volta a uma máquina antiga |
| US-04, US-05 | ✅ | V-08, V-09 |
| B-01 a B-04, B-06 a B-09, B-11, B-12 | ✅ | V-05, V-06, V-08, V-11i |
| B-05 | 🟡 | Falha se a branch foi reescrita no GitHub (I-2) |
| B-10 | 🟡 | A releitura periódica existe em `useWorkDetail.ts`; falta V-02i e a Revisão não recusa (B-1) |
| §9 "não muda" | ✅ | Dona e sem dona sem aviso; branch local não consulta a rede; reinício e exclusão mantidos. V-02h e V-03f não existem (B-5) |
| DEC-01, DEC-03 a DEC-06 | ✅ | Conferidas no código |
| DEC-02 | ❌ | Composição da Revisão e das respostas do lado errado (B-1, B-2) |
| §19 logs | 🟡 | Ação sempre `operate`; posse assumida no DAO sem log (I-3) |
| §20 `MIGRATION.md` | 🟡 | Falta o passo de encerrar as sessões (M-3) |
| Fora de escopo | ⛔ | `workAccounts.get` aberto a quem só lê, não pedido (B-4) |
| V-01 | 🟡 | V-01c parcial, V-01e oco; faltam V-01a, V-01b, V-01f, V-01g; V-01d só dentro de V-01c |
| V-02 | ❌ | V-02a, V-02b, V-02e, V-02f, V-02g parciais ou ocos; faltam V-02c, V-02d, V-02h, V-02i |
| V-03 | 🟡 | V-03a e V-03g só na função pura; faltam V-03b, V-03c, V-03f |
| V-04 a V-09, V-11, V-12 | ✅ | Testes passando; V-04k e V-04l cobertos por V-04a e V-04b |
| V-10 | ❌ | Só V-10g, sem dados, e V-10h |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`code-standards.md`, "File Size") | ❌ | Três arquivos de teste (M-2) |
| Sem comentários, funções ≤ 30 linhas, até 3 parâmetros | ✅ | |
| Camadas de backend (`layered-backend`) | ✅ | Contratos em `application/`, implementação em `infra/` |
| Rotas e erros tRPC (`trpc-nextjs`) | ✅ | Motivos traduzidos em `taskErrorMapper.ts`; a rota HTTP de anexos é I-1 |
| Local dos arquivos de frontend (`nextjs-folder-structure`) | ✅ | |
| Testes com efeito observável (`software-testing`) | ❌ | B-5 |
| Sem dependências novas, sem testes desligados | ✅ | |

## Achados

### B-1 (Bloqueante) — Agir na Revisão não confere a máquina dona
- **Onde:**
  - `packages/api/src/infra/reviewComposition.ts:53` — `authorization: overrides.authorization ?? createWorkAuthorization(database)`
  - `packages/api/src/controllers/reviewCycleController.ts:38` — `request` usa essa autorização
- **Contra:** REQ-004, seção 7 ("Iniciar Revisão, QA e Regressão e agir nos ciclos"), DEC-02, V-02c · task_03 · 03.2
- **Problema:** de outra máquina, a operadora consegue corrigir, aceitar, parar ou refazer um ciclo de Revisão. Iniciar só é recusado mais tarde, na inserção do ciclo. QA e Regressão estão corretos.
- **Correção esperada:** `start` e `request` da Revisão recusam com `work_on_other_machine` e o nome da dona, antes de qualquer efeito, como em `qaComposition` e `regressionComposition`.
- **Teste de regressão:** V-02c, pelo router: iniciar e agir em Revisão, QA e Regressão a partir de `notebook` com dona `casa`; recusa e linha do ciclo inalterada.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-cycle-actions.test.ts` → passa, e falha se a composição voltar a `createWorkAuthorization`.

### B-2 (Bloqueante) — Responder pergunta ou permissão não confere a máquina dona
- **Onde:**
  - `packages/api/src/infra/sessionInteractionComposition.ts:54` — `new SessionRequestController({ control, requests, … })`, com `control` em vez de `machineControl`
- **Contra:** REQ-004, seção 7, DEC-02, V-02a · task_03 · 03.1
- **Problema:** só a tela esconde a resposta. Uma chamada direta, ou uma página aberta antes da troca, responde de outra máquina. NFR-01 diz que esconder o botão não conta como proteção.
- **Correção esperada:** pela web, responder e decidir permissão recusam fora da dona. O Telegram (`notificationComposition.ts:68`, com `machineBound: false`) continua aceito.
- **Teste de regressão:** casos de responder e de permissão em V-02a, com a pergunta ainda pendente depois da recusa; e V-03c para o Telegram.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-session-actions.test.ts test/session-answer.test.ts test/session-decision.test.ts test/telegram-answer-callback.test.ts` → passa.

### B-3 (Bloqueante) — Ler a revisão da execução falha fora da dona
- **Onde:**
  - `packages/api/src/infra/executionReviewComposition.ts:21` — a autorização com trava também vai para o `ExecutionReviewReader`
  - `packages/api/src/application/services/execution-review/executionReviewReader.ts:43` — só `session_control_denied` vira "não pode decidir"; `work_on_other_machine` é relançado
- **Contra:** REQ-005, seção 7 ("Ver … relatórios": permitida), V-03a · task_03 · 03.1
- **Problema:** a operadora que abre em `notebook` um trabalho de `casa` com revisão da execução recebe erro no lugar das rodadas. Quem só lê consegue ver; a operadora, não.
- **Correção esperada:** a leitura responde com as rodadas e `actions: []`; aceitar e orientar continuam recusados. Ler não gera `work_machine.refused`.
- **Teste de regressão:** `executionReview.get` pela operadora em `notebook`, com dona `casa` → rodadas presentes e `actions: []`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-router.test.ts test/work-machine-session-actions.test.ts` → passa.

### B-4 (Bloqueante) — Quem só lê o trabalho passou a ver a conta de IA da operadora
- **Onde:**
  - `packages/api/src/application/services/agent-accounts/workAccountService.ts:21` — `get` trocou `requireOperator` por `requireReader`
  - `packages/api/src/application/services/agent-accounts/workAccountService.ts:59` — usa `requireRead` quando ele existe, como em produção
  - `packages/api/src/application/services/agent-accounts/workAccountChoiceView.ts:10` — a resposta traz `accountId`, `label` e `status`
- **Contra:** seção 4 (não pedido) e `docs/specs/contas-de-assinatura-por-trabalho/spec.md:39` e `:117` ("Não vê as contas de outras pessoas") · task_03 · 03.3
- **Problema:** antes, só a operadora lia as escolhas. Agora, qualquer pessoa com acesso ao repositório recebe o nome da conta. O teste `work-accounts-router.test.ts:39` ainda passa porque o dublê dele não tem `requireRead` e cai no caminho antigo.
- **Correção esperada:** a operadora lê as escolhas em qualquer máquina, sem a trava; quem só lê volta a receber `FORBIDDEN`. O caminho alternativo de `requireReader` some.
- **Teste de regressão:** com a composição real, `get` da operadora em `notebook` com dona `casa` responde; `get` de quem só lê → `FORBIDDEN`; `set` da operadora em `notebook` → `work_on_other_machine`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-accounts-router.test.ts test/work-machine-planning-accounts.test.ts` → passa.

### B-5 (Bloqueante) — Testes atribuídos às tasks 01 a 03 ausentes ou ocos
- **Onde (ausentes):**
  - V-01a, V-01b (corrida com duas conexões), V-01f, V-01g
  - V-02c, V-02d, V-02h, V-02i
  - V-03b, V-03c, V-03f
  - V-10a a V-10f
- **Onde (ocos ou parciais):**
  - `packages/api/test/work-machine-claim-release.test.ts:5` — V-01e só com dublês, sem Postgres nem git
  - `packages/api/test/work-machine-claim.test.ts:9` — V-01c sem os casos com sessão, plano, ciclo, publicação e guia
  - `packages/api/test/work-machine-session-actions.test.ts:12` — V-02a só cobre enviar mensagem
  - `packages/api/test/work-machine-stage-actions.test.ts:11` e `packages/api/test/work-machine-planning-accounts.test.ts:11` — V-02b e V-02e instanciam `MachineBoundAuthorization` direto, sem routers nem composições
  - `packages/api/test/work-machine-insert-guards.test.ts:16` — V-02f sem reabrir nem suceder
  - `packages/api/test/work-machine-insert-guards.test.ts:27` — V-02g sem criar e reiniciar plano e sem QA e Regressão; a asserção final olha as sessões, não as tabelas em questão
  - `packages/api/test/work-machine-read.test.ts:5` e `:11` — V-03a e V-03g só na função `machineView`, sem ler pelo router
  - `packages/api/test/work-machines-migration.test.ts:8` — V-10g sem linhas; não prova qual pasta sobra
- **Contra:** seções 22 a 24, matriz V-01, V-02, V-03 e V-10; `software-testing` · task_01 · 01.1; task_02 · 02.1 a 02.4; task_03 · 03.1 a 03.4
- **Problema:** a spec aponta "alguma ação sem a trava" como risco principal e V-02 como a mitigação. Sem esses casos, B-1 a B-4 passaram com tudo verde. A corrida entre máquinas e o preenchimento da migration também estão sem prova.
- **Correção esperada:** cada caso existe com o ID no nome, passa pelo router ou composição real com duas máquinas e verifica o efeito no banco. A corrida usa duas conexões com transação aberta, sem espera fixa.
- **Teste de regressão:** os próprios casos. Remover a trava de uma composição deve fazer falhar o caso correspondente.
- **Conferência:** `cd packages/api && for id in V-01a V-01b V-01f V-01g V-02c V-02d V-02h V-02i V-03b V-03c V-03f V-10a V-10b V-10c V-10d V-10e V-10f; do grep -qE "\b$id\b" test/work-machine*.test.ts || echo "falta $id"; done` → nenhuma saída; e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine` → passa.

### I-1 (Importante) — Anexo recusado sem dizer a máquina
- **Onde:**
  - `apps/web/src/lib/http/terminalAttachmentRoute.ts:9` — `FAILURE_STATUS` não tem `work_on_other_machine`, que vira 503
  - `packages/api/src/controllers/terminalAttachmentController.ts:12` — `attachmentFailureOf` descarta a mensagem e o nome
- **Contra:** REQ-004 ("com o nome da dona"), seção 15 (PRECONDITION_FAILED), V-02a · task_03 · 03.1
- **Problema:** o envio é recusado, mas como indisponibilidade do serviço e com texto genérico. A pessoa tende a tentar de novo.
- **Correção esperada:** status 412, motivo `work_on_other_machine` e mensagem com o nome da dona.
- **Teste de regressão:** caso de anexo pela rota HTTP em V-02a, verificando status, motivo, nome e nenhum anexo gravado.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/terminal-attachment-routes.test.ts` → passa com o caso novo.

### I-2 (Importante) — Branch reescrita no GitHub vira falha do git sem saída
- **Onde:**
  - `packages/api/src/infra/worktrees/gitRemoteBranchReader.ts:30` — refspec `refs/heads/X:refs/remotes/R/X` sem `+`
- **Contra:** REQ-015, US-02, B-05 · task_04 · 04.1
- **Problema:** se a branch foi reescrita com push forçado e a máquina tem a referência antiga, o git rejeita a busca. A pessoa lê "falha do git" em vez da divergência com a pasta, e tentar de novo nunca resolve.
- **Correção esperada:** a busca atualiza a referência remota mesmo reescrita. A branch local e os arquivos não mudam, e a tabela da seção 7 decide: sem branch local, cria; divergente, recusa e mostra a pasta. A proibição de `--force` protege a branch e os arquivos da pessoa, não a referência remota.
- **Teste de regressão:** git real com a referência antiga e a branch reescrita no bare: sem branch local → worktree na ponta nova; com branch local → `machine_branch_diverged` com a pasta e arquivos intactos.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/remote-branch-reader.test.ts test/worktree-transfer-existing.test.ts` → passa com os casos novos.

### I-3 (Importante) — Logs da posse incompletos
- **Onde:**
  - `packages/api/src/application/services/machines/machineBoundAuthorization.ts:19` — `options.action ?? "operate"`; nenhum chamador de produção informa a ação
  - `packages/api/src/infra/database/dao/plans/drizzlePlanRunDao.ts:27` e `:38`, `packages/api/src/infra/database/dao/review/drizzleReviewCycleDao.ts:43`, `packages/api/src/infra/database/dao/drizzleManualTestGuideDao.ts:14` — a posse pode nascer aqui sem `work_machine.claimed`
- **Contra:** seção 19 · task_02 · 02.3; task_03 · 03.1
- **Problema:** o log de recusa não diz o que foi tentado, e a posse assumida ao iniciar um plano ou ciclo não deixa registro.
- **Correção esperada:** `refused` traz a ação real; toda posse nova gera um `claimed`, só depois de a transação confirmar.
- **Teste de regressão:** recusa de duas ações diferentes registra nomes diferentes; iniciar um plano em trabalho sem dona registra `claimed` uma vez; repetir não registra.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine` → passa com esses casos.

### M-1 (Menor) — Falta de credencial por HTTPS classificada como falha do git
- **Onde:**
  - `packages/api/src/infra/worktrees/gitRemoteFailure.ts:8`
- **Contra:** NFR-03, REQ-013 · task_04 · 04.1
- **Problema:** sem credencial, o git responde "could not read Username"; repositório sem acesso responde "Repository not found". Os dois viram "falha do git", e não "sem permissão".
- **Correção esperada:** as duas respostas viram `no_permission`, sem expor a URL.
- **Teste de regressão:** os dois textos em `gitRemoteFailure.test.ts`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/infra/worktrees/gitRemoteFailure.test.ts` → passa.

### M-2 (Menor) — Arquivos acima de 100 linhas
- **Onde:**
  - `packages/api/test/session-open-remote-branch.test.ts` — 101
  - `packages/api/test/publication-support.ts` — 102 (tinha 100)
  - `packages/api/test/work-closed.test.ts` — 103 (tinha 100)
- **Contra:** `.agents/rules/code-standards.md`, "File Size" · task_03 · 03.2; task_05 · 05.1
- **Problema:** passam do limite do projeto.
- **Correção esperada:** até 100 linhas cada, sem perder casos.
- **Teste de regressão:** não se aplica.
- **Conferência:** `cd packages/api && wc -l test/session-open-remote-branch.test.ts test/publication-support.ts test/work-closed.test.ts` → todos ≤ 100.

### M-3 (Menor) — Spec e `MIGRATION.md` sem o que mudou na implementação
- **Onde:**
  - `docs/specs/trabalho-por-maquina/spec.md`, seção 16 — não diz que a troca também limpa as sessões do ciclo, aumenta `attempt` e atualiza `stepStartedAt` (`transferStages.ts:24` e `:44`), que um ciclo com ressalvas e ação pendente perde só a ação, nem que o plano forçado fica pausado por quem trouxe o trabalho
  - `docs/specs/trabalho-por-maquina/spec.md`, REQ-027 — a caixa de aceite também aparece depois de uma abertura recusada
  - `packages/api/drizzle/MIGRATION.md:32` — falta "encerrar as sessões" antes de parar as instâncias
- **Contra:** seção 24 ("Spec atualizada com o que mudar"; ordem da seção 20) · task_01 · 01.1; task_05 · 05.2; task_06 · 06.4 e 06.6
- **Problema:** os desvios estão só no registro das tarefas.
- **Correção esperada:** seção 16, REQ-027 e histórico da spec atualizados; passo incluído em `MIGRATION.md`.
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -n "attempt" docs/specs/trabalho-por-maquina/spec.md; grep -in "end .*sessions" packages/api/drizzle/MIGRATION.md` → uma linha ou mais em cada.

### M-4 (Menor) — Duplicação e parâmetro sem uso
- **Onde:**
  - `packages/api/src/application/services/projects/localCheckoutService.ts` — `findForMachine` repete `VerifiedCheckoutReader.find`; `pickFolder` chama `requireProject` duas vezes
  - `packages/api/src/infra/publicationStageComposition.ts:36` — `createWorktreeRemovalService` recebe `hostId` e não usa
  - `packages/api/src/infra/reviewComposition.ts:48` — recalcula o `hostId` da linha 44
- **Contra:** clareza e reúso · task_01 · 01.3; task_03 · 03.2
- **Problema:** duas regras de leitura da pasta podem divergir; o parâmetro sugere um efeito que não existe.
- **Correção esperada:** uma só leitura da pasta, sem parâmetro ocioso nem cálculo repetido, com o mesmo comportamento.
- **Teste de regressão:** não se aplica; os testes de pasta existentes continuam passando.
- **Conferência:** `pnpm --dir packages/api typecheck && pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/local-checkout-machines.test.ts` → passa.

## O que depende de você
- **Verificação manual, depois das correções:** duas máquinas físicas no mesmo banco, com credencial real do GitHub: trazer um trabalho com commits enviados; depois, desligar a rede da dona com um agente rodando, forçar a troca após 2 minutos e conferir que o agente antigo para quando a rede volta.
- **Conferir as duas premissas de `_tasks.md`:** revisão da execução encerrada na troca forçada, com nova sessão na nova dona; planejamento, plano e contas bloqueados fora da dona (P-02). O código segue as duas.

## Falhas preexistentes
- `pnpm --dir apps/web test:e2e session-conversation.spec.ts`: os 4 testes passam sozinhos e estouram 30 s quando rodam juntos. A `main` atribui V-30a e V-30b em paralelo à espera de disco do banco de teste e ao Strict Mode, e corrige as duas causas em `c069e63`, que ainda não está nesta branch. Não executei o spec na base `e3f3885`. Integre a `main` antes da Regressão e confirme que ele passa em paralelo.

## Divergências entre o relatório do implementador e a evidência
- task_03 · 03.2 diz que a autorização da dona foi aplicada a "ciclos" → a Revisão ficou de fora (B-1).
- task_03 · 03.1 lista o que usa a trava e omite perguntas e permissões, que a mini-tarefa pedia → sem trava (B-2).
- task_03 · 03.3 diz "leitura de opções mantida" → a leitura foi aberta a quem só lê (B-4).
- task_01, task_02 e task_03 estão `completed` → parte dos testes atribuídos não existe, e as caixas de "Testes atribuídos" seguem desmarcadas (B-5).

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-1, B-2, B-3, B-4, I-1 | task_03 | — |
| 2 | backend | medium | I-2, M-1 | task_04 | — |
| 3 | test | critical | B-5 | task_01, task_02, task_03 | 1 |
| 4 | backend | medium | I-3, M-2, M-3, M-4 | task_01, task_02, task_03, task_05, task_06 | 1, 3 |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos).

### Lote 1 — Trava e leitura fora da dona · backend · critical

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/trabalho-por-maquina/reviews/review-001.md` (B-1 a B-4 e I-1), a seção 7 e a DEC-02 da spec, `AGENTS.md`, `.agents/rules/code-standards.md` e as skills `layered-backend`, `trpc-nextjs` e `software-testing`.
> 1. **B-1** (task_03 · 03.2) — `packages/api/src/infra/reviewComposition.ts`: iniciar e agir na Revisão recusam com `work_on_other_machine` e o nome da dona (REQ-004). Teste: V-02c pelo router, em Revisão, QA e Regressão, em `packages/api/test/work-machine-cycle-actions.test.ts`. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-cycle-actions.test.ts` → passa.
> 2. **B-2** (task_03 · 03.1) — `packages/api/src/infra/sessionInteractionComposition.ts`: responder e decidir permissão recusam fora da dona; o Telegram continua aceito (REQ-004, REQ-008). Testes: casos em V-02a e V-03c. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine-session-actions.test.ts test/session-answer.test.ts test/session-decision.test.ts test/telegram-answer-callback.test.ts` → passa.
> 3. **B-3** (task_03 · 03.1) — `packages/api/src/infra/executionReviewComposition.ts` e `executionReviewReader.ts`: a leitura responde fora da dona com `actions: []`, sem log de recusa; aceitar e orientar continuam recusados (REQ-005). Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-router.test.ts test/work-machine-session-actions.test.ts` → passa.
> 4. **B-4** (task_03 · 03.3) — `packages/api/src/application/services/agent-accounts/workAccountService.ts` e `packages/api/src/infra/agentAccountComposition.ts`: a operadora lê em qualquer máquina; quem só lê recebe `FORBIDDEN`; escolher conta fora da dona é recusado. Teste com a composição real. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-accounts-router.test.ts test/work-machine-planning-accounts.test.ts` → passa.
> 5. **I-1** (task_03 · 03.1) — `apps/web/src/lib/http/terminalAttachmentRoute.ts` e `packages/api/src/controllers/terminalAttachmentController.ts`: 412, motivo `work_on_other_machine` e nome da dona. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/terminal-attachment-routes.test.ts` → passa com o caso novo.
>
> Restrições: arquivos `.ts` ≤ 100 linhas, funções ≤ 30, sem comentários, sem novas dependências; interromper, encerrar, Telegram, troca e worker de planejamento continuam sem a trava. Não rode a suíte completa, não defina `TEST_DATABASE_URL` nem aplique a 0075 no banco dev.
> Ao terminar, rode e mostre a saída das conferências acima, de `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint`. Não marque como concluído sem essa saída.

### Lote 2 — Branch reescrita e falta de credencial · backend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/trabalho-por-maquina/reviews/review-001.md` (I-2 e M-1), as seções 7 e 16 da spec e `.agents/rules/code-standards.md`.
> 1. **I-2** (task_04 · 04.1) — `packages/api/src/infra/worktrees/gitRemoteBranchReader.ts`: a busca atualiza a referência remota mesmo com a branch reescrita; branch local e arquivos não mudam; divergência recusada com a pasta (REQ-015). Testes com git real, com e sem branch local. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/remote-branch-reader.test.ts test/worktree-transfer-existing.test.ts` → passa.
> 2. **M-1** (task_04 · 04.1) — `packages/api/src/infra/worktrees/gitRemoteFailure.ts`: "could not read Username" e "Repository not found" viram `no_permission` (NFR-03). Conferência: `pnpm --dir packages/api exec vitest run src/infra/worktrees/gitRemoteFailure.test.ts` → passa.
>
> Restrições: nunca `reset`, `stash` ou `--force` na branch ou nos arquivos da pessoa; nenhuma URL de remoto em mensagem ou log; arquivos ≤ 100 linhas, sem comentários.
> Ao terminar, rode e mostre a saída das duas conferências e de `pnpm --dir packages/api typecheck`.

### Lote 3 — Testes da posse, da trava e da migration · test · critical

> Depois do lote 1. Leia antes `docs/specs/trabalho-por-maquina/reviews/review-001.md` (B-5), as seções 22 e 23 da spec, as listas "Testes atribuídos" de `task_01.md`, `task_02.md` e `task_03.md` e a skill `software-testing`.
> 1. **B-5, migration** (task_01 · 01.1) — `packages/api/test/work-machines-migration.test.ts`: V-10a a V-10f, e V-10g com duas pastas da mesma pessoa, provando qual sobra.
> 2. **B-5, posse** (task_02 · 02.1 a 02.4) — V-01a; V-01b com duas conexões e transação aberta, sem espera fixa; V-01c com um caso por tipo de execução; V-01d com nome próprio; V-01e e V-01f com Postgres e git reais; V-01g; V-02f com reabrir e suceder; V-02g com criar e reiniciar plano e os três ciclos, conferindo as linhas de cada tabela.
> 3. **B-5, ações e leituras** (task_03 · 03.1 a 03.4) — pelos routers e composições reais, com duas máquinas: o que faltar de V-02a depois do lote 1 (abrir sessão, troca de rota, critérios, aceitar e orientar), V-02b, V-02d, V-02e, V-02h, V-02i, V-03a, V-03b, V-03f e V-03g.
>
> Se um caso revelar um defeito no código, corrija a causa e registre; não ajuste a asserção para passar.
> Restrições: arquivos ≤ 100 linhas (divida por tema), sem `as never` para fugir do contrato testado, sem aumentar `testTimeout`, sem `TEST_DATABASE_URL`.
> Ao terminar, rode e mostre a saída do laço de conferência de B-5 (nenhuma saída) e de `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine`, além de `pnpm --dir packages/api typecheck`.

### Lote 4 — Logs, limites e documentação · backend · medium

> Depois dos lotes 1 e 3. Leia antes `docs/specs/trabalho-por-maquina/reviews/review-001.md` (I-3, M-2, M-3 e M-4), a seção 19 da spec e `.agents/rules/code-standards.md`.
> 1. **I-3** (task_02 · 02.3; task_03 · 03.1) — `machineBoundAuthorization.ts`, seus chamadores e os DAOs de plano, ciclo e guia: `refused` com a ação real; um `claimed` por posse nova, depois da confirmação da transação. Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-machine` → passa com os casos novos.
> 2. **M-2** (task_03 · 03.2; task_05 · 05.1) — dividir os três arquivos listados. Conferência: `cd packages/api && wc -l test/session-open-remote-branch.test.ts test/publication-support.ts test/work-closed.test.ts` → todos ≤ 100.
> 3. **M-3** (task_01 · 01.1; task_05 · 05.2; task_06 · 06.4 e 06.6) — atualizar seção 16, REQ-027 e histórico da spec, e o passo de encerrar sessões em `packages/api/drizzle/MIGRATION.md`. Conferência: `grep -n "attempt" docs/specs/trabalho-por-maquina/spec.md; grep -in "end .*sessions" packages/api/drizzle/MIGRATION.md` → uma linha ou mais em cada.
> 4. **M-4** (task_01 · 01.3; task_03 · 03.2) — remover a duplicação e o parâmetro sem uso, sem mudar comportamento. Conferência: `pnpm --dir packages/api typecheck && pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/local-checkout-machines.test.ts` → passa.
>
> Restrições: sem comentários, sem novas dependências, sem mudar comportamento em M-2 e M-4.
> Ao terminar, rode e mostre a saída das conferências e de `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-open-remote-branch.test.ts test/work-closed.test.ts test/publication-start.test.ts`.
