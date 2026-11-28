---
status: completed
title: Etapa Publicação na tela do trabalho
type: frontend
complexity: medium
---

# Task 07: Etapa Publicação na tela do trabalho

## Visão geral
Cria a aba **Publicação** no fim das etapas do trabalho: o formulário (branch, base editável, referência, agente), os estados de §7.1 com polling durante "Publicando…", Tentar de novo, Publicar de novo e Remover worktree com confirmação. Membros com leitura veem tudo sem ações.

<critical>
- LEIA a spec (§5, §7.1, §7.2, §15, NFR-04) e as regras do projeto (AGENTS.md/CLAUDE.md, `apps/web/AGENTS.md`, `apps/web/DESIGN.md`, `.agents/rules/code-standards.md`) antes de começar. Leia as skills `nextjs-folder-structure` e `trpc-nextjs`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`.agents/skills/software-testing/SKILL.md`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §7.2: a aba aparece depois de Revisão, em todas as rotas, quando a publicação está liberada ou já existe publicação. Estado: "Aguardando você" (liberada sem publicação, ou Não publicado), "Em andamento" (Publicando), "Concluída" (Publicado ou Worktree removido).
- §7.1: estados e ações exatamente como na tabela; o link do último PR aberto continua visível depois de um bloqueio.
- REQ-004 + textos de §5: motivos visíveis — "Publique depois de uma revisão aprovada", "Há uma sessão trabalhando agora", "O trabalho local foi encerrado", "Há mudanças não commitadas no worktree" etc.
- REQ-005/REQ-006/REQ-008/US-04 cen. 1: branch, base editável, "Fecha a Issue #N"/"Mantém a Issue #N aberta", "Será criada a branch flow/issue-<N> a partir de <branch>" e a escolha de agente/modelo/esforço.
- REQ-009/REQ-021: "Publicando…" com o link para a conversa; a etapa se atualiza a cada 3 s só enquanto `latest.state = "publishing"`.
- REQ-019/REQ-020: Tentar de novo e Publicar de novo chamam `publication.start` com uma nova `requestKey` e os campos atuais.
- REQ-022–026: Remover worktree com confirmação; desabilitado com o motivo; depois, "Worktree removido" com o link, quem e quando, e o aviso de `branchWarning` quando vier.
- REQ-025: com o trabalho encerrado, a tela esconde Publicar de novo, Iniciar revisão e a abertura de sessões.
- REQ-027: leitor sem botões.
- NFR-04: estado da etapa em região `aria-live="polite"`; botões desabilitados com o motivo em texto visível.
- §9: as abas existentes mantêm estados e ordem; Publicação só no fim.

## Interfaces
- **Consome:** `tasks.publication.get`/`start` e `PublicationStage`/`PublicationView` (task 04), `tasks.worktree.remove` com `branchWarning` (task 06), `AgentChoiceField`, `stageTabs.ts`, `OperatorStages.tsx`, `SessionTerminalButton`/diálogo da sessão para o link da conversa, padrões de `useReviewTab.tsx`/`useReviewPolling.ts`.
- **Produz** (em `apps/web/src/features/issues/assigned-work/`): `publicationContract.ts`, `publicationClient.ts`, `publicationModel.ts` (estado da aba, ações visíveis, motivo), `publicationCopy.ts`, `hooks/usePublicationTab.tsx`, `hooks/usePublicationPolling.ts`, `components/PublicationStage.tsx` (+ subcomponentes), `PUBLICATION_TAB_ID = "publication"` e `PUBLICATION_TAB_LABEL = "Publicação"` em `stageTabs.ts`.

## Mini-tarefas

- [x] **07.1 — Contrato, cliente, textos e modelo da etapa**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/publicationContract.ts` (criar), `publicationClient.ts` (criar), `publicationCopy.ts` (criar), `publicationModel.ts` (criar), `publicationModel.test.ts` (criar)
  - **Testes:** (sem ID da matriz; base dos componentes) `publicationTabState` devolve `yours`/`current`/`done` para cada linha de §7.2; `visibleActions` não devolve ação para leitor nem com trabalho encerrado; `blockReasonText` devolve os textos exatos de §5
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/publicationModel.test.ts` passa
- [x] **07.2 — Hook da aba com polling de 3 s e estado Publicando**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/hooks/usePublicationTab.tsx` (criar), `hooks/usePublicationPolling.ts` (criar), `hooks/usePublicationTab.test.tsx` (criar)
  - **Testes:** V-09b
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/hooks/usePublicationTab.test.tsx` passa
- [x] **07.3 — Formulário de publicação e leitura**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/PublicationStage.tsx` (criar), `components/PublicationForm.tsx` (criar), `components/PublicationStatus.tsx` (criar), `components/PublicationStage.test.tsx` (criar)
  - **Testes:** V-09a, V-09f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/PublicationStage.test.tsx` passa
- [x] **07.4 — Resultados, remoção do worktree e aba no fim das etapas**
  - **Arquivos:** `components/PublicationResult.tsx` (criar), `components/WorktreeRemoval.tsx` (criar), `components/PublicationResult.test.tsx` (criar), `apps/web/src/features/issues/assigned-work/stageTabs.ts`, `components/OperatorStages.tsx`, `components/OperatorStages.test.tsx`, componentes que mostram Iniciar revisão e abertura de sessão (esconder com `worktree.removedAt`)
  - **Testes:** V-09c, V-09d, V-09e, V-09g, V-09h, V-09i, V-11b
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/PublicationResult.test.tsx src/features/issues/assigned-work/components/OperatorStages.test.tsx src/features/issues/assigned-work/components/OperatorStagesReview.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros

## Detalhes de implementação
Espelhe a aba Revisão: `useReviewTab.tsx`, `useReviewPolling.ts`, `reviewClient.ts`, `reviewModel.ts`, `ReviewStage.tsx`, `ReviewStartForm.tsx`, `ReviewCycleStatus.tsx` (que já tem região viva). Mantenha cada `.ts` abaixo de 100 linhas e funções abaixo de 30. Siga `apps/web/DESIGN.md` para o visual; não invente padrão novo.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/stageTabs.ts` e `components/OperatorStages.tsx`: ordem e estado das abas.
- `hooks/useReviewTab.tsx`, `hooks/useReviewPolling.ts`, `components/ReviewStage.tsx`, `components/ReviewStartForm.tsx`, `components/AgentChoiceField.tsx`: padrões a espelhar.
- `components/WorktreeChoiceSection.tsx`, `worktreeClient.ts`: cliente do router `tasks.worktree`.

### Arquivos afetados
- Ver a lista de cada mini-tarefa.

### Decisões relacionadas
- DEC-05: a tela usa `worktree.removedAt` para esconder as ações.

## Premissas
- O estado da aba é calculado na web a partir de `PublicationStage`.
- O aviso do REQ-026 vem de `branchWarning` na resposta de `worktree.remove` e fica visível até a próxima recarga da etapa.

## Testes atribuídos
- [x] V-09b: `latest.state = "publishing"` → "Publicando…" e link "Abrir conversa" da sessão, sem botões; com relógio falso, o cliente falso é chamado de novo a cada 3 s; quando a resposta vira `opened`, as chamadas param · hook com Testing Library + cliente falso.
- [x] V-09a: operadora, `available: true`, worktree, Issue #42 → mostra `flow/issue-42`, base `development` editável, "Fecha a Issue #42", Claude Code · Opus · Máximo e **Publicar** habilitado; ao publicar, chama `start` com a base editada; `available: false` com `review_not_approved` → botão desabilitado e "Publique depois de uma revisão aprovada" em texto visível; sem worktree com `createsBranchFrom: "feature/x"` → "Será criada a branch flow/issue-42 a partir de feature/x"; estado dentro de `aria-live="polite"` · componente + cliente falso.
- [x] V-09f: membro com leitura em cada estado (sem publicação, Publicando, Publicado, Não publicado) → nenhum botão nem campo editável; estados e link do PR visíveis · componente.
- [x] V-09c: `latest` `opened` com PR #57, 2 commits e 1 arquivo deixado de fora → "Publicado", link para `https://github.com/acme/app/pull/57`, listas e os botões **Publicar de novo** e **Remover worktree** · componente.
- [x] V-09d: `latest` `blocked` com motivo e 1 commit, `lastOpenedUrl` de um PR anterior → "Não publicado", motivo, commit, **Tentar de novo** e o link do PR anterior; clicar em Tentar de novo chama `start` com nova chave · componente + cliente falso.
- [x] V-09e: `worktree.removedAt` preenchido → "Worktree removido", link do PR, quem removeu e quando; sem Publicar de novo, Iniciar revisão nem abrir sessão · componente.
- [x] V-09g: rota PRD com publicação liberada → aba "Publicação" logo depois de "Revisão" com "Aguardando você"; rota direta com publicação → aba no fim; sem publicação liberada nem existente → sem aba; Publicando → "Em andamento"; Publicado → "Concluída" · `OperatorStages` + Testing Library.
- [x] V-09h: **Remover worktree** pede confirmação antes de chamar `worktree.remove`; `removable: false` com "Há mudanças não commitadas no worktree" → botão desabilitado e motivo visível · componente + cliente falso.
- [x] V-09i: resposta de `worktree.remove` com `branchWarning` → "Worktree removido; a branch flow/issue-42 não pôde ser apagada" e o motivo do git visíveis · componente + cliente falso.
- [x] V-11b: as abas Planejamento, Spec, Tarefas, Revisão e Execução no terminal continuam com a mesma ordem e os mesmos estados dos testes existentes; Publicação só no fim · testes de `OperatorStages` existentes ajustados.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir apps/web test` passa uma vez no fim da tarefa.
- `pnpm --dir apps/web typecheck` e `pnpm lint` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
- 07.1: contrato inferido de `RouterOutputs`, cliente (`get`, `start`, `worktree.remove`), textos de §5/§7.1 e modelo (`publicationPhase`, `publicationTabState`, `visibleActions`, `publishBlockText`, `removeBlockText`). Fora da lista, com motivo: `src/test/publication.ts` (fixtures compartilhadas pelos testes das mini-tarefas 07.1–07.4, como `src/test/review.ts`) e `src/test/setup.ts` (mocks de `tasks.publication` e `tasks.worktree.remove`). Premissa: `PublicationStage` não traz a disponibilidade dos agentes que o `AgentChoiceField` precisa; `fetchPublicationAgents` lê os `agents` de `tasks.review.get`, já calculados pela API para a mesma tarefa, em vez de mudar o contrato da spec. O número da Issue sai de `defaults.branch` (`flow/issue-<N>`). `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/publicationModel.test.ts` → passou (6 testes).
- 07.2: `usePublicationTab` lê a etapa ao montar e, só com `latest.state = "publishing"`, de novo a cada 3 s (`usePublicationPolling`, um `setTimeout` encadeado que para quando o estado muda). Fora da lista, com motivo: `hooks/usePublicationStage.ts` e `hooks/usePublicationActions.ts` (estado e ações separados, como `useReviewStage`/`useReviewActions`, para manter arquivos e funções nos limites); `components/PublicationStage.tsx` e `components/PublicationStatus.tsx` (arquivos da 07.3) criados já aqui na forma mínima, porque o V-09b confere o painel da aba; `stageTabs.ts` (arquivo da 07.4) ganhou `PUBLICATION_TAB_ID`/`PUBLICATION_TAB_LABEL`, que o hook usa. "Abrir conversa" é um botão que abre o diálogo da sessão (o mesmo do `SessionTerminalButton`). Tentar de novo/Publicar de novo usam nova `requestKey` depois de cada início aceito; a remoção usa uma chave por confirmação. `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/hooks/usePublicationTab.test.tsx` → passou (2 testes).
- 07.3: `PublicationForm` (branch, "Será criada a branch…", base editável, referência, agente compacto e o botão Publicar/Tentar de novo/Publicar de novo com o motivo em texto visível ligado por `aria-describedby`); `PublicationStatus` com região `aria-live="polite"`, link do PR (ou "Último PR aberto" depois de um bloqueio) e "Abrir conversa" durante Publicando. Fora da lista: `components/PublicationFacts.tsx`, a leitura dos campos sem edição para membros e para Publicando. Premissa: "Abrir conversa" continua visível para quem só lê, porque abre a conversa em leitura como "Ver terminal" na Revisão; o V-09f confere que nenhum botão de ação nem campo editável aparece. Membros não buscam a lista de agentes. `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/PublicationStage.test.tsx` → passou (5 testes).
- 07.4: `PublicationResult` (commits e "Deixados de fora"), `WorktreeRemoval` (confirmação no `ReviewConfirm`, botão desabilitado com o motivo visível) e o aviso `branchWarning` em `PublicationStage`. Em `OperatorStages`, a aba Publicação entra por último e `usePublicationTab` vem antes das demais: com `worktree.removedAt`, a operadora passa a ser tratada como leitora nas outras etapas, o que esconde Iniciar revisão, Iniciar sessão, a geração de tarefas e a abertura de itens do plano, e deixa o diálogo de sessões só para leitura. `sessionStageModel.ts` e `sessionDialogCopy.ts` ganharam a finalidade `publish`; eles já quebravam o typecheck da web desde a task 01. O botão de início usa `variant="publish"` (The Green Is Publication Rule do DESIGN.md), e Publicar abre o diálogo da sessão sozinho, como as outras etapas (`hooks/useStartedPublicationDialog.ts`). Fora da lista, com motivo: `components/OperatorStagesPublication.test.tsx` (V-09g, V-11b e o lado de V-09e que depende das outras abas; `OperatorStages.test.tsx` já tem 91 linhas e continua passando sem mudança) e `src/test/publicationStage.tsx` (montagem compartilhada pelos testes de componente). A aba "Execução no terminal" do V-11b não existe no main; a ordem conferida é Planejamento · Spec · Tarefas · Revisão · Publicação. `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/PublicationResult.test.tsx src/features/issues/assigned-work/components/OperatorStages.test.tsx src/features/issues/assigned-work/components/OperatorStagesReview.test.tsx src/features/issues/assigned-work/components/OperatorStagesPublication.test.tsx` → passou (4 arquivos, 25 testes); `pnpm --dir apps/web typecheck` → passou.
- Fechamento: `pnpm --dir apps/web test` → passou (137 arquivos, 737 testes). `pnpm lint` acusou `react-hooks/set-state-in-effect` na carga inicial de `usePublicationStage`; a leitura passou a rodar dentro de uma função assíncrona, como no polling da Revisão. Depois disso, `pnpm lint` → passou, e os testes da publicação foram repetidos → passaram (3 arquivos, 13 testes).
