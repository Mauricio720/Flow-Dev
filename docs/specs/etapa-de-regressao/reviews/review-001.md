---
title: "Revisão de conformidade 001: etapa de Regressão"
type: backend
complexity: high
verdict: REPROVADO
lotes: 5
---

# Revisão de conformidade 001: etapa de Regressão

> **Data:** 2026-12-23 · **Escopo:** feature inteira (tasks 01 a 08) · **Intervalo:** `06b3c4e` + mudanças não commitadas (105 arquivos alterados e os novos, 208 no total)
> **Spec:** `docs/specs/etapa-de-regressao/spec.md`, `_tasks.md`, `task_01.md` a `task_08.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment` e `software-testing`

## Veredito: REPROVADO

O fluxo principal funciona, e todos os testes executados passam. A leitura do relatório, que decide se a publicação é liberada, tem dois defeitos. Ela recusa a palavra "instável", que o próprio pedido manda usar, e ignora linhas de falha com ID fora do formato `F-NN`, o que permite aprovar com uma quebra da feature. A conferência que deveria impedir um veredito contraditório não tem teste: sem ela, a suíte continua verde.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 3 | 3 | 3 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `tasks_status.py docs/specs/etapa-de-regressao` | 8/8 tarefas, 34/34 mini-tarefas, validação OK | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 5 arquivos longos, 1 comentário (justificado), nenhum teste desligado nem timeout aumentado | — |
| `pnpm typecheck` | exit 0 (api e web) | ✅ |
| `pnpm lint` | exit 0 · 1 aviso em `useConversationScroll.ts`, fora desta mudança; `packages/api` não tem lint | ✅ |
| API, unidade: review, terminal, execution-review, publication, notifications, gitCommands | exit 0 · 78 arquivos, 489 testes | ✅ |
| API, integração: Regressão e fluxos afetados (review, QA, publicação, notificações, teste manual, exclusão, impressão digital) | exit 0 · 169 arquivos, 631 testes | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` | exit 0 · 170 arquivos, 1034 testes | ✅ |
| `pnpm --dir apps/web e2e:prepare` e e2e, um spec por vez: `regression-cycle`, `publication`, `qa-cycle`, `qa-bugs`, `direct-execution-review` | exit 0 em todos · 1 + 1 + 1 + 3 + 1 testes, nenhum pulado | ✅ |
| Mutação: remover a conferência de `regressionStageValidation.ts:46` | 145 testes de unidade e 69 de integração continuam passando | ❌ (B-3) |
| Sondagem do leitor do relatório, da reabertura da correção e da impressão digital, fora do repositório | confirmou B-1, B-2, I-1 e I-2 | ❌ |
| Impressão digital neste repositório, 4 leituras | 147 a 249 ms; `git status` igual antes e depois | ✅ |
| `diff -rq .agents/skills .claude/skills` | só `direct-executor`, que existe apenas em `.claude` | ✅ |

**Não executado nesta revisão:** a suíte completa de cada pacote e o e2e completo, porque o `AGENTS.md` os reserva para a Regressão. O §24 da spec os pede; a execução registrada na task_08 é do implementador e não foi repetida aqui. `pnpm build` também não rodou: nenhuma rota nem configuração de build mudou.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a REQ-005 (só testes da feature antes da Regressão) | ✅ | `services/terminal/featureTestsRule.ts` e pedidos; `featureTestsRule.test.ts`, `regressionRules.test.ts` |
| REQ-006 (QA restrito ao que o trabalho mudou) | 🔀 | Escopo aplicado em `qaPrompts.ts:48`, mas o reteste perdeu uma regra que a spec não mandou tirar (I-3) |
| REQ-007, REQ-008, BR-05, B-04, B-05 (início e permissões) | ✅ | `regressionCycleService`, `regressionStartChecks`; V-05a a V-05j |
| REQ-010, BR-02, US-03 cen. 2 e 3 (classificação) | ❌ | O leitor recusa "instável" (B-1) |
| REQ-011, REQ-012 (rodada e relatório na tela) | ✅ | `regressionContentService`, `RegressionReport.tsx` |
| REQ-013, DEC-04, V-03j (servidor confere o veredito) | ❌ | Linhas ignoradas (B-2) e conferência sem teste (B-3) |
| REQ-014 (falha da etapa) | ✅ | `regressionStepTurn.ts`; `regression-cycle-failures.test.ts` |
| REQ-015 a REQ-018 (corrigir, rodar de novo, aceitar) | 🟡 | Caminho normal coberto por V-06d a V-06k; a reabertura da correção envia o pedido errado (I-1) |
| REQ-019 a REQ-021, B-06, B-08 (trava da publicação) | ✅ | `publicationRules`, `publicationStageLoader`; V-09a a V-09i. O resultado que ela usa é afetado por B-2 |
| REQ-022 (EV-25 a EV-27) | ✅ | `notification-points-regression.test.ts` |
| BR-03, BR-04, NFR-02 (impressão digital, git intacto) | 🟡 | `git-code-fingerprint.test.ts`; retorna `null` em repositórios com mais de 1 MB de caminhos (I-2) |
| NFR-01 (até 2 s) | ✅ | 147 a 249 ms neste repositório |
| NFR-03 (tela) | ✅ | V-11j |
| B-01, B-02, B-03, B-07, B-09 | ✅ | Testes V-05, V-06 e V-11 |
| §9, Revisão, QA e teste manual sem mudança | 🔀 | V-08 cobre o motor; o texto do reteste mudou (I-3) |
| §14, migration 0073 e rollback | ✅ | `regression-cycles-migration.test.ts` |
| §19, log dos ciclos | 🟡 | Falta `stage_read` da correção e de `bloqueada` (M-3) |
| DEC-01, DEC-02, DEC-03 | ✅ | Terceiro tipo no mesmo motor, impressão por árvore do git e regra nos pedidos com exceção nas skills |
| Fora de escopo | ✅ | Nada fora do pedido e nenhuma dependência nova |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`code-standards.md`, File Size) | ❌ | 3 arquivos (M-1) |
| Máx. 3 parâmetros (`code-standards.md`, Parameters) | ❌ | `regressionStageLoader.ts:33` e `:44` (M-1) |
| Funções de até 30 linhas, sem linhas em branco internas | ✅ | |
| Sem comentários | ✅ | O único novo (`apps/web/e2e/regression-cycle.spec.ts:46`) explica uma limitação externa |
| Camadas (`layered-backend`) e tRPC | ✅ | Ações com `requireOperate`; contratos em `application`, git e banco em `infra` |
| Skills espelhadas em `.agents` e `.claude` | ✅ | `diff -rq` |
| E2E independente e com localizadores acessíveis (`e2e-testing.md`) | ✅ | `regression-cycle.spec.ts` |

## Achados

### task_03

### B-1 (Bloqueante) — O leitor recusa "instável", a palavra que o pedido manda usar
- **Onde:**
  - `packages/api/src/application/services/review/cycleProfiles/regressionPrompts.ts:6` — "se passar ao rodar de novo sozinha, instável"
  - `packages/api/src/application/services/review/regressionReport.ts:4` — `(feature|base|instavel)`
  - `packages/api/src/application/services/review/regressionReport.ts:31` — rejeita a linha como "classificação de falha desconhecida"
- **Contra:** REQ-010, BR-02, US-03 cen. 2 e 3, spec §15 (`Classificação` é `feature`, `base` ou `instavel`)
- **Problema:** a linha `| F-01 | a.test.ts | instável | … |` faz a etapa falhar, mesmo com `etapa: aprovada`. Todo projeto com um teste instável tende a cair nisso. O pedido também não traz o molde do §15 nem diz os valores literais. Nenhum teste liga os dois lados: V-06a confere a palavra com acento e V-03a lê a palavra sem acento.
- **Correção esperada:** o pedido mostra o molde do §15 com os valores exatos `feature`, `base` e `instavel`, e o leitor aceita também "instável", contando as duas formas como `unstable`.
- **Teste de regressão:** em `regressionReport.test.ts`, uma linha `instável` conta como 1 instável; em `regressionPrompts.test.ts`, a tabela de exemplo contida no pedido é lida com sucesso por `readRegressionReport`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/review/regressionReport.test.ts src/application/services/review/cycleProfiles/regressionPrompts.test.ts` → passa, com os dois casos novos listados.

### B-2 (Bloqueante) — Linhas de falha com ID fora de `F-NN` são ignoradas e a rodada pode ser aprovada
- **Onde:**
  - `packages/api/src/application/services/review/regressionReport.ts:4` — `FAILURE_ROW` exige `F-\d+`
  - `packages/api/src/application/services/review/regressionReport.ts:8` — `failureRows` descarta o que não casa
  - `packages/api/src/application/services/review/regressionReport.ts:31` — só procura linha inválida entre as que já começam com `F-NN`
- **Contra:** DEC-04, REQ-013, V-03j (recusar a linha não reconhecida em vez de ignorá-la)
- **Problema:** com `etapa: aprovada` e a linha `| 1 | t | feature | e |`, a leitura devolve `ok: true`, zero falhas e etapa aprovada, o que libera a publicação. O mesmo vale para `F1`, `**F-01**` e linhas sem a barra inicial.
- **Correção esperada:** ler todas as linhas da tabela da seção "## Falhas", depois do separador, e recusar o relatório se alguma não for reconhecida. Tabelas de outras seções, como "## Comandos", continuam fora dessa conferência.
- **Teste de regressão:** em `regressionReport.test.ts`, um caso por formato (`1`, `F1`, `**F-01**` e sem barra inicial) devolve `ok: false`; uma tabela só com cabeçalho e outra tabela em "## Comandos" continuam aceitas.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/review/regressionReport.test.ts` → passa, com os casos novos listados.

### B-3 (Bloqueante) — A conferência do veredito pelo servidor não tem teste que a proteja
- **Onde:**
  - `packages/api/src/application/services/review/cycleProfiles/regressionStageValidation.ts:46` — `(stage === "aprovada") !== (report.counts.feature === 0)`
  - `packages/api/src/application/services/review/regressionReport.test.ts:15` — V-03c e V-03d põem `etapa:` dentro do relatório
  - `packages/api/src/application/services/review/cycleProfiles/regressionStageValidation.test.ts` — falta o caso
- **Contra:** DEC-04, REQ-013, V-03c, V-03d
- **Problema:** `etapa:` fica no documento da etapa, não no relatório, então V-03c e V-03d exercitam um formato que não existe. Com a linha 46 removida, 145 testes de unidade e 69 de integração continuam passando.
- **Correção esperada:** V-03c e V-03d passam a usar `readRegressionStage` com o documento da etapa e o relatório separados.
- **Teste de regressão:** em `regressionStageValidation.test.ts`, `etapa: aprovada` com uma linha `feature` (e a seção de correção) devolve `ok: false`; `etapa: quebras` sem linha `feature` também.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/regressionStageValidation.test.ts` → passa; repetido com a linha 46 comentada temporariamente → os dois casos falham.

### task_04

### I-1 (Importante) — Reabrir a sessão de correção envia o pedido da Revisão
- **Onde:**
  - `packages/api/src/application/services/review/reviewStepOpen.ts` — `openMissing` só desvia `regression` quando o papel é `regression`
  - `packages/api/src/application/services/review/reviewStepOpen.ts` — `launchInput` usa `executeInitialPrompt` quando não recebe pedido
- **Contra:** REQ-015, spec §13 e §21 ("desvio esquecido"), foco de revisão 1 do `_tasks.md`
- **Problema:** se o worker cair entre a transição para a correção e a abertura da sessão, a retomada cai no ramo da Revisão. A sessão recebe "Prompt de correção", `correcoes.md` e a ordem de gravar `etapa: review` em `reviews/etapa.md`. Ela nunca grava `etapa: regressao`, e a etapa falha.
- **Correção esperada:** com `kind` `regression` e papel `execute`, `openMissing` abre com `regressionFixPrompt` e o relatório da rodada.
- **Teste de regressão:** caso novo em `packages/api/test/regression-cycle-step.test.ts`: ciclo em correção com `executeSessionId` nulo; depois de uma passada do worker, o pedido enviado contém o caminho do relatório de Regressão e `etapa: regressao`, e não contém `reviews/etapa.md`.
- **Conferência:** `pnpm --dir packages/api test:integration test/regression-cycle-step.test.ts` → passa, com o caso novo listado.

### M-3 (Menor) — O log não registra a leitura da correção nem de `bloqueada`
- **Onde:**
  - `packages/api/src/application/services/review/regressionStepTurn.ts:29` — `bloqueada` vai direto para a falha
  - `packages/api/src/application/services/review/regressionStepTurn.ts:46` — `execution()` não chama `logStageRead`
- **Contra:** spec §19; `qaStepTurn.ts:60` e `:80` registram os dois casos
- **Problema:** o log de uma Regressão corrigida ou bloqueada fica incompleto.
- **Correção esperada:** registrar `stage_read` nos dois pontos, como em `qaStepTurn.ts`.
- **Teste de regressão:** nos testes da etapa, o log contém `stage_read` com `role=execute` e com `stage=bloqueada`.
- **Conferência:** `pnpm --dir packages/api test:integration test/regression-cycle-step.test.ts test/regression-cycle-failures.test.ts` → passa, com as duas asserções novas.

### task_02

### I-2 (Importante) — Repositórios com mais de 1 MB de caminhos ficam sem publicar
- **Onde:**
  - `packages/api/src/infra/worktrees/gitCodeFingerprint.ts:39` — `ls-files -z` lista todos os arquivos
  - `packages/api/src/infra/terminal/gitCommands.ts:4` — limite de saída de 1 MB
- **Contra:** BR-03, REQ-019 a REQ-021
- **Problema:** com 15.000 arquivos (1,65 MB de caminhos), `read` devolve `null`. O código passa a ser sempre "desconhecido" e trava a publicação. Rodar de novo ou aceitar grava `null` outra vez, então não há saída pela tela.
- **Correção esperada:** retirar os caminhos excluídos do índice temporário sem listar o repositório inteiro, por exemplo com pathspecs do git e saída silenciosa. As exclusões (`docs/`, `.flow-spec/` e `*.md`) não mudam.
- **Teste de regressão:** em `git-code-fingerprint.test.ts`, um repositório cuja lista de caminhos passa de 1 MB, incluindo muitos caminhos excluídos, devolve uma impressão não nula, e mudar um `.md` não a altera. Dá para montar o índice com `git update-index --index-info`, sem criar milhares de arquivos.
- **Conferência:** `pnpm --dir packages/api test:integration test/git-code-fingerprint.test.ts` → passa, com o caso novo listado.

### task_01

### I-3 (Importante) — O reteste do QA perdeu a regra sobre problemas fora da rodada
- **Onde:**
  - `packages/api/src/application/services/review/cycleProfiles/qaPrompts.ts:59`
  - `packages/api/src/application/services/review/cycleProfiles/qaPrompts.test.ts` — expectativa de V-03c alterada junto
- **Contra:** REQ-006 (só mandou retirar a jornada vizinha) e spec §9 (o resto do QA não muda)
- **Problema:** saiu também a frase "Um problema novo fora dessas jornadas só vira bug se for Blocks-Completion ou Data-Loss; os demais vão para a seção "Fora desta rodada" do relatório, sem bug no registro.". Ela impede que cada reteste abra bugs novos sem fim. A remoção não consta no registro da task_01.
- **Correção esperada:** a frase volta ao pedido de reteste, sem trazer de volta a jornada vizinha.
- **Teste de regressão:** V-03c exige "Blocks-Completion ou Data-Loss" e "Fora desta rodada" e a ausência de "jornada vizinha".
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/qaPrompts.test.ts` → passa; `grep -c "Fora desta rodada" packages/api/src/application/services/review/cycleProfiles/qaPrompts.ts` → 1 ou mais.

### Várias tarefas (01, 03 e 04)

### M-1 (Menor) — Limites de tamanho e de parâmetros
- **Onde:**
  - `packages/api/src/application/services/review/reviewPrompts.ts` — 102 linhas (99 antes)
  - `packages/api/test/regression-cycle-get.test.ts` — 119 linhas (novo)
  - `packages/api/test/qa-cycle-actions.test.ts` — 101 linhas (100 antes)
  - `packages/api/src/application/services/review/regressionStageLoader.ts:33` — `readStage` com 6 parâmetros
  - `packages/api/src/application/services/review/regressionStageLoader.ts:44` — `resultInput` com 7 parâmetros
- **Contra:** `.agents/rules/code-standards.md`, File Size e Parameters
- **Problema:** os limites são regra do projeto, e a nota da task_01 já avisava do primeiro arquivo.
- **Correção esperada:** dividir os três arquivos sem mudar comportamento nem perder casos, e trocar os parâmetros por um objeto.
- **Teste de regressão:** não se aplica.
- **Conferência:** `wc -l packages/api/src/application/services/review/reviewPrompts.ts packages/api/test/regression-cycle-get.test.ts packages/api/test/qa-cycle-actions.test.ts` → nenhum acima de 100; `pnpm typecheck` → exit 0.

### M-2 (Menor) — Sobras e código repetido
- **Onde:**
  - `packages/api/src/application/services/review/regressionStepActions.ts:8` — `retryPrompt` sem uso
  - `packages/api/src/application/services/review/regressionStepTurn.ts:13` — `recordReviewFailure` sem uso
  - `packages/api/src/application/services/review/regressionStepTurn.ts:40` — `next.ends ? null : null`
  - `packages/api/src/application/services/review/reviewStepOpenBatch.ts:5` — `caveatsPrompt` sem uso
  - `packages/api/src/application/services/review/reviewStepOpenBatch.ts:6` — `WHOLE_REPORT_LABEL` sem uso
  - `packages/api/src/application/services/review/reviewStepOpenBatch.ts:12` — `label` sem uso
  - `packages/api/src/application/services/review/reviewStepRetry.ts:6` — tipos importados sem uso
  - `packages/api/src/application/services/review/regressionStageLoader.ts:44` — parâmetro `reportPath` sem uso
  - `packages/api/src/application/services/review/cycleProfiles/regressionPrompts.test.ts:2` — `regressionReportPath` sem uso
  - `packages/api/src/application/services/terminal/featureTestsRule.test.ts:2` — `reviewRequestPrompt` sem uso
  - `packages/api/src/application/services/review/regressionReport.ts:42` — procura `etapa: aprovada` dentro do relatório
  - `packages/api/src/application/services/review/regressionReport.ts:43` — procura `etapa: quebras` dentro do relatório
  - `packages/api/src/application/services/review/regressionReport.ts:44` — desvio que devolve o mesmo que a linha seguinte
  - `packages/api/src/application/services/review/cycleTurnProfile.ts:18` — `reviewRole` repetida
  - `packages/api/src/application/services/review/cycleTurnProfile.ts:28` — `regressionRole` repetida
  - `packages/api/src/application/services/review/cycleProfiles/engineProfile.ts:22` — `regressionRole` repetida
  - `packages/api/src/application/services/review/cycleProfiles/engineProfile.ts:27` — `reviewRole` repetida
- **Contra:** clareza; `code-standards.md`, Variable Declaration
- **Problema:** as checagens de `etapa:` em `regressionReport.ts` dão a impressão de que o veredito é conferido ali, o que encobriu B-3.
- **Correção esperada:** remover as sobras e manter uma só definição de cada função repetida.
- **Teste de regressão:** não se aplica.
- **Conferência:** `pnpm --dir packages/api exec tsc --noEmit --noUnusedLocals | grep -E "regressionStep|regressionStageLoader|regressionPrompts.test|reviewStepOpenBatch|reviewStepRetry|featureTestsRule.test"` → nenhuma saída; `grep -rnE "function (regressionRole|reviewRole)\(" packages/api/src/application/services/review` → uma linha para cada.

## O que depende de você
- **Verificação manual:** rodar uma Regressão com um agente real em um projeto com suíte e conferir três pontos: ele não roda a suíte completa antes da etapa, classifica as falhas corretamente e restringe o QA ao que mudou. Os testes automáticos usam sessões simuladas (spec §22). Faça depois do lote 1.

## Falhas preexistentes
- Nenhuma nas verificações desta revisão. O registro do implementador diz que `direct-execution-review`, em lote com 4 workers, passa de 30 s também em `06b3c4e`. Aqui ele rodou sozinho e passou em 18,9 s; a execução em lote não foi repetida.

## Divergências entre o relatório do implementador e a evidência
- task_03 registra V-03c e V-03d como prova da contradição do veredito → eles não passam pela conferência real (B-3).
- task_03 registra V-03j como coberto → só cobre linhas que já começam com `F-NN` (B-2).
- task_01 não registra a retirada da regra "Fora desta rodada" (I-3).
- task_01, task_02 e task_03 estão `completed` com "Testes atribuídos" desmarcados (11, 6 e 24 itens) → os testes existem e passam, com as ressalvas de B-1 a B-3. É só registro e não conta como achado.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | high | B-1, B-2, B-3 | task_03 | — |
| 2 | backend | high | I-1, M-3 | task_04 | — |
| 3 | backend | medium | I-2 | task_02 | — |
| 4 | backend | low | I-3 | task_01 | — |
| 5 | refactor | low | M-1, M-2 | task_01, task_03, task_04 | 1, 2 |

**Podem rodar em paralelo:** 1, 2, 3 e 4 (arquivos disjuntos).

### Lote 1 — Leitura do relatório de Regressão · backend · high

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/etapa-de-regressao/reviews/review-001.md` (B-1, B-2 e B-3), o §15 da spec na mesma pasta e as regras do projeto.
> 1. **B-2** (task_03) — `packages/api/src/application/services/review/regressionReport.ts`: toda linha da tabela "## Falhas" é lida, e qualquer linha não reconhecida recusa o relatório (DEC-04). Teste: IDs `1`, `F1`, `**F-01**` e linha sem barra inicial são recusados; tabela vazia e tabela de "## Comandos" são aceitas. Conferência: `pnpm --dir packages/api exec vitest run src/application/services/review/regressionReport.test.ts` → passa.
> 2. **B-1** (task_03) — `regressionReport.ts` e `cycleProfiles/regressionPrompts.ts`: o pedido traz o molde do §15 com `feature`, `base` e `instavel`; o leitor aceita também "instável" (REQ-010). Teste: a tabela de exemplo do pedido é lida pelo leitor. Conferência: `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/regressionPrompts.test.ts` → passa.
> 3. **B-3** (task_03) — `cycleProfiles/regressionStageValidation.test.ts`: `aprovada` com falha `feature` e `quebras` sem falha `feature` são recusadas por `readRegressionStage`. Substitua V-03c e V-03d de `regressionReport.test.ts` e remova as checagens de `etapa:` de `regressionReport.ts:42-44`. Conferência: `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/regressionStageValidation.test.ts` → passa; com a linha 46 de `regressionStageValidation.ts` comentada temporariamente, os dois casos falham.
>
> Restrições: `.ts` até 100 linhas, funções até 30, até 3 parâmetros, sem comentários, sem dependências novas. Não rode a suíte completa.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/review`, `pnpm --dir packages/api test:integration test/regression-` e `pnpm --dir packages/api typecheck`. Registre as correções em `docs/specs/etapa-de-regressao/reviews/correcoes-001.md`.

### Lote 2 — Retomada e log da correção · backend · high

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/etapa-de-regressao/reviews/review-001.md` (I-1 e M-3) e as regras do projeto.
> 1. **I-1** (task_04) — `packages/api/src/application/services/review/reviewStepOpen.ts`, `openMissing`: ciclo `regression` com papel `execute` abre com `regressionFixPrompt` e o relatório da rodada (REQ-015). Revisão, QA e lotes de correção não mudam. Teste: worker com ciclo em correção e `executeSessionId` nulo envia o pedido da Regressão, sem `reviews/etapa.md`. Conferência: `pnpm --dir packages/api test:integration test/regression-cycle-step.test.ts` → passa.
> 2. **M-3** (task_04) — `packages/api/src/application/services/review/regressionStepTurn.ts`: registrar `stage_read` na leitura da correção e em `bloqueada`, como `qaStepTurn.ts` (spec §19). Teste: asserções do log nos dois casos. Conferência: `pnpm --dir packages/api test:integration test/regression-cycle-step.test.ts test/regression-cycle-failures.test.ts` → passa.
>
> Restrições: `.ts` até 100 linhas, inclusive testes (crie um arquivo novo se preciso), funções até 30, até 3 parâmetros, sem comentários. Não defina `TEST_DATABASE_URL` nem rode a suíte completa.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api test:integration test/regression- test/review-cycle- test/review-fix-batch` e `pnpm --dir packages/api typecheck`. Registre as correções em `docs/specs/etapa-de-regressao/reviews/correcoes-001.md`.

### Lote 3 — Impressão digital em repositórios grandes · backend · medium

> Corrija sem alterar nada fora do listado. Leia antes `docs/specs/etapa-de-regressao/reviews/review-001.md` (I-2) e as regras do projeto.
> 1. **I-2** (task_02) — `packages/api/src/infra/worktrees/gitCodeFingerprint.ts`: retirar `docs/`, `.flow-spec/` e `*.md` do índice temporário sem listar o repositório inteiro e sem saída proporcional ao número de arquivos (BR-03). O índice real nunca é tocado (NFR-02). Teste: repositório com mais de 1 MB de caminhos devolve impressão não nula, e mudar um `.md` não a altera. Conferência: `pnpm --dir packages/api test:integration test/git-code-fingerprint.test.ts` → passa.
>
> Restrições: não aumente o limite de saída em `gitCommands.ts`, que vale para outros usos; sem comentários e sem dependências novas.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api test:integration test/git-code-fingerprint.test.ts test/publication-regression` e `pnpm --dir packages/api typecheck`. Registre a correção em `docs/specs/etapa-de-regressao/reviews/correcoes-001.md`.

### Lote 4 — Pedido de reteste do QA · backend · low

> Corrija sem alterar nada fora do listado. Leia antes `docs/specs/etapa-de-regressao/reviews/review-001.md` (I-3).
> 1. **I-3** (task_01) — `packages/api/src/application/services/review/cycleProfiles/qaPrompts.ts:59`: depois de "as jornadas que as correções tocaram.", devolver a frase: Um problema novo fora dessas jornadas só vira bug se for Blocks-Completion ou Data-Loss; os demais vão para a seção "Fora desta rodada" do relatório, sem bug no registro. A jornada vizinha continua fora (REQ-006). Teste: V-03c exige a frase e a ausência de "jornada vizinha". Conferência: `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/qaPrompts.test.ts` → passa.
>
> Restrições: não mude os outros pedidos do arquivo.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles`, `pnpm --dir packages/api test:integration test/qa-` e `pnpm --dir packages/api typecheck`. Registre a correção em `docs/specs/etapa-de-regressao/reviews/correcoes-001.md`.

### Lote 5 — Limites e sobras · refactor · low

> Depois dos lotes 1 e 2. Corrija, nesta ordem, sem mudar comportamento. Leia antes `docs/specs/etapa-de-regressao/reviews/review-001.md` (M-1 e M-2, com a lista completa de locais).
> 1. **M-1** (task_01, task_03, task_04) — dividir `packages/api/src/application/services/review/reviewPrompts.ts`, `packages/api/test/regression-cycle-get.test.ts` e `packages/api/test/qa-cycle-actions.test.ts` para até 100 linhas, sem perder casos; em `regressionStageLoader.ts`, `readStage` e `resultInput` recebem um objeto. Conferência: `wc -l` dos três → nenhum acima de 100.
> 2. **M-2** (task_01, task_03, task_04) — remover cada sobra listada que ainda exista e manter uma só definição de `regressionRole` e `reviewRole`. Conferência: os dois comandos do achado M-2 → resultado esperado lá.
>
> Restrições: não altere expectativas de teste nem arquivos fora da lista, salvo os imports que a divisão exigir.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/review src/application/services/terminal`, `pnpm --dir packages/api test:integration test/regression- test/qa- test/review-` e `pnpm typecheck`. Registre as correções em `docs/specs/etapa-de-regressao/reviews/correcoes-001.md`.
