---
status: completed
title: Aba Teste manual na tela do trabalho
type: frontend
complexity: medium
---

# Task 06: Aba Teste manual na tela do trabalho

## Visão geral
Entrega a aba "Teste manual" entre QA e Publicação, com barra da etapa, sub-abas "Teste local" e "Produção", avisos de regeneração e falha, e o botão "Abrir para testar". Consome o router `manualTest` da task_05.

<critical>
- LEIA a spec ([spec.md](spec.md)) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-010: aba só existe com pelo menos uma geração (`get` não nulo), para operadora e leitora, entre QA e Publicação.
- REQ-011 / DEC-06: sub-abas "Teste local" (padrão) e "Produção", no padrão de `StageSubTabs`.
- REQ-012 / §7.2: barra "Gerando as instruções de teste" (Em andamento), "Instruções prontas · geradas em <dd/mm hh:mm>" (Concluída), "A geração falhou: <motivo>" (Falhou); ação "Ver terminal" da sessão mais recente.
- REQ-013, REQ-014, REQ-015: avisos "Gerando uma nova versão das instruções", "A última geração falhou: <motivo>. Mostrando a versão de <data>", "As instruções ainda não estão prontas." e o texto de falha sem versão da spec.
- REQ-020, REQ-026, REQ-027, REQ-028: lista numerada dos passos e botão só para a operadora; desabilitado com "A pasta do trabalho não existe mais nesta máquina."; preparo nulo → "As instruções não trouxeram passos de preparo automáticos." e botão mesmo assim; desabilitado durante o pedido.
- US-02 cen. 1: após o clique, mostra "Terminal aberto. O navegador abre quando <url> responder." e os passos devolvidos (B-04); avisos de `notices`.
- §9: sem geração, abas e ordem de hoje; aba inicial pelas regras atuais (a nova nunca é inicial).
- NFR-04: nome acessível e foco por teclado pelos componentes atuais.

## Interfaces
- **Consome:** `manualTest.get`, `manualTest.open`, `ManualTestView` (task_05); `StageTab`, `StageBarContent`, `StageSubTabsConfig` de `stageTabs.ts`/`stageBarContract`; padrão de `useQaStageTab.tsx` e `usePublicationTab.tsx`.
- **Produz:** `useManualTestTab(...)` → `StageTab | null` em `apps/web/src/features/issues/assigned-work/hooks/useManualTestTab.tsx`; componentes `ManualTestStage`, `ManualTestLocal`, `ManualTestProduction`, `ManualTestOpenAction` em `components/`; textos em `manualTestCopy.ts`; cliente em `manualTestClient.ts`.

## Mini-tarefas

- [x] **06.1 — Modelo de estado e textos da aba**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/manualTestModel.ts` (criar), `manualTestModel.test.ts` (criar), `manualTestCopy.ts` (criar)
  - **Testes:** V-09c, V-09f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/manualTestModel.test.ts` passa
- [x] **06.2 — Componentes das sub-abas e avisos**
  - **Arquivos:** `components/ManualTestStage.tsx`, `ManualTestLocal.tsx`, `ManualTestProduction.tsx` (criar), `components/ManualTestStage.test.tsx` (criar)
  - **Testes:** V-09b, V-09d, V-09e, V-09g
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ManualTestStage.test.tsx` passa
- [x] **06.3 — Botão "Abrir para testar"**
  - **Arquivos:** `components/ManualTestOpenAction.tsx` (criar), `manualTestClient.ts` (criar), `hooks/useManualTestOpen.ts` (criar), `components/ManualTestOpenAction.test.tsx` (criar)
  - **Testes:** V-10a, V-10b, V-10c, V-10d, V-10e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ManualTestOpenAction.test.tsx` passa
- [x] **06.4 — Hook da aba e inserção em `OperatorStages`**
  - **Arquivos:** `hooks/useManualTestTab.tsx` (criar), `hooks/useManualTestTab.test.tsx` (criar), `components/OperatorStages.tsx`, `stageTabs.ts`, `components/OperatorStagesManualTest.test.tsx` (criar)
  - **Testes:** V-09a, V-11a, V-11b
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Siga `nextjs-folder-structure` e `trpc-nextjs` (consumo) e `apps/web/DESIGN.md`. Espelhe a aba de QA (`useQaStageTab.tsx`, `QaStage.tsx`, `QaSubTabs.test.tsx`) e a de Publicação (`usePublicationTab.tsx`, polling). A data usa o formato `dd/mm hh:mm` já usado nas outras barras.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/components/{OperatorStages,StageBar,StageSubTabs,QaStage,PublicationStage}.tsx`.
- `apps/web/src/features/issues/assigned-work/hooks/{useQaStageTab,usePublicationTab}.tsx`.
- `apps/web/src/features/issues/assigned-work/components/OperatorStagesQa.test.tsx`: molde do teste de posição.

### Arquivos afetados
- `components/OperatorStages.tsx`, `stageTabs.ts`.

### Decisões relacionadas
- DEC-06 (spec §17).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-09c: modelo com `ready` finalizada em 2026-12-09 14:32 → estado "done" e frase "Instruções prontas · geradas em 09/12 14:32" · função pura
- [x] V-09f: modelo com `latest` `failed` sem versão pronta → "A geração falhou: <motivo>" e texto completo do REQ-015 sobre a próxima correção · função pura
- [x] V-09b: em curso sem versão → "As instruções ainda não estão prontas." · componente com dados controlados
- [x] V-09d: em curso com versão anterior → mostra a versão e "Gerando uma nova versão das instruções" · componente
- [x] V-09e: falha com versão anterior → "A última geração falhou: <motivo>. Mostrando a versão de 09/12 14:32." · componente
- [x] V-09g: sub-aba "Produção" mostra Variáveis de ambiente, Migrations, Pacotes e Outros do conteúdo; "Teste local" aberta por padrão com Preparar, O que testar, Como testar · componente
- [x] V-10a: leitora → sem botão "Abrir para testar" · componente
- [x] V-10b: `folderAvailable=false` → botão desabilitado com "A pasta do trabalho não existe mais nesta máquina." · componente
- [x] V-10c: `prepare=null` → "As instruções não trouxeram passos de preparo automáticos." e botão habilitado · componente
- [x] V-10d: clique → botão desabilitado até o cliente dublê responder; segundo clique depois habilita nova chamada (B-03) · componente + hook com cliente dublê
- [x] V-10e: resposta com passos diferentes dos carregados → mostra os passos devolvidos, "Terminal aberto. O navegador abre quando <url> responder." e os `notices` (B-04, B-06) · idem
- [x] V-09a: `get` devolve `null` → `useManualTestTab` devolve `null` e não há aba · hook com cliente dublê
- [x] V-11a: com instruções → ordem "… QA · Teste manual · Publicação · Detalhes" · `OperatorStages`
- [x] V-11b: com instruções prontas, a aba inicial é a mesma que sem a aba; sem geração, abas e ordem idênticas às de hoje · `OperatorStages`

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Testes existentes de `OperatorStages*` continuam passando.
- Typecheck e lint de `apps/web` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · id · o que foi feito · comandos e resultado · desvios. -->

- 2026-12-09 · 06.1 · contrato, textos, modelo e divisor de seções (`manualTestContract.ts`, `manualTestCopy.ts`, `manualTestModel.ts`, `manualTestSections.ts`) e fábricas `src/test/manualTest.ts`; `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/manualTestModel.test.ts` → 8 passaram. Desvio: `manualTestSections.ts` e `manualTestContract.ts` não estavam na lista (o divisor de seções do relatório e os tipos precisam de arquivo próprio pela regra de 100 linhas); o ponto final do motivo é removido nas frases compostas para não duplicar o ".".
- 2026-12-09 · 06.2 · `ManualTestStage.tsx` (exporta `manualTestSubTabs`), `ManualTestLocal.tsx`, `ManualTestProduction.tsx`, mais `ManualTestMarkdown.tsx` (seção com título e markdown) e `ManualTestSteps.tsx` (lista numerada); mock `manualTest` em `src/test/setup.ts`; `... vitest run .../components/ManualTestStage.test.tsx` → 6 passaram. Desvio: os dois componentes auxiliares e o `setup.ts` não estavam na lista.
- 2026-12-09 · 06.3 · `manualTestClient.ts`, `hooks/useManualTestOpen.ts` (trava por ref contra clique duplo; mensagem do servidor só para PRECONDITION_FAILED/FORBIDDEN), `components/ManualTestOpenAction.tsx` (lista de passos devolvidos, botão, aviso de pasta, resultado e `notices`); `ManualTestLocal`/`ManualTestStage` passaram a receber `scope`, `reader` e `folderAvailable`; `... vitest run .../components/ManualTestOpenAction.test.tsx` → 6 passaram (junto de `ManualTestStage.test.tsx`: 12). Desvio: a mensagem do servidor na falha do clique e o teste dela são extras mínimos para não mostrar erro genérico quando a pasta some ou falta terminal.
- 2026-12-09 · 06.4 · `hooks/useManualTestTab.tsx` (+ `useManualTestView.ts`, `useSettlePolling.ts`, `components/ManualTestSessionButton.tsx`), `MANUAL_TEST_TAB_ID/LABEL` em `stageTabs.ts`, inserção entre QA e Publicação em `OperatorStages.tsx` (habilitada quando o planejamento está aprovado), propósito `manual_test` no mapa de "Aguardando você" de `sessionStageModel.ts` (fora do mapa da aba inicial: REQ §9, a aba nunca é inicial) e rótulo "Instruções de teste manual" em `sessionDialogCopy.ts` (o typecheck exigiu). Leitura de `get` a cada 3 s só enquanto gera; quando não há geração, repete por até 45 s depois de cada mudança nas sessões do trabalho, para a aba aparecer sozinha depois que o worker cria a geração. Comandos: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/hooks/useManualTestTab.test.tsx src/features/issues/assigned-work/components/OperatorStagesManualTest.test.tsx` → 8 passaram; `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/` → 142 de 143 arquivos passaram, 836 de 838 testes; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros. Ressalva: os 2 testes que falham são de `components/ReviewRetryField.test.tsx` (não tocado). Reproduzi a falha com as minhas mudanças do `apps/web` revertidas (`git apply -R`), então já falhava antes; fica fora do escopo.
