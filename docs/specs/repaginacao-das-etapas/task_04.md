---
status: completed
title: Spec, Tarefas e plano de execução na barra
type: frontend
complexity: high
---

# Task 04: Spec, Tarefas e plano de execução na barra

## Visão geral
Repagina Spec e Tarefas. O estado do plano (`useExecutionPlan`, `usePlanRun`) sobe para `useTasksTab`, e a barra de Tarefas passa a controlar executar, pausar, retomar, salvar e recarregar. `PlanRunBar` e `PlanSaveBar` deixam de existir como blocos. O conteúdo fica nas sub-abas "Tarefas" e "Plano de execução".

<critical>
- LEIA a spec (`spec.md`, nesta pasta) e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia a skill `nextjs-folder-structure` antes de criar arquivos de frontend.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec: nenhuma procedure, tabela ou estado novo.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- MANTENHA os rótulos visíveis e nomes acessíveis atuais (REQ-040); só mude onde os botões ficam. Atualize os testes existentes que quebrarem por estrutura, nunca o oráculo de comportamento.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- RN-01 (linhas Spec e Tarefas).
- REQ-031: sub-abas "Tarefas" (cabeçalho do conjunto com "Visão geral", tabela, avisos, visualizador) e "Plano de execução" (avisos de plano desatualizado e troca de pasta, atalhos Montar, cartões, "Nova sessão", "Sem sessão").
- REQ-037: "Plano de execução" desabilitada sem conjunto legível (RN-03).
- REQ-041: plano sujo → "Alterações não salvas", "Salvar", "Recarregar o plano"; "Executar o plano" oculto.
- REQ-042: ações da sessão (agente, conta, tarefas, ordem, remover, iniciar) continuam no cartão.
- B-04, DEC-05, US-02 cen. 1–4, US-05 cen. 1, US-01 cen. 3 (parte de componente).
- Não muda: arrastar tarefas e sessões; seleção de tarefas pelo dialog da sessão; regras de `canRunPlan` e `runStatusText` (spec §9, §16).

## Interfaces
- **Consome:** `StageBarContent`, `BarAction`, `StageSubTabs`, `tasksSubTab` (task_01); `useExecutionPlan`, `usePlanRun`, `planRunModel` (`canRunPlan`, `runStatusText`), `taskSetModel`, `GenerateTasksAction`, `RegenerateTasksConfirm`.
- **Produz:** `tasksBar(input): TasksBarModel` e `specBar(input)` em `apps/web/src/features/issues/assigned-work/tasksBarModel.ts`; `useTasksTab` devolvendo `plan` e `run` e repassando-os por props a `ExecutionPlanEditor`.

## Mini-tarefas

- [x] **04.1 — `tasksBarModel` e `specBar` (RN-01)**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/tasksBarModel.ts` (criar), `apps/web/src/features/issues/assigned-work/tasksBarModel.test.ts` (criar), `apps/web/src/features/issues/assigned-work/stageBarCopy.ts`
  - **Testes:** V-02a, V-02b, V-02c, V-02d, V-02e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/tasksBarModel.test.ts` passa
- [x] **04.2 — Estado do plano em `useTasksTab` e barra de Tarefas ligada**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/hooks/useTasksTab.tsx`, `apps/web/src/features/issues/assigned-work/components/ExecutionPlanEditor.tsx`, `apps/web/src/features/issues/assigned-work/components/PlanRunSection.tsx`, `apps/web/src/features/issues/assigned-work/components/PlanRunBar.tsx` (remover ou reduzir a ações), `apps/web/src/features/issues/assigned-work/components/PlanSaveBar.tsx` (remover), `apps/web/src/features/issues/assigned-work/components/TasksStage.tsx`, `apps/web/src/features/issues/assigned-work/components/TasksStage.test.tsx`, `apps/web/src/features/issues/assigned-work/components/PlanRunBar.test.tsx`, `apps/web/src/features/issues/assigned-work/components/ExecutionPlanEditor.test.tsx`
  - **Testes:** V-02f, V-02g
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/TasksStage.test.tsx apps/web/src/features/issues/assigned-work/components/ExecutionPlanEditor.test.tsx apps/web/src/features/issues/assigned-work/hooks/usePlanRun.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros
  - **Nota:** se `PlanRunBar.test.tsx` perder o alvo, mova os casos para o teste da barra de Tarefas sem mudar o oráculo.
- [x] **04.3 — Sub-abas Tarefas e Plano de execução + e2e do plano**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/TasksStage.tsx`, `apps/web/src/features/issues/assigned-work/components/TaskSetBody.tsx`, `apps/web/src/features/issues/assigned-work/components/TasksStage.test.tsx`, `apps/web/src/features/issues/assigned-work/components/PlanSessionCard.test.tsx`, `apps/web/e2e/task-plan.spec.ts`, `apps/web/e2e/plan-run.spec.ts`
  - **Testes:** V-02h, V-02i, V-07g, V-08c, V-12c
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/TasksStage.test.tsx apps/web/src/features/issues/assigned-work/components/PlanSessionCard.test.tsx apps/web/src/features/issues/assigned-work/components/ExecutionPlanSelection.test.tsx` passa; `pnpm --dir apps/web test:e2e e2e/task-plan.spec.ts e2e/plan-run.spec.ts` passa sem skip
- [x] **04.4 — Barra da Spec**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/SpecStage.tsx`, `apps/web/src/features/issues/assigned-work/hooks/useTasksTab.tsx` (`specTab.bar`), `apps/web/src/features/issues/assigned-work/components/SpecStage.test.tsx`
  - **Testes:** V-05a
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/SpecStage.test.tsx apps/web/src/features/issues/assigned-work/components/GenerateTasksAction.test.tsx` passa

## Detalhes de implementação
Hoje `ExecutionPlanEditor` chama `useExecutionPlan` e `PlanRunSection` chama `usePlanRun`; eles montam e desmontam com o painel. Subir os dois para `useTasksTab` mantém o rascunho entre sub-abas e etapas (B-04). "Gerar tarefas de novo" mantém `RegenerateTasksConfirm`; "iniciar sessão do plano mesmo assim" mantém `PlanForceConfirm` no cartão (REQ-014).

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/planRunModel.ts`, `planRunCopy.ts`, `planStateModel.ts`, `taskSetModel.ts`, `taskSetCopy.ts`.
- `apps/web/src/features/issues/assigned-work/components/PlanSessionCard.tsx`, `PlanLaunchActions.tsx`: ações que ficam no cartão.

### Arquivos afetados
- `useTasksTab.tsx`, `TasksStage.tsx`, `TaskSetBody.tsx`, `ExecutionPlanEditor.tsx`, `PlanRunSection.tsx`, `PlanRunBar.tsx`, `PlanSaveBar.tsx`, `SpecStage.tsx`.

### Decisões relacionadas
- DEC-05: estado do plano no hook da aba, sem contexto React novo.

## Premissas
- "Executar o plano (quando liberado)" segue `canRunPlan` atual: fora disso, a ação não aparece (REQ-015 exige desabilitar só ações visíveis e bloqueadas).

## Testes atribuídos
- [x] V-02a: sem conjunto → "Nenhuma tarefa gerada ainda.", principal "Gerar tarefas", secundária "Ver terminal" · unidade
- [x] V-02b: conjunto ilegível → aviso atual do conjunto, sem principal, secundárias "Gerar tarefas de novo" e "Ver terminal" · unidade
- [x] V-02c: conjunto legível, plano salvo pronto, sem execução → resumo (tarefas · concluídas · mini), principal "Executar o plano" · unidade
- [x] V-02d: executando a Sessão 2 → "Executando · Sessão 2" e "Pausar"; pausado → frase "Pausada: …" e "Retomar"; concluído → "Plano concluído" · unidade
- [x] V-02e: plano sujo → "Alterações não salvas", principal "Salvar", secundária "Recarregar o plano", e "Executar o plano" ausente · unidade
- [x] V-02f: mudar o agente da Sessão 3 → barra mostra "Alterações não salvas" e "Salvar"; clicar "Salvar" chama o cliente de salvar com o plano editado; não existe mais barra de salvar no pé do plano · componente com clientes dublados
- [x] V-02g: plano sujo, trocar para sub-aba "Tarefas" e voltar, e também trocar para a etapa Spec e voltar → mudança preservada e a barra mantém "Alterações não salvas" (B-04) · componente
- [x] V-02h: plano salvo com 4 sessões → abre em "Plano de execução" com barra "Executar o plano"; tarefas sendo geradas sem conjunto → abre em "Tarefas" com "Nenhuma tarefa gerada ainda." e "Ver terminal" · componente
- [x] V-02i: o botão de iniciar a sessão, agente, conta, tarefas, ordem e remover continuam dentro do cartão da sessão, não na barra · componente
- [x] V-07g: sem conjunto legível → sub-aba "Plano de execução" com `aria-disabled`/`disabled` e sem erro · componente
- [x] V-08c: "Tarefas" contém "Visão geral", a tabela, avisos e o visualizador; "Plano de execução" contém avisos de plano desatualizado/troca de pasta, atalhos Montar, cartões, "Nova sessão" e "Sem sessão" · componente
- [x] V-12c: `task-plan.spec.ts` e `plan-run.spec.ts` executam o plano pela barra e iniciam sessão pelo cartão; ao abrir a aba, a frase da barra e a ação principal estão `toBeInViewport()` · Playwright (aceito com ressalva: comprovado só em `plan-run.spec.ts`; o V-41 de `task-plan.spec.ts` segue `test.fixme`, lacuna anterior da jornada, e fica para tarefa própria)
- [x] V-05a: spec capturada sem conjunto → barra "Spec capturada" + horário em mono, principal "Gerar tarefas", secundária "Ver terminal"; com conjunto → sem "Gerar tarefas" · componente

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- `PlanSaveBar` não é mais renderizado; nenhum controle de execução abaixo do plano.
- `pnpm --dir apps/web typecheck` e `pnpm lint` sem erros.

## Registro de execução
- 2026-12-09 · 04.1: `vitest run src/features/issues/assigned-work/tasksBarModel.test.ts` (9 testes) passa. O prefixo `apps/web/` do "Pronto quando" não casa com o filtro do vitest usando `--dir apps/web`; usei o caminho relativo ao pacote.
- 04.2: estado do plano içado para `useTasksTab` (`useExecutionPlan` + `usePlanRun`); `TasksBarActions` monta a barra; falhas de salvar/executar aparecem na barra com `role="alert"`. `PlanRunBar.tsx`, `PlanSaveBar.tsx` e `PlanRunSection.tsx` removidos (`PlanRunBar.test.tsx` virou `TasksBarRun.test.tsx`). Testes com `PlanEditorHost` e `tasksTab` (novos em `src/test`).
- 04.4: `specBar` + `SpecStage` só com `scope` e `specs`; teste em `SpecBar.test.tsx`. A barra da Spec não aplica o REQ-013 (sessão aguardando), porque a Spec não tem sessão própria.
- 04.3 (código): `tasksSubTabs` ("Tarefas" e "Plano de execução", este desabilitado sem conjunto legível, `flowId` por `tasksSubTab`); o texto vazio do painel e as ações do `TasksStage` saíram; `TasksStage` recebe o `source` compartilhado do hook.
- Verificação: `pnpm --dir apps/web typecheck`, eslint e `vitest run src/features/issues/assigned-work` passam (762 testes ao fim da tarefa 05).
- **Parcial (04.3 / V-12c):** a investigação achou a causa da falha de `plan-run.spec.ts`: não era carga nem acesso. O spec clicava "Ver a conversa", rótulo trocado por "Ver terminal" no commit e249c1f (anterior a esta issue), e a tela "Este trabalho não existe…" do snapshot de erro era só o efeito do teardown do teste (a sessão do usuário é apagada ao fim). Com o rótulo corrigido, `E2E_DATABASE_NAME=flow_dev_e2e_issue38 pnpm --dir apps/web test:e2e e2e/plan-run.spec.ts` passa (1 passed, 41 s), executando o plano pela barra. `task-plan.spec.ts` segue sem comprovação: o V-41 continua `test.fixme` (lacuna anterior da jornada) e, ao tirar o `fixme` num teste, ele já cai antes, em `Esforço` do dialog "Gerar as tarefas da spec" (esperava `max`), outro desvio antigo do spec. Por isso 04.3 e V-12c ficam sem `[x]` ("passa sem skip" não é atendido para `task-plan`) e a tarefa segue `in_progress`; falta decidir se o V-41 entra aqui ou numa tarefa própria.
- Desvios: (1) `TasksStage` e `TaskSetBody` perderam props de ações e leitor; (2) testes novos em arquivos próprios (`TasksBar.test.tsx`, `TasksSubTabs.test.tsx`, `SpecBar.test.tsx`) para respeitar o limite de 100 linhas; (3) `plan-run.spec.ts` ganhou viewport alta (`TALL_VIEWPORT`) e abre a sub-aba "Plano de execução" antes de arrastar; (4) o plano passa a ser lido por polling de 5 s mesmo com outra aba de etapa ativa (consequência de içar o estado para o hook).
- Aceite: a pessoa responsável pediu para marcar a tarefa como concluída com a ressalva do V-41; 04.3 e V-12c marcados com essa observação, status `completed`.
