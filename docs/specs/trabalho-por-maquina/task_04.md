---
status: completed
title: Branch do GitHub: consultar, buscar e preparar a worktree
type: backend
complexity: high
---

# Task 04: Branch do GitHub: consultar, buscar e preparar a worktree

## Visão geral
Entrega as operações de git de que a troca e a abertura de sessão precisam: achar o remoto certo, consultar e buscar só a branch da issue, e levar a worktree local até ela sem nunca descartar trabalho. Não toca no banco e não depende das outras tasks.

<critical>
- LEIA a spec (`spec.md`, nesta pasta), `AGENTS.md`, `.claude/rules/code-standards.md` e as skills indicadas em "Detalhes de implementação" antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados; concorrência sincronizada por transação, nunca por espera fixa.
- NÃO rode a suíte completa nem o e2e completo: isso é da etapa de Regressão. Rode só os testes citados aqui, os que cobrem diretamente os arquivos que você alterou, e o typecheck e o lint dos pacotes alterados (`packages/api` não tem script de lint). Não aumente `testTimeout` nem defina `TEST_DATABASE_URL`.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-012: DEVE buscar a branch no GitHub e preparar a worktree conforme a tabela da seção 7.
- REQ-015: SE a branch da máquina divergir, DEVE recusar, mostrar a pasta e não alterar nenhum arquivo.
- NFR-02: a consulta desiste em 10 s e a busca em 60 s.
- NFR-03: mensagens e logs nunca incluem a URL do remoto; o motivo é um de: sem rede, sem permissão, tempo esgotado ou falha do git.
- Proibido: `reset`, `--force`, `stash`, checkout ou mudança de arquivo no clone de destino.

## Interfaces
- **Consome:** `runGit`, `repositorySlugOf`, `worktreeGit.ts`, `copyMissingEnvFiles`, `WorktreeTarget`.
- **Produz**, em `src/application/worktrees/remoteBranch.ts`:
  - `type RemoteFailure = "no_network" | "no_permission" | "timeout" | "git_failed"`;
  - `type RemoteLookup = { kind: "found"; remote: string } | { kind: "missing"; remote: string } | { kind: "unavailable"; reason: RemoteFailure }`;
  - `interface RemoteBranchReader { lookup(input: { checkoutRoot: string; repository: string; branch: string }): Promise<RemoteLookup>; fetch(input: { checkoutRoot: string; remote: string; branch: string }): Promise<{ kind: "fetched"; ref: string } | { kind: "unavailable"; reason: RemoteFailure }> }`;
  - e, em `src/application/worktrees/worktreeTransferPreparer.ts`, `interface WorktreeTransferPreparer { prepare(input: { target: WorktreeTarget; source: { kind: "remote"; ref: string } | { kind: "local_or_head" } }): Promise<TransferPreparation> }`, com `TransferPreparation = { kind: "ready"; path: string } | { kind: "diverged" | "behind_dirty" | "folder_conflict" | "branch_busy"; path: string } | { kind: "failed" }`.

## Mini-tarefas

- [x] **04.1 — Consultar e buscar a branch remota**
  - **Arquivos:** `packages/api/src/application/worktrees/remoteBranch.ts`, `src/infra/worktrees/{gitRemoteBranchReader,gitRemoteFailure}.ts` e `gitRemoteFailure.test.ts` (criar), `src/infra/terminal/gitCommands.ts`, `test/remote-repository-support.ts` e `test/remote-branch-reader.test.ts` (criar)
  - **Testes:** V-04g, V-04i, V-04j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/remote-branch-reader.test.ts` e `pnpm --dir packages/api exec vitest run src/infra/worktrees src/infra/terminal/gitCommands.test.ts` passam; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** leia a URL crua com `git config --get-regexp`, como `execGitCheckoutInspector.ts`; `git remote get-url` aplica `insteadOf` e quebraria a comparação nos testes. `runGit` precisa informar quando o processo morreu por tempo. Os limites entram pelo construtor, com 10 s e 60 s como padrão. Rode o git com `LC_ALL=C` para classificar o erro.
- [x] **04.2 — Worktree nova a partir da branch do GitHub**
  - **Arquivos:** `src/application/worktrees/worktreeTransferPreparer.ts`, `src/infra/worktrees/gitWorktreeTransferPreparer.ts` (criar), `src/infra/worktrees/worktreeGit.ts`, `test/worktree-transfer-create.test.ts` (criar)
  - **Testes:** V-04a, V-04h, V-04k
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-transfer-create.test.ts test/worktree-open.test.ts` passa
  - **Nota:** cria com acompanhamento da remota e copia os `.env` como `GitWorktreeManager.ensure`.
- [x] **04.3 — Branch que já existe: avançar, manter ou recusar**
  - **Arquivos:** `src/infra/worktrees/gitWorktreeTransferPreparer.ts`, `src/infra/worktrees/worktreeBranchPosition.ts` (criar), `test/worktree-transfer-existing.test.ts` (criar)
  - **Testes:** V-04b, V-04c, V-04d, V-04e, V-04f, V-04l
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/worktree-transfer-existing.test.ts test/worktree-transfer-create.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** com pasta, `merge --ff-only` dentro da worktree. Sem pasta, avance a referência só se for descendente e então crie a pasta. Decida por `merge-base --is-ancestor`, antes de escrever qualquer coisa.

## Detalhes de implementação
Skills: `layered-backend`. Espelhe `gitWorktreeManager.ts` e reaproveite a conferência de pasta (`folderOf`) sem duplicá-la. Fluxo: spec §16 "Troca", passos 2 e 3.

No suporte de teste, o "GitHub" é um repositório bare local ligado por `git config url.<bare>.insteadOf <url do github>` no clone; assim a URL configurada continua correspondendo ao projeto. Para tempo esgotado, use um `GIT_SSH_COMMAND` que não responde e um limite curto injetado.

### Arquivos relevantes
- `src/application/services/worktrees/worktreeRules.ts`: `worktreeTargetOf` define pasta e branch.
- `test/worktree-support.ts`: `committedClone` e `git`.

### Decisões relacionadas
- DEC-03 (spec §17): esta task prepara o git; o banco muda na task 06.

## Premissas
- `flowbase` (a base do PR, gravada na criação da branch) é configuração local e não viaja pelo git. Numa worktree criada a partir do GitHub ela fica ausente, e a base sugerida na publicação passa a ser a branch padrão do remoto, editável no formulário. É o comportamento aceito na P-05 da spec.

## Testes atribuídos
Fronteira real: git real com bare local, em pastas temporárias.
- [ ] V-04a: branch só no GitHub, com 3 commits → worktree criada com os 3 commits, acompanhando a remota, e `.env` copiado
- [ ] V-04b: branch atrasada, com pasta limpa → avança até a do GitHub; a mesma situação sem pasta → branch avançada e pasta criada
- [ ] V-04c: branch local que já contém tudo (igual ou à frente), com mudanças sem commit → mesma posição e mudanças intactas
- [ ] V-04d: branch atrasada e com mudanças sem commit → `behind_dirty` com a pasta; branch e arquivos iguais
- [ ] V-04e: branch divergente → `diverged` com a pasta; branch e arquivos iguais
- [ ] V-04f: branch em uso em outra pasta, pasta ocupada por outra coisa, e pasta em outra branch → recusa com o caminho de cada caso, sem alterar nada
- [ ] V-04g: clone com `origin` de outro repositório e `upstream` do projeto → consulta e busca usam `upstream`
- [ ] V-04h: `local_or_head`: com branch local → usa a local; sem ela → cria a partir do commit atual do clone
- [ ] V-04i: remoto inacessível e sem permissão → `no_network` e `no_permission`; nenhuma branch nem referência criada; a URL com credencial não aparece no resultado nem no log
- [ ] V-04j: servidor que não responde → `timeout` na consulta e na busca, sem branch criada
- [ ] V-04k: clone de destino em outra branch e com mudanças sem commit → HEAD, branch e arquivos do clone iguais depois de preparar
- [ ] V-04l: máquina que já teve o trabalho, com a pasta antiga limpa e novos commits no GitHub → a mesma pasta é atualizada (B-05)

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `grep -nE "reset|--force|stash"` nos arquivos novos não encontra nada.
- Typecheck dos pacotes alterados (e lint de `apps/web`, se alterado) sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com resultado, desvios. -->
- 04.1 (2026-12-24): leitor seleciona remoto pela URL crua correspondente ao slug, consulta/busca só a branch pedida, classifica falhas sem expor stderr e informa timeout no runner. Teste de remoto real (2 testes), testes de infra (2 arquivos, 3 testes) e typecheck API passaram.
- 04.2 (2026-12-24): criação a partir de ref remota ou branch local/HEAD, com cópia dos `.env`; comprovados branch remota com commits, tracking, estado dirty do clone intacto e as duas origens de `local_or_head`. Teste dirigido passou (2 arquivos, 9 testes).
- 04.3 (2026-12-24): compara ancestralidade antes de escrever; avança apenas com fast-forward, preserva branches iguais/à frente, recusa divergência e pasta dirty atrasada, e retorna o caminho em conflitos/branch busy. Teste dirigido passou (2 arquivos, 9 testes); typecheck API passou.
