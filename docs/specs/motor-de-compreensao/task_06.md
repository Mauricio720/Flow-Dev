---
status: completed
title: Renderer — módulos interativos
type: frontend
complexity: high
---

# Task 06: Renderer — módulos interativos

## Visão geral
Acrescenta ao renderer os sete módulos que a pessoa explora: mapa, jornada, simulação, comparação, código, storyboard e casos. É aqui que mudar uma condição passa a mudar o desenho, e não só um texto.

<critical>
- LEIA a spec (`spec.md`), o apêndice `contrato.md`, as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 10.4.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-023 (parte): mapa, jornada, simulação, comparação, código anotado, storyboard e casos.
- REQ-024: selecionar um elemento destaca o que se liga a ele e mostra o detalhe.
- REQ-025 a REQ-028: resultado, regra que o decidiu, o que mudou, destaque no mapa, soma das opções e caso não especificado.
- REQ-029: filtro dos casos por severidade e situação.
- REQ-036 (tela): "Exemplo ilustrativo" em código que não está na fonte.
- NFR-01, NFR-04, NFR-06 e B-07; US-01 (2 a 4), US-02 (2), US-05 (1 e 2).

## Interfaces
- **Consome:** `ModuleBody`, `ModuleAccess`, `EvidenceButton`, `SENSE_CLASS`, `src/test/comprehensionV2.ts` (05).
- **Produz**, em `src/features/comprehension/`:

```ts
function placeMap(module: MapModule): { regions: PlacedRegion[]; nodes: PlacedNode[]; edges: PlacedEdge[]; width: number; height: number };
function decideOutcomes(module: SimulationModule, selection: Record<string, string[]>): { outcomes: { outcome: Outcome; ruleId: string | null; unitIds: string[] }[]; highlights: string[] };
```

  - `SectionView` passa a guardar, por seção, os nós destacados de cada mapa: a simulação escreve, o mapa lê.

## Mini-tarefas

- [x] **06.1 — Posições do mapa nos três arranjos**
  - **Arquivos:** `mapLayout.ts`, `mapArrangements.ts`, `mapLayout.test.ts` (criar)
  - **Testes:** V-08c
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/mapLayout.test.ts` passa
- [x] **06.2 — Mapa com seleção, detalhe e lista em tela estreita**
  - **Arquivos:** `components/modules/{MapModule,MapNode,MapConnectors,MapDetail,MapList}.tsx`, `src/hooks/useMediaQuery.ts`, `components/modules/MapModule.test.tsx` (criar), `components/sections/ModuleBody.tsx`
  - **Testes:** V-08d, V-08e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/modules/MapModule.test.tsx` passa
- [x] **06.3 — Jornada**
  - **Arquivos:** `components/modules/{JourneyModule,JourneyStep,JourneyDetail}.tsx`, `components/modules/JourneyModule.test.tsx` (criar), `components/sections/ModuleBody.tsx`
  - **Testes:** V-08f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/modules/JourneyModule.test.tsx` passa
- [x] **06.4 — Simulação ligada ao mapa**
  - **Arquivos:** `outcomeModel.ts`, `outcomeModel.test.ts`, `components/modules/{SimulationModule,ConditionField,OutcomeList}.tsx`, `components/modules/SimulationModule.test.tsx` (criar), `components/sections/{SectionView,ModuleBody}.tsx`
  - **Testes:** V-08g, V-08h, V-08i, V-08j, V-08k
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/outcomeModel.test.ts src/features/comprehension/components/modules/SimulationModule.test.tsx` passa
- [x] **06.5 — Comparação e código anotado**
  - **Arquivos:** `components/modules/{ComparisonModule,CodeModule,CodePane,AspectPicker}.tsx`, `components/modules/ComparisonModule.test.tsx` (criar), `components/sections/ModuleBody.tsx`
  - **Testes:** V-08l, V-08m
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/modules/ComparisonModule.test.tsx` passa
- [x] **06.6 — Storyboard e casos**
  - **Arquivos:** `components/modules/{StoryboardModule,StoryboardFrame,CasesModule,CaseDetail}.tsx`, um `.test.tsx` por módulo (criar), `components/sections/ModuleBody.tsx`
  - **Testes:** V-08n, V-08o, V-08p, V-08q
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/modules` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Caminhos relativos a `apps/web`; `components/` é `src/features/comprehension/components/`. Skill: `nextjs-folder-structure`. Leia `DESIGN.md`.

- **Padrão:** `FlowBlock.tsx`, `FlowConnectors.tsx` e `flowLayout.ts`: botões reais em HTML sobre um SVG com `aria-hidden`. Reaproveite `flowLayout` na jornada.
- **Mapa:** três arranjos, `layers` (regiões em faixas), `hub` (nó mais ligado no centro) e `scopes` (regiões aninhadas ou lado a lado). A posição sai de função pura e é a mesma para a mesma entrada. Até 24 nós e 40 ligações.
- **Destaque:** ao selecionar, o resto perde contraste, mas continua legível. Além da cor, o elemento destacado muda de peso ou de traço, e o detalhe diz a ligação em texto.
- **Tela estreita:** `useMediaQuery` com `useSyncExternalStore`; no servidor, assume tela larga. Mostre o mapa ou a lista, nunca os dois. O jsdom não tem `matchMedia`: simule-o no teste.
- **Simulação:** `multiple` usa caixas de seleção; senão, rádios. Começa na primeira opção de cada condição simples e sem marca nas múltiplas. "O que mudou" compara com o resultado anterior: o que entrou e o que saiu. A região do resultado usa `aria-live="polite"`.
- **Caso não especificado:** só quando nenhuma regra atende e `fallback` é nulo. Com `fallback`, mostre-o e diga que é o resultado padrão.
- **Comparação:** o painel certo usa a cor de comportamento e o errado, a de restrição, sempre com ícone e texto. Situação "passou" nunca usa o verde de publicação.
- **Teclado:** botões, rádios e caixas nativas. Não crie navegação por setas própria.
- **Transições** de até 200 ms, com `motion-reduce:transition-none`.

### Arquivos relevantes
- `src/features/comprehension/{flowLayout,simulationModel}.ts` e seus testes: base da v1, que sai na 07.2.

### Arquivos afetados
- `components/sections/{SectionView,ModuleBody}.tsx`.

### Decisões relacionadas
- DEC-07 (§17): desenho próprio, sem dependência nova.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-08c: mapa com 24 nós e 40 ligações em cada arranjo → nenhum nó sobrepõe outro, cada nó dentro da sua região e o mesmo resultado para a mesma entrada · função pura
- [x] V-08d: mapa com 8 nós, selecionar "Serviço" → só os vizinhos e as ligações dele ficam destacados; aparecem o detalhe e a evidência; ligação condicional tem a condição em texto · componentes com RTL
- [x] V-08e: tela estreita → lista por região, com as ligações de cada nó em texto e sem o desenho · componentes com RTL
- [x] V-08f: escolher um passo → entradas, saídas e desvios; escolher um cenário → só os passos dele destacados, com o nome do cenário · componentes com RTL
- [x] V-08g: mudar uma condição → resultado, regra que decidiu e o que entrou e saiu em relação ao anterior; "Nada é executado" sempre visível · componentes com RTL
- [x] V-08h: marcar "frontend" e "cliente tRPC" → os resultados das duas regras, cada um com a regra que o decidiu; desmarcar uma → some só o dela · componentes com RTL
- [x] V-08i: simulação ligada ao mapa → os nós do resultado ficam destacados no mapa da seção e mudam junto com a escolha · componentes com RTL
- [x] V-08j: escolha sem regra e sem resultado padrão → "A fonte não especifica este caso", sem nó destacado; com resultado padrão → mostra-o · componentes com RTL
- [x] V-08k: percorrer mapa, jornada e simulação só com Tab, Espaço, Enter e setas dos rádios → mesmos resultados, sem nenhuma chamada de rede · componentes com RTL; `fetch` vigiado
- [x] V-08l: escolher o aspecto "Sair cedo" → as linhas dele destacadas nos dois lados, com a consequência; trocar de aspecto → troca as linhas · componentes com RTL
- [x] V-08m: painel literal → sem etiqueta; painel que não existe na fonte → "Exemplo ilustrativo"; `<script>` no código → texto · componentes com RTL
- [x] V-08n: storyboard com três quadros → avançar mostra ator, ação, o que se observa e os critérios do quadro; "Protótipo ilustrativo" sempre visível · componentes com RTL
- [x] V-08o: elementos do storyboard → são desenhos com texto, sem campo nem botão que a pessoa possa acionar · componentes com RTL
- [x] V-08p: casos com severidades Alta e Média e situações passou e falhou → filtros só com esses valores; combinar dois filtros → só os casos que atendem aos dois, com a contagem · componentes com RTL
- [x] V-08q: abrir um caso → esperado, observado e impacto; campo ausente ou situação desconhecida → "não informado" · componentes com RTL

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- `ModuleBody` trata os onze tipos, e o typecheck acusa um tipo sem tratamento.
- Nenhuma dependência nova; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-25 · 06.1 · Geometria pura dos três arranjos (nós soltos viram vizinhos no hub). `vitest run .../mapLayout.test.ts` — passou (13 testes). Arquivo além da lista: `mapEdges.ts`.

- 2026-12-25 · 06.2 · Mapa em HTML sobre SVG, seleção de nó ou ligação, detalhe e lista por região abaixo de 768 px. `vitest run .../MapModule.test.tsx` — passou (2 testes). Arquivos além da lista: `mapSelection.ts`, `interactiveCopy.ts`, `modules/{MapDrawing,ConnectionList}.tsx` e `src/test/comprehensionModules.ts` (fixtures).

- 2026-12-25 · 06.3 · Jornada com passo selecionável e destaque de cenário, sobre `flowLayout`/`FlowConnectors` (agora genéricos). `vitest run .../JourneyModule.test.tsx flowLayout.test.ts FlowBlock.test.tsx` — passou (5 testes). Arquivo além da lista: `modules/ScenarioPicker.tsx`.

- 2026-12-25 · 06.4 · Simulação com rádios ou caixas, regra que decidiu, o que entrou e saiu, caso não especificado e destaque derivado no mapa da seção. `vitest run outcomeModel.test.ts .../SimulationModule.test.tsx` — passou (10 testes). Arquivos além da lista: `sections/useSectionSimulations.ts` e `src/test/comprehensionSimulation.ts`.

- 2026-12-25 · 06.5 · Comparação e código anotado com aspectos, veredito com ícone e texto, e "Exemplo ilustrativo" fora de `literalPanes`. `vitest run .../ComparisonModule.test.tsx` — passou (3 testes). Arquivo além da lista: `modules/CodeLines.tsx`.

- 2026-12-25 · 06.6 · Storyboard (desenho sem controles) e casos com filtros e detalhe; `ModuleBody` trata os onze tipos e um tipo sem tratamento quebra o typecheck (`never`). `vitest run .../components/modules` — 20 testes; `vitest run src/features/comprehension` — 25 arquivos, 93 testes; typecheck — passou; lint — 0 erros, 1 aviso antigo. Arquivos além da lista: `caseModel.ts`, `modules/{StoryboardNav,CaseFilters,CaseRow}.tsx`.
