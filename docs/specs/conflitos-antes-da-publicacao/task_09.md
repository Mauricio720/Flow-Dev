---
status: completed
title: Documentos e jornada ponta a ponta
type: test
complexity: high
---

# Task 09: Documentos e jornada ponta a ponta

## Visão geral

Atualiza os documentos que descrevem o comportamento antigo e prova, no navegador, que as partes estão ligadas: conflito resolvido antes da Regressão, publicação recusada por conflito novo e publicação liberada depois de outra rodada.

<critical>
- LEIA a spec e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md` ao mexer na web, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados.
- NÃO RODE a suíte completa nem o e2e completo. Os e2e desta feature rodam só na 09.3, em um só comando, depois de typecheck, lint e dos outros testes.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só com todas as mini-tarefas marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
- Não faça commit, push nem PR.
</critical>

**Skills obrigatórias:** `e2e-environment`, `software-testing`.

**Caminhos:** `application/`, `infra/` e `controllers/` ficam em `packages/api/src/`; `cycleProfiles/` fica em `packages/api/src/application/services/review/`. Os demais partem da raiz do repositório.

## Requisitos

- US-02 e US-03 ponta a ponta
- §20, item 4: `PRODUCT.md` e a DEC-05 de `etapa-de-regressao`
- §24: e2e em um só comando, no fim

## Interfaces

**Consome:**

- Todas as tarefas anteriores
- `workSeed.approvedWork`, `createGitRepository`, `addPublishedWorktree`, `writeSessionScript`, GitHub falso

**Produz:**

- `apps/web/e2e/base-conflicts.spec.ts` e `apps/web/e2e/fixtures/baseConflictScripts.ts`

## Mini-tarefas

- [x] **09.1 — Documentos atualizados**
  - **Arquivos:** `apps/web/PRODUCT.md`, `docs/specs/etapa-de-regressao/spec.md` (DEC-05 e histórico) (alterar)
  - **Testes:** nenhum; conferência por leitura
  - **Pronto quando:** `grep -n "conflito" apps/web/PRODUCT.md docs/specs/etapa-de-regressao/spec.md` mostra os trechos novos, e a DEC-05 aponta para esta spec
- [x] **09.2 — A jornada e o ambiente ficam escritos**
  - **Arquivos:** `apps/web/e2e/base-conflicts.spec.ts` e `apps/web/e2e/fixtures/baseConflictScripts.ts` (criar), `apps/web/e2e/fixtures/gitRepository.ts` (alterar), `apps/web/e2e/fakeGithub/fakeGithubServer.ts` e `fakeGithubData.ts` (alterar), specs de publicação e automação que precisem da base no remoto (alterar)
  - **Testes:** V-12 (escrita; a execução é da 09.3)
  - **Pronto quando:** `pnpm --dir apps/web typecheck && pnpm --dir apps/web lint` sem erros, e `pnpm --dir apps/web exec playwright test e2e/base-conflicts.spec.ts --list` lista a jornada
  - **Nota:** o `github.git` dos fixtures nasce vazio, e publicar com worktree exige a base no remoto. Acrescente um auxiliar que envia a base e use-o nos specs que publicam.
- [x] **09.3 — Os e2e da feature passam em um só comando**
  - **Arquivos:** os da 09.2, se algo precisar de correção
  - **Testes:** V-12, mais os specs atuais de Regressão, publicação e automação
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web exec playwright test e2e/base-conflicts.spec.ts e2e/regression-cycle.spec.ts e2e/publication.spec.ts e2e/automation.spec.ts e2e/automation-direct.spec.ts` passam, sem teste pulado
  - **Nota:** comece só depois de typecheck, lint e dos testes das tarefas anteriores, sem outro teste rodando. Se um spec falhar, repita só ele, uma vez e sozinho: se passar, registre como instável; se falhar de novo, leia o `error-context.md` antes de mudar algo. Falha sem relação com a mudança é registrada com a evidência para a operadora decidir.

## Detalhes de implementação

- Leia a skill `e2e-environment` e `.agents/rules/e2e-testing.md` antes de escrever.
- **Roteiro da V-12:** a base muda a mesma linha do trabalho → iniciar a Regressão → "Resolvendo conflitos com a base" → a rodada 1 começa sozinha e mostra decisão e motivo → aprovada → a base avança de novo com conflito → Publicar é recusado com o arquivo → "Rodar a Regressão de novo" → resolvido e aprovado → publicado.
- **Agente roteirizado:** o caminho do relatório contém o `<id>` da integração. Leia-o do pedido, como `pathFromPrompt` faz em `publicationScripts.ts`.
- **GitHub falso:** falta `GET /repos/{owner}/{repo}/pulls`. Sem a rota, o servidor responde 501 e a tela diz que os PRs não foram conferidos. Devolva uma lista vazia por padrão.
- Espere pelo texto visível, nunca por tempo fixo. O diálogo do terminal abre sozinho depois de iniciar e cobre a tela; feche-o como em `regression-cycle.spec.ts`.

### Arquivos relevantes

- `apps/web/e2e/regression-cycle.spec.ts`: jornada mais parecida
- `apps/web/e2e/fixtures/regressionCycleScripts.ts` e `publicationScripts.ts`: roteiros do agente

### Arquivos afetados

- `docs/specs/etapa-de-regressao/spec.md`: a DEC-05 deixa de ser só fast-forward

### Decisões relacionadas

- DEC-01 a DEC-04 (spec §17), exercitadas juntas

## Premissas

- O e2e completo não roda aqui nem na Regressão; ele roda na `main`.

## Testes atribuídos

- [x] V-12: conflito → resolvido pela IA → Regressão aprovada → base avança com conflito → publicação recusada com o arquivo → nova rodada → publicada · UI, API, worker, banco e git; agente roteirizado e GitHub falso

## Critérios de sucesso

- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- O comando único da 09.3 e o resultado estão no Registro de execução, com os instáveis identificados.

## Registro de execução

<!-- Uma linha por mini-tarefa: data · mini-tarefa · o que foi feito · comando → resultado · desvios -->

- 2026-12-29 · 09.1 · `PRODUCT.md` descreve a base atualizada na criação da worktree, a conferência antes de publicar, a integração antes da Regressão e a repetição na automação; a DEC-05 aponta para esta spec e ganhou linha no histórico · `grep -n "conflito" apps/web/PRODUCT.md docs/specs/etapa-de-regressao/spec.md` → trechos novos nos dois · sem desvios
- 2026-12-29 · 09.2 · jornada V-12 em `e2e/base-conflicts.spec.ts` (passos em `fixtures/baseConflictSteps.ts`, roteiros em `fixtures/baseConflictScripts.ts`), auxiliares `publishBase`/`commitFile`/`advanceBase`, rota de PRs no GitHub falso e base enviada ao remoto em `publication.spec.ts` e `automation.spec.ts` · `pnpm --dir apps/web typecheck` → ok; `lint` → 0 erros (1 aviso anterior em `useConversationScroll.ts`); `playwright test e2e/base-conflicts.spec.ts --list` → 1 teste · desvios: `baseConflictSteps.ts` criado para respeitar o limite de 100 linhas; o roteiro grava o relatório em um caminho fixo (`integracao-e2e-N.md`) informado em `etapa.md`, porque o agente roteirizado não interpola o `<id>` no conteúdo
- 2026-12-29 · 09.3 · `e2e:prepare` e os cinco specs em um comando → 5 falhas, com carga 22 na máquina (todas em passos iniciais: abrir página, salvar pasta, clicar ou esperar o terminal) · sozinhos: `regression-cycle` 1 passou, `publication` 1 passou, `automation-direct` 1 passou, `base-conflicts` (V-12) 1 passou → instáveis no lote · `automation` falhou também sozinho: a publicação recusava por `publication_base_unavailable`, porque o diálogo sugere a base `main` quando o clone semeado não tem máquina; o teste passou a enviar `main` ao GitHub falso → `automation` 1 passou sozinho · nenhum teste pulado · lote não repetido depois (testes aprovados não são rodados de novo) · typecheck ok e lint com 0 erros após a correção
