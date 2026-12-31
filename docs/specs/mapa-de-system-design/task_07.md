---
status: completed
title: Tela do mapa com canvas, níveis e inspetor
type: frontend
complexity: high
---

# Task 07: Tela do mapa com canvas, níveis e inspetor

## Visão geral
Entrega o menu Mapa: canvas com figuras por tipo, navegação por níveis com endereço próprio, arraste e inspetor só de leitura. O chat entra na 08.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Dividir um arquivo para respeitar o limite de 100 linhas é permitido. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- NÃO rode a suíte completa nem e2e nesta tarefa: só os arquivos de teste citados, o typecheck e o lint dos pacotes alterados. Os e2e rodam na 09.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova.
</critical>

## Requisitos
- REQ-022, REQ-024 (tela), REQ-025, REQ-027 (consulta), REQ-028, REQ-029, REQ-030 (tela).
- REQ-031, REQ-032, REQ-033 e BR-09: caminho, endereços e conexões entre níveis.
- REQ-034: inspetor com dados, conexões e revisões. REQ-035 (menu).
- B-01, B-09, B-10, B-11. NFR-01 (intervalos de consulta) e NFR-03 (teclado, foco, contraste, tipo e estado sem depender de cor).
- Não muda (§9): retorno do login recusa endereço externo, travessia e segmento a mais; as demais telas seguem iguais.

## Interfaces
- **Consome:** `RouterOutputs["applicationMap"]` (06); `usePolling(poll, intervalMs)`; `ProjectShell`; `loadProjectContext`.
- **Produz**, em `apps/web/src/features/application-map/`:
  - `mapProjection.ts`: `projectLevel(map: MapView, levelId: string | null): LevelProjection`, com `figures`, `outsiders` e `lines`; cada linha traz `connectionIds: string[]`;
  - `hooks/useMapView.ts`: `{ map, readOnlyReason, failure, reload }`, com o parâmetro `requestActive: boolean`;
  - `hooks/useLevelNavigation.ts`: `{ levelId, openLevel(id: string | null) }`;
  - `hooks/useMapSelection.ts`: `{ selected, select }`, com `selected = { kind: "entity" | "connection"; id } | { kind: "line"; connectionIds } | null`;
  - `components/MapScreen.tsx`: tela completa, com o lugar do chat;
  - `projectMapPath(projectId)` e `projectMapLevelPath(projectId, entityId)` em `lib/navigation/projectRoutes.ts`.

## Mini-tarefas

- [x] **07.1 — Projeção de um nível**
  - **Arquivos:** `mapContract.ts`, `mapProjection.ts`, `mapProjectionEnds.ts`, `mapProjection.test.ts` (criar), `apps/web/src/test/applicationMap.ts` (criar)
  - **Testes:** V-10a, V-10b, V-10c, V-10d, V-10e, V-10f, V-10g
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/mapProjection.test.ts` passa
- [x] **07.2 — Rota, menu, caminho e troca de nível**
  - **Arquivos:** `apps/web/src/app/projects/[projectId]/map/page.tsx` e `map/[entityId]/page.tsx` (criar), `apps/web/src/lib/navigation/projectRoutes.ts` e `projectRoutes.test.ts`, `ShellNav.tsx` e `ProjectShell.test.tsx` em `features/projects/project-shell/`, `apps/web/src/components/icons.tsx`, `apps/web/src/test/setup.ts`; em `features/application-map/`: `index.ts`, `server/loadMap.ts`, `mapCopy.ts`, `hooks/useLevelNavigation.ts`, `components/MapScreen.tsx`, `MapBreadcrumb.tsx`, `LevelMissing.tsx`, `MapNavigation.test.tsx` (criar)
  - **Testes:** V-15e, V-15f, V-15g, V-11d, V-11i, V-11p
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/lib/navigation/projectRoutes.test.ts src/features/projects/project-shell/ProjectShell.test.tsx src/features/application-map/components/MapNavigation.test.tsx` passa
- [x] **07.3 — Canvas com React Flow, figuras e seleção**
  - **Arquivos:** `apps/web/package.json` e `pnpm-lock.yaml` (`@xyflow/react` 13); `flowAdapter.ts`, `flowLabels.ts`, `hooks/useMapSelection.ts`, `components/MapCanvas.tsx`, `EntityFigure.tsx`, `OutsideFigure.tsx`, `ConnectionLine.tsx`, `CanvasControls.tsx`, `MapCanvas.test.tsx` (criar); `apps/web/src/test/reactFlow.ts` (criar); `apps/web/DESIGN.md`
  - **Testes:** V-11a, V-11b, V-11c, V-11l, V-11n, V-11q
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/components/MapCanvas.test.tsx` passa, e `DESIGN.md` tem a seção "Mapa" em Components
- [x] **07.4 — Mover com o ponteiro e com as setas**
  - **Arquivos:** `hooks/useFigureMoves.ts`, `mapClient.ts`, `components/FigureMoves.test.tsx` (criar), `MapCanvas.tsx`
  - **Testes:** V-11j, V-11k, V-11m, V-11r
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/components/FigureMoves.test.tsx` passa
- [x] **07.5 — Atualização sem recarregar**
  - **Arquivos:** `hooks/useMapView.ts`, `hooks/useMapView.test.tsx`, `components/MapFailure.tsx` (criar), `MapScreen.tsx`
  - **Testes:** V-12k, V-12l
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/hooks/useMapView.test.tsx` passa
- [x] **07.6 — Inspetor e histórico do item**
  - **Arquivos:** `components/inspector/MapInspector.tsx`, `EntityDetails.tsx`, `ConnectionDetails.tsx`, `GroupedConnections.tsx`, `ItemHistory.tsx`, `RevisionChange.tsx`, `MapInspector.test.tsx` (criar), `hooks/useItemHistory.ts` (criar), `MapScreen.tsx`
  - **Testes:** V-11e, V-11f, V-11g, V-11h
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Leia `apps/web/PRODUCT.md`, `apps/web/DESIGN.md`, a skill `nextjs-folder-structure` e o guia do App Router em `node_modules/next/dist/docs/`. Consulte a documentação de `@xyflow/react` 13 pelo Context7.

- **Só desenho (DEC-05):** `nodesConnectable={false}`, `deleteKeyCode={null}` e textos em pt-BR em `ariaLabelConfig`. Só `flowAdapter.ts`, `flowLabels.ts` e os componentes do canvas importam a biblioteca.
- **Setas:** no React Flow, mover pelo teclado emite mudanças de posição em `onNodesChange` com `dragging: false` e não passa por `onNodeDragStop`. Salve os dois caminhos; nas setas, agrupe os toques seguidos em um envio.
- **Durante o arraste**, guarde a leitura nova e aplique-a ao soltar (B-10).
- **Troca de nível** com `history.pushState` e `popstate`, como `useTaskNavigation`. As duas páginas renderizam a mesma tela.
- **Testes em jsdom:** o React Flow precisa de `ResizeObserver`, `DOMMatrixReadOnly` e dimensões de elemento. Deixe os substitutos em `src/test/reactFlow.ts`, usados só por estes testes.
- `src/test/setup.ts` dubla o cliente tRPC inteiro; acrescente `applicationMap` com todos os procedimentos.
- **Aparência (spec §18):** forma e ícone por tipo sobre os neutros; figura de fora tracejada, com "Fora deste nível". Larguras: chat de 360 px, inspetor de 320 px a partir de `xl`.

### Arquivos relevantes
- `apps/web/src/features/skill-human/server/loadSkillHuman.ts` e `app/projects/[projectId]/skill-human/`: carga no servidor e retorno do login.
- `apps/web/src/features/issues/issue-composer/hooks/useTaskNavigation.ts`: troca de endereço sem remontar.

### Decisões relacionadas
- DEC-04, DEC-05 e DEC-06 (spec §17).

## Premissas
- Conexões diretas entre duas figuras do nível são desenhadas uma a uma. Só as que vêm de níveis mais fundos são agrupadas por par de figuras, como diz a BR-09.
- As figuras de fora têm lugar calculado pela tela, ao redor do nível, e não são arrastáveis nem salvas.
- O menu Mapa fica entre Issues e Skill Human.

## Testes atribuídos
Fronteira: projeção e rotas em função pura; o resto em componentes, com o cliente tRPC dublado e relógio controlado.
- [x] V-10a: "Frontend" chama "Serviço de pedidos", dentro do "Backend" → no nível principal, a linha liga "Frontend" e "Backend"
- [x] V-10b: o mesmo mapa, no nível "Backend" → o serviço ligado à figura de fora "Frontend"
- [x] V-10c: ponta dois níveis abaixo → representada pela figura do nível que a contém
- [x] V-10d: as duas pontas na mesma figura, ou nenhuma dentro do nível → nada desenhado
- [x] V-10e: duas conexões de níveis internos no mesmo par → uma linha, com quantidade 2 e os dois IDs
- [x] V-10f: conexão entre pai e filha → no nível do pai da entidade não aparece; dentro dela, a filha se liga à figura de fora do pai
- [x] V-10g: conexão nos dois sentidos → a linha mantém os dois sentidos
- [x] V-15e: `/projects/p1/map` e `/projects/p1/map/<id>` → aceitos no retorno do login
- [x] V-15f: endereço externo, `/map/..`, `/map/../settings` e `/map/<id>/extra` → recusados
- [x] V-15g: membro e administrador → veem o menu Mapa; Issues continua só para administradores · componente
- [x] V-11d: nível "Pedidos", dentro de "Backend" → caminho "System Design / Backend / Pedidos", e cada parte leva ao seu nível e endereço
- [x] V-11i: endereço de nível inexistente ou removido → "Este nível não existe mais no mapa", com link para o nível principal
- [x] V-11p: abrir um nível e usar Voltar do navegador → volta ao anterior sem nova carga da página
- [x] V-11a: uma entidade de cada tipo → seis figuras com nome, tecnologia e o tipo em texto; a conexão mostra tipo, protocolo e sentido
- [x] V-11b: um clique, ou Enter com foco → seleciona e não muda o nível
- [x] V-11c: botão "Abrir" ou duplo clique → entra no nível, mesmo vazio
- [x] V-11l: Backspace e Delete com uma figura selecionada → ela continua; canvas e inspetor não têm botão nem campo para criar, conectar, renomear, editar ou remover
- [x] V-11n: aproximar, afastar e enquadrar → botões com nome em português, acionáveis por teclado
- [x] V-11q: entidade divergente → o estado aparece em texto, e não só em cor
- [x] V-11j: salvar a posição falha → a figura volta ao último lugar salvo, com aviso
- [x] V-11k: leitura nova chega durante o arraste → a figura continua na mão, e a mudança aparece ao soltar
- [x] V-11m: setas com uma figura selecionada → ela se move, e um só envio leva a posição final
- [x] V-11r: repositório arquivado → as figuras não se movem, e o motivo aparece na tela
- [x] V-12k: com pedido ativo → consulta a cada 2 s; sem ele → a cada 10 s; página oculta → nenhuma; ao voltar → consulta na hora
- [x] V-12l: primeira leitura falha → erro com "Tentar de novo"; falha com o mapa na tela → o mapa continua visível, com aviso
- [x] V-11e: selecionar uma entidade → todos os dados de BR-01 e as conexões dela
- [x] V-11f: selecionar uma conexão → origem, destino, tipo, direção, protocolo e evidência
- [x] V-11g: selecionar uma linha que representa 2 conexões → o inspetor lista as 2
- [x] V-11h: entidade renomeada por Ana na revisão 8 → "Revisão 8 · Ana", com o nome antes e depois; "Ver mais" traz a página seguinte

## Critérios de sucesso
- Mini-tarefas marcadas, com o "Pronto quando" executado, e testes atribuídos passando.
- O menu Mapa abre um mapa existente, e cada nível tem endereço próprio.
- Typecheck e lint de `apps/web` sem erros; `DESIGN.md` descreve o componente Mapa.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-30 · 07.1 · Projeção pura do nível (`mapProjection.ts`, `mapProjectionEnds.ts`), contrato e fixtures. · `vitest run src/features/application-map/mapProjection.test.ts`: 8 passaram (V-10a a V-10g e itens removidos).
- 2026-12-30 · 07.2 · Rotas `/map` e `/map/<id>`, menu Mapa, caminho, nível inexistente, carga no servidor. · `vitest run` de `projectRoutes.test.ts`, `ProjectShell.test.tsx` e `MapNavigation.test.tsx`: 23 passaram. · Desvios: `app/projects/[projectId]/map/MapRoute.tsx` (composição comum às duas páginas, para uma feature não importar outra), `mapLevels.ts`, `LevelLink.tsx`.
- 2026-12-30 · 07.3 · Canvas com `@xyflow/react` 13.1.0, figuras por tipo, figura de fora, conexões, controles e seleção; seção "Mapa" no `DESIGN.md`. · `vitest run src/features/application-map`: 17 passaram. · Desvios: `flowEdges.ts`, `CanvasContext.ts`, `FigureHandles.tsx`, `figureLooks.ts`, `canvasSettings.ts`, `useCanvasNodes.ts` e `useCanvasChanges.ts` (limite de 100 linhas); `globals.css` (ordem da camada `xyflow`, cores e foco do canvas). Na versão 13, `padding` numérico em `fitView` é em pixels, e uma fração impedia o enquadramento inicial: usado `"10%"`.
- 2026-12-30 · 07.4 · Arraste e setas salvam a posição; a figura volta com aviso se falhar; a leitura nova espera o fim do arraste. · `vitest run src/features/application-map/components/FigureMoves.test.tsx`: 4 passaram. · Desvios: `figureOverrides.ts` e `hooks/useFigureSaving.ts` (limite de 100 linhas).
- 2026-12-30 · 07.5 · Consulta a cada 2 s com pedido ativo e 10 s sem ele, com erro e aviso de leitura. · `vitest run src/features/application-map/hooks/useMapView.test.tsx` passou (V-12k, V-12l).
- 2026-12-30 · 07.6 · Inspetor de entidade, conexão e linha agrupada, com histórico paginado. · `vitest run src/features/application-map`: 28 passaram; `pnpm --dir apps/web typecheck` sem erro; `pnpm --dir apps/web lint` sem erro (1 aviso anterior em `useConversationScroll.ts`). · Desvio fora dos arquivos listados: `packages/api` (`mapReadDao.ts`, `drizzleMapReadDao.ts`, `mapHistoryRead.ts`, `mapChatRead.ts`, `mapResult.ts`): o histórico devolvia só o ID de quem mudou e itens sem tipo, e V-11h pede o nome. `test/application-map-history.test.ts` passou a conferir o autor.
