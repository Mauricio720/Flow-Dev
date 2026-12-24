---
status: completed
title: Visualizador — blocos interativos da experiência
type: frontend
complexity: high
---

# Task 07: Visualizador — blocos interativos da experiência

## Visão geral
Constrói os componentes que mostram uma experiência: visão rápida, texto, tabela, fluxo, simulação, comparação e ilustração, com a natureza e a evidência de cada afirmação. Recebe dados prontos por propriedades; não chama a API e não conhece o menu.

<critical>
- LEIA a spec (`spec.md`), as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-022: visão rápida primeiro e, depois, os blocos na ordem definida para o item.
- REQ-023: ao selecionar um passo de um fluxo, mostrar entradas, saídas, desvios e a evidência.
- REQ-024: ao mudar uma condição, mostrar a consequência e a afirmação que a decide, sem novo uso de IA.
- REQ-025: comparação com dois cenários lado a lado e, onde houver código, anotações por linha.
- REQ-027: toda simulação traz o aviso "Nada é executado".
- REQ-030 (tela): cada afirmação mostra a sua natureza da tabela 7.3.
- REQ-052: legenda "Ilustração gerada por IA. Não é fonte." e texto alternativo.
- NFR-05: teclado, foco visível e equivalente em texto; nada depende só de cor.
- B-08 (tela): conteúdo da IA e trechos entram como texto.

## Interfaces
- **Consome (task 01):** tipos `ExperienceContent`, `ExperienceReport`, `Unit` e `Block`, exportados por `@flow-dev/api`.
- **Produz**, em `apps/web/src/features/comprehension/`:

```ts
type IllustrationSlot = { key: string; imageUrl: string | null; altText: string | null; status: "ready" | "preparing" | "failed"; reasonText: string | null };
type ExperienceBlocksProps = { content: ExperienceContent; report: ExperienceReport; illustrations: IllustrationSlot[]; onOpenSource: (unitId: string, evidenceIndex: number) => void; onRedoIllustration: (key: string) => void };
function ExperienceBlocks(props: ExperienceBlocksProps): JSX.Element;
function decideOutcome(block: SimulationBlock, selection: Record<string, string>): { outcome: Outcome; ruleId: string | null; unitIds: string[] };
```

  - Fixture `apps/web/src/test/comprehension.ts` com uma experiência completa, reaproveitada na task 08.

## Mini-tarefas

- [x] **07.1 — Ordem dos blocos, afirmações, texto e tabela**
  - **Arquivos:** `experienceContract.ts`, `experienceCopy.ts`, `components/ExperienceBlocks.tsx`, `UnitEvidence.tsx`, `TextBlock.tsx`, `TableBlock.tsx`, `components/ExperienceBlocks.test.tsx`; `apps/web/src/test/comprehension.ts` (criar)
  - **Testes:** V-10a, V-10b, V-10c
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/ExperienceBlocks.test.tsx` passa
- [x] **07.2 — Simulação**
  - **Arquivos:** `simulationModel.ts`, `simulationModel.test.ts`, `components/SimulationBlock.tsx`, `SimulationBlock.test.tsx` (criar)
  - **Testes:** V-10d, V-10e, V-10f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/simulationModel.test.ts src/features/comprehension/components/SimulationBlock.test.tsx` passa
- [x] **07.3 — Fluxo em níveis, com passo selecionável**
  - **Arquivos:** `flowLayout.ts`, `flowLayout.test.ts`, `components/FlowBlock.tsx`, `FlowStepDetail.tsx`, `FlowBlock.test.tsx` (criar)
  - **Testes:** V-10g, V-10h, V-10i
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/flowLayout.test.ts src/features/comprehension/components/FlowBlock.test.tsx` passa
- [x] **07.4 — Comparação com código anotado e ilustração**
  - **Arquivos:** `components/ComparisonBlock.tsx`, `AnnotatedCode.tsx`, `ComparisonBlock.test.tsx`, `IllustrationBlock.tsx`, `IllustrationBlock.test.tsx` (criar)
  - **Testes:** V-10j, V-10k, V-10l
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Caminhos curtos são relativos a `apps/web/src/features/comprehension`. Skill: `nextjs-folder-structure`. Leia antes `apps/web/AGENTS.md`, `apps/web/DESIGN.md` e o guia do Next em `node_modules/next/dist/docs/`.

- **Dependência:** esta pasta não importa nada de `features/skill-human` nem de `features/issues`.
- **Ordem:** blocos `overview` primeiro; os demais na ordem em que vieram.
- **Afirmação:** natureza em texto ("Na fonte", "Interpretação", "Inferência", "Exemplo hipotético", "Não definido"), força quando houver e um botão "Ver na fonte" por evidência.
- **Simulação:** cada condição é um grupo de opções nativo (`fieldset` e `radio`), com a primeira opção marcada. O resultado fica em uma região `aria-live="polite"`. Vale a primeira regra cujas condições batem; sem nenhuma, vale `fallback`.
- **Fluxo:** passos em lista ordenada de botões com `aria-pressed`, posicionados em níveis, e ligações em SVG `aria-hidden`. Os desvios do passo aparecem em texto no detalhe ("Se … → …"), então o SVG não traz informação exclusiva. Ciclos são permitidos: o nível de cada nó sai do primeiro caminho que o alcança.
- **Comparação:** o veredito é escrito ("Certo", "Errado"). Em tela estreita os cenários ficam um sobre o outro. A nota da linha fica ligada a ela por `aria-describedby`.
- **Cores:** as lanes do `DESIGN.md` identificam fonte ou etapa e o verde é publicação. Use neutros, peso e forma nestes blocos.
- Ícones de `src/components/icons.tsx`.

### Arquivos relevantes
- `apps/web/src/components/tasks/Graph.tsx`: linguagem de trilhos e célula de 24px.
- `apps/web/src/features/issues/assigned-work/components/QuestionOption.tsx`: opções acessíveis.
- `apps/web/src/test/`: fixtures existentes.

### Arquivos afetados
- Nenhum existente muda.

### Decisões relacionadas
- DEC-02 e DEC-08 (§17).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-10a: blocos na ordem fluxo, visão rápida, tabela → a tela mostra visão rápida, fluxo, tabela · componente com RTL
- [x] V-10b: uma afirmação de cada natureza → cada uma com o rótulo da 7.3; "Exemplo hipotético" e "Não definido" não têm "Ver na fonte" · componente com RTL
- [x] V-10c: texto da IA com `<script>` e `<img onerror>` → aparece como texto e não cria elemento · componente com RTL
- [x] V-10d: duas regras batem com a seleção → vale a primeira, com as suas afirmações · função pública
- [x] V-10e: nenhuma regra bate → vale `fallback` · função pública
- [x] V-10f: marcar "há tasks pendentes" e "sem pedido de revisão parcial" pelo teclado → "a revisão é interrompida", a afirmação que decide e o aviso "Nada é executado", sem chamada à API · componente com RTL
- [x] V-10g: fluxo com ramificação e retorno a um passo anterior → cada nó tem um nível só e a função termina · função pública
- [x] V-10h: Tab até um passo e Enter → entradas, saídas, desvios em texto e evidência do passo; o passo fica marcado como selecionado · componente com RTL
- [x] V-10i: "Ver na fonte" dentro do passo → chama `onOpenSource` com a afirmação e a evidência certas · componente com RTL
- [x] V-10j: comparação com código → os dois cenários com veredito escrito, e cada nota junto da sua linha · componente com RTL
- [x] V-10k: comparação sem código → mostra os textos, sem bloco de código vazio · componente com RTL
- [x] V-10l: ilustração pronta → imagem com texto alternativo, a legenda fixa e "Gerar outra"; em preparação → "Em preparação"; com falha → descrição em texto, motivo e "Tentar de novo" · componente com RTL

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Nenhuma dependência nova em `apps/web/package.json`; nenhum `dangerouslySetInnerHTML` na pasta.
- `typecheck` e `lint` do web sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-24 · 07.1 · contrato, textos, ordem dos blocos, afirmações, texto e tabela. `… ExperienceBlocks.test.tsx`: 3/3.
- 2026-12-24 · 07.2 · simulação. `… simulationModel.test.ts SimulationBlock.test.tsx`: 3/3.
- 2026-12-24 · 07.3 · fluxo em níveis com ligações ortogonais e detalhe do passo. `… flowLayout.test.ts FlowBlock.test.tsx`: 4/4.
- 2026-12-24 · 07.4 · comparação, código anotado e ilustração. `pnpm --dir apps/web exec vitest run src/features/comprehension`: 15/15; `typecheck` e `lint` sem erros (1 aviso que já existia). Arquivos além dos listados, por causa do limite de tamanho: `unitLookup.ts`, `components/BlockBody.tsx` e `FlowConnectors.tsx`.
