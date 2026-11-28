---
title: "Revisão de conformidade 002: Publicar o trabalho com commits e PR depois da Revisão"
type: backend
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 1
---

# Revisão de conformidade 002: Publicar o trabalho com commits e PR depois da Revisão

> **Data:** 2026-11-28 · **Escopo:** feature inteira, depois da rodada de correções da review-001 (lotes 1 a 3), conferindo cada correção e o que ela tocou · **Intervalo:** mudanças não commitadas sobre `HEAD` (`24f37d6`)
> **Spec:** `docs/specs/publicacao-com-commits-e-pr/spec.md`, `_tasks.md`, `task_01.md`…`task_08.md`, `reviews/review-001.md`
> **Regras lidas:** `CLAUDE.md`, `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: APROVADO COM RESSALVAS

Os 7 achados da review-001 foram corrigidos, cada um com um teste que falharia sem a correção. Todas as verificações passaram, incluindo o e2e V-12. Restam um menor novo no caminho de erro do `prepare`, o registro da rodada de correções que faltou nas tarefas e as 4 atualizações de spec já apontadas na review-001, ainda sem decisão.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 2 | 4 |

## Verificação executada

Rodei tudo em sequência, sem suítes em paralelo, para não repetir as falhas de tempo da review-001.

| Comando | Saída | Resultado |
|---|---|---|
| `tasks_status.py docs/specs/publicacao-com-commits-e-pr` | 8 tarefas `completed`, 24/24 | ✅ |
| `scan_diff.py --worktree --max-lines 100` | nenhuma dica nova no código da feature; `schema.ts` (130) já passava de 100 antes da feature | — |
| `pnpm --dir packages/api test` | exit 0 · 162 arquivos, 1021 testes | ✅ |
| `pnpm --dir packages/api test:integration` | exit 0 · 251 arquivos, 1065 testes, 2 arquivos e 5 testes pulados (os mesmos de antes) | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 137 arquivos, 737 testes | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` + `test:e2e e2e/publication.spec.ts` | exit 0 · 1 passed (V-12), 0 skipped | ✅ |

## Correções da review-001

| Achado | Status | Evidência da correção | Teste que prova |
|---|---|---|---|
| B-1: `flowbase` sem worktree | ✅ | `gitCheckoutBranchPreparer.ts:19` grava `branch.<branch>.flowbase` = branch anterior; com HEAD destacado (`from: null`), não grava | `checkout-branch-preparer.test.ts:34` (`flowbase = main`), `:58` (ausente com HEAD destacado), `:47` (valor anterior intacto) |
| B-1: base vem da branch atual | ✅ | `publicationStageLoader.ts:38`: com plano `create` e `from`, a base é `from`; senão, `defaultBase` | `publication-stage.test.ts:6-12` espera `baseBranch` e `createsBranchFrom` = `feature/x` |
| I-1: motivo cru no lançamento | ✅ | `publicationLaunch.ts:23` usa `taskErrorMessage` para `TaskError`. O catálogo saiu de `controllers/` para `application/services/tasks/taskErrorMessage.ts`, e `taskErrorMapper.ts` passou a importá-lo, sem `application` depender de `controllers` | `publication-start.test.ts:43-49` com `TaskError("session_service_offline")` |
| I-2: `reason` do relatório no log | ✅ | `PublicationOutcome.category` (`publicationReport.ts:3`); `publicationFinisher.ts:17` loga só a categoria | `publication-step.test.ts:69-70` (texto ausente, `report_blocked`); V-05b continua verde |
| I-2: falha de lançamento sem log | ✅ | `publicationLaunch.ts:26` registra `publication_finished` com `launch_failed`; `logFinished` injetado em `publicationComposition.ts:19` | `publication-start.test.ts:48` |
| M-1: teste com 103 linhas | ✅ | `session-context-builder.test.ts` 91 linhas; V-10a/b em `session-context-publication-skill.test.ts` (46) | as duas suítes passam |
| M-2: método opcional com `!` | ✅ | `terminalSessionDao.ts:98` obrigatório; `!` removido de `publicationComposition.ts:19`; typecheck verde | typecheck |
| M-3: `planRun.start` em trabalho encerrado | ✅ | `planRunService.ts:26` chama `requireOpenWork` antes de qualquer leitura ou gravação; `planRunComposition.ts` injeta `choices` | `work-closed.test.ts:72-77` (recusa `work_closed`, nenhuma execução gravada) |
| M-4: falha do `ls-remote` vira "branch ausente" | ✅ | `gitCommands.ts` devolve `exitCode`; `worktreeRemoval.ts:16` separa exit 2 (`no_upstream`) do resto (`origin_unavailable`), com texto em `worktreeRemovalRules.ts:17` | `worktree-removal.test.ts:38-42` (origin inacessível); B-08 continua coberto em `:33-35` |

**O que as correções tocaram e foi conferido de novo:**
- `taskErrorMapper.ts`: os códigos tRPC não mudaram, e as mensagens vêm do mesmo catálogo. Os testes de router e de `work-closed` conferem `PRECONDITION_FAILED` + "O trabalho local foi encerrado".
- `GitResult` ganhou `exitCode` opcional: os outros usos de `runGit` continuam compilando e passando (integração completa verde).
- `PublicationServiceDeps.logFinished` é obrigatório: as composições e as fixtures foram atualizadas.

## Conformidade com a spec

Os itens que estavam ✅ na review-001 continuam assim. A integração completa, a web e o e2e passaram de novo. Os itens que mudaram de status:

| Item | Antes | Agora | Evidência |
|---|---|---|---|
| REQ-011 | 🟡 | ✅ | B-1 acima |
| US-04 cen. 1 | ❌ | ✅ | `publication-stage.test.ts:6-12` |
| DEC-04 | 🔀 | ✅ | `flowbase` gravado nos dois modos (`worktreeGit.ts:44`, `gitCheckoutBranchPreparer.ts:19`) |
| §7.3 "sessão não abriu" | 🟡 | ✅ | I-1 acima |
| NFR-01, §18, §19 | 🟡 | ✅ | I-2 acima |
| REQ-025 / DEC-05 | ✅ com ressalva | ✅ | M-3 acima |
| REQ-023 / B-08 | ✅ | ✅ | motivo separado para origin inacessível (M-4) |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`code-standards.md`) | ✅ | arquivos tocados: `work-closed.test.ts` 100, `publicationReport.ts` 69, `publicationStageLoader.ts` 47, `taskErrorMessage.ts` 32. `schema.ts` já passava de 100 antes da feature |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, sem linhas em branco internas | ✅ | `launchPublication` recebe um objeto; `taskErrorMessage` tem 18 linhas |
| Sem comentários | ✅ | scanner sem `comment-added` |
| Camadas (`layered-backend`) | ✅ | catálogo de mensagens em `application/`, importado pelo controller; `infra/` só implementa portas |
| Sem `--force` nem `branch -D` (NFR-02) | ✅ | `worktreeRemoval.ts` inalterado nesse ponto |
| Não aumentar `testTimeout` nem reduzir workers | ✅ | nenhum config de teste alterado |

## Achados

### M-1 (Menor): se o `git config` do `flowbase` falhar, a API diz que a branch já existia, e a pasta já trocou de branch
- **Onde:**
  - `packages/api/src/infra/worktrees/gitCheckoutBranchPreparer.ts:19`: "`if (plan.from && !(await runGit(... "config", ...))).ok) return { kind: "failed" }`", depois de o `switch -c` já ter mudado a pasta;
  - `publicationStartChecks.ts:18`: "`if (prepared.kind !== "ready") throw new TaskError("publication_branch_exists")`".
- **Contra:** REQ-012 ("recusar … sem trocar de branch"); REQ-011 (o registro da origem faz parte da criação).
- **Problema:**
  - A operadora lê "A branch flow/issue já existe…", mas a pasta já está em `flow/issue-<N>` sem `flowbase`.
  - Na tentativa seguinte o plano é `already_on_branch`: a publicação segue sem origem, e a base cai na branch padrão.
  - É raro (`git config` quase não falha), mas a mensagem esconde o que aconteceu.
- **Correção esperada:** escolher uma das duas saídas.
  - Considerar a criação pronta mesmo sem `flowbase` (`ready/created`), já que a base ainda pode ser editada.
  - Ou recusar com um motivo próprio, que diga que a branch foi criada mas a origem não foi registrada.
  - Em qualquer caso, `failed` não vira `publication_branch_exists`.

### M-2 (Menor): a rodada de correções não ficou registrada nas tarefas
- **Onde:** `task_03.md`, `task_04.md`, `task_05.md` e `task_06.md`, seção "Registro de execução". Nenhuma entrada cita a review-001, os comandos rodados ou o resultado das correções.
- **Contra:** `_tasks.md`, "Como executar (controle)", passo 2 ("anota no 'Registro de execução' os comandos e o resultado"); passo 5 (a rodada de correções faz parte do controle).
- **Problema:** a evidência desta revisão existe, mas quem ler as tarefas não vê que B-1, I-1, I-2 e M-1 a M-4 foram corrigidos, nem com quais comandos.
- **Correção esperada:** uma entrada por tarefa afetada, com o achado, os arquivos e os comandos (com o resultado).

## Atualizações de spec a discutir

As 4 da review-001 continuam abertas. O código segue a premissa de cada uma, e a spec precisa registrar a escolha:
- **Aba escondida × US-01 cen. 4 / US-02 cen. 1:** sem publicação anterior e sem revisão aprovada, a aba não aparece (§7.2, `publicationModel.ts:21`). Por isso o texto "Publique depois de uma revisão aprovada" só aparece quando já houve uma publicação.
- **Idempotência de `worktree.remove`:** a `requestKey` não é guardada; repetir o pedido depois da remoção devolve a etapa (`worktreeChoiceService.ts:30`).
- **Sessão da publicação aberta na remoção:** ela é ignorada, mesmo antes de terminar (`worktreeRemovalService.ts:40-41`), apesar de REQ-022 pedir "sem sessão não encerrada".
- **Textos de REQ-022 e o novo de origin indisponível:** `worktreeRemovalRules.ts:8-19` tem motivos que a spec não define, agora incluindo "Não foi possível consultar o origin agora; tente de novo".

## Divergências entre o relatório do implementador e a evidência
- Nenhuma alegação falsa: cada correção foi conferida no código e por teste rodado nesta sessão.
- O único problema é a ausência de registro da rodada nas tarefas (M-2).
- Fora da feature, continuam sem rastreamento `packages/api/.preflight.tmp.ts` e `.playwright-mcp/`, que não devem entrar no commit da publicação.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | low | M-1, M-2 | task_03, task_04, task_05, task_06 | — |

### Lote 1: saída do `prepare` sem origem e registro da rodada · backend · low

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/publicacao-com-commits-e-pr/reviews/review-002.md` (achados M-1 e M-2).
> 1. **M-1** (task_03 · 03.2, task_04 · 04.2): `packages/api/src/infra/worktrees/gitCheckoutBranchPreparer.ts` e `packages/api/src/application/services/publication/publicationStartChecks.ts`: uma falha ao gravar o `flowbase` depois do `switch -c` não pode virar `publication_branch_exists`. Ou devolva `ready/created` mesmo assim, ou recuse com um `TaskError` próprio e uma mensagem em pt-BR em `taskErrorMessage.ts`, dizendo que a branch foi criada mas a origem não foi registrada. Teste: em `packages/api/test/publication-start-checkout.test.ts`, um `prepare` que devolve `failed` não produz `publication_branch_exists`.
> 2. **M-2**: no "Registro de execução" de `task_03.md`, `task_04.md`, `task_05.md` e `task_06.md`, acrescente uma entrada da rodada de correções da review-001 (achados B-1, I-1, I-2, M-1 a M-4), com os arquivos e os comandos rodados, com o resultado. Não mude `status` nem as caixas das mini-tarefas.
>
> Restrições: arquivos `.ts` com até 100 linhas, funções com até 30 linhas, sem comentários, textos em pt-BR, sem novas dependências.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/checkout-branch-preparer.test.ts test/publication-start-checkout.test.ts test/publication-start.test.ts`, `pnpm --dir packages/api typecheck` e `pnpm lint`.
