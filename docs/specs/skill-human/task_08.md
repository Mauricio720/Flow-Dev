---
status: completed
title: Painel da experiência e menu Skill Human
type: frontend
complexity: high
---

# Task 08: Painel da experiência e menu Skill Human

## Visão geral
Liga o visualizador à API, com fonte, estados e ações, e cria o menu Skill Human com a lista e a página do item. O painel vive em `features/comprehension` e pode ser usado por qualquer tela do projeto.

<critical>
- LEIA a spec (`spec.md`), as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001: menu "Skill Human" para todo membro do projeto.
- REQ-003, REQ-005, REQ-006 e REQ-007 (tela): dados do item, aviso de outra versão, orientação sem pasta e item sem experiência.
- REQ-013, REQ-014, REQ-015 e REQ-016 (tela): motivo e Tentar de novo, Cancelar, aviso de serviço parado e Gerar de novo.
- REQ-021, REQ-033, REQ-035 e REQ-036 (tela): não encontrado, descartadas, "Não coberto" e referências não lidas.
- REQ-026 (tela): relações com a linha da citação e navegação.
- REQ-031 e REQ-041: "Ver na fonte" abre o arquivo no trecho, no texto que gerou a experiência.
- REQ-040 (tela): "A fonte mudou" e Atualizar.
- REQ-051, REQ-053 e REQ-054 (tela): ilustrações em preparação, com falha e trocadas.
- REQ-062: o painel funciona em outra tela, sem depender do menu.
- B-01, B-02, B-04, B-06, B-08 e B-09 (tela). NFR-05.

## Interfaces
- **Consome (task 05):** `trpc.skillHuman.catalog`, `trpc.comprehension.view`, `generate`, `cancel`, `redoIllustration` e `/api/comprehension-images/<id>`.
- **Consome (task 07):** `ExperienceBlocks`, `IllustrationSlot` e a fixture `src/test/comprehension.ts`.
- **Produz:**
  - `features/comprehension`: `ComprehensionPanel({ projectId, sourceType, sourceRef, initial, renderRelation }: ComprehensionPanelProps)`.
  - `features/skill-human`: `SkillHumanList` e `SkillHumanItem`.
  - `projectSkillHumanPath(projectId)` e `projectSkillHumanItemPath(projectId, itemKey)` em `lib/navigation/projectRoutes.ts`.
  - Seção `"skill-human"` em `ShellSection`.

## Mini-tarefas

- [x] **08.1 — Painel: estados, ações e consulta enquanto há pedido**
  - **Arquivos:** `src/features/comprehension/comprehensionClient.ts`, `comprehensionCopy.ts`, `comprehensionModel.ts`, `hooks/useComprehension.ts`, `components/ComprehensionPanel.tsx`, `ComprehensionActions.tsx`, `RequestNotice.tsx`, `components/ComprehensionPanel.test.tsx` (criar); `src/test/setup.ts`
  - **Testes:** V-11a, V-11b, V-11c, V-11d, V-11e, V-11f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/ComprehensionPanel.test.tsx` passa
- [x] **08.2 — Painel da fonte com o trecho destacado**
  - **Arquivos:** `src/features/comprehension/sourceSegments.ts`, `components/SourceViewer.tsx`, `SourceViewer.test.tsx` (criar), `ComprehensionPanel.tsx`
  - **Testes:** V-11g, V-11h, V-11i
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension/components/SourceViewer.test.tsx` passa
- [x] **08.3 — Fidelidade, relações e ilustrações no painel**
  - **Arquivos:** `src/features/comprehension/components/FidelityReport.tsx`, `RelationList.tsx`, `FidelityReport.test.tsx`, `ComprehensionReuse.test.tsx` (criar), `ComprehensionPanel.tsx`
  - **Testes:** V-11j, V-11k, V-11l, V-08c
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/comprehension` passa
- [x] **08.4 — Menu, rotas e retorno do login**
  - **Arquivos:** `src/lib/navigation/projectRoutes.ts` e `.test.ts`, `src/features/projects/project-shell/components/ShellNav.tsx`, `ProjectShell.test.tsx`, `src/components/icons.tsx`; `src/app/projects/[projectId]/skill-human/page.tsx` e `[itemKey]/page.tsx`, `src/features/skill-human/server/loadSkillHuman.ts` (criar)
  - **Testes:** V-11m, V-11n
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/lib/navigation/projectRoutes.test.ts src/features/projects/project-shell/ProjectShell.test.tsx` passa
- [x] **08.5 — Lista e página do item**
  - **Arquivos:** `src/features/skill-human/skillHumanCopy.ts`, `skillHumanContract.ts`, `components/SkillHumanList.tsx`, `GuideItemRow.tsx`, `CheckoutNotice.tsx`, `SkillHumanItem.tsx`, `index.ts`, `components/SkillHumanList.test.tsx`, `SkillHumanItem.test.tsx` (criar)
  - **Testes:** V-11o, V-11p, V-11q, V-11r, V-11s
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/skill-human` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Caminhos relativos a `apps/web`. Skills: `nextjs-folder-structure` e `trpc-nextjs`. Leia antes `apps/web/AGENTS.md`, `DESIGN.md` e o guia do Next em `node_modules/next/dist/docs/`.

- **Direção:** `features/skill-human` importa de `features/comprehension`, nunca o contrário. O painel não cita skill, rule ou menu.
- **Consulta:** `usePolling` com 3 s enquanto houver pedido de texto ou de ilustração ativo; `null` no resto do tempo. Uma resposta atrasada de um item não pode sobrescrever o item aberto agora.
- **Fonte:** mostrada como texto, com número de linha. O trecho vem de `report.locations` e vai em `<mark>`, com rolagem até ele e foco no painel. A lista de seções "Não coberto" usa o mesmo caminho.
- **Texto certo:** com `outdated`, "Ver na fonte" usa `experience.files`, e não `source.files`.
- **Motivos:** um texto em português para cada um dos oito motivos da §15, e o de `low_fidelity` é "A análise não ficou fiel à fonte".
- **Contagem no singular e no plural:** "1 afirmação descartada", "2 afirmações descartadas".
- **`src/test/setup.ts`:** acrescente `skillHuman` e `comprehension` ao cliente tRPC simulado.
- **Menu:** entre "Issues" e "Configurações", visível a todos. `safeReturnPath` aceita `/skill-human` e `/skill-human/<chave>`.
- **Páginas:** finas, como `work/page.tsx`. A lista chega carregada do servidor.

### Arquivos relevantes
- `src/hooks/usePolling.ts`, `src/features/issues/assigned-work/hooks/usePublicationPolling.ts`: consulta periódica.
- `src/app/projects/[projectId]/work/page.tsx`, `features/issues/assigned-work/server/loadWorkList.ts`: página fina e carga com falha tratada.
- `src/components/ui/sheet.tsx`: painel lateral.

### Arquivos afetados
- `ShellNav.tsx`, `projectRoutes.ts`, `icons.tsx`, `src/test/setup.ts`.

### Decisões relacionadas
- DEC-01, DEC-04, DEC-07 e DEC-08 (§17).

## Premissas
- **Fonte como texto, sem renderizar o Markdown:** o destaque precisa ser do trecho literal. A §18 previa Markdown com DOMPurify "como nos artefatos", mas os artefatos usam escape no `marked`, e o DOMPurify só trata os diagramas. Como nada vira HTML, B-08 fica coberto sem ele. A correção da spec está na task 09.
- **Relações navegáveis pelo consumidor:** o painel recebe `renderRelation`, porque só o menu conhece as rotas dos itens.

## Testes atribuídos
- [x] V-11a: item sem experiência → fonte, relações e "Gerar"; o clique chama `generate` e passa a "Em geração" sem recarregar · painel com RTL, API simulada
- [x] V-11b: pedido na fila → "Cancelar"; em execução → sem "Cancelar"; com `stalledMachine` "notebook" → "O serviço de agentes da máquina notebook pode estar parado" · painel com RTL
- [x] V-11c: cada um dos oito motivos de falha → texto próprio em português e "Tentar de novo" · painel com RTL
- [x] V-11d: `outdated` → experiência anterior, "A fonte mudou" e "Atualizar"; com atualização que falhou → a experiência continua, com o motivo · painel com RTL
- [x] V-11e: `readable: false` → "Gerada em uma versão anterior do Skill Human" e "Gerar de novo" · painel com RTL
- [x] V-11f: pedido ativo → nova consulta a cada 3 s; pedido encerrado → nenhuma; resposta atrasada do item anterior → ignorada · painel com RTL, relógio falso
- [x] V-11g: "Ver na fonte" de um trecho que ocorre duas vezes → o arquivo abre com a primeira ocorrência destacada e o foco no painel da fonte · painel com RTL
- [x] V-11h: experiência desatualizada → o trecho é destacado no texto antigo, que não existe no arquivo atual · painel com RTL
- [x] V-11i: fonte com `<script>` e HTML → aparece como texto, sem criar elemento · componente com RTL
- [x] V-11j: relatório com 2 descartadas, uma seção não coberta, uma referência não lida e um elemento sem trecho → "2 afirmações descartadas", "Não coberto" com link que abre a seção, o motivo da referência e "A análise não encontrou isto na fonte" · painel com RTL
- [x] V-11k: relações nas duas direções → "Cita" e "Citado por", com a linha e acesso por teclado · painel com RTL
- [x] V-11l: ilustrações em preparação → a experiência já pode ser lida; "Gerar outra" chama `redoIllustration` e a imagem atual continua na tela · painel com RTL
- [x] V-08c: painel montado em uma tela qualquer, com um tipo fictício → mostra estados, ações e fonte sem o menu · painel com RTL
- [x] V-11m: membro e administrador → veem "Skill Human"; na página, o menu está marcado como atual · shell com RTL
- [x] V-11n: retorno do login para `/projects/p1/skill-human` e para a página de um item → mantido; com `..` ou segmento a mais → recusado · função pública
- [x] V-11o: lista com um item em cada estado da 7.4 → cada um com nome, descrição, caminhos e o estado em texto; arquivo vazio, que não é texto ou acima do limite → com o motivo · tela com RTL
- [x] V-11p: `checkout_missing` e `checkout_invalid` → motivo próprio e link para Configurações · tela com RTL
- [x] V-11q: projeto sem rules → "Nenhuma rule encontrada" e as pastas onde o Flow Dev procura · tela com RTL
- [x] V-11r: item com outra versão → "Existe outra versão em .claude/skills/x/SKILL.md", com link para ela · tela com RTL
- [x] V-11s: Gerar responde `source_missing` → "Este arquivo não existe mais" e volta para a lista atualizada · tela com RTL

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- `grep -rn "skill-human" apps/web/src/features/comprehension` não encontra nada.
- `typecheck` e `lint` do web sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->
- 2026-12-24 · 08.1 · painel, estados, ações e consulta de 3 s; `useComprehension` dividido com `hooks/useComprehensionView.ts` (limite de linhas); mocks `skillHuman`/`comprehension` em `src/test/setup.ts`; fixture `src/test/comprehensionView.ts` · `vitest run .../ComprehensionPanel.test.tsx`: 7/7
- 2026-12-24 · 08.2 · `sourceSegments.ts`, `SourceViewer`, `SourceText` e `SourceFiles` · `vitest run .../SourceViewer.test.tsx`: passa
- 2026-12-24 · 08.3 · `FidelityReport`, `RelationList`, `ExperiencePanel` · `vitest run src/features/comprehension`: 11 arquivos, 30/30 · desvio: `guideRelations.ts` (task 03) passou a informar o caminho do repositório do arquivo que cita, não o nome dentro da pasta
- 2026-12-24 · 08.4 · menu "Skill Human" (ícone `BookIcon`), rotas da lista e do item, páginas e `loadSkillHuman` · `vitest run projectRoutes.test.ts ProjectShell.test.tsx`: passa · desvio: o import das páginas usa `features/skill-human`, criado junto na 08.5
- 2026-12-24 · 08.5 · lista, item, aviso de pasta e grupo vazio; `GuideItemDetails` e `GuideGroupSection` além dos arquivos listados (limite de linhas); fixture `src/test/skillHuman.ts`; `features/comprehension` passou a exportar `BLOCKED_TEXT` · `vitest run src/features/skill-human` passa; web `typecheck` sem erros; `lint` 0 erros (1 aviso anterior em `useConversationScroll.ts`) · desvio: arquivo ausente redireciona para a lista com `?ausente=1`, que mostra "Este arquivo não existe mais"
