---
title: "Revisão de conformidade 002: Conflitos com a base resolvidos antes da publicação"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 2
---

# Revisão de conformidade 002: Conflitos com a base resolvidos antes da publicação

> **Data:** 2026-12-29 · **Escopo:** as correções de `reviews/correcoes-001.md`, tudo o que elas tocaram e a feature inteira (9 tarefas, 33 mini-tarefas), mudanças não commitadas · **Intervalo:** `c596246` + pasta de trabalho
> **Spec:** `docs/specs/conflitos-antes-da-publicacao/spec.md`, `_tasks.md` e `task_01.md` a `task_09.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `apps/web/AGENTS.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, skills `software-testing` e `e2e-environment`

Nos caminhos abaixo, `A/` é `packages/api/src/application/services/`, `I/` é `packages/api/src/infra/` e `T/` é `packages/api/test/`. Os demais partem da raiz.

## Veredito: REPROVADO

Os 21 achados da revisão 001 foram corrigidos, e as conferências passam. O código novo da restauração, porém, tem um defeito que perde dados. Quando a base cria uma pasta com o nome de um link simbólico do trabalho, restaurar apaga o arquivo que está atrás do link, mesmo ignorado pelo git ou fora da worktree, e responde que deu certo. Se o trabalho tem um arquivo comum com esse nome, a restauração para pela metade. Os dois casos foram reproduzidos com git real.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 1 | 0 | 2 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `tasks_status.py docs/specs/conflitos-antes-da-publicacao` | 9 `completed`, 33/33, validação OK | ✅ |
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 0 erros, 1 aviso antigo em `useConversationScroll.ts` | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` | 1296 passaram | ✅ |
| `pnpm --dir packages/api exec vitest run` (serviços review, automation, publication, worktrees, terminal e `src/infra`) | 879 passaram | ✅ |
| Integração, 261 arquivos ligados à mudança, com todas as migrations | 1019 passaram, 1 falhou, 5 pulados (2 arquivos opcionais que usam o Claude real) | ✅ com a linha abaixo |
| `test/session-latency.test.ts`, sozinho | 1 passou: instável com carga paralela, já conhecido | ✅ |
| `scan_diff.py --worktree --max-lines 100` | sem dependência nova; os 2 arquivos acima de 100 linhas são `schema.ts` (declarações do banco) e `RegressionControls.test.tsx` (`.tsx`, fora do limite) | ✅ |
| Reproduções com git real, fora do repositório | ver B-1 e M-1 | ❌ |
| `pnpm --dir apps/web e2e:prepare` | banco recriado e migrado | ✅ |
| 6 e2e em um só comando: `base-conflicts`, `regression-cycle`, `worktree-choice`, `publication`, `automation`, `automation-direct` | os 3 primeiros passaram; os 3 últimos falharam por tempo | ver abaixo |
| `automation-direct`, `automation` e `publication`, cada um sozinho | 1 passou em cada: instáveis no lote | ✅ |

A suíte completa e o e2e completo não rodaram, por pedido. A Regressão roda a suíte.

Também foram reproduzidos, com resultado certo: restaurar modo executável, link simbólico, binário, nome com quebra de linha e arquivo marcado com `git add -N`; `core.autocrlf` ligado; arquivo renomeado dos dois lados; marcas de conflito com CRLF; pasta do trabalho contra arquivo da base; e a conferência de ignorados neste repositório, que levou 148 ms (antes, 20 s).

## Achados da revisão 001

| Achado | Situação | Evidência desta revisão |
|---|---|---|
| B-1 Restauração | corrigido | `T/base-integrator-restore*.test.ts` e `T/regression-integration-worker-restore.test.ts` passam. O código novo trouxe o B-1 desta revisão |
| B-2 Cópia antes de escrever | corrigido | `I/worktrees/gitTreeApplication.ts` guarda `antes` antes de escrever; `T/base-integrator-guard.test.ts` |
| B-3 Marcas de conflito | corrigido | `T/base-integrator-check.test.ts`, `T/base-integrator-complete.test.ts` e reprodução com CRLF |
| B-4 Testes de migration | corrigido | todos os testes de migration passam |
| B-5 Limpeza das cópias | corrigido | `T/publication-opened-integration.test.ts`, `T/worktree-remove-backups.test.ts` |
| B-6 Casos sem teste | corrigido | o comando do achado não aponta falta; os testes novos usam worker, Postgres e git reais, com dublê só do agente e da API do GitHub |
| B-7 Jornada V-12 | corrigido | `base-conflicts` passou no lote |
| I-1 Mudança pendente fora do commit | corrigido | `T/base-integrator-complete.test.ts` |
| I-2 Clone fora da branch padrão | corrigido | `T/worktree-base-start*.test.ts` |
| I-3 Formato no pedido | corrigido | `regressionIntegrationPrompt.test.ts` |
| I-4 Tempo dos ignorados | corrigido | 148 ms neste repositório |
| I-5 Automação sem worktree | corrigido | `T/automation-base-conflict.test.ts` |
| I-6 Remoto de outro nome | corrigido | `T/pull-request-conflicts.test.ts`, com git real |
| I-7 Base inválida | corrigido | `requireValidBase` roda antes da conferência; `T/publication-base-check.test.ts` |
| I-8 Reuso da sessão | corrigido | `T/regression-integration-steps.test.ts` |
| M-1 a M-6 | corrigidos | testes de cada achado passam; no M-5, o maior arquivo tem 94 linhas e não há comentário |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a REQ-003 | ✅ | `T/worktree-base-start*.test.ts`, `WorktreeChoiceSection.test.tsx` |
| REQ-004 a REQ-009 | ✅ | `T/regression-base-integration.test.ts`, `T/regression-integration-worker-*.test.ts`, V-06 |
| REQ-010, BR-03 | 🟡 | A restauração falha quando a base troca um arquivo ou link por uma pasta: B-1 |
| REQ-011 a REQ-013 | ✅ | V-05j, V-05x, V-11a a V-11d |
| REQ-014 a REQ-017 | ✅ | `T/publication-base-*.test.ts` |
| REQ-018 | ✅ | V-08a a V-08h; `T/automation-base-journey.test.ts` |
| REQ-019, BR-06, NFR-02 | ✅ | `T/pull-request-conflicts.test.ts` |
| REQ-020 | ✅ | V-09f, V-09g |
| REQ-021 | ✅ | V-11h. Comparação parcial em "O que depende de você" |
| REQ-022, REQ-023 | ✅ | `T/publication-opened-*.test.ts`, V-10f a V-10l |
| BR-01, BR-02, BR-04, BR-05, BR-07 | ✅ | V-07e, V-04, V-05y |
| B-01 a B-10 | ✅ | V-02, V-03, V-05k a V-05q |
| NFR-01 | ✅ | I-4 acima |
| NFR-03 | ❌ | Apaga arquivo ignorado ou fora da worktree: B-1 |
| NFR-04 | ✅ | V-11k |
| DEC-01 a DEC-05, §14, §18, §19, §20 | ✅ | código e testes acima; migration 0079 aplica e reverte |
| Comportamento que não muda (§9) | ✅ | V-01g, V-05t, V-07a, V-07g |
| V-12 | ✅ | `apps/web/e2e/base-conflicts.spec.ts` |
| Fora de escopo (§4) | ✅ | Nada a mais; sem dependência nova |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Até 100 linhas por `.ts` (`code-standards.md`, "File Size") | ✅ | Só `schema.ts`, que já passava do limite e apenas declara tabelas |
| Até 3 parâmetros (`code-standards.md`, "Parameters") | ❌ | M-2 |
| Sem comentários (`code-standards.md`, "Comments") | ✅ | Nenhum novo |
| Dublê conforme o risco (`software-testing`) | ✅ | Ver B-6 acima |
| Locators acessíveis e testes independentes (`e2e-testing.md`) | ✅ | `apps/web/e2e/base-conflicts.spec.ts` |
| Sem dado sensível; `testTimeout` e workers intactos | ✅ | Sem mudança |

## Achados

### B-1 (Bloqueante) — Restaurar apaga arquivo atrás de link ou para pela metade · task_01 · 01.4
- **Onde:**
  - `packages/api/src/infra/worktrees/gitRestoreFiles.ts`, `removeFile` — `await rm(join(root, file), { force: true })`
  - `packages/api/src/infra/worktrees/gitRestoreFiles.ts`, `removeIncoming` — chama `removeFile` para cada arquivo trazido pela base, depois de `checkoutFiles` já ter recriado os do trabalho
  - `packages/api/src/infra/worktrees/gitRestoreFiles.ts`, `removeCreatedRules` — `rm(join(path, file), { force: true })` com o mesmo risco
- **Contra:** NFR-03 ("nenhuma falha da integração DEVE apagar ou alterar trabalho sem commit nem arquivos ignorados pelo git"), REQ-010 e BR-03
- **Problema:** o trabalho tem `thing`, e a base cria `thing/x.txt`. Ao restaurar, `thing` volta primeiro; depois o sistema remove `thing/x.txt`, caminho que já passa por `thing`. Reproduzido com git real:
  - `thing` é link para `cache/`, pasta ignorada com `x.txt`: `cache/x.txt` é apagado, e `restore` devolve `true`;
  - `thing` é link para uma pasta fora da worktree: o `x.txt` de fora é apagado, e `restore` devolve `true`;
  - `thing` é arquivo comum: `rm` lança `ENOTDIR`, `restore` devolve `false`, e a pasta fica com o arquivo `thing~<sha>` e o índice da integração.

  Nos dois primeiros casos, nada avisa a operadora, e o arquivo não está nas cópias de segurança.
- **Correção esperada:** a remoção nunca atravessa link simbólico e trata como já ausente o caminho cujo pai não é uma pasta real. Remover os arquivos da base antes de recriar os do trabalho também resolve, desde que a remoção continue sem atravessar links criados pela sessão. Nos três casos, `restore` devolve `true`, a pasta volta ao estado anterior e nada fora da lista muda.
- **Teste de regressão:** em `T/base-integrator-restore-limits.test.ts`, com git real: base cria `thing/x.txt` e o trabalho tem `thing` como (a) arquivo, (b) link para pasta ignorada com `x.txt`, (c) link para pasta fora da worktree com `x.txt`. Cada caso confere o retorno, o estado da pasta e o conteúdo de `x.txt`. Mais um caso em que a sessão troca uma pasta trazida pela base por um link.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-restore.test.ts test/base-integrator-restore-limits.test.ts` → passa com os casos novos

### M-1 (Menor) — Erro de escrita no git derruba o processo · task_06 · 06.3
- **Onde:** `packages/api/src/infra/terminal/gitCommands.ts`, `execute` — `child.stdin?.end(input)` sem tratar o evento `error`
- **Contra:** §14: falha ao apagar as referências só é registrada
- **Problema:** se o git termina antes de ler a entrada, o Node emite `EPIPE` sem ninguém ouvindo, e isso encerra o processo do servidor. Chamando `runGitWithInput` em uma pasta inexistente, houve 45 erros não tratados em 60 chamadas. No produto é raro: `discardIntegrationRefs` lista as referências antes, então a pasta teria de sumir entre os dois comandos.
- **Correção esperada:** o erro de `stdin` é ouvido, e a chamada devolve `{ ok: false }` como qualquer outra falha do git.
- **Teste de regressão:** `runGitWithInput` em pasta inexistente, com entrada grande, devolve `ok: false` sem erro não tratado.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/infra/terminal` → passa com o caso novo e sem "Unhandled Errors"

### M-2 (Menor) — Funções novas com mais de 3 parâmetros · task_01, task_02, task_05
- **Onde:**
  - `packages/api/src/application/services/review/regressionStepTurn.ts`, `failAndRestore` — 4 parâmetros
  - `packages/api/src/application/services/worktrees/workBaseRecorder.ts`, `open` — 4 parâmetros
  - `packages/api/src/infra/worktrees/gitMergeCalculation.ts`, `calculateMerge` — 4 parâmetros
  - `packages/api/src/infra/terminal/gitCommands.ts`, `execute` — 4 parâmetros
  - `packages/api/src/application/services/worktrees/workBaseService.ts`, construtor — 8 parâmetros
  - `packages/api/src/application/services/worktrees/pullRequestConflicts.ts`, construtor — 4 parâmetros
  - `packages/api/test/base-integrator-check.test.ts`, `branchCommit` — 4 parâmetros
  - `packages/api/test/base-integrator-check.test.ts:71-72` — `import()` dentro da linha
- **Contra:** `code-standards.md`, "Parameters"
- **Problema:** passam do limite do projeto. O registro de correções já os apontava como pendentes.
- **Correção esperada:** um objeto de entrada em cada um e import no topo do arquivo, sem mudar comportamento. `runGit` já tinha 4 parâmetros antes deste trabalho e fica como está.
- **Teste de regressão:** não se aplica.
- **Conferência:** `pnpm --dir packages/api typecheck` → exit 0; `grep -n "import(" packages/api/test/base-integrator-check.test.ts` → nenhuma saída; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator test/regression-integration test/publication-base test/pull-request` → passa

## O que depende de você

- **Decisão (continua aberta):** confirmar as premissas PR-01 a PR-05 (§11): quem corrige a Regressão resolve o conflito; base local divergente parte do commit local; 20 PRs mais recentes; área de preparação volta como pendente; falha da integração não aceita "seguir assim mesmo". Opções: confirmar todas ou mudar alguma. Recomendação: confirmar, porque o código já as segue.
- **Decisão (continua aberta):** comparar com outros PRs também em trabalho sem worktree? Hoje só compara com worktree, e a publicação dos demais mostra "não foram conferidos". Opções: comparar também, ou não comparar e esconder esse texto. Recomendação: não comparar e esconder, porque nesse modo a pasta é a do clone.
- **Decisão (nova):** quando alguns PRs conflitam e outros não puderam ser comparados, a tela mostra só os conflitos achados. A REQ-021 não trata desse caso. Opções: deixar assim, ou acrescentar que a lista está incompleta. Recomendação: acrescentar, porque a lista de hoje parece completa.
- **Verificação manual (continua aberta):** com um modelo real, ver se a resolução preserva os dois lados e se ele pergunta na hora certa (§22). Vale fazer depois do lote 1.

A dúvida sobre a demora de `publication` e `automation` saiu da lista: os dois passaram sozinhos nesta rodada e ficam registrados como instáveis no lote.

## Falhas preexistentes

`test/session-latency.test.ts` mede tempo e falha só com muitos arquivos em paralelo; passou sozinho.

## Divergências entre o registro de correções e a evidência

- B-1 da revisão 001 "corrigido" → a conferência passa, mas a restauração ainda perde dados no caso do B-1 desta revisão, que o registro não cita.
- Nas demais, nenhuma.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-1 | task_01 | — |
| 2 | refactor | low | M-1, M-2 | task_01, task_02, task_05, task_06 | 1 |

### Lote 1 — Restauração sem atravessar links · backend · critical

> Corrija o achado B-1 de `docs/specs/conflitos-antes-da-publicacao/reviews/review-002.md`. Registre a correção em `reviews/correcoes-002.md`.
>
> 1. **B-1** (task_01 · 01.4) — `packages/api/src/infra/worktrees/gitRestoreFiles.ts` (`removeFile`, `removeIncoming`, `removeCreatedRules`): remover um arquivo nunca atravessa link simbólico, e um caminho cujo pai não é pasta real conta como ausente (NFR-03, REQ-010, BR-03). Escreva antes os testes do achado em `packages/api/test/base-integrator-restore-limits.test.ts` e veja-os falhar.
>
> Restrições: git sem shell e sem `git stash`; nunca alterar o clone da operadora; sem comentários; `.ts` com até 100 linhas; funções com até 30 linhas e 3 parâmetros; sem dependência nova; não definir `TEST_DATABASE_URL`; sem commit, push ou PR.
>
> Verificação: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator test/regression-integration-worker` e `pnpm --dir packages/api typecheck` passam.

### Lote 2 — Entrada do git e parâmetros · refactor · low

> Corrija os achados M-1 e M-2 de `docs/specs/conflitos-antes-da-publicacao/reviews/review-002.md`. Registre em `reviews/correcoes-002.md`.
>
> 1. **M-1** (task_06 · 06.3) — `packages/api/src/infra/terminal/gitCommands.ts`: ouvir o erro de `stdin`; a chamada devolve `ok: false`. Teste: pasta inexistente com entrada grande.
> 2. **M-2** (task_01, 02, 05) — os locais listados no achado: objeto de entrada no lugar de mais de 3 parâmetros e import no topo, sem mudar comportamento.
>
> Restrições: sem comentários; `.ts` com até 100 linhas; não mudar a assinatura de `runGit`; não definir `TEST_DATABASE_URL`; sem commit, push ou PR.
>
> Verificação: as conferências dos dois achados passam.
