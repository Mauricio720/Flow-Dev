---
status: completed
title: Tela — cartões da Execução direta e ações manuais
type: frontend
complexity: medium
---

# Task 08: Tela — cartões da Execução direta e ações manuais

## Visão geral
Leva a automação para dentro da conversa da Execução direta (aprovar e automatizar, limite atingido) e esconde as ações manuais das etapas enquanto a automação conduz.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- NÃO RODE A SUÍTE COMPLETA nem e2e fora da mini-tarefa 09.3. Rode só os testes citados, o typecheck e, em `apps/web`, o lint. A suíte completa é da etapa de Regressão.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-007: ENQUANTO os critérios estiverem pendentes, o cartão DEVE oferecer "Aprovar e automatizar" ao lado das ações atuais.
- US-05, cenário 2: o cartão da revisão mostra "Limite de 3 rodadas atingido" com "Aceitar pendências" e "Orientar correção".
- REQ-027 na tela: ações de início escondidas em andamento; parar continua disponível.
- Não muda (§9): sem automação ativa, cartões e barras ficam como hoje.

## Interfaces
- **Consome:** task 07: `useAutomationContext`, `AutomationForm`, `StartFormDialog`. Task 05: `start({ requestKey, config, criteria: { criteriaId, artifactVersion } })`. Task 03: `ExecutionReviewView.roundLimit`.
- **Produz:** `W/automationStageLock.ts`: `hidesManualActions(automation: AutomationData | null): boolean`.

## Mini-tarefas

- [x] **08.1 — "Aprovar e automatizar" no cartão de critérios**
  - **Arquivos:** `W/components/{CriteriaCard,SessionEntry}.tsx`, `W/components/CriteriaAutomationAction.tsx` (criar), `W/criteriaCopy.ts`, `W/components/CriteriaCardAutomation.test.tsx` (criar)
  - **Testes:** V-12n, V-12o
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/CriteriaCardAutomation.test.tsx src/features/issues/assigned-work/components/CriteriaCard.test.tsx src/features/issues/assigned-work/components/CriteriaCardDecision.test.tsx src/features/issues/assigned-work/components/SessionConversationCriteria.test.tsx` passa
- [x] **08.2 — Limite atingido no cartão da revisão da execução**
  - **Arquivos:** `W/{executionReviewModel,executionReviewCopy}.ts`, `W/components/ExecutionReviewCard.tsx`, `W/executionReviewModel.test.ts`, `W/components/ExecutionReviewCard.test.tsx`
  - **Testes:** V-12p
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/executionReviewModel.test.ts src/features/issues/assigned-work/components/ExecutionReviewCard.test.tsx src/features/issues/assigned-work/components/ExecutionReviewDecision.test.tsx` passa
- [x] **08.3 — Ações manuais escondidas em andamento**
  - **Arquivos:** `W/automationStageLock.ts` (criar), `W/components/{TasksBarActions,ReviewActions,QaControls,RegressionControls,PublicationActions}.tsx` e os modelos de barra deles, `W/components/AutomationStageLock.test.tsx` (criar)
  - **Testes:** V-12q, V-12r
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/AutomationStageLock.test.tsx src/features/issues/assigned-work/components/TasksBar.test.tsx src/features/issues/assigned-work/components/ReviewBar.test.tsx src/features/issues/assigned-work/components/QaControls.test.tsx src/features/issues/assigned-work/components/RegressionControls.test.tsx src/features/issues/assigned-work/components/PublicationStage.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
W = `apps/web/src/features/issues/assigned-work`. Leia `apps/web/AGENTS.md`, `apps/web/DESIGN.md` e o guia do Next em `node_modules/next/dist/docs/`. Skill: `nextjs-folder-structure`.

- O formulário abre a partir do cartão, dentro do diálogo do terminal. O Esc deve fechar só o formulário, e o foco volta a "Aprovar e automatizar".
- Envie `criteria` com o `id` e a `version` do cartão exibido, e guarde a mesma `requestKey` enquanto a operadora tenta de novo (molde: `W/hooks/useCriteriaDecision.ts`).
- Se os critérios foram aprovados mas a automação falhou, o cartão mostra o estado aprovado e a tela oferece "Automatizar até a PR" (§16, "Ligar").
- O limite atingido vem de `roundLimit`; não o deduza de "bloqueada com veredito pendente".
- Em andamento, esconda: executar e retomar o plano; iniciar, aceitar, corrigir e tentar de novo em Revisão, QA e Regressão; publicar. Mantenha: pausar o plano, parar a etapa, "Ver terminal", link da PR e "Remover worktree". A lista é a mesma da recusa da task 05.

### Arquivos relevantes
- `W/components/CriteriaCard.tsx` (66 linhas), `W/components/SessionEntry.tsx`, `apps/web/src/test/criteriaCard.tsx`.
- `W/{tasksBarModel,reviewBarModel,qaBarModel,regressionBarModel,publicationBarModel}.ts`: onde cada barra define as ações.

### Arquivos afetados
- Os cinco componentes de ação das barras e `W/components/ExecutionReviewCard.tsx`.

### Decisões relacionadas
- DEC-01 (§17): as ações manuais e a automação usam os mesmos serviços; por isso não andam juntas.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-12n: critérios pendentes → "Aprovar e automatizar" ao lado de "Aprovar critérios" e "Pedir ajuste"; confirmar o formulário envia `criteria` com a versão exibida e a configuração; critérios já decididos ou leitor → sem o botão · componente
- [x] V-12o: erro de configuração → mensagem no campo e critérios ainda pendentes; tentar de novo usa a mesma chave; "Aprovar critérios" → só a decisão de hoje, sem chamar a automação; Esc fecha só o formulário e devolve o foco · componente
- [x] V-12p: `roundLimit: 3` com a revisão `blocked` → "Limite de 3 rodadas atingido", "Aceitar pendências" e "Orientar correção"; bloqueio comum → texto e motivos de hoje · modelo e componente
- [x] V-12q: automação em andamento → nenhuma ação de início, aceite, correção ou publicação nas cinco barras; "Parar" e "Ver terminal" continuam · componentes
- [x] V-12r: automação pausada, cancelada, concluída ou ausente → as mesmas ações de hoje em cada barra · componentes

## Critérios de sucesso
- As 3 mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e os 5 testes passando.
- Os testes atuais dos cartões e das barras passam sem alterar o que esperam.
- Typecheck e lint de `apps/web` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
- 08.1 — `vitest run` de `CriteriaCardAutomation`, `CriteriaCard`, `CriteriaCardDecision` e `SessionConversationCriteria`: passou (28 testes).
- 08.2 — `vitest run executionReviewModel.test.ts components/ExecutionReviewCard.test.tsx components/ExecutionReviewDecision.test.tsx`: passou (24 testes).
- 08.3 — `vitest run` de `AutomationStageLock`, `TasksBar`, `ReviewBar`, `QaControls`, `RegressionControls` e `PublicationStage`: passou (63 testes); typecheck sem erros; lint sem erros (1 aviso que já existia).
- Arquivos além dos listados: `components/{CriteriaAutomationAction,ManualStageAction}.tsx`, `hooks/useManualActionsHidden.ts`, `hooks/useCriteriaDecision.ts` (expõe o recarregamento). Os modelos de barra não mudaram: o filtro é aplicado nos componentes.
