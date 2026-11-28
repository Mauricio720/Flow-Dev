---
title: "Revisão de conformidade 003: Publicar o trabalho com commits e PR depois da Revisão"
type: docs
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 1
---

# Revisão de conformidade 003: Publicar o trabalho com commits e PR depois da Revisão

> **Data:** 2026-11-28 · **Escopo:** feature inteira, depois da rodada de correções da review-002 (lote 1: M-1, M-2), conferindo as correções e o que elas tocaram · **Intervalo:** mudanças não commitadas sobre `HEAD` (`24f37d6`)
> **Spec:** `docs/specs/publicacao-com-commits-e-pr/spec.md`, `_tasks.md`, `task_01.md`…`task_08.md`, `reviews/review-001.md`, `reviews/review-002.md`
> **Regras lidas:** `CLAUDE.md`, `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `software-testing`

## Veredito: APROVADO COM RESSALVAS

O M-1 da review-002 foi corrigido e testado em git real e no serviço. O M-2, registrar a rodada de correções nas tarefas, não foi feito pela segunda vez. Seguem abertas também as 4 atualizações de spec. Não há defeito de código pendente.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 1 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 162 arquivos, 1021 testes | ✅ |
| `pnpm --dir packages/api test:integration` | exit 0 · 251 arquivos, 1069 testes, 2 arquivos e 5 testes pulados (os mesmos de antes) | ✅ |
| `pnpm --dir apps/web test` (1ª) | exit 1 · 1 falha: `CodexSessionReadOnly.test.tsx` › V-51h ("Unable to find … Vou começar pela análise.") | ❌ |
| `vitest run CodexSessionReadOnly.test.tsx` (3 vezes) | 7/7 nas três | ✅ |
| `pnpm --dir apps/web test` (2ª) | exit 0 · 137 arquivos, 737 testes | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| Playwright | não rodado: a rodada mexeu só no caminho de erro do modo sem worktree, que o V-12 não percorre, e em nenhum arquivo da web. O V-12 passou na review-002 | — |

A falha do V-51h não tem relação com a feature:
- nenhum arquivo de `apps/web` mudou nesta rodada;
- o teste é de outra feature (sessões do Codex) e passou isolado três vezes e na repetição da suíte completa.

É um teste intermitente já existente. Vale abrir uma investigação à parte, mas ele não pesa neste veredito.

## Correções da review-002

| Achado | Status | Evidência da correção | Teste que prova |
|---|---|---|---|
| M-1: `failed` virava `publication_branch_exists` | ✅ | O porto ganhou `origin_unrecorded` (`checkoutBranchPreparer.ts`), devolvido pelo `prepare` quando o `git config` falha depois do `switch` (`gitCheckoutBranchPreparer.ts:19`). `publicationStartChecks.ts:18-20` traduz cada resultado num motivo próprio (`publication_branch_exists`, `publication_origin_unrecorded`, `publication_branch_failed`), com mensagens em pt-BR em `taskErrorMessage.ts:19-20` e código `PRECONDITION_FAILED` em `taskErrorMapper.ts` | `checkout-branch-preparer.test.ts` ("reports when the branch is created but its origin cannot be recorded", com `config.lock` real); `publication-start-checkout.test.ts` (`it.each` para os três resultados, conferindo motivo, mensagem do mapper e nenhuma publicação gravada) |
| M-2: registro da rodada nas tarefas | ❌ | `task_03.md` a `task_06.md` não mudaram desde a review-001 (última alteração às 16:24), e nenhum `task_NN.md` cita a review-001 ou a review-002 | — |

**O que a correção tocou e foi conferido de novo:**
- `TaskErrorReason` ganhou dois valores, e `taskErrorMessage.ts` (34 linhas, função com menos de 30) e `taskErrorMapper.ts` cobrem os dois.
- O typecheck verde mostra que toda implementação do porto aceita o novo `origin_unrecorded`.
- `publication-support.ts` ganhou `prepareResult` para os casos novos, sem mudar os casos que já existiam.
- O caminho feliz continua com `flowbase` gravado (`checkout-branch-preparer.test.ts`, primeiro caso).

## Conformidade com a spec

Nenhum item mudou de status desde a review-002. Todos os REQ, NFR, DEC, casos de borda e V-xx da feature estão ✅. REQ-011 e REQ-012 ganharam motivos mais precisos no caminho de erro.

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts`, funções ≤ 30 linhas (`code-standards.md`) | ✅ | arquivos tocados entre 34 e 80 linhas |
| Sem comentários, constantes nomeadas | ✅ | sem comentários novos; mensagens no catálogo |
| Camadas (`layered-backend`) | ✅ | o resultado novo nasce no porto em `application/worktrees/` e é implementado em `infra/` |
| Registro de execução das tarefas (`_tasks.md`, "Como executar", passos 2 e 5) | ❌ | M-2 |

## Achados

### M-1 (Menor): a rodada de correções continua sem registro nas tarefas (reaberto da review-002 M-2)
- **Onde:** seção "Registro de execução" de `task_03.md`, `task_04.md`, `task_05.md` e `task_06.md`.
- **Contra:** `_tasks.md`, "Como executar (controle)", passo 2 ("anota no 'Registro de execução' os comandos e o resultado") e passo 5.
- **Problema:** as tarefas não dizem que B-1, I-1, I-2 e os menores das reviews 001 e 002 foram corrigidos, nem com quais comandos. O lote 1 da review-002 pedia isso e não foi feito.
- **Correção esperada:** uma entrada por tarefa afetada, com os achados (review-001 B-1, I-1, I-2, M-1 a M-4; review-002 M-1), os arquivos e os comandos rodados, com o resultado. Não mude `status` nem caixas.

## Atualizações de spec a discutir

As mesmas 4 das reviews anteriores, ainda sem decisão. O código segue a premissa descrita em cada uma:
- **Aba escondida × US-01 cen. 4 / US-02 cen. 1:** sem publicação anterior e sem revisão aprovada, a aba não aparece (`publicationModel.ts:21`).
- **Idempotência de `worktree.remove`:** a `requestKey` não é guardada (`worktreeChoiceService.ts:30`).
- **Sessão da publicação aberta ignorada na remoção** (`worktreeRemovalService.ts:40-41`), contra a letra de REQ-022.
- **Motivos que a spec não define:**
  - os textos de remoção em `worktreeRemovalRules.ts:8-19`, inclusive o de origin indisponível;
  - os dois motivos novos do modo sem worktree em `taskErrorMessage.ts:19-20`.

## Divergências entre o relatório do implementador e a evidência
- O lote da review-002 pedia M-1 e M-2; só o M-1 aparece no código e nos arquivos.
- Fora da feature, `packages/api/.preflight.tmp.ts` e `.playwright-mcp/` continuam sem rastreamento e não devem entrar no commit.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | docs | low | M-1 | task_03, task_04, task_05, task_06 | — |

### Lote 1: registrar as rodadas de correção · docs · low

> Edite só a seção "Registro de execução" de `docs/specs/publicacao-com-commits-e-pr/task_03.md`, `task_04.md`, `task_05.md` e `task_06.md`. Leia antes `reviews/review-001.md`, `reviews/review-002.md` e `reviews/review-003.md`.
> 1. **M-1:** em cada tarefa, acrescente uma entrada "Correções (review-001 e review-002)" com os achados que pertencem a ela, os arquivos alterados e os comandos rodados, com o resultado:
>    - task_03: B-1 (`flowbase`), M-4 (origin indisponível), review-002 M-1 (`origin_unrecorded`);
>    - task_04: B-1 (base da etapa), I-1 (motivo do lançamento), M-2 (DAO obrigatório), review-002 M-1 (motivos do start);
>    - task_05: I-2 (categoria no log), M-1 (divisão do teste);
>    - task_06: M-3 (`planRun.start` e `work_closed`).
>
> Restrições: não mude `status`, caixas `[x]`, critérios nem qualquer outro arquivo.
> Ao terminar, rode e mostre a saída de `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/publicacao-com-commits-e-pr` (deve continuar com 8 `completed` e validação OK).
