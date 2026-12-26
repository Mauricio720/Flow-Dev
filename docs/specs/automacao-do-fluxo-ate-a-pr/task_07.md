---
status: completed
title: Tela — formulário e faixa da automação
type: frontend
complexity: high
---

# Task 07: Tela — formulário e faixa da automação

## Visão geral
Entrega o que a operadora usa: o botão "Automatizar até a PR", o formulário com todas as etapas e a faixa fixa com estado, motivo e ações. O leitor vê a faixa, sem ações.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- NÃO RODE A SUÍTE COMPLETA nem e2e fora da mini-tarefa 09.3. Rode só os testes citados, o typecheck e, em `apps/web`, o lint. A suíte completa é da etapa de Regressão.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001 a REQ-003: oferta em qualquer aba, formulário por etapa e modelos das sessões do plano só para leitura.
- REQ-019: "Aguardando sua resposta" com atalho para a conversa.
- REQ-028: faixa fixa com estado, etapa, rodada e motivo, atualizada sozinha.
- NFR-04: teclado, foco devolvido ao botão de origem, estado em texto e `aria-live="polite"`.
- Apoia REQ-004, REQ-015, REQ-020 e REQ-022 a REQ-026 na tela; a mudança de estado aparece em até 5 s (NFR-02).

## Interfaces
- **Consome (task 05):** `tasks.automation.{get,start,pause,resume,update,cancel}` e os tipos inferidos do router. Do código atual: `StartFormDialog`, `AgentChoiceField`, `FixChoicesField`, `ReviewConfirm`, `StageTabs` (`banner`, `focus`), `useAgentCatalog`, `usePolling`, `trpcData`.
- **Produz:**
  - `W/automationClient.ts`, `W/automationContract.ts`, `W/automationCopy.ts`, `W/automationModel.ts`
  - `W/hooks/useAutomation.ts`: `useAutomation(scope: TerminalScope, enabled: boolean): AutomationControls` (`view`, `busy`, `failure`, `start`, `pause`, `resume`, `update`, `cancel`, `refresh`)
  - `W/automationContext.ts`: `AutomationContext` e `useAutomationContext()`, para a conversa e as barras (task 08)
  - `W/components/AutomationBanner.tsx` e `W/components/AutomationForm.tsx`, com `route`, `defaults`, `lockedStages` e `onSubmit`

## Mini-tarefas

- [x] **07.1 — Cliente, modelo e atualização automática**
  - **Arquivos:** `W/{automationClient,automationContract,automationCopy,automationModel,automationContext}.ts` e `W/hooks/useAutomation.ts` (criar), `W/automationModel.test.ts` e `W/hooks/useAutomation.test.tsx` (criar)
  - **Testes:** V-12a, V-12b
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/automationModel.test.ts src/features/issues/assigned-work/hooks/useAutomation.test.tsx` passa
- [x] **07.2 — Faixa com estado, motivo e ações**
  - **Arquivos:** `W/components/{AutomationBanner,AutomationActions,AutomationEventList}.tsx` (criar), `W/components/AutomationBanner.test.tsx` (criar)
  - **Testes:** V-12c, V-12d, V-12e, V-12f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/AutomationBanner.test.tsx` passa
- [x] **07.3 — Formulário das duas rotas**
  - **Arquivos:** `W/components/{AutomationForm,AutomationStageFields,AutomationPlanModels}.tsx` e `W/hooks/useAutomationForm.ts` (criar), `W/components/AutomationForm.test.tsx` (criar)
  - **Testes:** V-12g, V-12h, V-12i
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/AutomationForm.test.tsx` passa
- [x] **07.4 — Ligação com a tela do trabalho**
  - **Arquivos:** `W/components/{AutomationStartAction,AutomationScope}.tsx` (criar), `W/components/OperatorStages.tsx`, `W/hooks/useTasksTab.tsx` (expor sessões e mudança não salva), `W/components/OperatorStagesAutomation.test.tsx` (criar)
  - **Testes:** V-12j, V-12k, V-12l, V-12m
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/OperatorStagesAutomation.test.tsx src/features/issues/assigned-work/components/OperatorStages.test.tsx src/features/issues/assigned-work/components/OperatorStagesReader.test.tsx src/features/issues/assigned-work/components/OperatorStagesMachine.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
W = `apps/web/src/features/issues/assigned-work`. Leia `apps/web/AGENTS.md`, `apps/web/PRODUCT.md`, `apps/web/DESIGN.md` e o guia do Next em `node_modules/next/dist/docs/`. Skills: `nextjs-folder-structure` e `trpc-nextjs`.

- **Textos exatos da spec:** "Automatizar até a PR", "Automação em andamento · Execução", "Aguardando sua resposta", "PR aberta", "Aceitar ressalvas sozinha", "Pausar", "Retomar", "Ressalvas da Revisão aceitas pela automação", "Você parou <etapa>".
- **Faixa:** entra em `banner` de `StageTabs`, junto da faixa de limites de conta, na área fixa. Concluída mostra o link da PR; cancelada não aparece.
- **Ação na pausa:** com `pause.decideAt` preenchido (P-2, P-3 da Regressão e da rota direta, P-4), o atalho para a etapa entra no lugar de "Retomar". O atalho usa `focus` de `StageTabs`.
- **Atualização:** leitura a cada 3 s com a automação em andamento ou pausada, sem recarregar a página, e parada nos demais casos. Quando `revision` mudar, chame o `refresh` do trabalho para as abas acompanharem.
- **Formulário:** `StartFormDialog` cuida do foco e do Esc. A Revisão só aparece na rota com plano. O QA desligado esconde os campos dele. Na rota direta, mostre o revisor escolhido na abertura da sessão, só para leitura.
- **Alterar** abre o mesmo formulário, com a configuração atual e as etapas de `lockedStages` bloqueadas.
- **Erros:** o campo vem em `fieldErrors.field`, com os nomes listados na task 05. Sem campo, a mensagem vai para o topo do formulário. O erro da escolha de tipo de correção usa `failure` de `FixChoicesField`.
- **Mudança não salva no plano:** o botão de confirmar fica desativado, com o motivo e o atalho para o plano (BR-01).
- **Verde (`variant="publish"`)** só vale para publicação e aprovação; ligar a automação usa a ação comum.
- `OperatorStages.tsx` tem 68 linhas e várias responsabilidades: leve o que é novo para `AutomationScope`.

### Arquivos relevantes
- `W/hooks/useAccountLimitsBanner.tsx`: molde de faixa com atalho para uma aba.
- `W/components/{RegressionStartAction,RegressionStartForm}.tsx` e `W/hooks/useRegressionStartFlow.ts`: molde de botão, diálogo e envio.
- `apps/web/src/test/`: dublês de tRPC já usados pelos testes de componente.

### Arquivos afetados
- `W/components/OperatorStages.tsx`, `W/hooks/useTasksTab.tsx`.

### Decisões relacionadas
- DEC-05 (§17): a tela usa o evento para dizer que foi a automação.

## Premissas
- Trabalho que não pode ser automatizado não mostra o botão (US-06, cenário 3). As recusas que a operadora pode corrigir ali (tarefa fora do plano, mudança não salva) mostram o botão e o motivo no formulário.

## Testes atribuídos
- [x] V-12a: automação `running` que passa a `paused` na leitura seguinte → a tela mostra a pausa em até 5 s (relógio falso) sem recarregar; `completed` ou `cancelled` → as leituras param · hook com cliente dublado
- [x] V-12b: outra aba retomou e esta envia a revisão antiga → "A automação mudou. Veja o estado atual." e o estado novo na tela (US-04, cenário 5) · hook com cliente dublado
- [x] V-12c: em andamento na Revisão, rodada 2 → "Automação em andamento · Revisão" e "rodada 2"; concluída → "PR aberta" com o link; cancelada → sem faixa · componente
- [x] V-12d: pausa `stage_failed` → motivo e "Retomar"; pausa `caveats` → motivo e atalho que abre a aba Revisão, sem "Retomar"; pausa da operadora → "Pausada por Ana" · componente
- [x] V-12e: `needsAnswer` → "Aguardando sua resposta" e atalho que abre a conversa da sessão; os eventos aparecem com etapa, rodada e horário, e o aceite diz "Ressalvas da Revisão aceitas pela automação" · componente
- [x] V-12f: leitor → vê estado, etapa, rodada e motivo, sem nenhum botão de ação; a faixa é uma região `aria-live="polite"` com o estado em texto · componente
- [x] V-12g: rota com plano de 2 sessões → modelos das 2 sessões só para leitura com atalho para o plano, QA desligado, base `main`, limite 3 e ressalvas desligadas; ligar o QA mostra os campos dele; confirmar envia a configuração exata · componente
- [x] V-12h: rota direta → sem campos de Revisão e com o revisor da sessão; limite 0 ou 11 → não envia · componente
- [x] V-12i: erro no modelo do QA, na base e no tipo de correção → a mensagem no campo certo, valores mantidos; erro sem campo → no topo, com `role="alert"` · componente
- [x] V-12j: trabalho que pode ser automatizado → o botão existe em qualquer aba; PR já aberta, leitor, outra máquina ou automação ativa → não existe · componente
- [x] V-12k: mudança não salva no plano → confirmar desativado, com o motivo · componente
- [x] V-12l: alterar durante a Revisão → campos de Revisão bloqueados e os da Regressão editáveis; cancelar pede confirmação e só então chama `cancel` · componente
- [x] V-12m: abrir, preencher e fechar só com o teclado → Esc fecha, e o foco volta ao botão que abriu, no formulário e na confirmação de cancelar · componente

## Critérios de sucesso
- As 4 mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e os 13 testes passando.
- Typecheck e lint de `apps/web` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
- 07.1 — `vitest run automationModel.test.ts hooks/useAutomation.test.tsx`: passou (8 testes).
- 07.2 — `vitest run components/AutomationBanner.test.tsx`: passou (7 testes).
- 07.3 — `vitest run components/AutomationForm.test.tsx`: passou (9 testes).
- 07.4 — `vitest run` de `OperatorStagesAutomation`, `OperatorStages`, `OperatorStagesReader` e `OperatorStagesMachine`: passou (34 testes); `pnpm --dir apps/web typecheck` sem erros; `pnpm --dir apps/web lint` sem erros (1 aviso que já existia, em `useConversationScroll.ts`).
- Arquivos além dos listados: `automationEventCopy.ts`, `automationFormCopy.ts`, `components/{AutomationArea,AutomationFormAction,AutomationChoiceRow,AutomationStageSection,AutomationPublicationFields,AutomationRuleFields,AutomationTopError}.tsx`, `hooks/{useAutomationCommands,useAutomationSync,useStageFocus}.ts` (divisão pelo limite de 100 linhas); `src/test/automation.ts` e `src/test/setup.ts` (dublês); `useAccountLimitsBanner.tsx` e o teste dele (as duas faixas passam a dividir o foco das abas); `ReviewConfirm.tsx` (rótulo "Voltar" no cancelamento); `src/test/executionReview.ts` (faltava `roundLimit` desde a task 03 e quebrava o typecheck).
- Correções na API, fora dos arquivos da tarefa, porque a tela não funcionava sem elas: `get` devolve a automação concluída (faixa "PR aberta") e passa a última configuração como sugestão (REQ-002); a pausa grava o nome da operadora, não o id; `decideAt` só vale para P-2, P-3 (Regressão e direta) e P-4; a elegibilidade não bloqueia mais com agente trabalhando (REQ-001, US-06 cen. 2); o aceite automático grava rodada e, nas ressalvas, o texto. Testes: `automationView.test.ts`, `automationRequestEvent.test.ts`, `test/automation-get.test.ts`; unitários (14) e integração afetada (15) passaram; typecheck de `packages/api` sem erros.
