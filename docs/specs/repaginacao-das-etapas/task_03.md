---
status: completed
title: Planejamento com barra e sub-abas
type: frontend
complexity: high
---

# Task 03: Planejamento com barra e sub-abas

## Visão geral
Repagina a etapa Planejamento: a barra mostra o estado e a ação da vez (analisar, aprovar, alterar rota, iniciar sessão, refazer), absorve o aviso "Trabalho ainda não iniciado" e as mensagens de erro/recuperação, e o conteúdo vai para as sub-abas "Decisão" e "Linha do tempo".

<critical>
- LEIA a spec (`spec.md`, nesta pasta) e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia a skill `nextjs-folder-structure` antes de criar arquivos de frontend.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec: nenhuma procedure, tabela ou estado novo.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- MANTENHA os rótulos visíveis e nomes acessíveis atuais (REQ-040); só mude onde os botões ficam. Atualize os testes existentes que quebrarem por estrutura, nunca o oráculo de comportamento.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- RN-01 (linhas Planejamento) e REQ-013 (sessão aguardando → "Sessão aguardando sua resposta", "Ver terminal" principal).
- REQ-005: sem ação aceita, a barra mostra "Trabalho ainda não iniciado" e a explicação atual; `NotStartedNote` sai do topo.
- REQ-012: falha ou envio incerto aparecem na barra (`role="alert"`/`status`), com "Revisar a rota salva", "Verificar envio" e "Reenviar a mesma ação".
- REQ-030: sub-abas "Decisão" (decisão, troca de rota, seletor "Alterar rota", "Onde trabalhar") e "Linha do tempo".
- US-03 cen. 1–4; US-01 cen. 1 e 4 (no Planejamento).

## Interfaces
- **Consome:** `StageBarContent`, `BarAction`, `StageSubTabs`, `awaitingSessionBar`, sub-aba `"decision"` (task_01); `usePlanningActions`, `planningLifecycle`, `planningCommandState`, `useWorktreeChoice`, `workStarted`, `planningCopy`.
- **Produz:** `planningBar(input: PlanningBarInput): PlanningBarModel` em `apps/web/src/features/issues/assigned-work/planningBarModel.ts`, com `{ headline, detail?, primary: PlanningAction | null, primaryDisabledReason?, secondary: PlanningAction[] }`.

## Mini-tarefas

- [x] **03.1 — `planningBarModel` (RN-01 + REQ-013)**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/planningBarModel.ts` (criar), `apps/web/src/features/issues/assigned-work/planningBarModel.test.ts` (criar), `apps/web/src/features/issues/assigned-work/stageBarCopy.ts`
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-01e, V-01f, V-01g
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/planningBarModel.test.ts` passa
- [x] **03.2 — Barra do Planejamento ligada, aviso "não iniciado" e erros na barra**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/PlanningActions.tsx`, `apps/web/src/features/issues/assigned-work/components/PlanningStage.tsx`, `apps/web/src/features/issues/assigned-work/components/OperatorStages.tsx`, `apps/web/src/features/issues/assigned-work/components/WorkDetail.tsx`, `apps/web/src/features/issues/assigned-work/components/WorkNotices.tsx`, `apps/web/src/features/issues/assigned-work/components/PlanningStage.test.tsx`, `apps/web/src/features/issues/assigned-work/components/OperatorStages.test.tsx`
  - **Testes:** V-01h, V-01i
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/PlanningStage.test.tsx apps/web/src/features/issues/assigned-work/components/OperatorStages.test.tsx apps/web/src/features/issues/assigned-work/components/WorkDetail.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros
  - **Nota:** "Alterar rota" na barra seleciona a sub-aba Decisão e abre o seletor (`PlanningRouteSelector`).
- [x] **03.3 — Sub-abas Decisão e Linha do tempo + e2e da execução direta**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/PlanningStage.tsx`, `apps/web/src/features/issues/assigned-work/components/PlanningDecisionView.tsx`, `apps/web/src/features/issues/assigned-work/components/PlanningStage.test.tsx`, `apps/web/src/features/issues/assigned-work/components/PlanningTimelineExecution.test.tsx`, `apps/web/e2e/worktree-choice.spec.ts`, `apps/web/e2e/route-switch.spec.ts`
  - **Testes:** V-08b, V-12b
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/PlanningStage.test.tsx apps/web/src/features/issues/assigned-work/components/PlanningTimelineExecution.test.tsx apps/web/src/features/issues/assigned-work/components/WorktreeChoiceSection.test.tsx apps/web/src/features/issues/assigned-work/components/RouteSwitchCard.test.tsx` passa; `pnpm --dir apps/web test:e2e e2e/worktree-choice.spec.ts e2e/route-switch.spec.ts` passa sem skip

## Detalhes de implementação
Hoje `PlanningStage` mostra a "Próxima ação" no topo e `PlanningActions` ("Iniciar sessão", "Refazer planejamento") no fim. O modelo puro decide frase e quais ações; os componentes de ação atuais (`ReplanControl`, `TerminalLaunchAction`, `SessionTerminalButton`) são passados como nós `primary`/`secondary` da barra, mantendo confirmações (refazer planejamento, REQ-014).

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/planningCopy.ts`, `planningModel.ts`, `planningCommandState.ts`, `worktreeModel.ts`, `workStarted.ts`.
- `apps/web/src/features/issues/assigned-work/components/PlanningStatusCapsule.tsx`: frases e mensagens atuais.

### Arquivos afetados
- `PlanningStage.tsx`, `PlanningActions.tsx`, `OperatorStages.tsx` (lead com `bar` e `subTabs`), `WorkDetail.tsx` (remove `NotStartedNote`).

### Decisões relacionadas
- DEC-01, DEC-03.

## Premissas
- "Aprovado, com worktree" sem sessão da rota mostra a frase "Aprovado" (spec RN-01, "estado da sessão da rota ou Aprovado").

## Testes atribuídos
- [x] V-01a: aguardando e pode iniciar, sem ação aceita → frase "Trabalho ainda não iniciado" + explicação atual, principal "Analisar próxima etapa"; aguardando com ação aceita → "Aguardando planejamento" · unidade
- [x] V-01b: aguardando sem poder iniciar → "Aguardando planejamento" + motivo, nenhuma ação · unidade
- [x] V-01c: em análise → "Planejamento em análise", nenhuma ação; falhou → "Análise falhou" + motivo, principal "Tentar novamente" · unidade
- [x] V-01d: em revisão → "Revisar a rota e aprovar o planejamento", principal "Aprovar planejamento", secundária "Alterar rota" · unidade
- [x] V-01e: aprovado sem worktree → "Escolha onde trabalhar antes de iniciar", principal "Iniciar sessão" com motivo de bloqueio · unidade
- [x] V-01f: aprovado com worktree e sessão da rota encerrada → frase do estado da sessão, principal "Iniciar sessão", secundárias "Ver terminal · Encerrada" e "Refazer planejamento" · unidade
- [x] V-01g: qualquer estado com a sessão da rota aguardando resposta → "Sessão aguardando sua resposta" e principal "Ver terminal"; para leitora, "Aguardando a pessoa operadora" · unidade
- [x] V-01h: `OperatorStages` num trabalho sem ação aceita → "Trabalho ainda não iniciado" está dentro da região "Estado e ações da etapa" e não existe outro bloco com esse texto acima das abas; aprovado sem worktree → botão "Iniciar sessão" desabilitado com o motivo via `aria-describedby` · componente com clientes dublados
- [x] V-01i: aprovar com resposta de erro do servidor → a mensagem aparece na barra com `role="alert"`; envio incerto → "Verificar envio" e "Reenviar a mesma ação" na barra · componente
- [x] V-08b: sub-aba "Decisão" contém a decisão, a troca de rota e "Onde trabalhar"; "Linha do tempo" contém o trilho de paradas; abre sempre em "Decisão" · componente
- [x] V-12b: `worktree-choice.spec.ts` e `route-switch.spec.ts` passam com as ações pela barra; logo ao abrir, a frase da barra e a ação principal estão `toBeInViewport()` · Playwright

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- `NotStartedNote` não é mais renderizado em `WorkDetail`.
- `pnpm --dir apps/web typecheck` e `pnpm lint` sem erros.

## Registro de execução
- 2026-12-09 · 03.1: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/planningBarModel.test.ts` (12 testes) passa. O prefixo `apps/web/` do "Pronto quando" não casa com o filtro do vitest quando se usa `--dir apps/web`; usei o caminho relativo ao pacote, como nas tarefas 01 e 02.
- 03.2: `vitest run PlanningStage.test.tsx OperatorStages.test.tsx WorkDetail.test.tsx OperatorStagesPlanningBar.test.tsx` (32 testes), `pnpm --dir apps/web typecheck` e `eslint src e2e` (via `rtk proxy`) passam. `NotStartedNote` removido de `WorkDetail` e `WorkNotices`; `PlanningStatusCapsule.tsx` apagado (sem uso). A barra vem de `planningBarContent` (`PlanningActions.tsx`) a partir de `planningBar`, montada por `hooks/usePlanningTab.tsx`; `OperatorStages` só chama o hook.
- 03.3: `vitest run PlanningStage.test.tsx PlanningSubTabs.test.tsx PlanningTimelineExecution.test.tsx WorktreeChoiceSection.test.tsx RouteSwitchCard.test.tsx` (27 testes) passa. `E2E_DATABASE_NAME=flow_dev_e2e_issue38 pnpm --dir apps/web e2e:prepare` e `test:e2e e2e/worktree-choice.spec.ts`: 1 passed, 0 skipped; `e2e/route-switch.spec.ts`: 1 passed, 0 skipped. Antes disso, as duas falharam em execuções com a máquina sob carga (load 11–13 em 8 núcleos): `worktree-choice` esperando o texto da sessão e `route-switch` esperando o cartão de troca. No HEAD limpo (worktree temporário) as duas falham nos mesmos passos nessas condições, então a causa é lentidão do ambiente, não a mudança. Não mexi em timeout nem em workers.
- Final: `pnpm --dir apps/web typecheck` e `eslint` sem erros; `vitest run src/features/issues/assigned-work` com todos os testes passando.
- Desvios: (1) o tipo das ações do modelo se chama `PlanningBarAction` (não `PlanningAction`, que já existe em `planningCommandState.ts`), e o modelo ganhou a ação `refresh` para o estado desconhecido (botão "Atualizar" na barra, com o aviso em `role="alert"`). (2) `StageSubTabsConfig` ganhou `focus?: SubTabFocus`, para "Alterar rota" na barra selecionar a sub-aba Decisão (mesmo mecanismo do foco de `StageTabs`), e `StageBar` ganhou `key={active.id}` em `StageTabs` para o estado local das ações não vazar entre etapas. (3) `PlanningStage.tsx` passou a exportar `planningSubTabs` (configuração das sub-abas) e o corpo da Decisão foi para `PlanningDecisionPanel.tsx`; o comando de erro/recuperação foi para `PlanningCommandNotice.tsx`. (4) `workStarted` só decide a frase "Trabalho ainda não iniciado" quando a análise pode começar (RN-01, linha 1); sem poder iniciar, a barra mostra "Aguardando planejamento" + motivo (V-01b). Sem ciclo de planejamento (status nulo) só existe a aba Detalhes e o aviso "não iniciado" deixa de aparecer. (5) Ação "Ver terminal" aparece como secundária em qualquer estado em que exista sessão da rota, como o botão antigo; com a sessão aguardando resposta vira a principal (REQ-013). (6) `BarAction` passou a embrulhar "Iniciar sessão" (`TerminalLaunchAction` ganhou `disabledReason`); `SessionTerminalButton` ganhou `primary`; `ReplanControl` perdeu a borda superior, porque agora abre dentro da barra. (7) Testes novos em arquivos próprios para não passar de 100 linhas: `OperatorStagesPlanningBar.test.tsx` (V-01h, V-01i) e `PlanningSubTabs.test.tsx` (V-08b); helper `src/test/planningStage.tsx`. Os testes antigos de `PlanningStage` e `TerminalLaunchAction` passaram a montar a barra e as sub-abas pelo hook; `src/test/operatorStages.tsx` agora lê só a lista "Etapas do trabalho" (as sub-abas também são `tab`). (8) `e2e/fixtures/stageBar.ts` (novo) tem `expectStageBarInViewport`, usado em `worktree-choice` e `route-switch` para provar frase e ação principal na viewport. (9) Observação para o teste visual: sem decisão (aguardando, em análise, falhou), a sub-aba "Decisão" fica sem conteúdo, porque o estado e o motivo estão na barra; a spec não define frase de vazio ali.
