---
status: completed
title: Cabeçalho compacto e aba Detalhes
type: frontend
complexity: medium
---

# Task 02: Cabeçalho compacto e aba Detalhes

## Visão geral
Tira do topo da página a fonte, a reivindicação, as contas e o excluir. O cabeçalho vira uma faixa (`#N`, título, selo) e esses blocos vão para a aba "Detalhes", sempre a última. É o que libera a primeira dobra para as etapas (O-1).

<critical>
- LEIA a spec (`spec.md`, nesta pasta) e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia a skill `nextjs-folder-structure` antes de criar arquivos de frontend.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec: nenhuma procedure, tabela ou estado novo.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- MANTENHA os rótulos visíveis e nomes acessíveis atuais (REQ-040); só mude onde os botões ficam. Atualize os testes existentes que quebrarem por estrutura, nunca o oráculo de comportamento.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001: acima das abas, só o link de volta e a faixa `#N` + título + selo (RN-05).
- REQ-002: lista termina com "Detalhes" (fonte, reivindicação e permissões, "Contas deste trabalho", excluir), com o comportamento atual.
- REQ-003: "Detalhes" NÃO DEVE ser escolhida como aba inicial nem pelo fluxo.
- REQ-004: com a fonte alterada, aviso numa linha entre o cabeçalho e as abas.
- RN-04: ordem das abas; "Detalhes" sem parada de estado (`state: null`) e legenda "Fonte, permissões e contas".
- RN-05: selo "Reivindicada · você", "Reivindicada · outra pessoa do projeto", "Somente leitura" ao lado para quem não opera, `CLAIM_STATE_LABEL` nos demais.
- B-01, B-07, DEC-04, US-06, US-07 cen. 2.
- Não muda: conta escolhida só vale para sessões novas (spec §9).

## Interfaces
- **Consome:** `StageTab` com `state: null` e `bar` (task_01); `ClaimPanel`, `SourceSummary`, `WorkAccountsSection`, `IssueDeletionAction`, `CLAIM_STATE_LABEL`.
- **Produz:** `ClaimBadge` (`components/ClaimBadge.tsx`), `useDetailsTab(...)` → `StageTab` com `id: "details"` (`hooks/useDetailsTab.tsx`), `WorkDetailsTab` (`components/WorkDetailsTab.tsx`), constantes `DETAILS_TAB_ID`/`DETAILS_TAB_LABEL` em `stageTabs.ts`.

## Mini-tarefas

- [x] **02.1 — Faixa do cabeçalho com `ClaimBadge`**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/WorkHeader.tsx`, `apps/web/src/features/issues/assigned-work/components/ClaimBadge.tsx` (criar), `apps/web/src/features/issues/assigned-work/workCopy.ts`, `apps/web/src/features/issues/assigned-work/components/ClaimBadge.test.tsx` (criar)
  - **Testes:** V-09a, V-09b
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/ClaimBadge.test.tsx` passa
- [x] **02.2 — Aba Detalhes por último, nunca inicial**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/WorkDetailsTab.tsx` (criar), `apps/web/src/features/issues/assigned-work/hooks/useDetailsTab.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/OperatorStages.tsx`, `apps/web/src/features/issues/assigned-work/components/StageTabs.tsx` (remove o ramo de uma aba só), `apps/web/src/features/issues/assigned-work/components/StageTabList.tsx` (aba sem parada), `apps/web/src/features/issues/assigned-work/components/WorkDetail.tsx`, `apps/web/src/features/issues/assigned-work/stageTabs.ts`, `apps/web/src/features/issues/assigned-work/components/WorkDetail.test.tsx`
  - **Testes:** V-09c, V-09d, V-09e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/WorkDetail.test.tsx apps/web/src/features/issues/assigned-work/components/OperatorStages.test.tsx apps/web/src/features/issues/assigned-work/components/WorkAccountsSection.test.tsx` passa
  - **Nota:** `WorkAccountsScope` continua envolvendo `OperatorStages`, para os seletores em Detalhes acessarem o contexto. `NotStartedNote` fica no topo até 03.2.
- [x] **02.3 — Aviso de fonte numa linha, acesso negado sem abas e e2e de contas**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/WorkNotices.tsx`, `apps/web/src/features/issues/assigned-work/components/WorkDetail.test.tsx`, `apps/web/e2e/work-accounts.spec.ts`
  - **Testes:** V-09f, V-09g, V-12a
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/WorkDetail.test.tsx` passa; `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/work-accounts.spec.ts` passam sem skip

## Detalhes de implementação
Hoje `WorkHeader` empilha `SourceSummary`, `ClaimPanel` e `IssueDeletionAction`, e `WorkDetail` empilha `WorkAccountsSection` acima de `OperatorStages`. A aba Detalhes reúne esses quatro blocos sem alterá-los. `initialTabId` em `OperatorStages` não pode devolver `"details"`; `withSessionAttention` não deve marcá-la.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/components/ClaimPanel.tsx`, `ClaimOutcome.tsx`: textos e estados da reivindicação.
- `apps/web/src/features/issues/assigned-work/components/WorkDetail.test.tsx`: padrão de teste com clientes dublados.

### Arquivos afetados
- `WorkHeader.tsx`, `WorkDetail.tsx`, `OperatorStages.tsx`, `StageTabs.tsx`, `StageTabList.tsx`, `stageTabs.ts`.

### Decisões relacionadas
- DEC-04: Detalhes como última aba; a lista sempre tem ≥ 2 abas.

## Premissas
- A barra da aba Detalhes mostra a legenda "Fonte, permissões e contas" como frase e nenhuma ação.

## Testes atribuídos
- [x] V-09a: operadora que reivindicou → selo "Reivindicada · você"; reivindicada por outra pessoa → "Reivindicada · outra pessoa do projeto" · componente
- [x] V-09b: membro sem poder operar → "Somente leitura" ao lado do selo; trabalho não reivindicado → rótulo de `CLAIM_STATE_LABEL` · componente
- [x] V-09c: `WorkDetail` de qualquer trabalho → acima da lista de abas só o link "Voltar para Trabalho atribuído", `#N`, título e selo; sem `ClaimPanel`, `SourceSummary`, contas ou "Excluir" no topo; "Detalhes" é a última `tab` com a legenda "Fonte, permissões e contas" · componente
- [x] V-09d: abrir "Detalhes" → mostra origem, revisão, data, hash e link da fonte, o painel de reivindicação, "Contas deste trabalho" e "Excluir"; escolher uma conta no seletor chama o cliente de salvar com o valor · componente com clientes dublados
- [x] V-09e: trabalho só com Planejamento → a lista mostra "Planejamento" e "Detalhes" e abre em Planejamento; em nenhum estado do fluxo a aba inicial é Detalhes · componente
- [x] V-09f: `sourceChanged` verdadeiro → o aviso aparece entre o cabeçalho e a lista, numa linha (um só parágrafo, sem título) · componente
- [x] V-09g: carga com falha de acesso → `WorkAccessNotice` aparece e não existe `tablist` · componente
- [x] V-12a: `work-accounts.spec.ts` abre "Detalhes" antes de escolher a conta e a jornada atual passa; logo ao abrir a página, a lista de etapas está `toBeInViewport()` · Playwright

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Testes atuais de `WorkDetail`, `WorkAccountsSection` e `OperatorStages*` verdes.
- `pnpm --dir apps/web typecheck` e `pnpm lint` sem erros.

## Registro de execução
- 2026-12-09 · 02.1: `vitest run ClaimBadge.test.tsx` passa (4 testes). `WorkHeader` virou a faixa `#N` + título + `ClaimBadge` (perdeu o `projectId`).
- 02.2: `vitest run WorkDetail.test.tsx OperatorStages.test.tsx WorkAccountsSection.test.tsx WorkDetailTabs.test.tsx` (35 testes), `pnpm --dir apps/web typecheck` e eslint passam. `useDetailsTab` entra antes do retorno antecipado de `OperatorStages` (regra de hooks); sem ciclo de planejamento, a lista tem só "Detalhes", para a fonte, a reivindicação, as contas e o excluir continuarem acessíveis.
- 02.3: `vitest run WorkDetail.test.tsx WorkDetailTabs.test.tsx` passa; `E2E_DATABASE_NAME=flow_dev_e2e_issue38 pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/work-accounts.spec.ts`: 1 passed, 0 skipped (a primeira execução estourou 5 s em `/settings` ao compilar a rota fria, antes de qualquer passo alterado; a segunda passou).
- Final: `pnpm lint` (via `rtk proxy`, porque o filtro do rtk não lê o JSON do eslint), `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web test` (172 arquivos, 983 testes) passam.
- Desvios: (1) os testes novos V-09c a V-09g ficaram em `WorkDetailTabs.test.tsx` (não em `WorkDetail.test.tsx`), para nenhum arquivo passar de 100 linhas. (2) `src/test/operatorStages.tsx`: `tabNames()` agora ignora a aba Detalhes (a ordem das etapas segue sendo o oráculo dos testes antigos), e ganharam `allTabNames()` e `openDetails()`. (3) `src/test/setup.ts` ganhou o mock global de `trpc.issueDeletion` (a ação de excluir agora monta junto da aba Detalhes). (4) Os testes que esperavam "nenhuma aba" com só Planejamento passaram a esperar Planejamento + Detalhes (B-01). (5) `NotStartedNote` continua no topo até a 03.2. (6) A fonte alterada continua no `SourceChangedNotice` existente, só mais compacto (já era um parágrafo entre o cabeçalho e as abas).
