# Revisão da execução — Issue #75

veredito: aprovada

Comparação das mudanças com os critérios de `criterios.md` (versão 1), em 2026-12-29, rodada 2. As mudanças da Issue estão todas sem commit. Os commits da branch `flow/issue-75` à frente da `main` local são de trabalhos anteriores e não implementam estes critérios.

Os caminhos abaixo são relativos a `apps/web/src/features/issues/assigned-work/`, exceto os de `e2e/`, que ficam em `apps/web/e2e/`.

| Critério | Situação | Evidência ou motivo |
| --- | --- | --- |
| CA-01 | cumprido | `components/TasksWorkspace.tsx:17` (duas colunas a partir de `lg`; empilhado abaixo disso, com as tarefas primeiro); `hooks/useTasksTab.tsx:44` (painel sem sub-abas); `TasksWorkspace.test.tsx` CA-01; e2e V-11c |
| CA-02 | cumprido | `components/TaskPanel.tsx:15` (painel fixo abaixo da faixa) e `components/TaskList.tsx:23` (rolagem própria); e2e V-11c em 1280×720, com 12 tarefas e 4 sessões |
| CA-03 | cumprido | `components/TaskRow.tsx:21-44` (número, título, área, dependências, mini-tarefas, status e lugar; "Sem sessão" em destaque); `hooks/usePlanBoard.ts:19` (ordem do conjunto); `TasksWorkspace.test.tsx` CA-03; `TasksStage.test.tsx` V-40b |
| CA-04 | cumprido | `components/TaskFilterSwitch.tsx:10`; `components/TaskList.tsx:21` (mensagem); `TasksWorkspace.test.tsx` CA-04 |
| CA-05 | cumprido | `planMoveModel.ts:21`; `components/TaskMoveBar.tsx:26`; `hooks/usePlanBoard.ts:22` (limpa a seleção e anuncia); `PlanTaskMove.test.tsx` CA-05; `planEditorModel.test.ts` CA-05; e2e CA-05/06 |
| CA-06 | cumprido | `hooks/useTaskPicks.ts:11` (grupo ou só a tarefa); `hooks/useDropTarget.ts` (destaque e limpeza); destinos em `PlanSessionCard.tsx:45`, `NewSessionZone.tsx:11` e `TaskPanel.tsx:18`; `PlanTaskDrag.test.tsx` CA-06; e2e CA-05/06 no Chromium |
| CA-07 | cumprido | `planCopy.ts` (`EMPTY_SESSION_TEXT`); `components/PlanTaskRow.tsx:21` ("Remover da sessão"); os componentes do diálogo foram removidos; `ExecutionPlanMolds.test.tsx` CA-07 e V-08d |
| CA-08 | cumprido | `components/TaskRow.tsx:49-53` e `components/TaskMoveBar.tsx:15`; `planMoveModel.ts:4,28`; `PlanTaskMove.test.tsx`, `PlanTaskDrag.test.tsx` e `planEditorModel.test.ts` CA-08 |
| CA-09 | cumprido | `components/TaskDocumentDialog.tsx:14-33` (painel por cima, Esc, "Fechar" e retorno do foco); `components/TaskSetBody.tsx:23,31`; `TasksStage.test.tsx` CA-05/CA-12 e CA-09 (tarefa, "Visão geral", experiência e texto, foco e seleção); e2e `work-documents.spec.ts` CA-09 e `task-document-scroll.spec.ts` (posição da página e da lista mantida) |
| CA-10 | cumprido | `planConditionsModel.ts:36`, mesma regra e mesmo texto de `findOrderProblem` no servidor; `PlanSessionConditions.tsx:18`; `planConditionsModel.test.ts`, `PlanSessionConditions.test.tsx` e `ExecutionPlanEditor.test.tsx` CA-10 |
| CA-11 | cumprido | `components/PlanShortcuts.tsx:44,58`; `PlanShortcuts.test.tsx` (4 casos) |
| CA-12 | cumprido | `components/PlanSessionChoice.tsx:20-23`; `components/PlanSessionCard.tsx:22-34,49-55`; `PlanSessionCard.test.tsx` CA-12 |
| CA-13 | cumprido | Todas as ações usam controles nativos ou o menu acessível, com o contorno global de `src/app/globals.css:330`. Marcar e mover: `PlanTaskMove.test.tsx` CA-13; reordenar e remover: `ExecutionPlanMolds.test.tsx` CA-13; fechar o documento: `TasksStage.test.tsx` CA-09. Criar sessão, trocar o modelo e abrir o documento só pelo teclado foram conferidos no código, sem teste próprio |
| CA-14 | cumprido | e2e CA-14 em 390×844 (move pelo menu; largura da página até 390 px) |
| CA-15 | cumprido | `hooks/usePlanBoard.ts:17` (`editable`); `ExecutionPlanEditorReadOnly.test.tsx` V-40p; `PlanTaskMove.test.tsx` CA-15; `PlanSessionConditions.test.tsx` V-08k |
| CA-16 | cumprido | `components/TasksStage.tsx:25`; `components/TaskSetBody.tsx:30`; `components/ExecutionPlanEditor.tsx:23`; `TasksWorkspace.test.tsx` CA-16 (3 casos) |
| CA-17 | cumprido | API, banco e regras sem mudança; `TasksBar.test.tsx` V-02f e V-02g (salvar e manter o rascunho); `TasksBarRun.test.tsx` (executar, pausar, retomar); `PlanSessionCard.test.tsx` V-40q e V-40r (iniciar e iniciar mesmo assim); e2e V-10 e V-13; `StageSubTabs.tsx` sem mudança |

## Conferência da rodada 1

### CA-09: resolvida, com correção do achado

- **O achado estava errado na parte principal.** A rodada 1 disse que a página de trás rolava com o documento aberto. A medição usou uma página em que a janela rola, mas no app quem rola é o `<main>` de `WorkDetail.tsx:30`. Com essa estrutura, a página não se move, nem com a roda nem com o teclado.
- **O que era real:** as teclas de rolagem não agiam no documento, e o e2e da CA-09 media `window.scrollY`, que nunca muda nessa tela.
- **Correção conferida:** o painel inteiro passou a ser a área rolável, com o título e "Fechar" fixos no topo (`TaskDocumentDialog.tsx:24-25`). O e2e mede o `<main>`. O arquivo novo `task-document-scroll.spec.ts` abre um documento longo e um curto, usa setas, "Page Down", "End" e a roda no fundo, e confirma que a página e a lista ficam no lugar.
- **Efeito em volta:** o painel só é usado em `TaskSetBody.tsx`. Os outros diálogos não mudaram.

Nenhum achado novo nesta rodada.

## Observações que não mudam a situação

- **CA-12:** os campos do modelo já abrem sozinhos quando o agente, o modelo ou o esforço salvo não está disponível (`PlanSessionChoice.tsx:15`). Nos demais casos, só abrem por "Alterar".
- **CA-05:** se parte das tarefas marcadas já está na sessão de destino, o aviso conta todas as marcadas, e não só as que mudaram de lugar (`usePlanBoard.ts:27`).
- **CA-06:** arrastar foi verificado só no Chromium.
- **CA-17, e2e V-10:** o prazo do teste para a primeira pergunta subiu de 10 s para 20 s, porque a página ociosa relê as sessões a cada 15 s (`workState.ts`, sem mudança).

## Verificação

- **Testes unitários da feature:** 19 arquivos, 126 testes passaram, rodados nesta rodada.
- **`tsc --noEmit`:** sem erros.
- **`pnpm lint`:** 0 erros e 1 aviso, em `useConversationScroll.ts`, arquivo fora desta mudança.
- **E2E do painel, depois da correção:** 4 de 4 passaram (os dois de `task-document-scroll.spec.ts`, CA-09 e V-11c). Não repetidos nesta rodada, porque o código não mudou desde então.
- **Demais e2e:** valem as execuções anteriores desta sessão, porque o código desses fluxos não mudou. V-13, CA-05/06, CA-19/20 e o da experiência da spec são instáveis: falharam em lote, com a máquina carregada, e passaram um por vez. O CA-09 também falhou naquele lote e passou nas execuções seguintes.
- **V-41 (`task-plan.spec.ts`):** segue como `fixme` e não conta como verificação.
