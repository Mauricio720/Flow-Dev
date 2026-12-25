---
status: completed
title: Renderer — seções, evidências e módulos de leitura
type: frontend
complexity: high
---

# Task 05: Renderer — seções, evidências e módulos de leitura

## Visão geral
Cria a base da tela nova: seções com arranjo e destaque próprios, painel de evidências, "Tudo o que a fonte diz", "Limites da leitura" e os quatro módulos sem estado ligado (texto, tabela, gráfico e ilustração). Nada entra no produto ainda: a troca é na task 07.

<critical>
- LEIA a spec (`spec.md`), o apêndice `contrato.md`, as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 10.4.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-015: cada módulo mostra a pergunta que responde e, nos interativos, o que se aprende.
- REQ-020, REQ-021 e REQ-022: ordem, arranjo e destaque da composição; abertura só quando definida; aprofundamento recolhido.
- REQ-023 (parte): texto, tabela, gráfico e ilustração.
- REQ-030, REQ-031 e REQ-032: ícone, painel de evidências e marca de interpretação, inferência ou hipótese.
- REQ-033, REQ-034 e REQ-005 (tela): todas as afirmações, limites da leitura e "Confira a força na fonte".
- REQ-053: correspondências da analogia em texto, com ou sem imagem.
- DEC-05, NFR-04 e B-10; US-02 (3).

## Interfaces
- **Consome:** tipos de `contract/` exportados por `@flow-dev/api` (01).
- **Produz**, em `src/features/comprehension/`:

```ts
type ExperienceSectionsProps = {
  content: ExperienceContentV2; report: ExperienceReportV2; files: SourceFile[];
  roles: { id: string; label: string }[]; literalPanes: string[];
  illustrations: IllustrationSlot[]; onRedoIllustration?: (key: string) => void;
};
function ExperienceSections(props: ExperienceSectionsProps): JSX.Element;
type ModuleAccess = { unitsById: Map<string, UnitV2>; doubtfulForce: Set<string>; literalPanes: Set<string>; openEvidence: (title: string, unitIds: string[]) => void };
function EvidenceButton(props: { label: string; unitIds: string[]; access: ModuleAccess }): JSX.Element | null;
const SENSE_CLASS: Record<Sense, { stroke: string; ink: string; wash: string }>;
```

  - `ModuleBody` recebe `{ module, access, section }`. A task 06 acrescenta os outros sete tipos nele.
  - Fixtures v2 em `src/test/comprehensionV2.ts`.

## Mini-tarefas

- [x] **05.1 — Cores de significado**
  - **Arquivos:** `src/app/globals.css`, `DESIGN.md`, `src/features/comprehension/senseTokens.ts`, `senseTokens.test.ts` (criar)
  - **Testes:** V-15a, V-15b
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/senseTokens.test.ts` passa
- [x] **05.2 — Seções, moldura do módulo, texto e tabela**
  - **Arquivos:** `components/ExperienceSections.tsx`, `components/sections/{SectionView,ModuleFrame,ModuleBody}.tsx`, `components/modules/{TextModule,TableModule}.tsx`, `moduleCopy.ts`, `components/ExperienceSections.test.tsx`, `src/test/comprehensionV2.ts` (criar)
  - **Testes:** V-07a, V-07b, V-07c, V-07d, V-07e, V-07f, V-08a
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/ExperienceSections.test.tsx` passa
- [x] **05.3 — Painel de evidências e marcas de natureza**
  - **Arquivos:** `components/evidence/{EvidenceButton,EvidencePanel,EvidenceUnit,BasisMark}.tsx`, `components/evidence/EvidencePanel.test.tsx` (criar), `components/SourceText.tsx` (reaproveitar)
  - **Testes:** V-09a, V-09b, V-09c
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/evidence` passa
- [x] **05.4 — "Tudo o que a fonte diz" e "Limites da leitura"**
  - **Arquivos:** `components/limits/{AllUnits,ReadingLimits,DiscardedModules}.tsx`, `moduleUnits.ts`, `components/limits/ReadingLimits.test.tsx` (criar)
  - **Testes:** V-09d, V-09e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/limits` passa
- [x] **05.5 — Gráfico e ilustração**
  - **Arquivos:** `components/modules/{ChartModule,IllustrationModule}.tsx`, `components/modules/ChartModule.test.tsx`, `components/modules/IllustrationModule.test.tsx` (criar)
  - **Testes:** V-08b, V-09f, V-09g
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/modules` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Caminhos relativos a `apps/web`; `components/` é `src/features/comprehension/components/`. Skill: `nextjs-folder-structure`. Leia `PRODUCT.md` e `DESIGN.md`.

- **Cores:** os valores do apêndice §8, em `:root`, no bloco escuro e em `@theme inline`, como as `--lane-*`. Em `DESIGN.md`, "The Sense Hue Is Meaning Rule" entra em Named Rules na mesma mudança: o `AGENTS.md` do pacote proíbe cor nova sem isso.
- **Largura:** a seção ocupa a largura disponível, até 1.440 px; texto corrido, até 65 caracteres. `split` e `columns` viram uma coluna em tela estreita. A página nunca rola na horizontal: tabela e código rolam na própria moldura.
- **Título e pergunta:** seção com `h2`, módulo com `h3`. Módulo com `questionId` nulo, vindo da v1, não mostra pergunta.
- **Aprofundamento:** `details` nativo, recolhido, com o título do módulo no `summary`.
- **Evidência:** um `Sheet` só para a experiência inteira. Ele lista as afirmações e, em "Ver na fonte", mostra o arquivo com o trecho em `<mark>`, com Voltar. Use `report.locations`; o caminho do arquivo fica no título. Ícone com nome acessível "Evidências de <título>".
- **Sem repetição:** nenhum módulo lista cartões de afirmação embaixo de si. É o problema que a spec descreve.
- **Fora dos módulos:** `moduleUnits.ts` junta as afirmações citadas em qualquer nível. A frase é "6 afirmações não aparecem na explicação acima", com o singular correto.
- **Motivos em português:** um texto por motivo da tabela §5.
- **Gráfico:** HTML e SVG, com valor, unidade, total e origem em texto. Sem dependência nova.
- **Ilustração:** adapte `IllustrationBlock.tsx`; sem `onRedoIllustration`, não há botão.

### Arquivos relevantes
- `src/features/comprehension/components/{SourceViewer,IllustrationBlock,FidelityReport,UnitEvidence}.tsx`: comportamento a preservar.
- `src/components/icons.tsx`: ícones do projeto (traço 1.75).
- As imagens da Issue são referência de linguagem visual, não de textos nem de menus.

### Arquivos afetados
- `src/app/globals.css`, `DESIGN.md`.

### Decisões relacionadas
- DEC-05 e DEC-07 (§17).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-15a: cada par da tabela §8 nos dois temas, sobre `raised`, `surface`, `ground` e o próprio fundo → tinta com pelo menos 4,5:1 e traço com pelo menos 3:1 · valores lidos de `globals.css`
- [x] V-15b: arquivos da feature → nenhum uso de `merge`, das lanes ou das cores de label · arquivos reais
- [x] V-07a: três seções com `wide`, `split` e `columns` → aparecem na ordem recebida, cada uma com seu arranjo e o módulo `lead` em destaque · componentes com RTL
- [x] V-07b: composição sem abertura → nenhuma abertura; com abertura → só na primeira seção · componentes com RTL
- [x] V-07c: módulo de aprofundamento → recolhido, com o título visível, e abre por teclado · componentes com RTL
- [x] V-07d: módulo de tabela e módulo com aprendizado → os dois mostram a pergunta; só o segundo mostra o que se aprende · componentes com RTL
- [x] V-07e: composição só com um texto → um título e o texto, sem controles, abertura nem imagem · componentes com RTL
- [x] V-07f: `<script>` e Markdown em título, texto e célula → aparecem como texto, sem criar elementos · componentes com RTL
- [x] V-08a: tabela com situações → filtro só com as situações presentes; filtrar deixa as linhas dela; célula sem situação → "não informado"; sem nenhuma situação → sem filtro · componentes com RTL
- [x] V-08b: gráfico com três pontos e total → cada valor, unidade, total e botão de evidência em texto, sem depender do desenho · componentes com RTL
- [x] V-09a: elemento com 3 afirmações → o ícone abre o painel com as 3, cada uma com natureza, força, condições e exceções; uma com força duvidosa traz "Confira a força na fonte" · componentes com RTL
- [x] V-09b: afirmação cujo trecho está em `apps/web/AGENTS.md`, com a mesma frase no `AGENTS.md` da raiz → o painel abre `apps/web/AGENTS.md` com o trecho destacado; Esc devolve o foco ao ícone · componentes com RTL
- [x] V-09c: elementos apoiados em interpretação, inferência e hipótese → a marca aparece sem abrir o painel; elemento só com afirmação da fonte → sem marca · componentes com RTL
- [x] V-09d: 40 afirmações, 6 fora dos módulos → "6 afirmações não aparecem na explicação acima", e as 6 podem ser lidas · componentes com RTL
- [x] V-09e: gráfico descartado, 2 afirmações descartadas, seção e regra não cobertas, papel não encontrado e referência não lida → tudo em "Limites da leitura", cada item com o motivo · componentes com RTL
- [x] V-09f: ilustração sem imagem, por falha → analogia em texto, correspondências com evidência, motivo e Tentar de novo · componentes com RTL
- [x] V-09g: ilustração pronta → imagem com texto alternativo, legenda "Ilustração gerada por IA. Não é fonte." e correspondências; sem ação de refazer → sem botão · componentes com RTL

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- A tela atual do Skill Human não mudou.
- Nenhuma dependência nova; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-25 · 05.1 · Tokens sense-* nos dois temas e no @theme, regra no DESIGN.md e SENSE_CLASS. `pnpm --dir apps/web exec vitest run src/features/comprehension/senseTokens.test.ts` — passou (11 testes). Desvio prévio, fora dos arquivos da tarefa: o contrato das tasks 01/02/04 divergia da §15 (plano sem `typicalMistake`/`difficulty`/`learns`/`assumptions`, `opening` como texto e arranjo `stack`), o que impedia REQ-015, REQ-020/021 e V-07. Alinhei `contract/{plan,content}.ts`, `composition/{checkPlan,assembleSections}.ts` (`no_learning` agora usa `learns`, não regex sobre `why`), `convertLegacyExperience.ts`, `composing.md` e os testes. `vitest run` do núcleo, pipeline, gateway e instruções — 88 testes; `comprehension-example-command` — 4; typecheck da API — passou. O exemplo `rule-code-standards` gravado na 04.5 ficou no formato antigo: a 09.1 precisa gerá-lo de novo, e o esquema novo ainda não passou pela CLI real.

- 2026-12-25 · 05.2 · Seções, moldura, abertura, texto e tabela com filtro por situação. `vitest run .../ExperienceSections.test.tsx` — passou (9 testes). Arquivos além da lista: `moduleContract.ts`, `tableSituations.ts`, `modules/{StateBadge,StateFilter,TableRow}.tsx`, `sections/Opening.tsx` (limite de 100 linhas) e `unitLookup.ts` (`unitsOf` genérico). `ModuleAccess` ganhou `questionsById`, `illustrations` e `onRedoIllustration`. V-07c: o jsdom não ativa `summary` por teclado; o teste prova o foco por Tab e a abertura pela ativação, e a tecla fica para o e2e da 10.

- 2026-12-25 · 05.3 · Painel único em `Sheet`, com lista, fonte com trecho em `<mark>`, Voltar e foco de volta ao ícone; marcas de natureza (inclui "Não definido", pela B-06). `vitest run .../components/evidence` — passou (3 testes). Arquivos além da lista: `useEvidencePanel.ts` e `EvidenceSource.tsx` (limite de 100 linhas).

- 2026-12-25 · 05.4 · "Tudo o que a fonte diz" (as de fora primeiro, marcadas; aberta e sem a frase na leitura parcial) e "Limites da leitura" com um motivo por descarte. `vitest run .../components/limits` — passou (2 testes; 14 com seções e painel). Arquivos além da lista: `limitsCopy.ts`, `limits/{LimitGroup,UncoveredItems}.tsx`. "Limites" também lista `unansweredQuestions` (V-03j), que a REQ-034 não cita.

- 2026-12-25 · 05.5 · Gráfico (HTML e SVG) e ilustração (sem botão quando não há como refazer). `vitest run .../components/modules` — passou (3 testes); `vitest run src/features/comprehension` — 17 arquivos, 59 testes; `pnpm --dir apps/web typecheck` — passou; `pnpm --dir apps/web lint` — 0 erros, 1 aviso antigo em `useConversationScroll.ts`. Arquivos além da lista: `chartModel.ts` e `modules/AnalogyList.tsx`.
