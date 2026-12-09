---
status: completed
title: Base: barra da etapa, sub-abas e dialog de início
type: frontend
complexity: high
---

# Task 01: Base: barra da etapa, sub-abas e dialog de início

## Visão geral
Entrega as peças comuns que todas as etapas usam: o contrato `StageBarContent` em `StageTab`, a `StageBar` desenhada dentro da faixa fixa de `StageTabs`, o `tablist` secundário `StageSubTabs` com `useFlowPick`, a regra pura de sub-aba inicial (RN-02) e o `StartFormDialog`. Ao fim, toda aba tem uma barra mínima (frase = rótulo do estado atual) e as tarefas seguintes só preenchem conteúdo.

<critical>
- LEIA a spec (`spec.md`, nesta pasta) e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia a skill `nextjs-folder-structure` antes de criar arquivos de frontend.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec: nenhuma procedure, tabela ou estado novo.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- MANTENHA os rótulos visíveis e nomes acessíveis atuais (REQ-040); só mude onde os botões ficam. Atualize os testes existentes que quebrarem por estrutura, nunca o oráculo de comportamento.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-010: cada etapa DEVE abrir com uma barra com frase de estado, detalhe opcional, ação principal e secundárias (spec §6).
- REQ-011: lista de etapas e barra da aba ativa DEVEM ficar visíveis no topo durante a rolagem.
- REQ-015: ação visível mas bloqueada DEVE aparecer desabilitada, com o motivo em texto ligado por `aria-describedby`.
- REQ-023: dialog fechado sem envio DEVE devolver o foco ao botão que o abriu.
- REQ-034: etapa com sub-abas DEVE abrir na sub-aba de RN-02.
- REQ-035: escolha manual de sub-aba vale até a sub-aba indicada mudar.
- REQ-036: sub-abas são `tablist` com nome acessível, trocáveis por clique e setas ←/→.
- NFR-02: barra é `region` "Estado e ações da etapa"; frase em `aria-live="polite"`; dialogs com `useDialogFocus`.
- DEC-01, DEC-02, DEC-03, RN-02 (spec §7, §17).

## Interfaces
- **Consome:** `StageTab`, `StageTabState` de `apps/web/src/features/issues/assigned-work/stageTabs.ts`; `useDialogFocus(open, busy, onClose, refs)` de `apps/web/src/hooks/useDialogFocus.ts`; contratos `ReviewCycleView` (`reviewContract.ts`), `QaCycleView` (`qaContract.ts`), `TaskSetView` (`taskSetContract.ts`), `PlanView` (`planContract.ts`).
- **Produz:**
  - `type StageBarContent = { headline: string; detail?: ReactNode; message?: ReactNode; primary?: ReactNode; secondary?: ReactNode }` e `type StageSubTab = { id: string; label: string; disabled?: boolean; panel: ReactNode }` em `apps/web/src/features/issues/assigned-work/stageBarContract.ts`;
  - `StageTab` com `state: StageTabState | null`, `bar: StageBarContent` e `subTabs?: { items: StageSubTab[]; flowId: string; label: string }`;
  - `StageBar` (`components/StageBar.tsx`) e `BarAction` (`components/BarAction.tsx`: botão com `disabledReason?: string` → `disabled` + texto ligado por `aria-describedby`);
  - `useFlowPick(flowId: string): [string, (id: string) => void]` (`hooks/useFlowPick.ts`) e `StageSubTabs` (`components/StageSubTabs.tsx`);
  - `tasksSubTab`, `reviewSubTab`, `qaSubTab` e as constantes de id/rótulo de sub-aba em `apps/web/src/features/issues/assigned-work/subTabModel.ts` (Planejamento é sempre `"decision"`);
  - `awaitingSessionBar(reader: boolean): { headline: string }` em `apps/web/src/features/issues/assigned-work/stageBarCopy.ts` ("Sessão aguardando sua resposta" / "Aguardando a pessoa operadora", REQ-013), usado pelos modelos de barra de 03–06;
  - `StartFormDialog` (`components/StartFormDialog.tsx`): `{ title: string; trigger: RefObject<HTMLButtonElement | null>; busy: boolean; onClose: () => void; children: ReactNode }`.

## Mini-tarefas

- [x] **01.1 — Contrato da barra e `StageBar` na faixa fixa**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/stageBarContract.ts` (criar), `apps/web/src/features/issues/assigned-work/stageTabs.ts`, `apps/web/src/features/issues/assigned-work/stageBarCopy.ts` (criar), `apps/web/src/features/issues/assigned-work/components/StageBar.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/BarAction.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/StageTabs.tsx`, `apps/web/src/features/issues/assigned-work/components/StageBar.test.tsx` (criar), hooks que montam abas (`useTasksTab.tsx`, `useReviewTab.tsx`, `useQaStageTab.tsx`, `usePublicationTab.tsx`, `OperatorStages.tsx`) só para passar `bar: { headline: <rótulo do estado atual> }`
  - **Testes:** V-15a, V-15b, V-15c
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/StageBar.test.tsx apps/web/src/features/issues/assigned-work/components/OperatorStages.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros
  - **Nota:** remova o ramo `tabs.length === 1` só em 02.2 (quando Detalhes garante 2 abas); aqui a barra aparece também nele.
- [x] **01.2 — `useFlowPick` extraído e `StageSubTabs`**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/hooks/useFlowPick.ts` (criar), `apps/web/src/features/issues/assigned-work/hooks/useFlowPick.test.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/StageSubTabs.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/StageSubTabs.test.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/StageTabs.tsx` (passa a usar `useFlowPick` para a etapa)
  - **Testes:** V-07e, V-07f, V-08a
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/hooks/useFlowPick.test.tsx apps/web/src/features/issues/assigned-work/components/StageSubTabs.test.tsx apps/web/src/features/issues/assigned-work/components/OperatorStages.test.tsx` passa
- [x] **01.3 — Regra pura da sub-aba inicial (RN-02)**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/subTabModel.ts` (criar), `apps/web/src/features/issues/assigned-work/subTabModel.test.ts` (criar), `apps/web/src/features/issues/assigned-work/stageBarCopy.ts` (rótulos das sub-abas)
  - **Testes:** V-07a, V-07b, V-07c, V-07d
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/subTabModel.test.ts` passa
- [x] **01.4 — `StartFormDialog` genérico**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/StartFormDialog.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/StartFormDialog.test.tsx` (criar)
  - **Testes:** V-06a
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/StartFormDialog.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros
  - **Nota:** espelhe o padrão de foco de `TerminalLaunchDialog.tsx` (título focado ao abrir, Esc fecha, foco volta ao gatilho).

## Detalhes de implementação
Hoje `StageTabs` guarda `pick` com `{ id, current }` e cede ao fluxo quando `current` muda: essa é a lógica que vira `useFlowPick`. A faixa fixa atual é `sticky top-0 z-20 bg-ground py-2` em `StageTabs.tsx`; a `StageBar` entra dentro dela, abaixo da lista. O painel ativo, se `subTabs` existir, renderiza `StageSubTabs` (não fixo) com o painel da sub-aba escolhida.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/components/StageTabs.tsx`, `StageTabList.tsx`: lista fixa e escolha manual atual.
- `apps/web/src/features/issues/assigned-work/components/TerminalLaunchDialog.tsx`, `apps/web/src/hooks/useDialogFocus.ts`: padrão de dialog.
- `apps/web/src/features/issues/assigned-work/qaModel.ts`: regra atual da "rodada padrão" (base de `qaSubTab`).

### Arquivos afetados
- `apps/web/src/features/issues/assigned-work/stageTabs.ts`: tipo `StageTab` estendido (se passar de 100 linhas, o contrato fica em `stageBarContract.ts`).
- `apps/web/src/features/issues/assigned-work/components/StageTabs.tsx`: desenha `StageBar` na faixa fixa e as sub-abas.

### Decisões relacionadas
- DEC-01: barra única via `StageTab.bar`. DEC-02: `StartFormDialog`. DEC-03: sub-abas com a mecânica de escolha manual.

## Premissas
- Até cada etapa ser repaginada (tarefas 02–06), a barra dela mostra só o rótulo do estado da aba como frase. É provisório e deixa o sistema funcional.

## Testes atribuídos
- [x] V-15a: `StageTabs` com duas abas e `bar` com frase "X", detalhe, principal e secundária → existe `region` de nome "Estado e ações da etapa" contendo a frase num elemento `aria-live="polite"` e as duas ações, e a barra está dentro do mesmo contêiner fixo da lista · componente jsdom
- [x] V-15b: `BarAction` com `disabledReason="Escolha onde trabalhar antes de iniciar"` → botão desabilitado e `aria-describedby` aponta para o texto do motivo, que está visível · componente
- [x] V-15c: `awaitingSessionBar(false)` → "Sessão aguardando sua resposta"; `awaitingSessionBar(true)` → "Aguardando a pessoa operadora" · unidade
- [x] V-07e: `useFlowPick("a")`, escolhe "b", rerender com o mesmo `flowId` → continua "b" · `renderHook`
- [x] V-07f: depois de escolher "b", `flowId` muda para "c" → valor passa a "c" · `renderHook`
- [x] V-08a: `StageSubTabs` com 3 sub-abas (a 2ª desabilitada) e foco na 1ª → ArrowRight seleciona e foca a 3ª (pula desabilitada), ArrowLeft volta à 1ª; clique troca o painel; `tablist` tem o nome passado em `label` · componente
- [x] V-07a: Tarefas: conjunto legível + plano salvo com ≥1 sessão → "Plano de execução"; sem conjunto, ilegível ou plano sem sessão → "Tarefas" · unidade
- [x] V-07b: Revisão: ciclo final com ≥1 rodada com relatório → "Rodadas"; ciclo em andamento, sem ciclo ou final sem relatório → "Andamento" · unidade
- [x] V-07c: QA: rodada com relatório e veredito → "Rodadas"; senão "Plano de QA" · unidade
- [x] V-07d: Planejamento → "Decisão" em qualquer estado · unidade
- [x] V-06a: `StartFormDialog` aberto por um botão → título recebe foco; Esc chama `onClose` e o foco volta ao botão gatilho; com `busy` verdadeiro Esc não fecha · componente

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todas as abas atuais aparecem com uma barra; `OperatorStages*.test.tsx` e `StageTabs` existentes continuam verdes.
- `pnpm --dir apps/web typecheck` e `pnpm lint` sem erros; nenhum arquivo novo com mais de 100 linhas.

## Registro de execução
- 2026-12-09 · `pnpm install --offline --frozen-lockfile` (o worktree não tinha `node_modules`).
- 01.1: `vitest run StageBar.test.tsx OperatorStages.test.tsx sessionStageModel.test.ts` (21 testes) e `pnpm --dir apps/web typecheck` passam. `StageTab` ganhou `bar` e `subTabs?`; cada hook de aba passa `stateBar(estado, leitora)` como barra provisória.
- 01.2: `vitest run useFlowPick.test.tsx StageSubTabs.test.tsx OperatorStages.test.tsx` passa; `StageTabs` usa `useFlowPick` e renderiza `StageSubTabs` quando a aba tem `subTabs`.
- 01.3: `vitest run subTabModel.test.ts` passa (7 testes).
- 01.4: `vitest run StartFormDialog.test.tsx` passa; typecheck sem erros.
- Final: `pnpm lint` sem erros; `vitest run src/features/issues` 143 arquivos / 844 testes passam; nenhum arquivo novo com mais de 100 linhas.
- Desvios: (1) `StageTab.state` continua `StageTabState` (sem `null`); ele só passa a aceitar `null` na 02.2, quando a aba Detalhes e o `StageTabList` precisam. (2) O tipo de configuração das sub-abas se chama `StageSubTabsConfig` (em `stageBarContract.ts`) para não colidir com o componente `StageSubTabs`. (3) `PLANNING_FLOW_SUB_TAB_ID` é uma constante em vez de função, já que o Planejamento é sempre "Decisão". (4) `withSessionAttention` ainda não troca a frase da barra para `awaitingSessionBar`: isso entra nos modelos de barra das tarefas 03–06. (5) `data-testid="stage-fixed-area"` na faixa fixa, para o V-15a provar que lista e barra dividem o contêiner. (6) `sessionStageModel.test.ts` só ganhou `bar` no helper de aba.
