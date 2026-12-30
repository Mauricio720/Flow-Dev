---
title: "Revisão de conformidade 003: Conflitos com a base resolvidos antes da publicação"
type: backend
complexity: low
verdict: APROVADO
lotes: 0
---

# Revisão de conformidade 003: Conflitos com a base resolvidos antes da publicação

> **Data:** 2026-12-29 · **Escopo:** as correções de `reviews/correcoes-002.md`, tudo o que elas tocaram e os itens da feature que dependem delas (9 tarefas, 33 mini-tarefas), mudanças não commitadas · **Intervalo:** `c596246` + pasta de trabalho
> **Spec:** `docs/specs/conflitos-antes-da-publicacao/spec.md`, `_tasks.md` e `task_01.md` a `task_09.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, skills `software-testing` e `e2e-environment`

Nos caminhos abaixo, `A/` é `packages/api/src/application/services/`, `I/` é `packages/api/src/infra/` e `T/` é `packages/api/test/`.

## Veredito: APROVADO

Os três achados da revisão 002 estão corrigidos, e nenhum achado novo apareceu. Restaurar não apaga mais nada atrás de link simbólico nem para pela metade, conferido com reproduções próprias em git real.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 0 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` e unitários de `assigned-work` | não repetidos: nenhum arquivo de `apps/web` mudou desde a revisão 002, quando passaram (0 erros de lint; 1296 testes) | ✅ |
| `pnpm --dir packages/api exec vitest run` (serviços review, automation, publication, worktrees, terminal e `src/infra`) | 148 arquivos, 883 passaram, sem "Unhandled Errors" | ✅ |
| Integração: `regression`, `base-`, `publication`, `worktree`, `pull-request`, `automation` | 131 arquivos, 606 passaram | ✅ |
| `scan_diff.py --worktree --max-lines 100` | sem dependência nova; nenhum arquivo tocado pelas correções passa de 100 linhas | ✅ |
| Reproduções com git real, fora do repositório | 7 casos, todos com o resultado esperado | ✅ |
| 6 e2e em um só comando | `regression-cycle` e `worktree-choice` passaram; `base-conflicts`, `publication`, `automation` e `automation-direct` falharam por tempo | ver abaixo |
| Os 4 que falharam, cada um sozinho | 1 passou em cada: instáveis no lote | ✅ |

`packages/api` não tem script de lint. A suíte completa e o e2e completo não rodaram, por pedido. A Regressão roda a suíte.

No lote, a carga da máquina estava em torno de 10. `base-conflicts` esgotou os 90 s do teste esperando a página recarregar as abas; sozinho, terminou em 57 s. Na revisão 002, ele tinha passado no lote.

## Achados da revisão 002

| Achado | Situação | Evidência desta revisão |
|---|---|---|
| B-1 Restaurar apaga atrás de link ou para pela metade | corrigido | `I/worktrees/gitRestoreFiles.ts`, `isRemovable`: só remove quando todos os pais são pastas reais. `T/base-integrator-restore-limits.test.ts` passa. Reproduções próprias: `thing` como arquivo, link para pasta ignorada, link para fora da worktree e sessão que troca a pasta por link. Em todas, `restore` devolve `true`, a pasta volta igual e o arquivo guardado continua lá |
| M-1 Erro de escrita no git | corrigido | `I/terminal/gitCommands.ts` ouve o erro de `stdin`. 30 chamadas em pasta inexistente devolveram `ok: false`, sem erro não tratado; `gitCommandsInput.test.ts` |
| M-2 Parâmetros | corrigido | `execute`, `calculateMerge`, `open` e os dois construtores recebem um objeto; `failAndRestore` virou `fail`; nenhum `import()` em `T/base-integrator-check.test.ts`. A leitura das chamadas não mostrou mudança de comportamento |

Dois casos vizinhos também foram conferidos: arquivo ignorado em uma pasta que a base troca por arquivo, e link ignorado onde a base traz uma pasta. Nos dois, a integração é recusada antes de escrever.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-010, BR-03 | ✅ | B-1 acima; `T/base-integrator-restore*.test.ts`, `T/regression-integration-worker-restore.test.ts` |
| NFR-03 | ✅ | B-1 acima; `T/base-integrator-guard.test.ts` |
| §14, limpeza das referências | ✅ | M-1 acima; `T/publication-opened-integration.test.ts`, `T/worktree-remove-backups.test.ts` |
| REQ-004 a REQ-009, REQ-011 a REQ-013 | ✅ | os testes de integração da rodada passam depois da mudança em `WorkBaseService` e `RegressionStepTurn` |
| REQ-014 a REQ-023, BR-06, NFR-02 | ✅ | `T/publication-*.test.ts`, `T/pull-request-*.test.ts` e `T/automation*.test.ts` passam |
| Demais itens da spec, "não muda" e fora de escopo | ✅ | aprovados na revisão 002; o código deles não mudou |
| V-12 | ✅ | `apps/web/e2e/base-conflicts.spec.ts` passou sozinho; instável no lote |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Até 100 linhas por `.ts` | ✅ | o maior arquivo tocado tem 100 |
| Até 3 parâmetros | ✅ | M-2 acima |
| Sem comentários | ✅ | nenhum novo |
| Dublê conforme o risco (`software-testing`) | ✅ | os testes novos usam git real |
| `testTimeout` e workers intactos | ✅ | sem mudança de configuração |

## Achados

Nenhum.

## O que depende de você

- **Decisão (continua aberta):** confirmar as premissas PR-01 a PR-05 (§11): quem corrige a Regressão resolve o conflito; base local divergente parte do commit local; 20 PRs mais recentes; área de preparação volta como pendente; falha da integração não aceita "seguir assim mesmo". Opções: confirmar todas ou mudar alguma. Recomendação: confirmar, porque o código já as segue.
- **Decisão (continua aberta):** comparar com outros PRs também em trabalho sem worktree? Hoje só compara com worktree, e a publicação dos demais mostra "não foram conferidos". Opções: comparar também, ou não comparar e esconder esse texto. Recomendação: não comparar e esconder, porque nesse modo a pasta é a do clone.
- **Decisão (continua aberta):** quando alguns PRs conflitam e outros não puderam ser comparados, a tela mostra só os conflitos achados. A REQ-021 não trata desse caso. Opções: deixar assim, ou acrescentar que a lista está incompleta. Recomendação: acrescentar, porque a lista de hoje parece completa.
- **Verificação manual (continua aberta):** com um modelo real, ver se a resolução preserva os dois lados e se ele pergunta na hora certa (§22).

## Falhas preexistentes

Nenhuma nova.

## Divergências entre o registro de correções e a evidência

Nenhuma. O registro observa que `git checkout-index -f` apaga arquivos ignorados criados durante a tentativa dentro de uma pasta que volta a ser arquivo. Não é achado: antes da integração, esse caminho era um arquivo, então nada anterior a ela se perde.

## Prompt de correção

Nenhum lote: não há achado a corrigir.
