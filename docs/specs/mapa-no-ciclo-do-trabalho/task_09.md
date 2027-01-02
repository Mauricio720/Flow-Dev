---
status: completed
title: Telas de ligações, histórico e contexto enviado
type: frontend
complexity: medium
---

# Task 09: Telas de ligações, histórico e contexto enviado

## Visão geral
No inspetor do mapa, mostra e edita skills, rules e specs da entidade e diz qual issue originou cada mudança. Na aba Detalhes do trabalho, mostra o contexto que cada etapa recebeu.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `nextjs-folder-structure` e `trpc-nextjs`; leia `apps/web/PRODUCT.md` e `apps/web/DESIGN.md`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright: os e2e ficam na 11.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-009, REQ-010, REQ-011, REQ-012 e REQ-025 (spec §6), na tela.
- US-02 cen. 1, 3 e 4; US-03 cen. 1 e 2.
- B-14 (spec §8); NFR-03.
- Não muda: canvas e inspetor não editam a estrutura do mapa (§9).

## Interfaces
- **Consome:** `mapGuides.*` (02); `mapContext.byTask` e `mapContext.content` (04); `mapRevisions.taskId` (01).
- **Produz:** seção "Skills, rules e specs" em `EntityDetails`; `MapRevisionItem.issue: { taskId; issueNumber } | null`; seção "Contexto enviado" em `WorkDetailsTab`.

## Mini-tarefas

- [x] **09.1 — Ligações no inspetor**
  - **Arquivos:** `apps/web/src/features/application-map/components/inspector/{EntityGuides.tsx,EntityGuides.test.tsx}` (criar), `src/features/application-map/components/inspector/{EntityDetails.tsx,inspectorCopy.ts}`, `apps/web/src/features/application-map/hooks/useEntityGuides.ts` (criar)
  - **Testes:** V-12j, V-12k, V-12l
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/components/inspector/EntityGuides.test.tsx src/features/application-map/components/inspector/MapInspector.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** espelhe `ItemIssues.tsx` e `useItemIssues.ts`.
- [x] **09.2 — Busca e escolha de documentos**
  - **Arquivos:** `apps/web/src/features/application-map/components/inspector/{GuidePicker.tsx,GuidePicker.test.tsx}` (criar), `EntityGuides.tsx`, `apps/web/src/features/application-map/hooks/useGuideOptions.ts` (criar)
  - **Testes:** V-12m, V-12n
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/components/inspector/GuidePicker.test.tsx src/features/application-map/components/inspector/EntityGuides.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** o comportamento de teclado e de anúncio é o de `map-targets/MapSearch.tsx`.
- [x] **09.3 — Issue no histórico do item**
  - **Arquivos:** `packages/api/src/infra/database/dao/application-map/mapHistoryRead.ts`, `src/application/database/dao/mapReadDao.ts`, `packages/api/test/application-map-history.test.ts`, `apps/web/src/features/application-map/components/inspector/{RevisionChange,ItemHistory}.tsx`, `MapInspector.test.tsx`
  - **Testes:** V-09s, V-12o
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-history.test.ts` e `pnpm --dir apps/web exec vitest run src/features/application-map/components/inspector/MapInspector.test.tsx` passam; `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
- [x] **09.4 — Contexto enviado em Detalhes**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/{WorkMapContext.tsx,WorkMapContext.test.tsx}`, `src/features/issues/assigned-work/hooks/useWorkMapContext.ts`, `src/features/issues/assigned-work/mapContextCopy.ts` (criar), `src/features/issues/assigned-work/components/WorkDetailsTab.tsx`
  - **Testes:** V-12p, V-12q, V-12r
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/WorkMapContext.test.tsx src/features/issues/assigned-work/components/WorkMapLinks.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** mostre o texto como texto, sem interpretar marcação vinda do mapa.

## Detalhes de implementação
- Em issue sem vínculo e sem contexto, a seção "Contexto enviado" não aparece.
- Textos em português; reaproveite botões, campos e caixas do `DESIGN.md`.

### Arquivos relevantes
- `apps/web/src/features/application-map/hooks/useItemHistory.ts`
- `apps/web/src/features/issues/assigned-work/components/WorkMapLinks.tsx`

### Arquivos afetados
- Os listados em cada mini-tarefa; os marcados com "(criar)" são novos.

### Decisões relacionadas
- DEC-03 e DEC-04 (spec §17)

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-12j: entidade com ligações → tipo, nome, caminho, autoria e data; sem ligações → texto de vazio · componente; cliente dublado
- [x] V-12k: `canEdit` falso → lista sem "Ligar" nem "Tirar"; tirar → chamada certa e lista atualizada · componente; cliente dublado
- [x] V-12l: carregando, e falha com "Tentar de novo" → o resto do inspetor continua visível · componente; cliente dublado
- [x] V-12m: buscar "code" e escolher "code-standards" só pelo teclado → ligada, com a quantidade de resultados e o resultado anunciados · componente; cliente dublado
- [x] V-12n: sem pasta válida → ligações visíveis, motivo no lugar da busca, e tirar continua disponível; recusa do servidor → motivo anunciado · componente; cliente dublado
- [x] V-09s: revisão gravada com `task_id` → histórico com o número da issue; sem issue ou com issue excluída → nulo · DAO + Postgres
- [x] V-12o: revisão com issue → "#12" com link para o trabalho, ao lado da autoria; sem issue → como hoje · componente; cliente dublado
- [x] V-12p: versão 1 entregue ao planejamento e à spec → versão, as duas etapas, datas e, ao abrir, o texto · componente; cliente dublado
- [x] V-12q: entrega com ligação ausente → "não encontrado nesta pasta" com o nome, só naquela etapa · componente; cliente dublado
- [x] V-12r: sem contexto enviado → texto de vazio; falha → erro com "Tentar de novo" e o resto de Detalhes intacto · componente; cliente dublado

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- Quem só lê vê as mesmas informações, sem as ações.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2027-01-01 — 09.1: seção "Skills, rules e specs" no inspetor (`EntityGuides`, `useEntityGuides`). `EntityGuides.test.tsx` e `MapInspector.test.tsx` → passaram.
- 2027-01-01 — 09.2: busca e escolha (`GuidePicker`, `useGuideOptions`). `GuidePicker.test.tsx` → passou.
- 2027-01-01 — 09.3: `issue` no histórico. `application-map-history.test.ts` (integração) → 2 passaram; `MapInspector.test.tsx` → passou.
- 2027-01-01 — 09.4: "Contexto enviado" em Detalhes. `WorkMapContext.test.tsx` e `WorkMapLinks.test.tsx` → passaram; typecheck API/web e lint web → sem erros.
- Desvio: `apps/web/src/test/setup.ts` e `MapInspector.tsx` também mudaram (dublês dos routers novos e repasse de `projectId`).

