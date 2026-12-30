# Correções da review-002

## Lote 1 (2026-12-29)

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| B-1 | corrigido | `test/base-integrator-restore-limits.test.ts` (casos em `test/base-integrator-link-support.ts`): `thing` como arquivo, link para pasta ignorada e link para pasta fora da worktree; arquivo da base mais fundo; `.gitignore` trazido pela base ou criado pela sessão atrás de link; sessão trocando pasta trazida pela base por link; trabalho com a pasta `thing/` e base com o arquivo `thing` | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator-restore.test.ts test/base-integrator-restore-limits.test.ts`: 2 arquivos, 29 testes passaram |

**O que mudou** (`src/infra/worktrees/gitRestoreFiles.ts`): a remoção só acontece quando todos os pais do caminho são pastas reais e o próprio caminho não é uma pasta. Vale para `removeFile` (usada por `removeIncoming` e `removeCreated`) e para `removeCreatedRules`. Só `ENOENT` e `ENOTDIR` contam como ausente; outro erro de leitura faz a restauração devolver `false`.

**Antes da correção:** 6 dos casos novos falharam (os de arquivo e link do achado, os dois vizinhos e o da pasta no lugar do arquivo da base, que estourava `EISDIR`). Os de troca pela sessão já passavam e ficam como proteção. Sem a linha de `removeCreatedRules`, os dois casos de `.gitignore` voltam a falhar.

**Verificações do lote**

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator test/regression-integration-worker` | 17 arquivos, 98 testes passaram |
| `pnpm --dir packages/api typecheck` | sem erros |

`packages/api` não tem script de lint. Nenhum e2e passa pela restauração, então nenhum foi rodado.

## Observado fora do lote, sem correção

Quando a restauração põe um arquivo do trabalho no lugar de uma pasta, `git checkout-index -f` apaga a pasta inteira, inclusive arquivos ignorados criados dentro dela depois do início da integração. Reproduzido com o mesmo comando do git em uma pasta descartável. Já era assim antes desta correção e não faz parte do B-1.

## Lote 2 (2026-12-29)

Os caminhos partem de `packages/api/`.

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| M-1 | corrigido | `src/infra/terminal/gitCommandsInput.test.ts` (git real): pasta inexistente com entrada grande; git que termina sem ler a entrada; entrada grande lida até o fim e entrada vazia continuam `ok: true`. Antes, 20 chamadas geravam `EPIPE` sem tratamento | `pnpm --dir packages/api exec vitest run src/infra/terminal`: 20 arquivos, 83 testes passaram, sem "Unhandled Errors" |
| M-2 | corrigido | não se aplica | `pnpm --dir packages/api typecheck`: sem erros; `grep -n "import(" packages/api/test/base-integrator-check.test.ts`: nenhuma saída; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/base-integrator test/regression-integration test/publication-base test/pull-request`: 32 arquivos, 162 testes passaram |

### O que mudou

- **M-1** (`gitCommands.ts`): o erro de `stdin` é ouvido. A chamada devolve `ok: false` também quando o git sai com sucesso sem ter lido a entrada inteira.
- **M-2:** `execute`, `calculateMerge`, `WorkBaseRecorder.open` e os construtores de `WorkBaseService` e `PullRequestConflicts` recebem um objeto; `failAndRestore` foi incorporada a `fail`; `branchCommit` recebe o mundo do teste; os três `import()` viraram import no topo. `runGit` não mudou.
- **Fora da lista do achado:** `linkTo`, em `test/base-integrator-link-support.ts`, criado pelo lote 1 depois da revisão, também tinha 4 parâmetros e passou a receber um objeto.

### Verificação do lote

| Comando | Resultado |
|---|---|
| `pnpm --dir packages/api exec vitest run src/application/services/review src/application/services/publication src/application/services/worktrees src/infra` | 103 arquivos, 547 testes passaram |
| integração `test/regression test/base- test/publication test/pull-request test/worktree test/review- test/automation test/work-` | 212 arquivos, 880 testes passaram |
| `pnpm --dir apps/web e2e:prepare` e `e2e/base-conflicts.spec.ts` | 1 passou |

`packages/api` não tem script de lint. `apps/web` não mudou neste lote.

## Observado no lote 2, sem correção

O `tsconfig.json` de `packages/api` só inclui `src`, então os testes não passam por verificação de tipos. Entre os arquivos tocados aqui, `pull-request-warnings.test.ts` e `regression-integration-recovery.test.ts` têm dublês desatualizados (`listAbandonedForHost` e `backupRef` ausentes); os testes passam.
