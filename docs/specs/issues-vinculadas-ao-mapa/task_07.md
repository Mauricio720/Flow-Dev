---
status: completed
title: Alvos no rascunho da issue
type: frontend
complexity: high
---

# Task 07: Alvos no rascunho da issue

## Visão geral
A autora vê, busca e ajusta os alvos dentro do rascunho, decide sobre partes novas e entende por que a publicação está bloqueada.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Leia também `apps/web/AGENTS.md`, `apps/web/DESIGN.md` e a skill `nextjs-folder-structure`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright aqui: os e2e ficam na mini-tarefa 09.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-002: o seletor DEVE buscar por nome, tipo e tecnologia, sem diferenciar maiúsculas ou acentos, com o caminho de cada resultado.
- REQ-003: a autora DEVE poder adicionar e tirar alvos e mudar operação e intenção.
- REQ-004: SE nada for encontrado, ENTÃO DEVE dizer isso e orientar a descrever a parte na conversa.
- REQ-011: mudança de alvos no refinamento DEVE aparecer como um campo a aplicar ou descartar.
- REQ-016: ENQUANTO faltar alvo, DEVE dizer o que falta e levar ao seletor.
- REQ-018: ENQUANTO o mapa não tiver itens, DEVE avisar e oferecer "Montar mapa do projeto", sem impedir a publicação.
- B-03 e B-04; NFR-01 (busca, até 100 ms); NFR-03.
- Telas de REQ-007, REQ-008, REQ-009 e REQ-017, cujo servidor está nas tarefas 04 e 05.

## Interfaces
- **Consome:** `tasks.saveDraft`, `tasks.byId` com `requiresMapTarget`, `tasks.acceptMapEntity`, `applicationMap.view`; `levelTrail`, `connectionName`, rótulos de `flowLabels.ts`.
- **Produz:** em `features/issues/map-targets/`: `MapTargetPicker` (busca, operação e intenção), `MapTargetRow`, `OPERATION_LABELS`, `searchMapItems(map, text)`, `useProjectMap(projectId)`.

## Mini-tarefas

- [x] **07.1 — Busca no mapa**
  - **Arquivos:** `apps/web/src/features/issues/map-targets/{searchMapItems.ts,searchMapItems.test.ts,targetCopy.ts,targetModel.ts}` (criar)
  - **Testes:** V-10a a V-10d
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/map-targets/searchMapItems.test.ts` passa
- [x] **07.2 — Seletor e linha de alvo**
  - **Arquivos:** `apps/web/src/features/issues/map-targets/{MapTargetPicker.tsx,MapTargetPicker.test.tsx,MapTargetRow.tsx,useProjectMap.ts}` (criar)
  - **Testes:** V-10e a V-10h
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/map-targets/MapTargetPicker.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** receba `onAdd` por propriedade: a tarefa 08 usa o mesmo seletor no trabalho.
- [x] **07.3 — Seção "Alvos no mapa" no rascunho e no refinamento**
  - **Arquivos:** `apps/web/src/features/issues/issue-composer/{draftModel,refinementModel}.ts`, `components/{DraftEditorFields,DraftView,IssueDraftBlock,DraftReview}.tsx`, `components/DraftMapTargets.tsx` e `DraftMapTargets.test.tsx` (criar)
  - **Testes:** V-10i, V-10j
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/issue-composer/components/DraftMapTargets.test.tsx src/features/issues/issue-composer/components/IssueDraftBlock.test.tsx src/features/issues/issue-composer/hooks/useTaskWorkspace.test.tsx` passa
- [x] **07.4 — Bloqueio da publicação e aviso de mapa vazio**
  - **Arquivos:** `apps/web/src/features/issues/issue-composer/{reviewGate,taskCopy}.ts`, `hooks/useDraftReview.ts`, `components/DraftFooter.tsx`, `components/MapTargetNotice.tsx` e `MapTargetNotice.test.tsx` (criar)
  - **Testes:** V-10k a V-10n
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/issue-composer/components/MapTargetNotice.test.tsx src/features/issues/issue-composer/components/DraftFooter.test.tsx` passa
- [x] **07.5 — Aceitar ou recusar a parte nova**
  - **Arquivos:** `apps/web/src/features/issues/issue-composer/components/ProposedEntityCard.tsx` e `ProposedEntityCard.test.tsx` (criar), `hooks/useEntityProposal.ts` (criar)
  - **Testes:** V-10o a V-10r
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/issue-composer/components/ProposedEntityCard.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
- `GENERATED_PATHS` ganha `mapTargets`, com o rótulo "Alvos no mapa".
- Importe os módulos do mapa pelo arquivo (`mapNames`, `mapLevels`, `flowLabels`), não por `features/application-map/index.ts`: ele carrega o canvas e fecharia um ciclo, pois o mapa importa o compositor.
- Se o mapa falhar ao carregar, não bloqueie na tela por "falta de alvo" nem por "removido". O servidor continua conferindo.
- Alvo removido: compare os alvos com os itens ativos do mapa e nomeie o que tirar ou trocar.
- "Montar mapa do projeto" leva à tela do mapa (`projectMapPath`), onde a ação já existe.
- Salvar após um conflito usa o fluxo atual de revisão mais recente.

### Arquivos relevantes
- `apps/web/src/features/issues/issue-composer/components/LabelsEditor.tsx`: campo editável a espelhar
- `apps/web/src/features/issues/issue-composer/reviewGate.ts`: motivos de bloqueio e textos
- `apps/web/src/test/applicationMap.ts` e `apps/web/src/test/tasks.ts`: fixtures

### Decisões relacionadas
- DEC-04: a tela só antecipa a regra
- DEC-06: busca no cliente, sobre `applicationMap.view`

## Premissas
- Recusar tira a proposta e salva na hora. Com edições pendentes, a retirada entra junto com elas e é salva por "Salvar".

## Testes atribuídos
- [x] V-10a: "notificacoes" acha "Notificações"; "BAN" acha "Banco"; tipo e tecnologia também acham · função pura
- [x] V-10b: itens de mesmo nome em níveis diferentes → caminhos distintos; conexão aparece como "API → Banco" · função pura
- [x] V-10c: item removido → fora do resultado · função pura
- [x] V-10d: 300 entidades e 600 conexões → resposta em até 100 ms por tecla · função pura
- [x] V-10e: escolher item Identificado → "Alterar" e intenção igual ao título; Planejado → "Criar" · componente, tRPC dublado
- [x] V-10f: sem resultado → mensagem e orientação de descrever na conversa · componente
- [x] V-10g: mapa não carrega → erro com "Tentar de novo" e alvos já escolhidos visíveis · componente, tRPC dublado
- [x] V-10h: buscar, escolher e confirmar só com o teclado → alvo adicionado; quantidade de resultados anunciada; item já escolhido indisponível · componente
- [x] V-10i: mudar operação e intenção, tirar um alvo e salvar → `saveDraft` recebe os alvos finais · componente, tRPC dublado
- [x] V-10j: refinamento com alvos diferentes → campo "Alvos no mapa" com atual e proposto, aplicável sozinho · componente
- [x] V-10k: exigência ativa e nenhum alvo, ou só proposta → "Criar Issue" bloqueado, texto do que falta e ação que foca o seletor · componente
- [x] V-10l: alvo removido do mapa → bloqueio com o nome dele, mesmo com outro válido · componente
- [x] V-10m: mapa vazio → aviso com "Montar mapa do projeto" e publicação liberada · componente
- [x] V-10n: exigência falsa e nenhum alvo, com mapa montado → sem bloqueio · componente
- [x] V-10o: aceitar → `acceptMapEntity` com versão, revisão e proposta; rascunho recarrega com o alvo "Criar" · componente, tRPC dublado
- [x] V-10p: edições não salvas → aceitar desabilitado e aviso para salvar antes · componente
- [x] V-10q: recusar → proposta sai e o rascunho é salvo sem ela · componente, tRPC dublado
- [x] V-10r: servidor recusa → motivo anunciado e proposta mantida · componente, tRPC dublado

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->

- 2027-01-01 · 07.1: busca no mapa (`searchMapItems`), textos e modelo dos alvos. `pnpm --dir apps/web exec vitest run src/features/issues/map-targets/searchMapItems.test.ts` → 4 passaram. Desvio: arquivo extra `map-targets/mapSearchIndex.ts` (índice calculado uma vez por mapa; sem ele a busca passava de 100 ms e o arquivo passaria de 100 linhas).
- 2027-01-01 · 07.2: `MapTargetPicker`, `MapTargetRow` e `useProjectMap`. `vitest run src/features/issues/map-targets` → 8 passaram; `pnpm --dir apps/web typecheck` sem erros; `pnpm --dir apps/web lint` sem erros (1 aviso antigo em `useConversationScroll.ts`). Desvio: arquivos extras `MapSearch.tsx`, `MapTargetConfirmation.tsx` e `OperationChoice.tsx`, pelo limite de 30 linhas por função.
- 2027-01-01 · 07.3: seção "Alvos no mapa" (`DraftMapTargets`) no rascunho, na leitura e no refinamento. `vitest run` de `DraftMapTargets.test.tsx`, `IssueDraftBlock.test.tsx` e `useTaskWorkspace.test.tsx` → 11 passaram. Desvios: `map-targets/describeTarget.ts` (texto do campo no refinamento); `src/test/taskApi.ts` ganhou `serveMap`, porque a revisão do rascunho agora lê o mapa.
- 2027-01-01 · 07.4: bloqueios `target_required` e `target_removed` em `reviewGate.ts`, textos dos motivos do servidor, `MapTargetNotice` e releitura do mapa a cada versão da tarefa ou recusa. `vitest run src/features/issues` → 1486 passaram (inclui `MapTargetNotice.test.tsx` e `DraftFooter.test.tsx`). Desvios: hook `hooks/useMapTargetReview.ts` (limite de 30 linhas em `useDraftReview`); `DraftFooter.tsx` não precisou mudar.
- 2027-01-01 · 07.5: `ProposedEntityCard` e `useEntityProposal` (aceitar com a mesma `requestKey` na nova tentativa; recusar salvando o draft sem a proposta). `vitest run` dos testes de componente e de `map-targets` → 28 passaram; `typecheck` sem erros; `lint` sem erros (1 aviso antigo). Desvios: `map-targets/itemPath.ts`; mock de `acceptMapEntity` em `src/test/setup.ts`.
