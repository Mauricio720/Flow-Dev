---
status: completed
title: Tela da revisão da execução
type: frontend
complexity: high
---

# Task 07: Tela da revisão da execução

## Visão geral
Na web: o campo "Revisão da execução" no diálogo de abertura e no cartão de troca, o cartão "Revisão da execução" na conversa com "Ver relatório", "Aceitar pendências" e "Orientar correção", e as abas no fluxo novo (sem Revisão, QA só após aprovada/aceita e sem "Aguardando você", execução "Aguardando você" quando bloqueada).

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001: diálogo de abertura da rota efetiva direta mostra "Revisão da execução" com "Mesmo modelo da execução" (padrão) e "Outro modelo" (Agente, Modelo, Esforço do catálogo); envia `reviewer`.
- REQ-002: cartão de troca para Execução direta pendente e decidível mostra o mesmo campo, "Mesmo modelo da execução" marcado; envia `reviewer` no `routeSwitch.decide`.
- REQ-008 / US-01 cen. 1–2: cartão "Revisão da execução · rodada N · <Veredito> · X de Y critérios cumpridos"; "Ver relatório" mostra o `revisao.md` da versão.
- US-03 cen. 1: pendente → "rodada N · Pendente · Corrigindo".
- REQ-012: bloqueada → motivo de cada critério, "Aceitar pendências" e "Orientar correção"; US-03 cen. 4: "Pendências aceitas por <nome> em <dd/mm hh:mm>".
- B-08: envio da orientação desabilitado com texto vazio ou > 2.000.
- §7.5: leitora vê cartão e relatório, sem ações; campo de revisor só para a dona.
- REQ-017: bloqueada → aba da execução "Aguardando você".
- REQ-018: fluxo novo → aba Revisão escondida (fluxo antigo continua mostrando, US-06).
- REQ-020 / REQ-021: aba QA só com revisão aprovada/aceita e sem "Aguardando você" enquanto não houver ciclo de QA.
- US-04 cen. 1: Publicação mostra o motivo `execution_review_pending`.

## Interfaces
- **Consome:** `reviewerChoiceSchema`/`ReviewerChoice` (task 03), `tasks.executionReview.get/accept/guide` e `ExecutionReviewView` (task 05), `PublicationBlockReason` `execution_review_pending` (task 06).
- **Produz:** `ReviewerChoiceField`, `ExecutionReviewCard` e o ramo do fluxo novo em `sessionStageModel`/`reviewModel`/`useQaStageTab`.

## Mini-tarefas

- [x] **07.1 — Campo "Revisão da execução" na abertura e na troca**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/ReviewerChoiceField.tsx` (criar), `ReviewerChoiceField.test.tsx` (criar), `TerminalLaunchDialog.tsx`, `TerminalLaunchDialog.test.tsx`, `RouteSwitchCard.tsx`, `RouteSwitchCard.test.tsx`
  - **Testes:** V-13a, V-13b
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ReviewerChoiceField.test.tsx src/features/issues/assigned-work/components/TerminalLaunchDialog.test.tsx src/features/issues/assigned-work/components/RouteSwitchCard.test.tsx` passa
  - **Nota:** reaproveite `LaunchChoiceSection.tsx` para Agente/Modelo/Esforço.
- [x] **07.2 — Cartão da revisão da execução e ações**
  - **Arquivos:** `ExecutionReviewCard.tsx` (criar), `ExecutionReviewDecision.tsx` (criar), `ExecutionReviewCard.test.tsx` (criar), `ExecutionReviewDecision.test.tsx` (criar), ponto de montagem na conversa (onde `CriteriaCard` é montado), na pasta `components/`
  - **Testes:** V-13c, V-13d
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ExecutionReviewCard.test.tsx src/features/issues/assigned-work/components/ExecutionReviewDecision.test.tsx` passa
- [x] **07.3 — Abas no fluxo novo**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/sessionStageModel.ts`, `sessionStageModel.test.ts`, `reviewModel.ts`, `reviewModel.test.ts`, `hooks/useQaStageTab.tsx`, `components/OperatorStages.tsx`, `components/OperatorStagesExecutionReview.test.tsx` (criar), texto do motivo em `PublicationStage.tsx`/`PublicationStartAction.tsx`
  - **Testes:** V-13e, V-13f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Skills: `nextjs-folder-structure` (componentes no feature `assigned-work`), `trpc-nextjs` (consumo no cliente). Leia `apps/web/AGENTS.md`, `apps/web/DESIGN.md` e o guia do Next em `node_modules/next/dist/docs/` antes. Espelhe `CriteriaCard.tsx`/`CriteriaCardDecision.test.tsx` (cartão + decisão com `requestKey`) e `OperatorStagesReview.test.tsx`/`OperatorStagesQa.test.tsx` (abas com cliente dublê).

### Arquivos relevantes
- `CriteriaCard.tsx`, `RouteSwitchCard.tsx`, `LaunchChoiceSection.tsx`, `TerminalLaunchDialog.tsx`, `OperatorStages.tsx`.

### Arquivos afetados
- Os listados nas mini-tarefas.

### Decisões relacionadas
- DEC-03 (§17): "Ver relatório" abre a versão do `revisao.md` gravada na rodada.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-13a: diálogo de abertura da rota direta → "Revisão da execução" com "Mesmo modelo da execução" marcado; escolher "Outro modelo" mostra Agente, Modelo e Esforço; enviar manda `reviewer: { mode: "other", choice }`; padrão manda `{ mode: "same" }`; rota PRD → campo ausente
- [x] V-13b: cartão de troca PRD → direta pendente para a dona → campo com "Mesmo modelo da execução" marcado; confirmar envia `reviewer`; leitora → sem campo
- [x] V-13c: cartão com rodada 1 aprovada → "Revisão da execução · rodada 1 · Aprovada · 4 de 4 critérios cumpridos" e "Ver relatório" mostra o conteúdo; rodada 1 pendente → "rodada 1 · Pendente · Corrigindo"; rodada 2 bloqueada → motivo "o ambiente não tem a variável SMTP_HOST", "Aceitar pendências" e "Orientar correção"; aceita → "Pendências aceitas por Ana em 16/12 14:05"
- [x] V-13d: leitora com revisão bloqueada → sem botões; dona clica "Aceitar pendências" → chama `accept` com `requestKey`; "Orientar correção" com texto vazio ou 2.001 caracteres → envio desabilitado; com texto → chama `guide`
- [x] V-13e: fluxo novo → sem aba Revisão; fluxo antigo (`get` → null) → aba Revisão com "Iniciar revisão"/"Revisar mesmo assim" (US-06 cen. 1); Publicação no fluxo novo antes da aprovação → "Publique depois da revisão da execução aprovada ou das pendências aceitas."
- [x] V-13f: revisão `fixing` → sem aba QA; `approved` → aba QA com "Iniciar QA" e sem "Aguardando você"; `blocked` → aba da execução com "Aguardando você"

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando; testes existentes de `assigned-work` verdes.
- `pnpm --dir apps/web typecheck` e `lint` sem erros.

## Registro de execução

- 2026-12-16 — Tarefa 07 concluída.
- 07.1: `ReviewerChoiceField` (Mesmo modelo/Outro modelo + `AgentChoiceField` compacto). Abertura: `LaunchPurpose` rota ganhou `reviewable` (vem de `isDirectRoute(detail)` em `TerminalLaunchAction`); `useTerminalLaunch` guarda `reviewer` e `openPurposeOf(key, choice, reviewer)` envia `reviewer` só quando a rota é direta (PRD/Tech Spec não enviam). Troca: `RouteSwitchCard.onDecide(decision, choice?, reviewer?)`; `useRouteSwitchDecision.decide(id, decision, { choice, reviewer })`; o campo só aparece com o catálogo carregado (mesma condição da escolha de modelo). Teste existente V-12f ajustado: não há mais "nenhum radio" no cartão (agora há os do revisor) e a chamada inclui `reviewer: { mode: "same" }`. `vitest run .../ReviewerChoiceField.test.tsx TerminalLaunchDialog.test.tsx RouteSwitchCard.test.tsx` → 26 passaram.
- 07.2: cartão montado na conversa de sessões `route` por `ExecutionReviewSection` (em `SessionConversation`), sem entrada nova na timeline: lê `tasks.executionReview.get` (poll de 3 s enquanto não final) e só mostra se `view.sessionId` for a da conversa. "Ver relatório" busca a versão gravada na rodada via `tasks.artifacts.get` (DEC-03). Ações aparecem só se o servidor devolve `actions` (leitora: nenhuma). Chave de requisição por `accept` e por texto de `guide` (reaproveitada em nova tentativa). `src/test/setup.ts` ganhou o mock `tasks.executionReview`. `ExecutionReviewCard.test.tsx ExecutionReviewDecision.test.tsx` → 13 passaram.
- 07.3: `useExecutionFlow` (via `useExecutionReview`) define o fluxo novo (`get` ≠ null). No fluxo novo: aba Revisão escondida (e sem leitura do ciclo de review), QA habilitada e liberada por revisão `approved`/`accepted` (chave `sessionId:state`), aba Planejamento (onde fica a execução da rota direta) "Aguardando você" quando `blocked` (`withExecutionReviewAttention`), Publicação "Pendente" com o texto de REQ-019 enquanto `execution_review_pending`, e leitura da Publicação ao finalizar. A aba QA já ficava "Pendente" (nunca "Aguardando você") sem ciclo. Decisão: a aba Planejamento, não uma nova aba, é "a aba da execução" (mesmo mapeamento de `PURPOSE_TABS.route`). Limitação: enquanto o fluxo novo revisa, a sessão em `waiting` entre turnos continua marcando a aba da execução como "Aguardando você" pela regra de atenção de sessões já existente (não alterada).
- Arquivos fora da lista: `executionReviewContract/Client/Copy/Model.ts`, `hooks/useExecutionReview.ts`, `hooks/useExecutionReviewDecision.ts`, `hooks/useExecutionFlow.ts`, `components/ExecutionReviewReport.tsx`, `ExecutionReviewSection.tsx`, `publicationCopy.ts`/`publicationModel.ts` (motivo novo), `test/executionReview.ts`, `test/setup.ts`, `SessionEntry.tsx`, `sessionClient.ts`, `terminalContract.ts`, `launchPurposeModel.ts`, `reviewModel.ts` (`isDirectRoute` movido para `executionReviewModel.ts`).
- Verificação: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/` → 161 arquivos / 948 testes; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros.
