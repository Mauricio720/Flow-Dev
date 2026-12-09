---
status: completed
title: Revisão com barra, sub-abas e início em dialog
type: frontend
complexity: high
---

# Task 05: Revisão com barra, sub-abas e início em dialog

## Visão geral
Repagina a Revisão: as ações (iniciar, aceitar, pedir correção, tentar de novo, encerrar, parar) vão para a barra, o conteúdo fica em "Andamento" e "Rodadas", e "Iniciar revisão" abre o `ReviewStartForm` dentro do `StartFormDialog`. É a primeira etapa a usar o dialog de início e fixa o padrão que QA e Publicação seguem.

<critical>
- LEIA a spec (`spec.md`, nesta pasta) e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia a skill `nextjs-folder-structure` antes de criar arquivos de frontend.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec: nenhuma procedure, tabela ou estado novo.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- MANTENHA os rótulos visíveis e nomes acessíveis atuais (REQ-040); só mude onde os botões ficam. Atualize os testes existentes que quebrarem por estrutura, nunca o oráculo de comportamento.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- RN-01 (linhas Revisão), incluindo "aplicando" → frase atual e nenhuma ação.
- REQ-014: ações com confirmação continuam com a mesma confirmação (parar revisão aqui; as demais etapas mantêm as suas nas tarefas delas).
- REQ-020, REQ-021, REQ-022: formulário em dialog, aceite fecha e abre o terminal, recusa mantém o dialog com valores e erro.
- REQ-032: sub-abas "Andamento" (revisor, correções, base da revisão, partes da rodada corrente) e "Rodadas" (lista + visualizador de relatórios).
- RN-03: "Rodadas" sem rodada mostra "Nenhuma rodada ainda.".
- B-02, B-03, US-04 cen. 1, 2, 4; US-01 cen. 4.

## Interfaces
- **Consome:** `StageBarContent`, `BarAction`, `StageSubTabs`, `reviewSubTab`, `StartFormDialog`, `awaitingSessionBar` (task_01); `useReviewTab`, `useReviewStage`, `useReviewStartFlow`, `useStartedReviewDialog`, `ReviewConfirm`, `reviewModel`, `reviewCopy`.
- **Produz:** `reviewBar(input): ReviewBarModel` em `apps/web/src/features/issues/assigned-work/reviewBarModel.ts`; padrão "botão da barra → `StartFormDialog` com formulário → aceite fecha e chama `show` do terminal" em `ReviewActions`.

## Mini-tarefas

- [x] **05.1 — `reviewBarModel` (RN-01)**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/reviewBarModel.ts` (criar), `apps/web/src/features/issues/assigned-work/reviewBarModel.test.ts` (criar), `apps/web/src/features/issues/assigned-work/stageBarCopy.ts`
  - **Testes:** V-03a, V-03b, V-03c, V-03d
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/reviewBarModel.test.ts` passa
- [x] **05.2 — Barra ligada, Parar com confirmação e sub-abas Andamento/Rodadas**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/hooks/useReviewTab.tsx`, `apps/web/src/features/issues/assigned-work/components/ReviewStage.tsx`, `apps/web/src/features/issues/assigned-work/components/ReviewActions.tsx`, `apps/web/src/features/issues/assigned-work/components/ReviewRoundList.tsx`, `apps/web/src/features/issues/assigned-work/components/ReviewStage.test.tsx`, `apps/web/src/features/issues/assigned-work/components/ReviewStageContent.test.tsx`, `apps/web/src/features/issues/assigned-work/components/OperatorStagesReview.test.tsx`
  - **Testes:** V-03e, V-03f, V-03g, V-07h, V-08d
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/ReviewStage.test.tsx apps/web/src/features/issues/assigned-work/components/ReviewStageContent.test.tsx apps/web/src/features/issues/assigned-work/components/ReviewStageDirect.test.tsx apps/web/src/features/issues/assigned-work/components/OperatorStagesReview.test.tsx apps/web/src/features/issues/assigned-work/hooks/useReviewTab.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros
- [x] **05.3 — "Iniciar revisão" em dialog + e2e da revisão**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/ReviewActions.tsx`, `apps/web/src/features/issues/assigned-work/components/ReviewStartForm.tsx`, `apps/web/src/features/issues/assigned-work/components/ReviewStartForm.test.tsx`, `apps/web/src/features/issues/assigned-work/components/ReviewStage.test.tsx`, `apps/web/e2e/direct-execution-review.spec.ts`, `apps/web/e2e/review-fix-batches.spec.ts`
  - **Testes:** V-06b, V-06c, V-06d, V-06e, V-12d
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/ReviewStartForm.test.tsx apps/web/src/features/issues/assigned-work/components/ReviewConfirm.test.tsx apps/web/src/features/issues/assigned-work/components/ReviewStage.test.tsx` passa; `pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts e2e/review-fix-batches.spec.ts` passa sem skip

## Detalhes de implementação
`useReviewTab` já compartilha `stage` com o painel; a barra lê o mesmo `stage`. `ReviewConfirm` continua ancorado no botão de envio dentro do dialog. O dialog não fecha por mudança do polling; só por Esc, cancelar ou aceite (B-03).

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/reviewModel.ts`, `reviewCopy.ts`, `reviewFailure.ts`, `hooks/useReviewStartFlow.ts`, `hooks/useStartedReviewDialog.ts`.

### Arquivos afetados
- `useReviewTab.tsx`, `ReviewStage.tsx`, `ReviewActions.tsx`, `ReviewStartForm.tsx`, `ReviewRoundList.tsx`.

### Decisões relacionadas
- DEC-02 (dialog), DEC-03 (sub-abas), RN-02 (sub-aba inicial).

## Premissas
- Nenhuma.

## Testes atribuídos
- [x] V-03a: sem ciclo ou ciclo final → frase atual, principal "Iniciar revisão", secundária "Ver terminal" · unidade
- [x] V-03b: revisando ou executando → frase atual com rodada e agente, sem principal, secundárias "Parar revisão" e "Ver terminal" · unidade
- [x] V-03c: ressalvas → "Aceitar ressalvas" + "Pedir correção"; aprovada → "Aceitar revisão"; falhou → "Tentar de novo" + "Encerrar revisão" · unidade
- [x] V-03d: pedido sendo aplicado → frase atual de "aplicando" e nenhuma ação; sessão aguardando resposta → "Sessão aguardando sua resposta" + "Ver terminal" principal · unidade
- [x] V-03e: clicar "Parar revisão" na barra → abre a confirmação atual; cancelar → o cliente de parar não é chamado; confirmar → chamado uma vez · componente com cliente dublado
- [x] V-03f: resposta de erro do servidor a "Aceitar ressalvas" → a mensagem aparece na barra com `role="alert"` · componente
- [x] V-03g: ressalvas na rodada 2 → barra com "Aceitar ressalvas" e "Pedir correção"; sub-aba "Rodadas" lista as duas rodadas com os relatórios · componente
- [x] V-07h: ciclo sem rodada → "Rodadas" mostra "Nenhuma rodada ainda."; operadora em "Rodadas" num ciclo final e o polling traz nova rodada em andamento → a sub-aba passa a "Andamento" (B-02) · componente
- [x] V-08d: "Andamento" contém revisor, correções, base da revisão e partes da rodada; "Rodadas" contém a lista e o visualizador · componente
- [x] V-06b: "Iniciar revisão" na barra → abre dialog com revisor, correções e aviso de tarefas faltando; revisão parcial → a confirmação aparece dentro do dialog · componente
- [x] V-06c: início recusado pelo servidor → dialog continua aberto, com os valores escolhidos e a mensagem de erro (REQ-022, B-03) · componente
- [x] V-06d: Esc ou cancelar → dialog fecha sem chamar o cliente e o foco volta a "Iniciar revisão" · componente
- [x] V-06e: início aceito → dialog do formulário fecha e o `show` do terminal é chamado com a nova sessão · componente
- [x] V-12d: `direct-execution-review.spec.ts` e `review-fix-batches.spec.ts` iniciam a revisão pelo dialog e passam; ao abrir a aba, frase e ação principal estão `toBeInViewport()` · Playwright

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Nenhum formulário de início renderizado inline no painel da Revisão.
- `pnpm --dir apps/web typecheck` e `pnpm lint` sem erros.

## Registro de execução
- 2026-12-09 · 05.1: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/reviewBarModel.test.ts` (12 testes, V-03a a V-03d) passa. O prefixo `apps/web/` do "Pronto quando" não casa com o filtro do vitest usando `--dir apps/web`; usei o caminho relativo ao pacote.
- 05.2: `vitest run` de `ReviewStage.test.tsx`, `ReviewStageContent.test.tsx`, `ReviewStageDirect.test.tsx`, `OperatorStagesReview.test.tsx`, `useReviewTab.test.tsx`, `ReviewBar.test.tsx` (V-03e a V-03g) e `ReviewSubTabs.test.tsx` (V-07h, V-08d) passa; `pnpm --dir apps/web typecheck` sem erros. A barra, as ações, o início em dialog e as sub-abas ficam em `useReviewTab`, que agora entrega `panel: null` + `subTabs` (Andamento, Rodadas).
- 05.3: `vitest run ReviewStartForm.test.tsx ReviewConfirm.test.tsx ReviewStage.test.tsx ReviewStartDialog.test.tsx` passa (V-06b a V-06e). `E2E_DATABASE_NAME=flow_dev_e2e_issue38 pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts e2e/review-fix-batches.spec.ts`: 2 passaram em 38 s, sem skip (V-12d). Ao abrir a aba, a frase "A revisão ainda não começou." e "Iniciar revisão" estão `toBeInViewport()`.
- Final: `pnpm --dir apps/web typecheck`, eslint (`--max-warnings=0`) e `vitest run src/features/issues/assigned-work` (125 arquivos, 762 testes) passam.
- Desvios: (1) em "aprovada", a barra mantém "Iniciar revisão" como secundária além de "Aceitar revisão", porque o comportamento atual (iniciar nova revisão após aprovar) tem teste e a RN-01 não o proíbe; (2) com a sessão aguardando resposta, "Parar revisão" continua como secundária ao lado de "Ver terminal" principal (V-03d só fixa a frase e o principal); (3) a barra da leitora usa a frase atual "Rodada N · Aguardando a pessoa operadora" (a variante de leitora que já existe) em vez de "Aguardando a pessoa operadora" solta; (4) as ações da revisão ficam num único componente persistente (`ReviewActions`, no slot `primary` da barra, na ordem secundárias → principal), porque o `useStartedReviewDialog` precisa sobreviver à troca de estado depois do início para abrir o terminal da nova sessão; as mensagens de erro de ação e de leitura vão para `bar.message`; (5) "Parcial", revisor, correções, base da revisão e partes da rodada corrente ficam em "Andamento"; a lista de rodadas (com os lotes de cada rodada) e o visualizador ficam em "Rodadas"; (6) `ReviewStartForm` ganhou o botão opcional "Cancelar" (só no dialog); o formulário não é mais remontado por troca de ciclo (B-03); (7) testes novos em `ReviewBar.test.tsx`, `ReviewSubTabs.test.tsx` e `ReviewStartDialog.test.tsx` (limite de 100 linhas), harness `src/test/reviewStage.tsx` agora monta `useReviewTab` + `StageTabs`; (8) `direct-execution-review.spec.ts` ganhou o clique em "Aceitar revisão" antes de recarregar: a publicação só abre com a revisão aceita (`PUBLISHABLE_STATES = ["accepted"]`), então o spec já estava defasado em relação ao HEAD nesse trecho, e `ReviewCycleStatus` deixou de mostrar a frase (agora na barra).
