---
status: completed
title: Impressão digital do código do trabalho
type: backend
complexity: high
---

# Task 02: Impressão digital do código do trabalho

## Visão geral
Calcula um identificador do código atual do trabalho a partir da árvore do git, sem tocar no índice real. É o que diz se uma Regressão aprovada ainda vale. Inclui a localização da pasta do trabalho, que pode ser o worktree ou o clone.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- BR-03: mudança é qualquer arquivo criado, alterado ou removido, exceto `.md`, `docs/`, `.flow-spec/` e ignorados pelo git. Transformar em commit o mesmo conteúdo não é mudança.
- NFR-01: a conferência DEVE levar até 500 ms neste repositório.
- NFR-02: a conferência NÃO DEVE alterar arquivos, área de preparação, branch nem commits.
- B-06 (parte do git): se não der para ler o git, o resultado é "desconhecido" (`null`), nunca uma exceção.

## Interfaces
- **Consome:** `runGit` (`packages/api/src/infra/terminal/gitCommands.ts`), `worktreeTargetOf` e `effectiveChoice` (`application/services/worktrees/worktreeRules.ts`), `stageTaskReader` (hoje privado em `infra/publicationStageComposition.ts`).
- **Produz:**
  - `interface CodeFingerprintReader { read(folder: string): Promise<string | null> }` em `packages/api/src/application/worktrees/codeFingerprint.ts`
  - `class GitCodeFingerprint implements CodeFingerprintReader` em `packages/api/src/infra/worktrees/gitCodeFingerprint.ts`
  - `class WorkCodeService { current(input: { taskId: string; projectId: string }): Promise<string | null> }` em `packages/api/src/application/services/worktrees/workCodeService.ts`
  - `createWorkCodeService(database: Database): WorkCodeService` em `packages/api/src/infra/workCodeComposition.ts`

## Mini-tarefas

- [x] **02.1 — Árvore do código com índice temporário**
  - **Arquivos:** `application/worktrees/codeFingerprint.ts` (criar), `infra/worktrees/gitCodeFingerprint.ts` (criar), `infra/terminal/gitCommands.ts` (aceitar variáveis de ambiente extras), `packages/api/test/git-code-fingerprint.test.ts` (criar)
  - **Testes:** V-07a, V-07b, V-07c, V-07d, V-07e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/git-code-fingerprint.test.ts` e `pnpm --dir packages/api exec vitest run src/infra/terminal/gitCommands.test.ts` passam
  - **Nota:** `runGit` já fixa `GIT_OPTIONAL_LOCKS=0`; acrescente só um parâmetro opcional para `GIT_INDEX_FILE`, sem mudar as chamadas atuais.
- [x] **02.2 — Impressão digital a partir do trabalho**
  - **Arquivos:** `application/services/worktrees/workCodeService.ts` (criar), `infra/workCodeComposition.ts` (criar), `infra/publicationStageComposition.ts` (exportar o leitor da tarefa), `packages/api/test/work-code-service.test.ts` (criar)
  - **Testes:** V-07f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-code-service.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Caminhos sem prefixo são relativos a `packages/api/src`. Skill: `layered-backend` (porta em `application`, git em `infra`).

Sequência de DEC-02: descobrir o índice real (`git rev-parse --git-path index`), copiá-lo para um arquivo temporário fora do repositório, `git add -A` com `GIT_INDEX_FILE` apontando para a cópia, retirar do índice temporário `*.md` em qualquer pasta, `docs/` e `.flow-spec/`, e `git write-tree`. Apague o temporário também quando algo falhar.

Pontos fáceis de errar:
- O caminho devolvido por `--git-path` pode ser relativo à pasta; em worktree ele fica fora dela.
- Um repositório recém-criado não tem arquivo de índice nem commit. É o caso do clone dos e2e, e precisa funcionar.
- `docs/` e `.flow-spec/` são os da raiz; `packages/x/docs/a.ts` continua contando como código.
- Em `StageTask`, `checkoutPath` é sempre a pasta do clone, mesmo quando `mode` é `worktree`. A pasta certa nesse modo é `worktreeTargetOf(checkoutRoot, issueNumber).path`.

### Arquivos relevantes
- `packages/api/test/checkout-branch-preparer.test.ts`: molde de teste com repositório git temporário real.
- `packages/api/test/worktree-support.ts`: mundo com clone e worktree reais.
- `infra/worktrees/worktreeGit.ts`: estilo das chamadas de git.

### Arquivos afetados
- `infra/terminal/gitCommands.ts`, `infra/publicationStageComposition.ts`.

### Decisões relacionadas
- DEC-02 (§17): por que a árvore, e não o commit, as edições das sessões ou as datas dos arquivos.

## Premissas
- Se a pasta do worktree não existir, o resultado é `null` ("desconhecido"); o serviço não cria o worktree.

## Testes atribuídos
- [ ] V-07a: editar, criar (sem `git add`) e remover um arquivo de código, um de cada vez → identificador diferente em cada caso; desfazer a mudança → identificador original · git real em pasta temporária
- [ ] V-07b: mudar `README.md`, `docs/x.ts`, `.flow-spec/r.txt` e um arquivo ignorado → identificador igual; mudar `packages/x/docs/a.ts` → diferente · git real
- [ ] V-07c: mesmo conteúdo antes e depois de `git commit`, inclusive com parte em stage → identificador igual · git real
- [ ] V-07d: com um arquivo em stage, um modificado e um novo → `git status --porcelain`, o conteúdo do índice, a branch e o `HEAD` são iguais antes e depois da leitura, e nenhum temporário sobra · git real
- [ ] V-07e: pasta sem git e pasta inexistente → `null`; repositório sem nenhum commit → identificador válido, que muda ao criar um arquivo · git real
- [ ] V-07f: trabalho em modo worktree e trabalho em modo clone → cada um lê a própria pasta: mudar o clone não altera o identificador do trabalho em worktree · serviço, Postgres e git reais

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- NFR-01: tempo de uma leitura neste repositório, com a árvore limpa e com um arquivo alterado, medido por comando e anotado no registro; os dois até 500 ms. Não vira asserção de tempo na suíte, para não criar teste instável.
- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes uma vez, ao final; typecheck sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->
- 2026-12-23 · 02.1 · `GitCodeFingerprint` calcula `write-tree` com cópia temporária do índice, remove `.md`, `docs/` e `.flow-spec/` e sempre limpa o temporário; `runGit` aceita env adicional. A primeira V-07b identificou corretamente `.gitignore` como código alterado; movi a regra de ignore para o commit inicial do fixture. Ambos os comandos “Pronto quando” passaram: integração `git-code-fingerprint.test.ts` (5 testes) e unidade `gitCommands.test.ts` (2).
- 2026-12-23 · 02.2 · Exportado `stageTaskReader`; `WorkCodeService` seleciona o checkout ou o worktree próprio e a composição injeta Git + reader. `work-code-service.test.ts` passou (2) e `pnpm --dir packages/api typecheck` passou. Medição sequencial no clone limpo: 493,44; 213,73; 144,46; 162,85; 125,50 ms. Com um arquivo alterado: 124,34; 131,96; 130,04; 139,32; 133,28 ms (máximos abaixo de 500 ms). Medição paralela preliminar foi descartada por contenção simultânea.
- Fechamento · `pnpm --dir packages/api test` → passou (221 arquivos, 1366 testes); `pnpm --dir packages/api test:integration` → passou (406 arquivos, 1650 testes; 2 arquivos e 5 testes pulados).
