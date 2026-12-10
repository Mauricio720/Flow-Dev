---
title: "Revisão de conformidade 001: Aba Teste manual (Issue #41)"
type: backend
complexity: high
verdict: REPROVADO
lotes: 3
---

# Revisão de conformidade 001: Aba Teste manual (Issue #41)

> **Data:** 2026-12-10 · **Escopo:** feature inteira (task_01 a task_07, mudanças não commitadas) · **Intervalo:** `HEAD` (da6a5a8) + working tree
> **Spec:** `docs/specs/instrucoes-de-teste-manual/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

O gatilho da geração diverge da spec em dois pontos visíveis e caros. Concluir a última tarefa gera as instruções **duas vezes**: confirmado no e2e desta revisão. Depois do deploy, o passo gera instruções **retroativamente** para trabalhos antigos, o que contraria o §20. O resto da feature (dados, conclusão, lançador, router, aba) está conforme e bem testado.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 2 | 2 | 4 | 3 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `scan_diff.py --worktree --max-lines 100` | 98 arquivos; 1 arquivo longo (`schema.ts`, 137 linhas, já acima antes: +1 linha); 2 asserções "removidas" são as listas de skills reescritas com `manual-test-guide` | — |
| `pnpm --dir packages/api test` | exit 0 · 196 arquivos, 1205 testes passaram | ✅ |
| `pnpm --dir packages/api test:integration` | exit 0 · 359 arquivos passaram, 2 pulados (antigos), 1456 testes passaram, 5 pulados | ✅ |
| `pnpm --dir apps/web test` | exit 1 · 200/201 arquivos, 1119/1121 testes; 2 falhas em `components/ReviewRetryField.test.tsx` | ❌ (pré-existente, ver abaixo) |
| `pnpm typecheck` (raiz) | exit 0 | ✅ |
| `pnpm lint` (raiz) | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| `pnpm --dir apps/web test:e2e e2e/manual-test.spec.ts` | exit 0 · 1 passed (1,3 min), sem skip nem fixme | ✅ (mas o log do worker mostra 2 `manual_test.requested trigger=tasks_completed` no mesmo trabalho → B-1) |
| `diff -r .claude/skills/manual-test-guide .agents/skills/manual-test-guide` | sem diferença | ✅ |
| `psql` (só leitura, banco dev) | 28 trabalhos com sessão `plan_item` assentada ou rota direta encerrada; 2 de execução direta encerrada | evidência para B-2 |

As 2 falhas do web vêm de `ReviewRetryField.test.tsx`. Nem o teste nem `ReviewActions.tsx` estão no diff, e o teste foi commitado em `396e8af`. `ReviewRetryField` não é importado por nenhum componente (`grep` só encontra o próprio arquivo). A falha é anterior à feature e não entra como achado dela. Mesmo assim, o item "`pnpm --dir apps/web test` verde" da Definição de pronto (§24) não está cumprido.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 / B-01 / B-02 | ✅ | `manualTestTriggerStep.ts:25,43-46`; sessões avulsas aceitas e conjunto vazio ou ilegível rejeitado. `manual-test-trigger-step.test.ts:15-35` |
| REQ-002 | 🟡 | `drizzleManualTestTriggerDao.ts:15` aceita **qualquer** sessão de rota `direct_execution` encerrada, não só a que `DirectExecutionFinishStep` encerrou depois da aprovação dos critérios (I-1) |
| REQ-003 | ✅ | `manualTestGuideService.ts:52-56`; `manual-test-guide-service.test.ts:22-47` (segunda geração com origem codex mantém claude/opus/high) |
| REQ-004 / B-10 / B-11 | ✅ | `drizzleManualTestTriggerDao.ts:25-28`, `manualTestTriggerStep.ts:32-41`; `manual-test-trigger-cycles.test.ts` (3 casos) |
| REQ-005 | ✅ | índices parciais (`0066…sql:27-29`) + `insert` devolve `null` no 23505; `manual-test-guide-service.test.ts:49-60` |
| REQ-006 / NFR-02 | ✅ | `manualTestPrompt.ts:19-32`, `manualTestGuideStepComposition.ts:27-39`; skill proíbe valores de env |
| REQ-007 / REQ-008 / B-07 | ✅ | `manualTestGuideStep.ts`, `manualTestSessionOutcome.ts`; `manual-test-guide-step.test.ts` (4 casos) |
| REQ-009 | 🔀 | `drizzleManualTestTriggerDao.ts:12`: `settledAt = coalesce(ended_at, …)`. Uma sessão `plan_item` que assentou em *waiting* antes da geração e depois passou a *ended* conta como "assentada depois". Resultado: segunda geração (B-1) |
| §20 rollout | ❌ | sem geração prévia, `manualTestTriggerStep.ts:24` não aplica corte de tempo: trabalhos antigos geram (B-2) |
| REQ-010 / §9 (abas sem geração, aba inicial) | ✅ | `useManualTestTab.tsx:17`, `OperatorStages.tsx` (ordem QA · Teste manual · Publicação), `sessionStageModel.ts` fora do mapa da aba inicial; `OperatorStagesManualTest.test.tsx` |
| REQ-011–015 / §7.2 | ✅ | `manualTestModel.ts`, `manualTestCopy.ts`, `ManualTestStage.tsx`; `manualTestModel.test.ts` (8), `ManualTestStage.test.tsx` (6) |
| DEC-06 / §7.2 (ações da barra) | 🔀 | "Abrir para testar" fica dentro da sub-aba "Teste local" (`ManualTestOpenAction.tsx:29`), e não na barra (`useManualTestTab.tsx:19-20` só tem "Ver terminal") (I-2) |
| REQ-020, REQ-026–028, B-03, B-04 | ✅ | `ManualTestOpenAction.tsx`, `useManualTestOpen.ts` (trava por ref); `ManualTestOpenAction.test.tsx` (6) |
| REQ-021–025, NFR-01 | ✅ | `gnomeDesktopTestLauncher.ts` (`shell: false`, env por lista branca, script 0600), `manualTestScript.ts` (passo literal, parada com `exec bash`), `manualTestUrlWait.ts` (2 s × 180 s); `gnomeDesktopTestLauncher.test.ts`, `manualTestScript.test.ts` |
| B-05 | 🟡 | só `ENOENT` vira `TerminalUnavailable`. Sem display, o `gnome-terminal` dispara `spawn` e sai com erro, e a resposta diz "Terminal aberto" (M-1) |
| B-06 | ✅ | `gnomeDesktopTestLauncher.ts:33-34`; teste "reports missing desktop tools" |
| B-08 | ✅ | `manualTestController.ts:60-65`; `manual-test-open.test.ts:38-47` |
| §7.1 / §18 | ✅ | `manualTestController.ts:35-58` (operar + trabalho aberto, log `open_refused`); `manual-test-open.test.ts:49-62` |
| §14 / §20 migration / V-12 | ✅ | `0066_manual_test_guides.sql`, rollback apaga sessões `manual_test`; `manual-test-guides-migration.test.ts` |
| §19 logs | ✅ | `manualTestLog.ts`; `manual_test.open` sem comandos (`manualTestController.ts:46`) |
| NFR-03 | ✅ | espera da URL agendada depois da resposta (`gnomeDesktopTestLauncher.ts:35`) |
| V-13 | ✅ | `apps/web/e2e/manual-test.spec.ts` passou nesta revisão |
| Fora de escopo (botão manual, checklist, gravação no PR) | ✅ | nada disso presente |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| `.ts` até 100 linhas (`code-standards.md`) | ✅ | maior arquivo novo: `manualTestController.ts` com 80 linhas. `schema.ts` (137) já passava do limite antes, e a feature somou 1 linha de export |
| Funções até 30 linhas, até 3 parâmetros, sem comentários | ✅ | nenhuma violação encontrada na leitura; o scanner não acusou comentários |
| Strings mágicas (`code-standards.md`) | 🟡 | `drizzleManualTestTriggerDao.ts:15` (`"route"`, `"direct_execution"`, `"ended"`, `"plan_item"`), `manualTestController.ts:39` (mensagem inline). Fica como menor, junto do lote 1 |
| Camadas (`layered-backend`): controller → DAO/serviço, portas em `application/`, implementação em `infra/` | ✅ | `ManualTestReportFiles`, `DesktopTestLauncher` como portas; implementações em `infra/manual-test/` |
| tRPC (`trpc-nextjs`): Zod `.strict()`, erros mapeados, contrato só de tipo | ✅ | `schemas/manualTest.ts`, `routers/manualTest.ts`, `index.ts` exporta tipo |
| Skills espelhadas | ✅ | `diff -r` sem saída |
| E2E (`e2e-testing.md`): locators acessíveis, sem credenciais, independente | ✅ | `manual-test.spec.ts` usa `getByRole`/`getByLabel`; o leitor do lançador filtra pela pasta do trabalho |
| Verificação proporcional (`AGENTS.md`) | ✅ | suítes rodadas uma vez cada nesta revisão |

## Achados

### B-1 (Bloqueante): concluir a última tarefa gera as instruções duas vezes
- **Onde:** `packages/api/src/infra/database/dao/drizzleManualTestTriggerDao.ts:12`: `const settledAt = sql\`coalesce(${SESSIONS.endedAt}, (select max(…occurredAt) … 'waiting'), …)\``; usado em `manualTestTriggerStep.ts:24`: `if (latest && candidate.settledAt <= latest.createdAt) continue;`
- **Contra:** REQ-001 e REQ-009 ("uma sessão que **assentou** depois do início da geração mais recente"); F1 passo 1 (assentar = waiting com turno concluído, ended ou interrupted)
- **Problema:** a sessão `plan_item` assenta primeiro em *waiting* (turno concluído) e dispara a geração G1. Depois o plano encerra a sessão, e `ended_at` passa a ser posterior ao `created_at` de G1. O `coalesce` dá preferência a `ended_at`, então a mesma sessão parece "assentada depois" e o REQ-009 pede G2. **Confirmado nesta revisão:** o log do e2e V-13 tem dois `manual_test.requested trigger=tasks_completed` no mesmo `taskId`, e o segundo inicia uma nova sessão de agente. Toda execução PRD paga duas sessões, e a aba mostra "Gerando uma nova versão das instruções" sem motivo. O teste `manual-test-trigger-step.test.ts:42-46` ("ignores an older session") não pega o caso, porque a sessão nunca muda de waiting para ended depois da geração.
- **Correção esperada:** uma sessão conta como assentada **no primeiro instante em que assentou** (o menor entre o primeiro turno concluído e `ended_at`/interrupção), ou a mesma `source_session_id` nunca dispara duas vezes. Teste de integração novo: sessão `plan_item` em waiting → tick gera G1 → sessão passa a ended com `ended_at` posterior → tick seguinte não gera nada. Repetir no e2e e conferir um único `manual_test.requested`.

### B-2 (Bloqueante): instruções geradas retroativamente para trabalhos antigos após o deploy
- **Onde:** `manualTestTriggerStep.ts:23-25`: `const latest = …findLatest(…); if (latest && candidate.settledAt <= latest.createdAt) continue;`; `drizzleManualTestTriggerDao.ts:20-23` (`settledSessions` sem limite de tempo)
- **Contra:** §20: "os trabalhos que já concluíram a execução antes da 0066 não ganham instruções retroativamente, porque o gatilho exige uma sessão que assente depois do deploy"; F1 passo 2 ("assentada desde o último tick"); §9 (trabalhos sem geração ficam sem aba)
- **Problema:** sem geração prévia, nenhum corte de tempo se aplica. No primeiro tick depois do deploy, cada trabalho antigo do host com o conjunto de tarefas todo `completed`, e cada execução direta já encerrada, recebe um pedido. Isso abre uma sessão de agente por trabalho, ou grava uma linha `failed` quando a pasta já foi removida. A partir daí, esses trabalhos passam a mostrar a aba. No banco dev, 28 trabalhos têm sessões candidatas, 2 deles de execução direta encerrada (contagem só de leitura). Além disso, a cada tick o passo relê todas as sessões assentadas da história do host e o conjunto de tarefas de cada trabalho antigo incompleto. *Inferido da leitura do código e da contagem; não executado contra o banco dev.*
- **Correção esperada:** só contam sessões que assentaram depois de um corte persistente, por exemplo a data da migration 0066 ou um marcador do worker, ou que assentaram desde o último tick, como diz o F1. A consulta deve ser limitada por esse corte. Teste de integração: sessão assentada antes do corte, sem geração, conjunto completo → nada gerado.

### I-1 (Importante): o gatilho da execução direta aceita qualquer sessão de rota encerrada
- **Onde:** `drizzleManualTestTriggerDao.ts:15`: `directExecutionFinished = and(eq(purpose,"route"), eq(route,"direct_execution"), eq(status,"ended"))`
- **Contra:** REQ-002 ("encerra a sessão da rota **por fim da execução direta**"); US-01 cen. 3 ("depois do turno seguinte à aprovação dos critérios")
- **Problema:** uma sessão de rota direta encerrada pela operadora antes da aprovação dos critérios, ou antes do turno de execução, também dispara a geração, com o código ainda incompleto. `DrizzleDirectExecutionFinishDao` usa a condição `turnEndedAfterApproval`, que o gatilho não reaproveita. O teste `manual-test-trigger-step.test.ts:48-50` só cobre o caminho feliz.
- **Correção esperada:** exigir critérios aprovados com `decided_at` anterior ao último turno concluído da sessão, a mesma regra do `DirectExecutionFinishDao` extraída para um só lugar, ou outro marcador de "encerrada pelo fim da execução direta". Teste: sessão direta encerrada sem critérios aprovados → nada.

### I-2 (Importante): "Abrir para testar" fora da barra da etapa
- **Onde:** `apps/web/src/features/issues/assigned-work/hooks/useManualTestTab.tsx:19-20` (a barra só tem `ManualTestSessionButton`); o botão fica em `components/ManualTestOpenAction.tsx:29`, dentro da sub-aba "Teste local"
- **Contra:** DEC-06 ("'Abrir para testar' **na barra**, visível sem rolar"); §7.2 (ações do estado pronta: "Abrir para testar (só a operadora), Ver terminal")
- **Problema:** com a sub-aba "Produção" aberta, o botão some. O padrão de barra com ações da Issue #38 não é seguido. A task_06 não registra o desvio.
- **Correção esperada:** com versão pronta e operadora, "Abrir para testar" vai para a barra, ao lado de "Ver terminal", com o mesmo estado de desabilitado e as mesmas mensagens. A lista de passos e o resultado do clique ficam no topo de "Teste local", e não aparece botão para a leitora. Ajustar `ManualTestOpenAction.test.tsx`/`useManualTestTab.test.tsx` e o seletor do e2e, se mudar.

### M-1 (Menor): "sem display" não vira `TerminalUnavailable`
- **Onde:** `gnomeDesktopTestLauncher.ts:49-60` (`spawn` resolve como sucesso)
- **Contra:** B-05 ("gnome-terminal ausente **ou sem display**")
- **Correção esperada:** recusar antes de abrir quando não houver `DISPLAY` nem `WAYLAND_DISPLAY` no ambiente, com teste.

### M-2 (Menor): a espera da URL não limita cada requisição
- **Onde:** `gnomeDesktopTestLauncher.ts:26` (`fetch(url)` sem `signal`), `manualTestUrlWait.ts:5` (conta só as esperas)
- **Contra:** REQ-024 ("por até 180 s")
- **Correção esperada:** cada tentativa com tempo limite (`AbortSignal.timeout`) e prazo total medido pelo relógio.

### M-3 (Menor): geração `generating` sem `session_id` trava a fila do trabalho
- **Onde:** `manualTestGuideStep.ts:31` (`if (!guide.sessionId) return;`)
- **Problema:** se o processo cair entre o `insert` e o `attachSession` (`manualTestGuideLaunch.ts:10-11`), a linha fica `generating` para sempre. Todo pedido seguinte vira `queued` e nunca é promovido.
- **Correção esperada:** depois de um prazo, uma `generating` sem sessão vira `failed` com motivo, e `launchNext` roda em seguida. Incluir teste.

### M-4 (Menor): o teste da V-02 confere constantes do dublê, não a origem
- **Onde:** `manual-test-trigger-step.test.ts:21` + stub em `:60` (o dublê grava sempre `claude/opus/high`, que são os mesmos valores da sessão)
- **Problema:** o caso "1 geração com escolha da origem" passaria mesmo se a escolha não viesse da sessão. A V-05 cobre a escolha no serviço, então o risco é baixo.
- **Correção esperada:** dar à sessão de origem valores diferentes dos do dublê, ou conferir `sourceSessionId` e deixar a escolha só para a V-05. Junto, extrair as strings soltas de `drizzleManualTestTriggerDao.ts:15` e `manualTestController.ts:39` para constantes.

## Atualizações de spec a discutir
- **S-1 (REQ-009):** definir "assentou" como o **primeiro** assentamento da sessão, para que a passagem de waiting a ended não conte de novo. Isso documenta a correção de B-1.
- **S-2 (§20):** registrar como o corte do rollout é feito (data da 0066, marcador persistente ou janela "desde o último tick"). A spec afirma o efeito, mas não diz como chegar a ele.
- **S-3 (§24):** `ReviewRetryField.test.tsx` já falha sem esta feature (o componente não é usado em `ReviewActions.tsx`, provável ligação perdida no merge `da6a5a8`). Decidir se a Definição de pronto aceita essa falha conhecida ou se ela vira uma correção separada antes do PR.

## Divergências entre o relatório do implementador e a evidência
- task_04, "Revalidação 04" e 04.2: "regeneração por sessão posterior" com o caso da sessão anterior coberto → a sessão que vai de waiting a ended depois da geração não é coberta e gera de novo (B-1). O próprio implementador registrou isso na task_07 sem corrigir.
- task_06 · 06.3: a mini-tarefa foi marcada como concluída com o botão fora da barra, sem registrar o desvio de DEC-06 (I-2).
- task_07 · 07.3: "`pnpm --dir apps/web test` → 2 falhas pré-existentes". Confirmado: as falhas não são desta feature.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | high | B-1, B-2, I-1, M-3, M-4 | task_03, task_04 | — |
| 2 | frontend | medium | I-2 | task_06, task_07 | — |
| 3 | backend | low | M-1, M-2 | task_05 | — |

**Podem rodar em paralelo:** 1, 2 e 3 (arquivos disjuntos). Se o lote 2 mudar o seletor do botão no e2e, rode o e2e da V-13 depois do lote 1.

### Lote 1: gatilhos da geração · backend · high

> Corrija, nesta ordem, sem alterar nada fora do listado. Antes, leia `docs/specs/instrucoes-de-teste-manual/reviews/review-001.md` (B-1, B-2, I-1, M-3, M-4), o §6 (REQ-001, REQ-002, REQ-009), o §16 F1 e o §20 da spec, além de `.claude/rules/code-standards.md` e da skill `layered-backend`.
> 1. **B-1** (task_04 · 04.2): em `packages/api/src/infra/database/dao/drizzleManualTestTriggerDao.ts` e `application/services/manual-test/manualTestTriggerStep.ts`, uma sessão conta como assentada no **primeiro** instante em que assentou (primeiro evento `waiting` de turno concluído, ou `ended_at`/interrupção se vier antes). A passagem de waiting a ended depois da geração não pode pedir outra. Teste novo em `test/manual-test-trigger-step.test.ts`: sessão em waiting → tick gera 1 → `status='ended'` com `ended_at` posterior → tick → continua 1.
> 2. **B-2** (task_04 · 04.1): só sessões assentadas depois de um corte persistente disparam o primeiro pedido (por exemplo o instante da aplicação da 0066, lido do banco, ou um marcador de "último tick avaliado" gravado pelo passo). Limite a consulta `settledSessions` por esse corte. Teste: sessão assentada antes do corte, conjunto completo, sem geração → nenhuma geração.
> 3. **I-1** (task_04 · 04.2): o candidato de execução direta exige critérios aprovados com `decided_at` anterior ao último turno concluído da sessão (mesma regra de `infra/database/dao/terminal/drizzleDirectExecutionFinishDao.ts`; extraia a condição para um só lugar). Teste: rota direta encerrada sem critérios aprovados → nada.
> 4. **M-3** (task_03 · 03.3): em `manualTestGuideStep.ts`, uma `generating` sem `session_id` há mais de um prazo nomeado vira `failed` ("Não foi possível abrir a sessão de teste manual.") e chama `launchNext`. Teste em `test/manual-test-guide-step.test.ts`.
> 5. **M-4**: em `test/manual-test-trigger-step.test.ts`, dê à sessão de origem uma escolha diferente da que o dublê grava, ou confira apenas `sourceSessionId`. Extraia para constantes as strings soltas de `drizzleManualTestTriggerDao.ts:15` e `manualTestController.ts:39`.
>
> Restrições: `.ts` com até 100 linhas, funções com até 30, sem comentários, até 3 parâmetros, sem linhas em branco dentro de funções; sem migration nova, salvo se o corte de B-2 exigir. Nesse caso, migration 0067 aditiva com rollback e `pnpm --dir apps/web e2e:prepare` depois. Não defina `TEST_DATABASE_URL`.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/manual-test-trigger-step.test.ts test/manual-test-trigger-cycles.test.ts test/manual-test-guide-step.test.ts`, `pnpm --dir packages/api typecheck`, `pnpm --dir packages/api test:integration` (uma vez) e `pnpm --dir apps/web test:e2e e2e/manual-test.spec.ts`, conferindo no log um único `manual_test.requested`. Não marque como concluído sem essa saída.

### Lote 2: "Abrir para testar" na barra · frontend · medium

> Corrija sem alterar nada fora do listado. Antes, leia a review-001 (I-2), DEC-06 e §7.2 da spec, `apps/web/AGENTS.md`, a skill `nextjs-folder-structure` e o padrão de barra com ações de `useQaStageTab.tsx`/`usePublicationTab.tsx`.
> 1. **I-2** (task_06 · 06.3): em `apps/web/src/features/issues/assigned-work/hooks/useManualTestTab.tsx`, com versão pronta e operadora, a barra mostra "Abrir para testar" junto de "Ver terminal". O botão fica desabilitado durante o pedido e quando `folderAvailable=false`, com "A pasta do trabalho não existe mais nesta máquina.". A leitora não vê o botão. A lista de passos (ou os passos devolvidos pelo clique), o resultado e os avisos ficam no topo de "Teste local". O estado do pedido precisa ser compartilhado entre barra e sub-aba, num hook só.
> 2. Atualize `components/ManualTestOpenAction.test.tsx` e `hooks/useManualTestTab.test.tsx` para procurar o botão na barra, e ajuste `apps/web/e2e/manual-test.spec.ts` se o seletor mudar (use `stageBar(page)`).
>
> Restrições: as mesmas regras de código; textos exatamente como na spec.
> Ao terminar, rode e mostre: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ManualTestOpenAction.test.tsx src/features/issues/assigned-work/hooks/useManualTestTab.test.tsx src/features/issues/assigned-work/components/ManualTestStage.test.tsx`, `pnpm --dir apps/web typecheck`, `pnpm --dir apps/web lint` e `pnpm --dir apps/web test:e2e e2e/manual-test.spec.ts`.

### Lote 3: robustez do lançador · backend · low

> Corrija sem alterar nada fora do listado. Antes, leia a review-001 (M-1, M-2) e REQ-024/B-05 da spec.
> 1. **M-1** (task_05 · 05.2): em `packages/api/src/infra/manual-test/gnomeDesktopTestLauncher.ts`, sem `DISPLAY` e sem `WAYLAND_DISPLAY` no ambiente, lance `TerminalUnavailable` antes de gravar o script. Teste em `gnomeDesktopTestLauncher.test.ts`.
> 2. **M-2** (task_05 · 05.2): cada tentativa de `fetch` tem tempo limite nomeado (`AbortSignal.timeout`), e `manualTestUrlWait.ts` encerra pelo prazo total de 180 s, medido por um relógio injetável. Ajuste o teste dos 91 polls, se necessário.
>
> Restrições: as mesmas regras de código.
> Ao terminar, rode e mostre: `pnpm --dir packages/api exec vitest run src/infra/manual-test/` e `pnpm --dir packages/api typecheck`.
