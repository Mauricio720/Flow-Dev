---
title: "Revisão de conformidade 002: etapa de Regressão"
type: backend
complexity: medium
verdict: REPROVADO
lotes: 3
---

# Revisão de conformidade 002: etapa de Regressão

> **Data:** 2026-12-23 · **Escopo:** feature inteira, com foco nas correções da review-001 e no que elas tocaram · **Intervalo:** `06b3c4e` + mudanças não commitadas
> **Spec:** `docs/specs/etapa-de-regressao/spec.md`, `_tasks.md`, `task_01.md` a `task_08.md` · **Registro conferido:** `reviews/correcoes-001.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment` e `software-testing`

## Veredito: REPROVADO

Dos nove achados da review-001, sete estão resolvidos. A correção da impressão digital criou um defeito novo: ela falha em projetos que ignoram `docs/` ou `.flow-spec/` no git, e a publicação fica travada sem saída. Além disso, o leitor do relatório passou a recusar qualquer texto depois da tabela de falhas, e o teste da reabertura da correção passa mesmo sem a correção.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 1 | 2 | 1 | 1 |

## Situação dos achados da review-001

| Achado | Situação | Evidência desta revisão |
|---|---|---|
| B-1, "instável" recusado | ✅ Resolvido | As duas grafias são lidas; o molde do pedido passa pelo leitor em teste |
| B-2, linhas ignoradas | ✅ Resolvido | `1`, `F1`, `**F-01**` e linha sem barra são recusadas; efeito colateral em I-1 |
| B-3, conferência sem teste | ✅ Resolvido | Com a conferência removida, os 2 testes novos falham |
| I-1, pedido errado na reabertura | 🟡 Código resolvido, teste não | A sondagem envia `regressionFixPrompt`; o teste não protege isso (I-2) |
| I-2, repositórios grandes | 🟡 Resolvido, com defeito novo | Índice acima de 1 MB funciona; pastas ignoradas pelo git não (B-1) |
| I-3, regra do reteste | ✅ Resolvido | Frase de volta em `qaPrompts.ts:59`, sem jornada vizinha |
| M-1, limites | ✅ Resolvido | 96, 88 e 82 linhas; `regressionStageLoader.ts` recebe objetos |
| M-2, sobras | 🟡 Uma restou | `regressionReport.ts:55` (M-1) |
| M-3, log | ✅ Resolvido | Com os registros removidos, os 2 testes falham |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 · 1 aviso fora desta mudança | ✅ |
| API, unidade: review, terminal, publication, notifications, execution-review | exit 0 · 491 testes | ✅ |
| API, integração: Regressão, QA, revisão, impressão digital, publicação, notificações, código do trabalho, revisão da execução e teste manual | exit 1 · 575 passaram, 1 falhou (`review-cycle-shell-writes`) | ⚠️ |
| `review-cycle-shell-writes`, 16 repetições: sozinho, no grupo `test/review-` e com carga paralela | todas passaram | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` | exit 0 · 1034 testes | ✅ |
| `e2e:prepare` e e2e `regression-cycle`, `publication`, `qa-cycle`, um por vez | exit 0 · 1 teste em cada, nenhum pulado | ✅ |
| Mutação: sem a conferência do veredito | 2 testes falham | ✅ |
| Mutação: sem os registros de log | 2 testes falham | ✅ |
| Mutação: sem a correção de `openMissing` | `regression-cycle-step` continua com 2 de 2 passando | ❌ (I-2) |
| Impressão digital em repositórios temporários com pastas ignoradas | `null` com `docs/` ou `.flow-spec/` ignorada | ❌ (B-1) |
| Impressão digital neste repositório | 48 a 81 ms, com o mesmo valor do algoritmo anterior; `git status` igual | ✅ |
| `tasks_status.py` | 8/8 tarefas, validação OK | ✅ |

**Falha intermitente sem causa provada:** `review-cycle-shell-writes` falhou uma vez, na execução maior (156 arquivos), e passou nas 16 repetições. O arquivo do teste não foi alterado por este trabalho. Também passou 10 vezes no código de `06b3c4e`, então não há prova de que a falha já existisse. Não a contei como achado; observe-a na Regressão.

**Não executado:** suíte completa e e2e completo, que o `AGENTS.md` reserva para a Regressão; `pnpm build`, porque nenhuma rota nem configuração de build mudou; e2e `qa-bugs` e `direct-execution-review`, que passaram na review-001 e cujos fluxos as correções não alteraram.

## Conformidade com a spec

Os itens que não aparecem aqui continuam como na review-001, sem mudança nas correções.

| Item | Status | Evidência |
|---|---|---|
| REQ-006, §9 (QA) | ✅ | `qaPrompts.ts:59`; V-03c |
| REQ-010, BR-02, US-03 cen. 2 e 3 | ✅ | `regressionReport.ts:4`; testes das duas grafias |
| REQ-013, DEC-04, V-03c, V-03d, V-03j | ✅ | `regressionStageValidation.test.ts`, provado por mutação |
| §15 (formato do relatório) | 🟡 | Texto depois da tabela derruba um relatório válido (I-1) |
| REQ-015 (corrigir) | 🟡 | Comportamento certo; reabertura sem teste real (I-2) |
| BR-03, REQ-019 a REQ-021 (código aprovado e trava) | ❌ | Sem impressão digital quando `docs/` ou `.flow-spec/` é ignorada (B-1) |
| BR-04, NFR-01, NFR-02 | ✅ | `git-code-fingerprint.test.ts`; 48 a 81 ms |
| §19 (log) | ✅ | `regressionStepTurn.ts`; provado por mutação |
| Fora de escopo | ✅ | As correções não trouxeram nada além do pedido |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`code-standards.md`, File Size) | ✅ | Só `drizzleReviewCycleWorkerDao.ts` passa (118), e já passava antes |
| Máx. 3 parâmetros (`code-standards.md`, Parameters) | ✅ | `regressionStageLoader.ts` |
| Sem comentários | ✅ | Nenhum novo nas correções |
| Sem timeouts maiores nem testes desligados (`AGENTS.md`) | ✅ | |
| Skills espelhadas | ✅ | `diff -rq`: só `direct-executor`, como antes |

## Achados

### task_02

### B-1 (Bloqueante) — A impressão digital falha quando `docs/` ou `.flow-spec/` é ignorada pelo git
- **Onde:**
  - `packages/api/src/infra/worktrees/gitCodeFingerprint.ts:10` — `ADD_PATHS` com `:(exclude,glob)docs/**` e `:(exclude,glob).flow-spec/**`
  - `packages/api/src/infra/worktrees/gitCodeFingerprint.ts` — `readTree`, chamada `git add -A -- ...ADD_PATHS`
- **Contra:** BR-03, REQ-019 a REQ-021
- **Problema:** se a pasta existe e está ignorada, o `git add` com esses caminhos termina com erro 1 ("Os caminhos a seguir são ignorados por um dos seus arquivos .gitignore"), e `read` devolve `null`. Acontece com `docs/` ou `.flow-spec/` no `.gitignore` e também em `.git/info/exclude`. O próprio Flow Dev grava em `.flow-spec/`, então basta o projeto ignorar essa pasta. O código fica sempre "desconhecido": a publicação trava, e rodar de novo ou aceitar não resolve. Antes da correção, o `git add -A` sem caminhos aceitava esses casos.
- **Correção esperada:** as pastas ignoradas não causam erro, e continuam valendo as exclusões, o limite de saída e o índice real intacto. Uma ordem que funcionou na sondagem: `git add -A` sem caminhos e, depois, o `git rm -r -f --cached --quiet --ignore-unmatch` que já existe, com `REMOVE_PATHS`.
- **Teste de regressão:** em `git-code-fingerprint.test.ts`, com `docs/` e `.flow-spec/` ignoradas e com arquivos dentro, a impressão não é nula, muda ao editar código e não muda ao editar arquivos dessas pastas. Cobrir `.gitignore` e `.git/info/exclude`.
- **Conferência:** `pnpm --dir packages/api test:integration test/git-code-fingerprint.test.ts` → passa, com o caso novo listado e o caso acima de 1 MB ainda passando.

### task_03

### I-1 (Importante) — Qualquer texto depois da tabela de falhas derruba o relatório
- **Onde:**
  - `packages/api/src/application/services/review/regressionReport.ts:17` — toda linha não vazia da seção, depois do cabeçalho, é tratada como falha
- **Contra:** spec §15, REQ-013
- **Problema:** um relatório com a tabela vazia seguida de "Nenhuma falha encontrada.", ou com uma observação depois das linhas, é recusado com "classificação de falha desconhecida: Nenhuma falha encontrada.". Agentes costumam escrever essa frase, e o pedido não a proíbe. A rodada verde falha, com um motivo enganoso, e a suíte completa precisa rodar de novo.
- **Correção esperada:** texto corrido separado da tabela por uma linha em branco é aceito. Continuam recusadas as linhas não reconhecidas da própria tabela e qualquer linha posterior da seção que contenha `|`, para que nenhuma falha seja ignorada (DEC-04).
- **Teste de regressão:** em `regressionReport.test.ts`, tabela vazia com "Nenhuma falha encontrada." e tabela com linha `base` seguida de observação são aceitas; `F-01 | teste | feature | evidência` depois de uma linha em branco é recusada.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/review/regressionReport.test.ts` → passa, com os três casos novos.

### task_04

### I-2 (Importante) — O teste da reabertura da correção passa sem a correção
- **Onde:**
  - `packages/api/test/regression-cycle-step.test.ts:39` — "reopens a missing regression execute session with the correction prompt"
- **Contra:** REQ-015; teste de regressão pedido no I-1 da review-001
- **Problema:** o teste abre a correção normalmente e depois apaga `executeSessionId`. A segunda abertura usa a mesma chave de pedido, então a sessão existente é devolvida e nada novo é iniciado. O pedido conferido é o da primeira abertura, que nunca passou por `openMissing`. Sem a linha corrigida em `reviewStepOpen.ts`, o teste continua verde. O código está certo, mas sem proteção.
- **Correção esperada:** montar o estado real da queda: ciclo em `executing`, papel `execute`, `executeSessionId` nulo e nenhuma sessão de correção criada antes. Conferir que a passada do worker inicia uma sessão nova, com finalidade `regression_execute` e o pedido da Regressão.
- **Teste de regressão:** o próprio teste corrigido, que deve falhar sem o desvio de `regression` em `openMissing`.
- **Conferência:** `pnpm --dir packages/api test:integration test/regression-cycle-step.test.ts` → passa; repetido com a linha `if (cycle.kind === "regression") return this.openRegressionFix(cycle, reportPath);` comentada temporariamente → esse teste falha.

### task_03 e task_05

### M-1 (Menor) — Sobras
- **Onde:**
  - `packages/api/src/application/services/review/regressionReport.ts:55` — desvio que devolve o mesmo que a linha seguinte
  - `packages/api/test/regression-cycle-get.test.ts:5` — `taskTerminalSessions` importado sem uso, deixado pela divisão do arquivo
- **Contra:** clareza; M-2 da review-001
- **Problema:** o desvio sugere uma regra especial para projetos sem suíte que não existe.
- **Correção esperada:** remover as duas sobras.
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -n "rows.length === 0" packages/api/src/application/services/review/regressionReport.ts` → nenhuma saída; `grep -c "taskTerminalSessions" packages/api/test/regression-cycle-get.test.ts` → 0.

## O que depende de você
- **Verificação manual** (continua da review-001): rodar uma Regressão com um agente real em um projeto com suíte e conferir se ele não roda a suíte completa antes da etapa, se classifica bem as falhas e se restringe o QA ao que mudou. Faça depois dos lotes 1 e 2.

## Falhas preexistentes
- Nenhuma comprovada. A falha intermitente de `review-cycle-shell-writes` está descrita em "Verificação executada".

## Divergências entre o relatório do implementador e a evidência
- `correcoes-001.md`, M-2: "nenhuma restante" → o desvio de `regressionReport.ts` continua lá (M-1).
- `correcoes-001.md`, I-1: teste apresentado como prova da reabertura → ele passa sem a correção (I-2).
- `correcoes-001.md`, I-2: corrigido → o caso grande funciona, mas a mudança quebrou os projetos com pastas ignoradas (B-1).

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | medium | B-1 | task_02 | — |
| 2 | backend | medium | I-1, M-1 | task_03, task_05 | — |
| 3 | test | medium | I-2 | task_04 | — |

**Podem rodar em paralelo:** 1, 2 e 3 (arquivos disjuntos).

### Lote 1 — Impressão digital com pastas ignoradas · backend · medium

> Corrija sem alterar nada fora do listado. Leia antes `docs/specs/etapa-de-regressao/reviews/review-002.md` (B-1) e as regras do projeto.
> 1. **B-1** (task_02) — `packages/api/src/infra/worktrees/gitCodeFingerprint.ts`: `docs/` e `.flow-spec/` ignoradas pelo git não podem causar `null` (BR-03, REQ-019). Rode `git add -A` sem caminhos no índice temporário e depois retire os excluídos com o `git rm --cached` que já existe. Teste: caso novo com `.gitignore` e com `.git/info/exclude`. Conferência: `pnpm --dir packages/api test:integration test/git-code-fingerprint.test.ts` → passa, com o caso acima de 1 MB.
>
> Restrições: não toque no índice real, não aumente o limite de saída de `gitCommands.ts` e não liste todos os arquivos. O arquivo de teste já tem 100 linhas: crie outro para o caso novo, com nome iniciado por `git-code-fingerprint`. Sem comentários.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api test:integration test/git-code-fingerprint test/publication-regression test/regression-cycle-get` e `pnpm --dir packages/api typecheck`. Registre a correção em `docs/specs/etapa-de-regressao/reviews/correcoes-002.md`.

### Lote 2 — Texto depois da tabela de falhas · backend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/etapa-de-regressao/reviews/review-002.md` (I-1 e M-1) e as regras do projeto.
> 1. **I-1** (task_03) — `packages/api/src/application/services/review/regressionReport.ts`: aceitar texto corrido depois da tabela, separado por linha em branco; continuar recusando linha não reconhecida da tabela e qualquer linha posterior da seção com `|` (§15, DEC-04). Teste: os três casos do achado. Conferência: `pnpm --dir packages/api exec vitest run src/application/services/review/regressionReport.test.ts` → passa.
> 2. **M-1** (task_03, task_05) — remover o desvio sem efeito de `regressionReport.ts:55` e o import sem uso de `packages/api/test/regression-cycle-get.test.ts:5`. Conferência: os dois `grep` do achado.
>
> Restrições: `.ts` até 100 linhas, funções até 30, sem comentários. Os testes atuais do leitor continuam passando sem mudar expectativas.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/review`, `pnpm --dir packages/api test:integration test/regression-` e `pnpm --dir packages/api typecheck`. Registre as correções em `docs/specs/etapa-de-regressao/reviews/correcoes-002.md`.

### Lote 3 — Teste da reabertura da correção · test · medium

> Corrija sem alterar nada fora do listado. Leia antes `docs/specs/etapa-de-regressao/reviews/review-002.md` (I-2) e a skill `software-testing`.
> 1. **I-2** (task_04) — `packages/api/test/regression-cycle-step.test.ts`: montar o ciclo em `executing`, papel `execute`, sem `executeSessionId` e sem nenhuma sessão de correção anterior; conferir que o worker inicia uma sessão `regression_execute` nova com o relatório, `etapa: regressao` e sem `reviews/etapa.md` (REQ-015). Mantenha a asserção do log. Conferência: `pnpm --dir packages/api test:integration test/regression-cycle-step.test.ts` → passa; com o desvio de `regression` em `openMissing` (`reviewStepOpen.ts`) comentado temporariamente, esse teste falha.
>
> Restrições: não mude código de produção; desfaça a alteração temporária; `.ts` até 100 linhas; sem comentários.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api test:integration test/regression-cycle-` e a saída da falha com o desvio comentado. Registre a correção em `docs/specs/etapa-de-regressao/reviews/correcoes-002.md`.
