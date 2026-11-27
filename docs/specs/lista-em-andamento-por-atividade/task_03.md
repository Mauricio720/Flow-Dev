---
status: completed
title: Selo, frase e data da última atividade na lista
type: frontend
complexity: medium
---

# Task 03: Selo, frase e data da última atividade na lista

## Visão geral
Leva para a tela o que as tasks 01 e 02 entregam pela API. O selo de cada item passa a mostrar a etapa atual com o estado, a frase segue RN-03, a linha ganha "atualizada em" e os contadores do cabeçalho passam a contar pelo estado da etapa atual. A jornada E2E fica na tarefa 05.

<critical>
- Leia as skills aplicáveis antes de implementar: `layered-backend`/`trpc-nextjs` no backend; `nextjs-folder-structure`/`trpc-nextjs` no web; sempre `.agents/skills/software-testing/SKILL.md`. No web leia PRODUCT.md, DESIGN.md e o guia Next.js local pertinente.
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md/CLAUDE.md, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- Rótulos do contrato consumido: o estado DEVE aparecer com `STAGE_TAB_STATE_LABELS` para a operadora e com `READER_TAB_STATE_LABELS` para quem lê ("Concluída", "Em andamento", "Falhou", "Pendente", "Aguardando você" / "Aguardando a pessoa operadora").
- REQ-008 / RN-03: a frase DEVE seguir a tabela abaixo. Quem lê vê "Aguardando a pessoa operadora continuar o fluxo." sempre que o estado for `yours`.

  | Etapa | Selo | Frase |
  |---|---|---|
  | Planejamento | `Planejamento · <estado>` | a de hoje: `PLANNING_HEADLINE[item.stage]` ou "O planejamento ainda não começou." |
  | Spec | `Spec · Concluída` | "Spec pronta. Gere as tarefas." |
  | Tarefas | `Tarefas · <estado>` | "N de M tarefas concluídas"; com `tasks: null`, "Não foi possível ler as tarefas" |
  | Execução | `Execução · <estado>` | "Sessão do <agente>: <rótulo>", com `SESSION_STATUS_LABEL` (ex.: "Sessão do Claude Code: Em andamento") |
  | Revisão | `Revisão · <estado>` | ver a lista abaixo |

  Frases da Revisão:
  - `reviewing` → "Rodada N · Revisando com <revisor>";
  - `executing` → "Rodada N · Executando com <executor>";
  - aguardando resposta (`needsAnswer`), para a operadora → "Rodada N · Aguardando sua resposta na conversa";
  - `caveats` → "Aprovada com ressalvas na rodada N. Aceite as ressalvas ou peça mais uma correção.";
  - `failed` → "Parada por falha na rodada N" (P-04).
- REQ-009: os contadores ("N em andamento", "N aguardando ação", "N com falha") DEVEM usar o `stageState` de cada item.
- REQ-010 / US-03: cada item DEVE mostrar "atualizada em <data e hora>" com `lastActivityAt`, mantendo "reivindicada em".
- Contrato de tarefas ilegíveis consumido: conjunto ilegível → "Não foi possível ler as tarefas".
- NFR-03: a etapa e o estado ficam no texto do selo, não só na cor. "Atualizada em" usa `<time>` com `dateTime` em ISO.
- Privacidade na apresentação: a frase usa só rótulos fixos, nome do agente (P-05) e contagens.
- US-02 cen. 1–4, US-03 cen. 1–2: apresentação dos cenários de aceite.
- Não muda (spec §9):
  - título com link, número da Issue, rota, pessoa operadora e "reivindicada em";
  - selo e frase de quem só está no planejamento;
  - mensagens de lista vazia e de falha;
  - a página do trabalho (`reviewModel.ts`, `executionModel.ts` e os testes deles);
  - os textos para cada papel: a identidade da pessoa define o vocabulário, inclusive em "Do projeto" (spec §2).

## Interfaces
- **Consome:**
  - `ActiveItem` (`contract.ts`, via `RouterOutputs`), com `lastActivityAt` (task 01) e `progress = { route, stage, stageState, tasks, session, review }` (task 02);
  - `STAGE_TAB_STATE_LABELS`, `READER_TAB_STATE_LABELS` e os rótulos de aba de `stageTabs.ts`;
  - `SESSION_STATUS_LABEL` (`executionCopy.ts`) e `agentLabel` (`agentChoiceCopy.ts`: `claude` → "Claude Code", `codex` → "Codex");
  - `PLANNING_HEADLINE`, `NOT_PLANNED_HEADLINE` e `READER_WAITING_HEADLINE` (`progressCopy.ts`);
  - `formatMoment` (`@/lib/tasks/formatMoment`);
- **Produz:**
  - `progressSummary(item, operator): ProgressSummary` (mesma assinatura), lendo `item.progress.stage` e `item.progress.stageState`;
  - `contract.ts`: `ActiveProgress = ActiveItem["progress"]` e `WorkStage = ActiveProgress["stage"]`;
  - `progressCopy.ts`: `STAGE_LABEL: Record<WorkStage, string>` (`planning` "Planejamento", `spec` "Spec", `tasks` "Tarefas", `execution` "Execução", `review` "Revisão"), `SPEC_READY_HEADLINE`, `TASKS_UNREADABLE_HEADLINE` e `UPDATED_AT_LABEL`;
  - `progressHeadlines.ts` (criar): `tasksHeadline(tasks)`, `sessionHeadline(session)` e `reviewProgressHeadline(review)`;
  - `viewerId: string` passado da sessão autenticada da entrada da página a `AssignedWork` e `ActiveWork`; `operator` de cada linha é `item.operatorId === viewerId`. Nenhuma alteração de entrada/saída de `assignedIssues.active` para isso.

## Mini-tarefas

- [x] **03.1 — Selo e frase por etapa**
  - **Arquivos** (os caminhos sem prefixo ficam em `apps/web/src/features/issues/assigned-work/`):
    - `workProgress.ts`, `progressCopy.ts`, `progressHeadlines.ts` (criar), `contract.ts`
    - `components/ActiveRowStages.test.tsx` (criar)
    - `workProgress.test.ts` e `components/ActiveRow.test.tsx` (as entradas ganham `stageState`)
    - `apps/web/src/test/work.ts` (auxiliares `sessionProgressOf`/`reviewProgressOf`, se ajudarem)
  - **Testes:** V-05a, V-05b, V-05c, V-05d, V-05e, V-05f, V-05g, V-12b
  - **Pronto quando:**
    - `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ActiveRowStages.test.tsx src/features/issues/assigned-work/components/ActiveRow.test.tsx src/features/issues/assigned-work/workProgress.test.ts src/features/issues/assigned-work/components/AssignedWork.test.tsx src/features/issues/assigned-work/reviewModel.test.ts` passa;
    - `rtk pnpm --dir apps/web typecheck` sem erros.
- [x] **03.2 — Contadores e "atualizada em"**
  - **Arquivos:**
    - `apps/web/src/features/issues/assigned-work/components/ActiveRow.tsx`
    - `apps/web/src/features/issues/assigned-work/components/ActiveCounts.test.tsx` (criar; o caso de `ActiveCounts` sai de `ActiveRow.test.tsx`)
    - `apps/web/src/features/issues/assigned-work/components/ActiveRow.test.tsx`
  - **Testes:** V-06a, V-06b, V-07a, V-07b
  - **Pronto quando:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ActiveCounts.test.tsx src/features/issues/assigned-work/components/ActiveRow.test.tsx` passa; `rtk pnpm --dir apps/web typecheck` sem erros
  - **Nota:** `ActiveCounts.tsx` já conta por `progressSummary(...).state`, então pode não precisar de mudança. O teste é que prova o REQ-009.
- [x] **03.3 — Vocabulário por pessoa operadora, inclusive em Do projeto**
  - **Arquivos:** `apps/web/src/app/projects/[projectId]/work/page.tsx`, `apps/web/src/features/issues/assigned-work/components/AssignedWork.tsx`, `components/ActiveWork.tsx`, `components/AssignedWork.test.tsx` (os três últimos dentro da feature); `apps/web/src/lib/auth/session.ts` é referência, sem mudar o contrato de autenticação.
  - **Testes:** V-05h
  - **Pronto quando:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/AssignedWork.test.tsx` passa; `rtk pnpm --dir apps/web typecheck` sem erros.
  - **Nota:** leia o guia local Next.js em `apps/web/node_modules/next/dist/docs/` antes de tocar a entrada da rota. Obtenha a identidade com `getAuthSession()` no servidor e preserve o tratamento de sessão da página. `loadViewer()` hoje só retorna `isAdmin`/`lastProjectId`, portanto não invente `viewer.id`.

## Detalhes de implementação
Siga `nextjs-folder-structure`: tudo fica no módulo `apps/web/src/features/issues/assigned-work/`. `ActiveRow` continua componente de servidor ou cliente como hoje; não crie fronteira `"use client"` nova.

**Modelo (`workProgress.ts`):**
- O estado vem de `item.progress.stageState`. O mapa `PLANNING_STATE` sai, porque o servidor passa a calcular o estado do planejamento.
- A frase do planejamento continua vindo de `item.stage` (o `planningStatus`).
- Ordem da frase:
  1. quem lê, com `yours` → `READER_WAITING_HEADLINE`;
  2. senão, a frase da etapa.
- Mantenha cada função com até 30 linhas: as frases de tarefas, sessão e revisão ficam em `progressHeadlines.ts`.

**Revisão:**
- Os textos são os de `reviewHeadline` (`reviewModel.ts`), com duas diferenças: o nome é só o do agente (P-05) e a falha sai sem o motivo (P-04).
- Prefira reaproveitar os textos e funções que já existem (extraia para `reviewCopy.ts`, se precisar) a duplicar literais.
- A página não pode mudar: `reviewModel.test.ts` passa sem alteração.

**Datas:**
- Em `RowMeta`, acrescente "· atualizada em" com `<time dateTime={item.lastActivityAt} suppressHydrationWarning>{formatMoment(item.lastActivityAt)}</time>`, no mesmo formato de "reivindicada em".
- Nos testes, compare o atributo `dateTime`. O texto formatado depende do fuso da máquina.

**Testes de DOM:**
- Siga `ActiveRow.test.tsx`: `render` dentro de `<ul>`, `operator` verdadeiro ou falso, e asserção no `textContent` da linha.
- Monte as entradas com `activeItemOf`/`progressOf` de `@/test/work`, sempre com o `stageState` explícito que o servidor mandaria.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/components/ActiveRow.tsx`, `ActiveCounts.tsx` e `ActiveWork.tsx`: a linha, os contadores e o ponto atual de escolha do vocabulário, que passa a usar a identidade por item.
- `apps/web/src/features/issues/assigned-work/workProgress.ts`, `progressCopy.ts` e `progressTone.ts`: o selo e a frase de hoje, e os tons por estado (não mudam).
- `apps/web/src/features/issues/assigned-work/stageTabs.ts`, `executionCopy.ts`, `executionModel.ts`, `reviewModel.ts`, `reviewCopy.ts` e `agentChoiceCopy.ts`: os rótulos a reaproveitar.
- `apps/web/src/test/work.ts` e `apps/web/src/test/tasks.ts`: `activeItemOf`, `progressOf`, `P`, `T` e `NOW`.

### Arquivos afetados
- `workProgress.ts`, `progressCopy.ts`, `progressHeadlines.ts` e `contract.ts`: selo e frase por etapa.
- `components/ActiveRow.tsx`: "atualizada em".
- Testes: `ActiveRowStages.test.tsx`, `ActiveCounts.test.tsx`, `ActiveRow.test.tsx`, `workProgress.test.ts`.
- Entrada da página e componentes `AssignedWork`/`ActiveWork`: prop `viewerId`, usada só para o vocabulário por item.

### Decisões relacionadas
- DEC-01 (spec §17): a etapa e o estado chegam prontos do servidor. A tela só traduz em texto e não recalcula a etapa.

## Premissas
- P-03: aplique os papéis de §2 por identidade, não por filtro; "Do projeto" pode conter trabalhos da própria pessoa e de terceiros.
- P-04: revisão com falha → "Parada por falha na rodada N", sem o motivo.
- P-05: só o nome do agente nas frases ("Claude Code", "Codex").

## Testes atribuídos
<!-- Cenário → resultado esperado (da spec) · fronteira real. -->
- [x] V-05a: Execução com `session: { agent: "claude", status: "running" }` e `stageState: "current"` → selo "Execução · Em andamento" e frase "Sessão do Claude Code: Em andamento" (US-02 cen. 1). Com `{ agent: "codex", status: "launch_failed" }` e `failed` → "Execução · Falhou" e "Sessão do Codex: Falhou ao abrir" (B-03) · `ActiveRow` + DOM.
- [x] V-05b: Tarefas com `tasks: { completed: 3, total: 7 }` e `current` → "Tarefas · Em andamento" e "3 de 7 tarefas concluídas" (US-02 cen. 2). Com `tasks: null` → "Não foi possível ler as tarefas" (REQ-013) · DOM.
- [x] V-05c: Revisão `caveats` na rodada 2, `yours`:
  - para a operadora → "Revisão · Aguardando você" e "Aprovada com ressalvas na rodada 2. Aceite as ressalvas ou peça mais uma correção.";
  - para quem lê → "Revisão · Aguardando a pessoa operadora" e "Aguardando a pessoa operadora continuar o fluxo." (US-02 cen. 3).

  Fronteira: DOM.
- [x] V-05d: Revisão na rodada 2 (RN-03, P-04 e P-05):
  - `reviewing` com revisor `codex` → "Rodada 2 · Revisando com Codex";
  - `executing` com executor `claude` → "Rodada 2 · Executando com Claude Code";
  - `reviewing` com `needsAnswer`, para a operadora → "Rodada 2 · Aguardando sua resposta na conversa";
  - `failed` → "Parada por falha na rodada 2".

  Fronteira: DOM.
- [x] V-05e: Spec com `done` → "Spec · Concluída" e "Spec pronta. Gere as tarefas." (RN-03) · DOM.
- [x] V-05f: Planejamento com `stage: "review"` e `yours` → "Planejamento · Aguardando você" e "Revise e aprove a rota do planejamento" (US-02 cen. 4, igual a hoje). Com `stage: null` e `pending` → "Planejamento · Pendente" e "O planejamento ainda não começou." (B-01) · DOM.
- [x] V-05g: quem lê, com Execução `waiting` (`yours`) → "Execução · Aguardando a pessoa operadora" e "Aguardando a pessoa operadora continuar o fluxo.", e o texto da linha não contém "Aguardando você" (RN-03) · DOM.
- [x] V-12b: continuam passando com os mesmos valores esperados (spec §9):
  - `AssignedWork.test.tsx`: UT-028 (lista vazia), UT-078 (motivos de bloqueio) e a troca para "Do projeto";
  - os casos de planejamento de `workProgress.test.ts` e `ActiveRow.test.tsx`;
  - `reviewModel.test.ts`.

  Só as entradas ganham o `stageState` que o servidor passa a mandar. Fronteira: Vitest + DOM.
- [x] V-06a: itens com `stageState` `current` (Execução), `current` (Tarefas) e `done` (planejamento aprovado), vistos pela operadora → o cabeçalho mostra "2 em andamento", sem "aguardando ação" nem "com falha" (REQ-009) · `ActiveCounts` + DOM.
- [x] V-06b: Revisão `caveats` (`yours`) e Execução `launch_failed` (`failed`) → "1 aguardando ação" e "1 com falha" (REQ-009) · DOM.
- [x] V-07a: `claimedAt` `"2026-11-25T13:57:00.000Z"` e `lastActivityAt` `"2026-11-27T17:10:00.000Z"` → a linha tem "reivindicada em" e "atualizada em", cada um seguido de um `<time>` com `dateTime` igual ao ISO correspondente (US-03 cen. 1, REQ-010, NFR-03) · `ActiveRow` + DOM.
- [x] V-07b: `lastActivityAt` igual a `claimedAt` → as duas datas aparecem, com o mesmo `dateTime` (US-03 cen. 2) · DOM.
- [x] V-05h: em "Do projeto", a pessoa autenticada vê uma revisão `yours` dela e outra de terceira pessoa → a própria usa "Revisão · Aguardando você"; a de terceiro usa "Revisão · Aguardando a pessoa operadora" e a frase genérica de espera; o filtro não concede operação nem altera acesso · `AssignedWork` + DOM, tRPC dublado e identidade explícita.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Cada item mostra a etapa e o estado no selo, a frase de RN-03 e "atualizada em".
- Os contadores usam o estado da etapa atual.
- Ao fechar: `rtk pnpm --dir apps/web test` completo passa; `rtk pnpm --dir apps/web typecheck` e `rtk pnpm lint` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução

### 03.1 — 2026-11-27
- `workProgress.ts` lê `progress.stage`/`stageState`; frases por etapa em `progressHeadlines.ts`; `STAGE_LABEL`, `SPEC_READY_HEADLINE`, `TASKS_UNREADABLE_HEADLINE`, `UPDATED_AT_LABEL` em `progressCopy.ts` (`PLANNING_STAGE_LABEL` saiu, sem outros usos); `ActiveProgress`/`WorkStage` em `contract.ts`.
- Desvio registrado: para não duplicar literais da Revisão, extraí `roundPrefix`, `reviewingWith`, `executingWith`, `caveatsHeadline`, `failedRoundHeadline` e `REVIEW_AWAITING_ANSWER` para `reviewCopy.ts` e `reviewModel.ts` passou a usá-los (textos idênticos; `reviewModel.test.ts` sem alteração e passando). `apps/web/src/test/work.ts` ganhou `reviewProgressOf`.
- Testes: `ActiveRowStages.test.tsx` (V-05a–g); entradas de `workProgress.test.ts` e `ActiveRow.test.tsx` ganharam só o `stageState` (V-12b, valores esperados inalterados).
- Pronto quando: `rtk pnpm --dir apps/web exec vitest run …ActiveRowStages… …ActiveRow… …workProgress… …AssignedWork… …reviewModel…` → 5 arquivos, 54 testes passaram; `rtk pnpm --dir apps/web typecheck` → sem erros.

### 03.2 — 2026-11-27
- `ActiveRow.tsx`: "· atualizada em <time dateTime={lastActivityAt}>" ao lado de "reivindicada em", com `formatMoment`. `ActiveCounts.tsx` sem mudança (já conta por `progressSummary(...).state`, agora `stageState`).
- Testes: `ActiveCounts.test.tsx` criado (caso antigo movido de `ActiveRow.test.tsx` + V-06a/V-06b); V-07a/V-07b em `ActiveRow.test.tsx`, comparando o atributo `datetime`.
- Pronto quando: `rtk pnpm --dir apps/web exec vitest run …ActiveCounts.test.tsx …ActiveRow.test.tsx` → 2 arquivos, 7 testes passaram; `rtk pnpm --dir apps/web typecheck` → sem erros.

### 03.3 — 2026-11-27
- `page.tsx` obtém a sessão com `getAuthSession()` em paralelo com a lista; sem sessão, redireciona para `expiredSessionPath`, como `loadProjectContext`. `viewerId` desce por `AssignedWork` → `ActiveWork`; cada linha usa `operator = item.operatorId === viewerId` (antes era `filter === "mine"`). Contrato de `assignedIssues.active` intacto.
- Desvios registrados: `ActiveCounts.tsx` perdeu a prop `operator` e conta direto `item.progress.stageState` (REQ-009; a prop ficou sem sentido sem o filtro); `ActiveCounts.test.tsx` ajustado. `QueueBoardMissing.test.tsx` só ganhou `viewerId` na renderização, porque a prop passou a ser obrigatória.
- Teste: V-05h em `AssignedWork.test.tsx` (trabalho próprio x de terceiro em "Do projeto"; mesma chamada `filter: "shared"`, nenhuma reivindicação).
- Pronto quando: `rtk pnpm --dir apps/web exec vitest run …AssignedWork.test.tsx` (com QueueBoardMissing e ActiveCounts) → 3 arquivos, 16 testes passaram; `rtk pnpm --dir apps/web typecheck` → sem erros.

### Fechamento — 2026-11-27
- `rtk pnpm --dir apps/web test` → 127 arquivos, 694 testes passaram.
- `rtk pnpm --dir apps/web typecheck` → sem erros; `rtk pnpm lint` → sem erros.

