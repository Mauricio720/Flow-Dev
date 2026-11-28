---
status: completed
title: Jornada e2e e documentação do produto
type: test
complexity: medium
---

# Task 08: Jornada e2e e documentação do produto

## Visão geral
Prova a feature ponta a ponta com Playwright (revisão aprovada → publicar → relatório `OPENED` → Publicado → remover worktree → ações escondidas), atualiza o `PRODUCT.md` e roda o gate final do monorepo antes da revisão contra a spec.

<critical>
- LEIA a spec (§22, §23 V-12, §24) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/e2e-testing.md`, `.agents/rules/code-standards.md`) antes de começar. Leia a skill `e2e-environment` antes de qualquer Playwright.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`.agents/skills/software-testing/SKILL.md`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §22 / V-12: a jornada US-01 + US-06 DEVE passar sem `fixme` nem `skip`, com UI, API, Postgres do e2e, worker de sessões com runtime roteirizado e worktree real.
- §24: `PRODUCT.md` registra a Publicação e o encerramento por remoção do worktree, no lugar de "o Flow Dev não remove worktrees".
- §24: suítes completas, typecheck e lint do monorepo passam.

## Interfaces
- **Consome:** tudo das tasks 01–07; fixtures de `apps/web/e2e/fixtures/` (`workSeed.ts`, `gitRepository.ts`, `sessionScript.ts`, `sessionFiles.ts`, `planRunScripts.ts`), `sessionWorkerSetup.ts`.
- **Produz:** `apps/web/e2e/publication.spec.ts`, roteiro do agente de publicação (`apps/web/e2e/fixtures/publicationScripts.ts`) e seed de ciclo de revisão aprovado.

## Mini-tarefas

- [x] **08.1 — Jornada e2e da publicação e da remoção do worktree**
  - **Arquivos:** `apps/web/e2e/publication.spec.ts` (criar), `apps/web/e2e/fixtures/publicationScripts.ts` (criar), `apps/web/e2e/fixtures/reviewCycleSeed.ts` (criar), `apps/web/e2e/fixtures/index.ts`, `apps/web/e2e/fixtures/gitRepository.ts` (bare como `origin`, se ainda não houver)
  - **Testes:** V-12
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web exec playwright test e2e/publication.spec.ts` passam, sem `fixme` nem `skip`
  - **Nota:** o roteiro grava `.flow-spec/publicacao/<id>.md` pelo `write_file` e faz o push da branch para o bare local, para que a remoção encontre o upstream. O `gh` não roda. Siga `worktree-choice.spec.ts` e `plan-run.spec.ts` (diálogo da sessão que abre sozinho).
- [x] **08.2 — `PRODUCT.md` e gate final do monorepo**
  - **Arquivos:** `apps/web/PRODUCT.md`
  - **Testes:** DP-03, DP-04
  - **Pronto quando:** `rg -n "não remove worktrees" apps/web/PRODUCT.md` sem resultado e `rg -n "Publicação" apps/web/PRODUCT.md` com resultado; `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration`, `pnpm --dir apps/web test`, `pnpm typecheck` e `pnpm lint` passam

## Detalhes de implementação
O seed parte de um trabalho com planejamento aprovado, escolha `worktree`, um ciclo de revisão `approved` e nenhuma sessão ativa. Use locators acessíveis (`getByRole`, `getByLabel`). Nenhuma credencial no arquivo de teste.

### Arquivos relevantes
- `.agents/skills/e2e-environment/SKILL.md`: preparo do banco, servidor na porta 3100, GitHub falso e worker.
- `apps/web/e2e/worktree-choice.spec.ts`, `plan-run.spec.ts`, `route-switch.spec.ts`: padrão de jornada com worker e worktree.
- `apps/web/PRODUCT.md`: trecho sobre worktrees.

### Arquivos afetados
- Ver a lista de cada mini-tarefa.

### Decisões relacionadas
- §22: o agente é o runtime roteirizado; a skill real com `gh` fica para o teste manual da operadora.

## Premissas
- Nenhuma.

## Testes atribuídos
- [x] V-12: operadora abre o trabalho com revisão aprovada → aba Publicação "Aguardando você" com `flow/issue-<N>`, base e "Fecha a Issue #<N>" → clica Publicar → "Publicando…" → o roteiro grava `status: OPENED` com a URL do PR → a etapa mostra "Publicado" e o link → clica Remover worktree e confirma → "Worktree removido"; a pasta do worktree não existe; Publicar de novo, Iniciar revisão e a abertura de sessão não aparecem · Playwright + API + Postgres e2e + worker com runtime roteirizado + worktree real.
- [x] DP-03: `PRODUCT.md` descreve a etapa Publicação e o encerramento do trabalho local pela remoção do worktree · comando `rg` do "Pronto quando".
- [x] DP-04: suítes completas da API (rápida e integração) e da web, typecheck e lint do monorepo passam · comandos do "Pronto quando".

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Nenhum `test.fixme` nem `test.skip` em `publication.spec.ts`.
- Nenhuma regra do AGENTS.md violada.

## Registro de execução
- 08.1: `e2e/publication.spec.ts` (V-12), `fixtures/publicationScripts.ts`, `fixtures/reviewCycleSeed.ts` e `addPublishedWorktree` em `fixtures/gitRepository.ts` (worktree real com um bare local como segundo remoto `published`, upstream configurado e `flowbase`; o `origin` continua apontando para o slug do GitHub, porque a verificação do clone exige isso). Fora da lista, com motivo: (1) o roteiro precisa gravar o relatório em `.flow-spec/publicacao/<id>.md`, cujo ID só existe depois do clique; o passo `write_file` ganhou o campo opcional `pathFromPrompt` (lê o caminho da linha `Relatório: …` do prompt) em `scriptedSessionSteps.ts` e `scriptedFileStep.ts`, com teste em `scriptedFileStep.test.ts`. (2) O e2e revelou dois defeitos reais da task 05/06: o `PublicationStep` do serviço de sessões buscava o repositório em `task_repository_snapshots`, vazia para trabalhos sem esse registro, e a publicação ficava em "Publicando…" sem erro; `publicationStepComposition.ts` passou a usar o repositório do projeto, a mesma fonte da API. E `WorktreeRemovalService` contava como "sessão aberta" a própria sessão da publicação aberta, que o Flow Dev encerra depois de gravar o resultado, o que impedia remover logo após Publicado; ela agora é ignorada (teste em `test/worktree-remove.test.ts`). `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web exec playwright test e2e/publication.spec.ts` → 1 passed, 0 failed, 0 skipped; sem `fixme` nem `skip`; o `gh` não roda, e nenhuma rota nova entrou no GitHub falso.
- 08.2: `PRODUCT.md` troca "o Flow Dev não remove worktrees" por "só remove um worktree depois da publicação" e descreve a etapa Publicação, o Publicar de novo, o Remover worktree e o encerramento do trabalho local. `rg -n "não remove worktrees" apps/web/PRODUCT.md` → sem resultado; `rg -n "Publicação" apps/web/PRODUCT.md` → com resultado.
- Gate (DP-04): `pnpm --dir packages/api test` → 162 arquivos, 1021 testes; `pnpm --dir packages/api test:integration` → 250 arquivos, 1061 testes, 2 arquivos e 5 testes ignorados (os mesmos de antes); `pnpm --dir apps/web test` → 137 arquivos, 737 testes; `pnpm typecheck` e `pnpm lint` → passaram. Três execuções da integração com a máquina carregada (load average ~16) falharam em `session-latency` e `review-cycle-shell-writes`, testes de tempo que passam isolados e que passaram na execução seguinte sem mudança de código; registro aqui para a revisão.
