---
status: completed
title: Issues no mapa e itens no trabalho
type: frontend
complexity: medium
---

# Task 08: Issues no mapa e itens no trabalho

## Visão geral
Liga as duas telas: criar a issue leva o item selecionado, o inspetor lista as issues, e o trabalho lista os itens, avisa quando falta vínculo e permite editar.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Leia também `apps/web/AGENTS.md`, `apps/web/DESIGN.md` e a skill `nextjs-folder-structure`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright aqui: os e2e ficam na mini-tarefa 09.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-012: o painel "Criar issue" DEVE mostrar o alvo e a operação antes do envio.
- REQ-023: QUANDO a pessoa abrir um item pela issue, o mapa DEVE abrir no nível certo, com ele selecionado.
- REQ-028: ENQUANTO a importada não tiver vínculo e o mapa tiver itens, o trabalho DEVE mostrar um aviso que não bloqueia.
- B-11 e B-12.
- Telas de REQ-021, REQ-022, REQ-024, REQ-025, REQ-026 e REQ-027, cujo servidor está na tarefa 06; NFR-03 também vale aqui.
- Não muda: a mensagem preenchida pelo mapa e o formulário da tela de Issues (spec §9).

## Interfaces
- **Consome:** `tasks.start` com `mapOrigin` (tarefa 02); router `mapLinks` (06); `MapTargetPicker`, `MapTargetRow` e `OPERATION_LABELS` (07).
- **Produz:** `projectMapItemPath(projectId, levelId, itemId)` em `lib/navigation/projectRoutes.ts`; propriedade `mapOrigin` em `IssueConversation`.

## Mini-tarefas

- [x] **08.1 — Origem no painel "Criar issue"**
  - **Arquivos:** `apps/web/src/features/application-map/adjust/{IssuePanel.tsx,IssuePanel.test.tsx,issueOrigin.ts}`, `components/MapActions.tsx`, `hooks/useMapOverlays.ts`; `apps/web/src/features/issues/issue-composer/components/IssueConversation.tsx`, `hooks/{actionContext,useMessageActions}.ts`
  - **Testes:** V-11a a V-11d
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/adjust src/features/issues/issue-composer/hooks/useTaskActions.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** a origem é capturada ao abrir o painel; mudar a seleção depois não a altera. Ela entra também na chave de envio.
- [x] **08.2 — Item selecionado pelo endereço**
  - **Arquivos:** `apps/web/src/lib/navigation/projectRoutes.ts`, `apps/web/src/app/projects/[projectId]/map/{page,MapRoute}.tsx`, `apps/web/src/app/projects/[projectId]/map/[entityId]/page.tsx`, `apps/web/src/features/application-map/hooks/{useMapSelection,useMapWorkspace}.ts`, `components/{MapScreen.tsx,MapNavigation.test.tsx}`
  - **Testes:** V-11e, V-11f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/components/MapNavigation.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
  - **Nota:** leia em `node_modules/next/dist/docs/` como esta versão do Next entrega `searchParams`.
- [x] **08.3 — Issues do item no inspetor**
  - **Arquivos:** `apps/web/src/features/application-map/components/inspector/{MapInspector.tsx,inspectorCopy.ts}`, `ItemIssues.tsx` e `ItemIssues.test.tsx` (criar), `hooks/useItemIssues.ts` (criar)
  - **Testes:** V-11g, V-11h, V-11i
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/application-map/components/inspector` passa
- [x] **08.4 — Vínculos na aba de detalhes do trabalho**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/WorkDetailsTab.tsx`, `WorkMapLinks.tsx` e `WorkMapLinks.test.tsx` (criar), `hooks/useWorkMapLinks.ts` (criar)
  - **Testes:** V-11j, V-11k, V-11l
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/WorkMapLinks.test.tsx src/features/issues/assigned-work/components/WorkDetailTabs.test.tsx` passa
- [x] **08.5 — Aviso de issue sem vínculo**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/WorkDetail.tsx`, `WorkMapNotice.tsx` e `WorkMapNotice.test.tsx` (criar)
  - **Testes:** V-11m, V-11n
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/WorkMapNotice.test.tsx src/features/issues/assigned-work/components/WorkDetail.test.tsx` passa; `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
- Só entidade ou conexão selecionada vira origem. Conexões agrupadas (`kind: "line"`) e nenhum item seguem sem `mapOrigin`.
- A operação mostrada no painel é a de BR-03. O servidor a recalcula; a tela não a envia.
- `?item=` só escolhe a seleção inicial. Ao navegar pelos níveis, o endereço segue como hoje.
- `SAFE_RETURN_PATTERN` não aceita `?`: quem precisar entrar de novo volta ao nível, sem o item. Não mude o padrão nesta entrega.
- `useWorkMapLinks` é lido uma vez para o aviso e a seção, para que o aviso suma assim que o vínculo é criado.
- O andamento usa os mesmos textos da lista "Em andamento".

### Arquivos relevantes
- `apps/web/src/features/application-map/components/inspector/ItemHistory.tsx` e `hooks/useItemHistory.ts`: lista paginada com erro e "Tentar de novo"
- `apps/web/src/features/issues/assigned-work/components/ActiveRow.tsx`: textos de etapa e situação
- `apps/web/src/features/application-map/mapNavigation.ts`: abrir item no nível certo

### Decisões relacionadas
- DEC-02: a tabela é a fonte das duas telas
- P-04: o aviso aparece só nas issues vindas do GitHub

## Premissas
- Como "só lê" hoje equivale a repositório arquivado, os testes usam `canEdit` falso, sem depender do motivo.

## Testes atribuídos
- [x] V-11a: "Pedidos" (Identificado) selecionado → painel mostra "Pedidos · Alterar", e o envio leva `mapOrigin` · componente, tRPC dublado
- [x] V-11b: conexão "API → Banco" selecionada → painel mostra a conexão e o envio leva `kind` `connection` · componente, tRPC dublado
- [x] V-11c: nenhum item, ou conexões agrupadas → painel sem alvo e envio sem `mapOrigin` · componente, tRPC dublado
- [x] V-11d: pessoa que não é administradora → "Criar issue" não aparece · componente
- [x] V-11e: `?item=` de entidade ou conexão existente → nível aberto com o item selecionado no inspetor · componente
- [x] V-11f: `?item=` inexistente ou removido → nível aberto, nada selecionado, sem erro · componente
- [x] V-11g: item sem issue → "Nenhuma issue ligada a este item" · componente, tRPC dublado
- [x] V-11h: lista → número, título, operação, andamento em texto e link para o trabalho; a página seguinte entra sem apagar a primeira · componente, tRPC dublado
- [x] V-11i: lista falha → erro com "Tentar de novo" e detalhes do item intactos · componente, tRPC dublado
- [x] V-11j: vínculos no trabalho → todos os campos de REQ-021 e link para o item; removido aparece como "Removido", sem link · componente, tRPC dublado
- [x] V-11k: adicionar, alterar e tirar → chamadas certas e lista atualizada; conflito mostra o valor atual; último vínculo mostra a orientação de adicionar outro antes · componente, tRPC dublado
- [x] V-11l: `canEdit` falso → lista sem ações; falha ao carregar → erro com "Tentar de novo" e resto do trabalho disponível · componente, tRPC dublado
- [x] V-11m: importada sem vínculo e mapa com itens → aviso, com as etapas disponíveis; vincular faz o aviso sumir · componente, tRPC dublado
- [x] V-11n: issue do Flow Dev, mapa vazio ou vínculo existente → sem aviso; `canEdit` falso → aviso sem ação · componente, tRPC dublado

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->

- 2027-01-01 · 08.1: painel "Criar issue" mostra o alvo e envia `mapOrigin`, que entra na chave de envio. `vitest run src/features/application-map/adjust src/features/issues/issue-composer/hooks/useTaskActions.test.tsx` → 28 passaram; `typecheck` sem erros; `lint` sem erros (1 aviso antigo). Desvios: `adjust/IssueOrigin.test.tsx` (casos V-11a–c em arquivo próprio) e `adjust/adjustCopy.ts`; `TaskStage.tsx` e `AuthorStage.tsx` repassam `mapOrigin` ao contexto de envio.
- 2027-01-01 · 08.2: `projectMapItemPath` e seleção inicial por `?item=`. `vitest run MapNavigation.test.tsx` (e `FigureMoves.test.tsx`, que usa o hook) → passaram; `typecheck` sem erros; `lint` sem erros (1 aviso antigo). Desvio: opção `itemId` em `src/test/mapScreen.tsx`.
- 2027-01-01 · 08.3: inspetor mostra as issues do item (`ItemIssues` e `useItemIssues`). `vitest run src/features/application-map/components src/features/application-map/adjust` → 58 passaram; `typecheck` sem erros; `lint` sem erros (1 aviso antigo). Desvios: `observedBadge` em `assigned-work/workProgress.ts`; mock de `mapLinks` em `src/test/setup.ts`.
- 2027-01-01 · 08.4: seção "Itens do mapa" na aba de detalhes, lida uma vez no `WorkDetail` e compartilhada por contexto. `vitest run WorkMapLinks.test.tsx WorkDetailTabs.test.tsx WorkDetail.test.tsx` → 19 passaram. Desvios: arquivos extras para respeitar o limite de linhas (`WorkMapLinkItem.tsx`, `WorkMapLinkFacts.tsx`, `MapLinkAdder.tsx`, `mapLinksCopy.ts`); o `byTask` do servidor passou a devolver `itemState`, `createdByName` e `updatedByName`, que a REQ-021 exige e a tarefa 06 não entregava (`vitest run --config vitest.integration.config.ts` nos testes `map-links-read`, `map-links-router` e `map-links-edit` → 13 passaram; `typecheck` da API sem erros).
- 2027-01-01 · 08.5: aviso de issue importada sem vínculo (`WorkMapNotice`), com a mesma ação de vincular da seção. `vitest run WorkMapNotice.test.tsx WorkDetail.test.tsx WorkMapLinks.test.tsx` → 17 passaram; `typecheck` sem erros; `lint` sem erros (1 aviso antigo).
