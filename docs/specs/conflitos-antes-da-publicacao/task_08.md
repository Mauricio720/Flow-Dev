---
status: completed
title: Telas da integração e da recusa
type: frontend
complexity: medium
---

# Task 08: Telas da integração e da recusa

## Visão geral

Mostra a integração na aba Regressão, a recusa na Publicação e os avisos que não bloqueiam. A operadora vê o que conflitou, como foi resolvido e por quê; o leitor vê o mesmo, sem ações.

<critical>
- LEIA a spec e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md` ao mexer na web, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados.
- NÃO RODE a suíte completa nem e2e nesta tarefa. Rode os testes citados, os que cobrem os arquivos alterados, o typecheck e o lint do pacote alterado. A suíte completa é da etapa de Regressão; os e2e ficam na 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só com todas as mini-tarefas marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
- Não faça commit, push nem PR.
</critical>

**Skills obrigatórias:** `nextjs-folder-structure`, `software-testing`.

**Caminhos:** `application/`, `infra/` e `controllers/` ficam em `packages/api/src/`; `cycleProfiles/` fica em `packages/api/src/application/services/review/`. Os demais partem da raiz do repositório.

## Requisitos

- REQ-003 já entregue na task 03
- REQ-011, REQ-012, REQ-013, REQ-015, REQ-016, REQ-019, REQ-020, REQ-021, REQ-023 (tela) — spec §6
- US-02, cenário 3; BR-07; tabela de estados do §7
- NFR-04: estados também em texto, ações por teclado e foco visível

## Interfaces

**Consome:**

- Task 05: `rounds[].integration`, `cycle.integration`, `cycle.stepRole`
- Task 06: `baseCheck`, mensagens dos erros de publicação
- `regressionBar`, `publicationBar`, `RegressionStartAction`, `RegressionSessionButton`

**Produz:**

- `integrationCopy.ts`: textos da integração e dos avisos
- `BaseIntegrationSummary`: arquivos, decisão, motivo e outros arquivos alterados
- `BaseCheckNotice`: recusa e avisos da Publicação

## Mini-tarefas

- [x] **08.1 — A barra da Regressão mostra os três estados**
  - **Arquivos:** `W/regressionBarModel.ts`, `W/regressionModel.ts` e `W/components/RegressionSessionButton.tsx` (alterar), `W/integrationCopy.ts` (criar), `W/regressionBarModel.test.ts` (alterar), `W/components/RegressionControls.test.tsx` (alterar)
  - **Testes:** V-11a, V-11b, V-11j
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/regressionBarModel.test.ts src/features/issues/assigned-work/components/RegressionControls.test.tsx` passa
- [x] **08.2 — Cada rodada mostra a integração**
  - **Arquivos:** `W/components/BaseIntegrationSummary.tsx` e `BaseIntegrationSummary.test.tsx` (criar), `W/components/RegressionStage.tsx` e `W/regressionContract.ts` (alterar)
  - **Testes:** V-11c, V-11d
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/BaseIntegrationSummary.test.tsx` passa
- [x] **08.3 — A Publicação mostra a recusa e leva à nova rodada**
  - **Arquivos:** `W/components/BaseCheckNotice.tsx` e `BaseCheckNotice.test.tsx` (criar), `W/components/PublicationStage.tsx`, `W/publicationContract.ts` e `W/publicationCopy.ts` (alterar), `W/hooks/usePublicationTab.tsx` (alterar, se precisar abrir a Regressão)
  - **Testes:** V-11e, V-11f, V-11k
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/BaseCheckNotice.test.tsx src/features/issues/assigned-work/components/PublicationStage.test.tsx` passa
  - **Nota:** "Rodar a Regressão de novo" abre o diálogo que já existe em `RegressionStartAction`; não crie outro início.
- [x] **08.4 — Avisos que não bloqueiam**
  - **Arquivos:** `W/components/PullRequestConflictNotice.tsx` e `PullRequestConflictNotice.test.tsx` (criar), `W/components/BaseCheckNotice.tsx` e `BaseIntegrationSummary.tsx` (alterar)
  - **Testes:** V-11g, V-11h, V-11i, V-11l
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/PullRequestConflictNotice.test.tsx src/features/issues/assigned-work/components/BaseCheckNotice.test.tsx src/features/issues/assigned-work/components/BaseIntegrationSummary.test.tsx src/features/issues/assigned-work/components/PublicationResult.test.tsx src/features/issues/assigned-work/components/OperatorStagesRegression.test.tsx src/features/issues/assigned-work/components/OperatorStagesPublication.test.tsx` passa; `pnpm --dir apps/web typecheck && pnpm --dir apps/web lint` sem erros

## Detalhes de implementação

`W` = `apps/web/src/features/issues/assigned-work`.

| Situação | Texto (literal, spec §7) | Ações |
|---|---|---|
| IA resolvendo | Resolvendo conflitos com a base | Parar, Abrir sessão |
| IA com pergunta | Esperando sua resposta | Responder, Parar |
| Integração falhou | Não foi possível integrar a base | Tentar de novo, Parar |

- O estado vem de `cycle.stepRole === "integrate"`; `executing` sozinho continua sendo "Corrigindo", e `failed` sozinho continua oferecendo "Aceitar sem resultado".
- Leia `apps/web/DESIGN.md` e siga a hierarquia das outras abas: resumo curto e o detalhe a um clique. O estado não pode depender só de cor.
- Título de PR é texto de terceiros: renderize como texto, nunca como HTML ou Markdown.
- Trabalho sem integração registrada não mostra nada novo.
- Com `automationStageLock` ativo, as ações manuais continuam escondidas.

### Arquivos relevantes

- `apps/web/src/features/issues/assigned-work/components/RegressionRoundList.tsx`: lista de rodadas
- `apps/web/src/test/regressionStage.tsx` e `publicationStage.tsx`: telas montadas com API controlada
- `apps/web/AGENTS.md`: regras do pacote

### Arquivos afetados

- `apps/web/src/test/regression.ts` e `publication.ts`: dublês ganham os campos novos

### Decisões relacionadas

- PR-05 (spec §11): falha de integração não oferece aceite

## Premissas

- Nenhuma.

## Testes atribuídos

- [x] V-11a: os três estados → texto e ações da tabela do §7 · componente com API controlada
- [x] V-11b: integração falhou → não há nenhuma ação de aceite, e o motivo aparece · componente
- [x] V-11j: leitor → vê estado e arquivos, sem ações, na Regressão e na Publicação · componente
- [x] V-11c: rodada com 2 conflitos resolvidos e 1 arquivo extra → base, arquivos, decisão e motivo de cada um, e o arquivo extra · componente
- [x] V-11d: base não conferida na rodada → a rodada diz isso em texto; integração sem conflito → mostra a base integrada, sem lista de arquivos · componente
- [x] V-11e: recusa por conflito → lista o arquivo e oferece "Rodar a Regressão de novo", que abre o diálogo de início · componente
- [x] V-11f: base não conferida → "Não foi possível conferir a base. Tente de novo.", e Publicar continua disponível · componente
- [x] V-11k: ações novas → alcançáveis por teclado, com nome acessível, e o foco volta ao botão ao fechar o diálogo · componente
- [x] V-11g: PR #90 em conflito → número, título e arquivo; título com `<b>` aparece literalmente, e Publicar continua disponível · componente
- [x] V-11h: outros PRs não conferidos → a tela diz isso, sem bloquear · componente
- [x] V-11i: sem worktree em conflito → mostra os arquivos como aviso, sem recusa · componente
- [x] V-11l: PR abriu em conflito → aviso na publicação concluída, com os arquivos · componente

## Critérios de sucesso

- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir apps/web typecheck && pnpm --dir apps/web lint` sem erros.

## Registro de execução

<!-- Uma linha por mini-tarefa: data · mini-tarefa · o que foi feito · comando → resultado · desvios -->
2026-12-29 · 08.1 · barra mostra os três estados da integração, sem aceite na falha; botão de sessão vira Abrir sessão/Responder e some na falha (tabela do §7) · `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/regressionBarModel.test.ts src/features/issues/assigned-work/components/RegressionControls.test.tsx` → 2 arquivos, 30 testes passaram · também alterados `SessionTerminalButton.tsx` (rótulo), `test/regression.ts` e `test/regressionStage.tsx` (dublês); os arquivos do V-11j entram com a 08.2
2026-12-29 · 08.2 · `BaseIntegrationSummary` em cada rodada e a integração atual antes de a rodada existir; base, arquivos, decisão, motivo e outros arquivos · `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/BaseIntegrationSummary.test.tsx src/features/issues/assigned-work/components/RegressionControls.test.tsx` → 2 arquivos, 16 testes passaram · também alterado `RegressionRoundList.tsx` (o resumo fica dentro do item da rodada)
2026-12-29 · 08.3 · recusa na Publicação com arquivos e "Rodar a Regressão de novo", que usa o mesmo diálogo e o mesmo estado da aba Regressão (contexto `regressionRerunContext.ts`) · `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/BaseCheckNotice.test.tsx src/features/issues/assigned-work/components/PublicationStage.test.tsx` → 2 arquivos, 10 testes passaram · arquivos fora da lista: `regressionRerunContext.ts` e `RegressionRerunAction.tsx` (criados), `OperatorStages.tsx`, `useRegressionStageTab.tsx` e `RegressionStartAction.tsx` (ligação); `usePublicationTab.tsx` não precisou mudar
2026-12-29 · 08.4 · avisos de outros PRs (na Publicação e na rodada), conflito sem worktree e PR que abriu em conflito · os 6 arquivos de teste do "Pronto quando" → 32 testes passaram; `pnpm --dir apps/web typecheck` → sem erros; `pnpm --dir apps/web lint` → 0 erros (1 aviso antigo em `useConversationScroll.ts`) · arquivos fora da lista: `BaseCheckWarning.tsx` e `BaseConflictFiles.tsx` (limite de 100 linhas e reuso). O servidor ainda não entrega o registro `opened` à tela (task 06): ver Registro da task 09
