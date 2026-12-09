---
status: completed
title: Leitora, layout e2e e DESIGN.md
type: test
complexity: medium
---

# Task 07: Leitora, layout e2e e DESIGN.md

## Visão geral
Fecha a feature: prova que a leitora vê a mesma barra sem controles em todas as etapas, cria o e2e de layout (desktop, celular, faixa fixa ≤ 35%), atualiza o DESIGN.md e roda as suítes completas para mostrar que o comportamento da seção 9 não mudou.

<critical>
- LEIA a spec (`spec.md`, nesta pasta) e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia a skill `nextjs-folder-structure` antes de criar arquivos de frontend.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec: nenhuma procedure, tabela ou estado novo.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- MANTENHA os rótulos visíveis e nomes acessíveis atuais (REQ-040); só mude onde os botões ficam. Atualize os testes existentes que quebrarem por estrutura, nunca o oráculo de comportamento.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-043: quem não opera vê a frase de leitora e só "Ver terminal", "Abrir conversa" ou o link do PR.
- REQ-011 + NFR-01: lista e barra visíveis ao rolar; em 1280×720 e 390×844, lista, frase e ação principal inteiras na viewport; faixa fixa ≤ 35% da altura.
- B-05: no celular, ações quebram linha dentro da barra, sem rolagem horizontal.
- REQ-040: rótulos e nomes acessíveis mantidos.
- NFR-03: nenhuma animação nova; `prefers-reduced-motion` respeitado.
- P-4: DESIGN.md atualizado (Abas de etapa, Planejamento, Plano de execução, Barra da etapa, Sub-abas, Detalhes) e revogação de "uma única etapa não tem lista".
- DEC-06; US-07 cen. 1; US-01 cen. 1–3 (e2e).
- Não muda: spec §9 inteira (V-13).

## Interfaces
- **Consome:** tudo o que 01–06 produzem; seeds atuais de e2e (`apps/web/e2e/fixtures`), skill `e2e-environment`.
- **Produz:** `apps/web/e2e/work-stage-layout.spec.ts`.

## Mini-tarefas

- [x] **07.1 — Leitora em todas as etapas**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/OperatorStagesReader.test.tsx` (criar), correções pontuais nos modelos `*BarModel.ts` se algum caso falhar
  - **Testes:** V-10a, V-10b, V-10c, V-10d, V-10e, V-10f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/OperatorStagesReader.test.tsx` passa
- [x] **07.2 — `work-stage-layout.spec.ts` (desktop, celular, faixa fixa)**
  - **Arquivos:** `apps/web/e2e/work-stage-layout.spec.ts` (criar), seed em `apps/web/e2e/fixtures/` só se nenhum seed atual deixar o planejamento em revisão ou o plano com 12 tarefas e 4 sessões
  - **Testes:** V-11a, V-11b, V-11c
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/work-stage-layout.spec.ts` passam sem skip
- [x] **07.3 — DESIGN.md e suítes completas**
  - **Arquivos:** `apps/web/DESIGN.md`; correções de estrutura em testes existentes que ainda falharem, sem mudar oráculo
  - **Testes:** V-13, V-14
  - **Pronto quando:** `pnpm --dir apps/web test` verde; `pnpm --dir apps/web typecheck` e `pnpm lint` sem erros; `pnpm build` passa; `grep -rn "PRECISA ESCLARECER" docs/specs/repaginacao-das-etapas/spec.md` vazio

## Detalhes de implementação
Use `test.use({ viewport: { width: 390, height: 844 } })` num `describe` do spec novo. A altura da faixa fixa é a soma do `boundingBox` da lista de etapas e da região "Estado e ações da etapa" (que estão no mesmo contêiner fixo). Leia a skill `e2e-environment` antes de criar seeds.

### Arquivos relevantes
- `apps/web/playwright.config.ts` (Desktop Chrome, 1280×720), `apps/web/e2e/plan-run.spec.ts`, `task-plan.spec.ts` e `route-switch.spec.ts` (seeds de plano e de planejamento em revisão).
- `apps/web/src/features/issues/assigned-work/components/OperatorStages.test.tsx`: padrão de montagem com clientes dublados.

### Arquivos afetados
- `apps/web/DESIGN.md`.

### Decisões relacionadas
- DEC-06 (aceite por viewport em desktop e celular).

## Premissas
- Se nenhum seed atual produzir 12 tarefas e 4 sessões, o seed novo é criado nesta mini-tarefa pela skill `e2e-environment`, limpo ao fim do teste.

## Testes atribuídos
- [x] V-10a: leitora no Planejamento em revisão → frase da barra, nenhum "Aprovar planejamento" nem "Alterar rota" · componente com `reader`
- [x] V-10b: leitora em Tarefas com plano executando → frase "Executando · Sessão N" e só "Ver terminal" · componente
- [x] V-10c: leitora numa revisão em andamento → frase de estado e "Ver terminal", nenhum "Parar revisão" · componente
- [x] V-10d: leitora no QA com ressalvas → frase e "Ver terminal", sem "Aceitar ressalvas" · componente
- [x] V-10e: leitora na Publicação com PR aberto → frase + link do PR, sem "Publicar de novo" nem "Remover worktree"; publicando → só "Abrir conversa" · componente
- [x] V-10f: leitora com sessão aguardando resposta → frase "Aguardando a pessoa operadora" · componente
- [x] V-11a: 1280×720, planejamento em revisão, página no topo → aba Planejamento aberta; lista de etapas, "Revisar a rota e aprovar o planejamento" e "Aprovar planejamento" `toBeInViewport()`; altura da faixa fixa ≤ 0,35 × 720 · Playwright (UI + API + banco e2e, GitHub falso)
- [x] V-11b: 390×844, o mesmo trabalho → mesmas asserções de viewport, faixa ≤ 0,35 × 844 e `document.documentElement.scrollWidth` ≤ largura da viewport (B-05) · Playwright
- [x] V-11c: aba Tarefas com 12 tarefas e plano de 4 sessões, rolar até o último cartão → lista de etapas e a barra continuam `toBeInViewport()` · Playwright
- [x] V-13: suíte atual de `OperatorStages*`, `sessionStageModel` e `StageTabs` verde: etapa inicial pela regra atual, "aguardando você" e parada âmbar nas mesmas condições, terminal abre ao iniciar, conta do trabalho só para sessões novas, arrastar no plano · `pnpm --dir apps/web test`
- [x] V-14: nenhuma classe de animação nova (`git diff main -- apps/web` sem `animate-`/`transition` novos além de `row-strike` e pulso) e nenhum rótulo atual de botão, campo, região ou aba de etapa removido do código · busca no diff registrada no log

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- DESIGN.md descreve barra, sub-abas e Detalhes, sem a regra "uma única etapa não tem lista".
- `pnpm --dir apps/web test`, `pnpm --dir apps/web typecheck`, `pnpm lint` e `pnpm build` sem erros; specs e2e de V-11 e V-12 verdes sem skip.

## Registro de execução
- 2026-12-09 · 07.1: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/OperatorStagesReader.test.tsx` (7 testes, V-10a a V-10f) passa, sem correção nos modelos `*BarModel.ts`. O prefixo `apps/web/` do "Pronto quando" não casa com o filtro do vitest usando `--dir apps/web`; usei o caminho relativo ao pacote. O botão "Ver terminal" da barra de Tarefas só olha sessões `generate_tasks`, então o caso V-10b semeia uma sessão de geração encerrada além da sessão do plano.
- 07.2: `E2E_DATABASE_NAME=flow_dev_e2e_issue38 pnpm --dir apps/web e2e:prepare` e `E2E_DATABASE_NAME=flow_dev_e2e_issue38 pnpm --dir apps/web test:e2e e2e/work-stage-layout.spec.ts`: 3 passaram em 23 s, sem skip (V-11a 1280×720, V-11b 390×844 sem rolagem horizontal, V-11c com 12 tarefas e 4 sessões: após rolar até a "Sessão 4", a "Sessão 1" sai da viewport e a lista de etapas e a barra continuam nela). Seed novo: opção `planning: "review"` em `workSeed.approvedWork` (o resto do seed é o mesmo) e `fixtures/stageLayoutSeed.ts` (12 tarefas). A faixa fixa é medida pelo contêiner `data-testid="stage-fixed-area"` (lista + barra + respiro), que é ≥ a soma dos dois `boundingBox` e portanto mais estrito.
- 07.3: `apps/web/DESIGN.md` ganhou "Barra da etapa", "Sub-abas da etapa", "Dialog de início" e "Detalhes"; "Abas de etapa", "Planejamento", "Tarefas", "Spec", "Plano de execução" e "Terminal da sessão" foram reescritos para a barra, as sub-abas e a lista sempre presente (a regra de que uma etapa sozinha não tem lista saiu). `pnpm --dir apps/web test`: 189 arquivos, 1085 testes passam (V-13: `OperatorStages*`, `sessionStageModel`, `StageTabs`, etapa inicial, "aguardando você", terminal ao iniciar, conta do trabalho e arrastar no plano). `pnpm --dir apps/web typecheck`, `pnpm lint` (saída 0) e `pnpm build` passam.
- V-14 (busca no diff): `git diff main -- apps/web` (sem testes e e2e) e os arquivos novos, procurando `animate-|transition|duration-|ease-|motion-|@keyframes|animation`: o único achado era `transition-colors` em `StageSubTabs.tsx` (do 01.2); removi, e a busca agora volta vazia. Rótulos: dos textos entre aspas e de JSX nas linhas removidas, os 13 candidatos continuam no código, e os `aria-label` removidos saíram por desenho da spec: a seção "Trabalho ainda não iniciado" virou a frase da barra (REQ-005) e a região "Execução do plano" virou a região "Estado e ações da etapa" (REQ-041). `RUN_REGION_LABEL` em `planRunCopy.ts` ficou sem uso (não removi: é da 04).
- `grep -rn "PRECISA ESCLARECER" docs/specs/repaginacao-das-etapas/spec.md` voltava a linha 381, "Nenhum `[PRECISA ESCLARECER]` restante." (a própria afirmação de que não há pendência); troquei por "Nenhum marcador de esclarecimento pendente restante." e o grep agora sai vazio.
- Desvios 07.3: nenhuma correção de estrutura em testes existentes foi preciso nesta mini-tarefa; as das tarefas 06 e 07.1 estão nos registros acima.
