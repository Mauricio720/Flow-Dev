---
status: completed
title: Aba Regressão
type: frontend
complexity: high
---

# Task 07: Aba Regressão

## Visão geral
Mostra a etapa entre Teste manual e Publicação: estado, contagem, rodadas, relatório e as ações da operadora, com confirmação nos aceites. Quem só lê vê tudo, sem botões.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-012: resultado, contagem por classificação e relatório com causa e correção sugerida, por rodada.
- REQ-014 (tela): motivo quando a sessão não consegue rodar a suíte.
- REQ-018 (tela): confirmação antes de aceitar quebras, falta de resultado ou mudanças; mostra quem aceitou e quando.
- REQ-020 (tela): com o código mudado, oferecer "Rodar de novo" e "Aceitar mudanças".
- Tabela de ações e posição da aba (§7); BR-05 para quem só lê.
- NFR-03: teclado, foco visível e estado também em texto.

## Interfaces
- **Consome:** `trpc.tasks.regression.{get,start,request,content}` (task 05); textos de bloqueio da publicação (task 06); `ReviewConfirm`, `BarAction`, `StartFormDialog`, `useReviewPolling`, `QaMarkdownView`.
- **Produz:** `REGRESSION_TAB_ID = "regression"`, `REGRESSION_TAB_LABEL = "Regressão"`, `useRegressionStageTab` devolvendo `{ tab, open, stateKey, settled }`, e as fábricas `regressionCycleOf`, `regressionOf` e `regressionContentOf` em `apps/web/src/test/regression.ts`.

## Mini-tarefas

- [x] **07.1 — Modelo da barra e das ações**
  - **Arquivos:** `regressionContract.ts`, `regressionClient.ts`, `regressionCopy.ts`, `regressionFailure.ts`, `regressionModel.ts`, `regressionBarModel.ts` com `regressionModel.test.ts` e `regressionBarModel.test.ts` (criar); `apps/web/src/test/regression.ts` (criar); `apps/web/src/test/setup.ts`
  - **Testes:** V-11a, V-11b, V-11c
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/regressionModel.test.ts src/features/issues/assigned-work/regressionBarModel.test.ts` passa
- [x] **07.2 — Aba no lugar certo, com leitura e atualização**
  - **Arquivos:** `hooks/useRegressionTab.ts`, `hooks/useRegressionActions.ts`, `hooks/useRegressionStageTab.tsx` (criar), `stageTabs.ts`, `sessionStageModel.ts`, `components/OperatorStages.tsx`, `apps/web/src/test/operatorStages.tsx`; `components/OperatorStagesRegression.test.tsx` (criar)
  - **Testes:** V-11d, V-11e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/OperatorStagesRegression.test.tsx src/features/issues/assigned-work/sessionStageModel.test.ts` passa
  - **Nota:** `components/OperatorStages.tsx` já está denso; extraia a montagem das abas se passar do limite de tamanho.
- [x] **07.3 — Iniciar, rodar de novo e parar**
  - **Arquivos:** `components/RegressionStartAction.tsx`, `components/RegressionStartForm.tsx`, `components/RegressionControls.tsx`, `hooks/useRegressionStartFlow.ts`, `hooks/useStartedRegressionDialog.ts` (criar), com `components/RegressionStartDialog.test.tsx`
  - **Testes:** V-11f, V-11g
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/RegressionStartDialog.test.tsx` passa
- [x] **07.4 — Corrigir, tentar de novo e os três aceites**
  - **Arquivos:** `components/RegressionActions.tsx`, `components/RegressionRetryAction.tsx`, `hooks/useRegressionRequest.ts` (criar), com `components/RegressionControls.test.tsx`
  - **Testes:** V-11h, V-11i, V-11j
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/RegressionControls.test.tsx` passa
- [x] **07.5 — Rodadas, contagem e relatório**
  - **Arquivos:** `components/RegressionStage.tsx`, `components/RegressionRoundList.tsx`, `components/RegressionReport.tsx`, `hooks/useRegressionContent.ts` (criar), com `components/RegressionReport.test.tsx`
  - **Testes:** V-11k, V-11l
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/RegressionReport.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Caminhos sem prefixo são relativos a `apps/web/src/features/issues/assigned-work/`. Leia `apps/web/AGENTS.md` e `apps/web/DESIGN.md`. Skills: `nextjs-folder-structure`, `trpc-nextjs` (consumo) e `impeccable`, se disponível.

Textos fixados pela spec: "Em andamento", "Corrigindo", "Aguardando você", "Falhou", "Aprovada", "Aceita", "Parada", "Não iniciada"; "1 quebra da feature · 2 já falhavam na base · 1 instável"; botões "Corrigir", "Tentar de novo", "Aceitar sem resultado", "Parar", "Rodar de novo", "Aceitar mudanças". Cuide do singular e do plural.

- A visibilidade usa a mesma condição do QA: revisão terminada (`review.approved` ou, no fluxo novo da execução direta, `flow.finished`) ou uma Regressão já existente.
- A publicação relê o próprio estado quando a Regressão termina ou é aceita. Siga `useReadOnAcceptance`; sem isso, o botão Publicar fica bloqueado até recarregar a página.
- A consulta periódica para em estado final. O aviso de código mudado depende de reler quando a pessoa volta à aba ou quando a atividade das sessões muda, como no QA (`reviewKey`).
- O `trpc` do Vitest é simulado em `apps/web/src/test/setup.ts`; `mountStages` precisa de uma resposta padrão para a Regressão, senão testes atuais de abas falham.

### Arquivos relevantes
- `hooks/useQaStageTab.tsx`, `hooks/useQaTab.ts`, `qaBarModel.ts`, `qaModel.ts`, `components/Qa{Controls,Actions,StartAction,StartForm,RetryAction,RoundList}.tsx`: moldes diretos.
- `components/ReviewConfirm.tsx`: diálogo com foco e devolução do foco.

### Arquivos afetados
- `components/OperatorStages.tsx`, `stageTabs.ts`, `sessionStageModel.ts` e a preparação dos testes.

### Decisões relacionadas
- DEC-01 (§17): a aba segue o molde do ciclo.

## Premissas
- A tabela do §7 não prevê "não foi possível conferir". Nesse caso a aba mostra a mensagem de B-06 e mantém "Rodar de novo".
- A confirmação de sessões abertas usa texto próprio da Regressão, montado com a quantidade devolvida pela API.

## Testes atribuídos
- [x] V-11a: contagens 1, 2 e 1; 0, 2 e 0; 2, 0 e 3; e tudo zero → textos no formato da spec, com singular e plural certos · função pública
- [x] V-11b: cada linha da tabela do §7, inclusive aprovada e aceita com código mudado → exatamente aquelas ações, na barra da operadora · função pública
- [x] V-11c: cada estado → rótulo em texto e estado da aba correspondentes; `code: "unknown"` → mensagem de B-06 e "Rodar de novo" · função pública
- [x] V-11d: revisão terminada sem Regressão → aba entre Teste manual e Publicação; revisão não terminada e nenhuma Regressão → sem aba; Regressão existente → aba visível · componente com API controlada
- [x] V-11e: Regressão passa de em andamento a aprovada → a aba atualiza e a Publicação relê o próprio estado, sem recarregar a página · componente com API e relógio controlados
- [x] V-11f: iniciar com quem roda e quem corrige escolhidos → pedido com essas escolhas; sessões abertas → confirmação com a quantidade, e cancelar não inicia · componente
- [x] V-11g: gate fechado → botão desabilitado com o motivo; erro de ciclo em andamento → mensagem própria · componente
- [x] V-11h: "Aceitar" quebras, "Aceitar sem resultado" e "Aceitar mudanças" → cada um pede confirmação com texto próprio; confirmar envia uma ação `accept`, cancelar não envia nada · componente
- [x] V-11i: "Corrigir" → uma ação `fix`; tela desatualizada → mensagem pedindo para ver o estado atual, e a aba relê · componente
- [x] V-11j: abrir a confirmação, confirmar e cancelar só pelo teclado → funciona, e o foco volta ao botão · componente
- [x] V-11k: rodada com quebra → contagem, causa e correção sugerida visíveis; trocar de rodada mostra o relatório dela; falha → motivo no lugar do resultado; aceita → nome e data · componente
- [x] V-11l: leitor, em cada estado → vê estado, rodadas e relatório; nenhum botão de ação · componente

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Testes atuais das outras abas verdes; só a preparação padrão muda.
- `pnpm --dir apps/web test`, `typecheck` e `lint` verdes uma vez, ao final.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->
- 2026-12-23 · 07.1 · Modelo, textos, falhas e barra da Regressão com as fábricas de teste; `vitest run` de regressionModel e regressionBarModel → 30 testes passaram. O detalhe da sessão ativa mostra só a rodada: a visão da API não devolve quem roda e quem corrige.
- 2026-12-23 · 07.2 · Aba entre Teste manual e Publicação, com leitura, atualização periódica, releitura ao voltar à janela e releitura da Publicação; `vitest run` de OperatorStagesRegression e sessionStageModel → 11 testes passaram (V-11e falha sem a releitura da Publicação). Fora da lista: `hooks/useReadOnReturn.ts`; o QA agora relê quando o estado da Regressão muda, para o botão de iniciar não ficar preso no bloqueio.
- 2026-12-23 · 07.3 · Início, "Rodar de novo" e parar, com confirmação de sessões abertas e terminal; `vitest run` de RegressionStartDialog e OperatorStagesRegression → 14 testes passaram. Fora da lista: `RegressionSessionButton.tsx`, `RegressionActions.tsx` e `useRegressionRequest.ts` (adiantados da 07.4 por causa do Parar) e `test/regressionStage.tsx`.
- 2026-12-23 · 07.4 · Corrigir, tentar de novo com troca de agente e os três aceites com confirmação; o foco volta ao botão depois de confirmar ou cancelar. `vitest run` de RegressionControls → 7 testes passaram.
- 2026-12-23 · 07.5 · Rodadas, contagem, relatório, motivo da falha e visão de quem só lê; `vitest run` de RegressionReport → 11 testes passaram. `pnpm --dir apps/web typecheck` e `lint` sem erros (1 aviso que já existia em `useConversationScroll.ts`); `pnpm --dir apps/web test` → 242 arquivos, 1.381 testes passaram. Desvios: as listas de abas de OperatorStagesQa, Publication e ManualTest ganharam "RegressãoPendente" (a aba aparece quando a revisão termina, então não bastava mudar a preparação); para respeitar o limite de tamanho, criados `hooks/useCycleStageTabs.ts` e `components/RegressionRetryForm.tsx`.
