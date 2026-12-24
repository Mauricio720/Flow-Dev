---
status: completed
title: Serviço e API — abrir, gerar, cancelar e ver imagens
type: backend
complexity: high
---

# Task 05: Serviço e API — abrir, gerar, cancelar e ver imagens

## Visão geral
Liga a fonte ao banco e expõe tudo por tRPC: a lista com estados, a abertura de um item, os pedidos e a rota das imagens. É aqui que se decide quem pode ver cada experiência.

<critical>
- LEIA a spec (`spec.md`), as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-003 (dados): cada item traz nome, descrição, caminhos e um estado da tabela 7.4.
- REQ-006 (dados): sem pasta válida, a lista responde `checkout_missing` ou `checkout_invalid`.
- REQ-010: gerar relê a fonte e registra o pedido com esse conteúdo.
- REQ-012: com um pedido em andamento para a mesma fonte, devolve esse pedido.
- REQ-014: cancelar enquanto está na fila.
- REQ-015 (dados): espera de mais de 2 min sem outro em execução na mesma máquina.
- REQ-040 a REQ-043: fonte diferente, texto que gerou a experiência, reaproveitamento por conteúdo idêntico e recusa a quem nunca teve o conteúdo.
- REQ-054 (pedido): "Gerar outra" cria um novo pedido de ilustração.
- REQ-061: o acesso é decidido pela regra da fonte.
- B-04 e B-09. NFR-01: 100 itens em até 2 s.
- §7.5 e §18, Acesso.

## Interfaces
- **Consome:** `ComprehensionRegistry`, `ComprehensionError`, `sourceHash` (01); `ComprehensionDao`, `ComprehensionImageDao` (02); `ProjectGuideSource`, `SKILL_HUMAN_PROFILES`, `PROJECT_GUIDE_SOURCE_TYPE` (03); `AgentSettingsService.resolve(projectId, "skill_human")` (04).
- **Produz:**

```ts
type SourceInput = { projectId: string; sourceType: string; ref: string };
type RequestView = { id: string; kind: "text" | "illustration"; state: "queued" | "running" | "ready" | "failed" | "cancelled"; reason: ComprehensionFailure | null; createdAt: string; stalledMachine: string | null };
type IllustrationView = { key: string; imageId: string | null; altText: string | null; request: RequestView | null };
type ExperienceView = { id: string; outdated: boolean; readable: boolean; content: ExperienceContent | null; report: ExperienceReport | null; files: SourceFile[]; generatedAt: string; illustrations: IllustrationView[] };
type ComprehensionView = { source: { title: string; profile: { id: string; roles: { id: string; label: string }[] }; files: SourceFile[]; unread: UnreadReference[]; relations: Relation[]; blocked: SourceBundle["blocked"] }; state: ItemState; experience: ExperienceView | null; request: RequestView | null };
type ItemState = "none" | "generating" | "ready" | "outdated" | "failed";
class ComprehensionService { view(actor, input); generate(actor, input); cancel(actor, input & { requestId }); redoIllustration(actor, { projectId, experienceId, key }) }
```

  - Routers `comprehension` (`view`, `generate`, `cancel`, `redoIllustration`) e `skillHuman` (`catalog`), somados ao `appRouter`.
  - `skillHuman.catalog` devolve `{ kind: "ready"; groups: { type: GuideType; items: CatalogItem[] }[] } | { kind: "checkout_missing" | "checkout_invalid" }`, com `CatalogItem = { ref, name, description, paths, otherVersions, blocked, state, requestActive }`, sem o texto dos arquivos.
  - `createComprehensionRegistry(database)` em `src/infra/comprehensionComposition.ts`, usado também pela task 06.
  - `GET /api/comprehension-images/[imageId]`.

## Mini-tarefas

- [x] **05.1 — Abrir: reaproveitar, avisar que mudou e recusar**
  - **Arquivos:** `src/application/services/comprehension/comprehensionService.ts`, `comprehensionView.ts` (criar), `test/comprehension-service-support.ts`, `test/comprehension-view.test.ts` (criar)
  - **Testes:** V-06a, V-06b, V-06c, V-06d, V-08a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-view.test.ts` passa
- [x] **05.2 — Gerar, cancelar e refazer ilustração**
  - **Arquivos:** `src/application/services/comprehension/comprehensionRequests.ts` (criar), `comprehensionService.ts`, `test/comprehension-requests.test.ts` (criar)
  - **Testes:** V-05l, V-05m, V-05n, V-05o, V-05p, V-05q, V-07i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-requests.test.ts` passa
- [x] **05.3 — Routers, composição e erros com motivo**
  - **Arquivos:** `src/controllers/comprehensionController.ts`, `comprehensionErrorMapper.ts`, `src/schemas/comprehension.ts`, `src/routers/comprehension.ts`, `src/infra/comprehensionComposition.ts` (criar); `src/routers/index.ts`, `src/trpc.ts`; `test/comprehension-router.test.ts` (criar)
  - **Testes:** V-06e, V-06f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-router.test.ts` passa
- [x] **05.4 — Lista com estados**
  - **Arquivos:** `src/application/services/skill-human/skillHumanCatalogService.ts`, `src/controllers/skillHumanController.ts`, `src/schemas/skillHuman.ts`, `src/routers/skillHuman.ts` (criar); `src/routers/index.ts`; `test/skill-human-list.test.ts` (criar)
  - **Testes:** V-01n, V-01o, V-14a
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-list.test.ts` passa
- [x] **05.5 — Imagem só para quem abriu a experiência**
  - **Arquivos:** `src/controllers/comprehensionImageController.ts` (criar), `src/infra/comprehensionComposition.ts`, `src/server.ts`; em `apps/web`: `src/lib/http/comprehensionImageRoute.ts`, `src/app/api/comprehension-images/[imageId]/route.ts` (criar); `test/comprehension-images.test.ts` (criar)
  - **Testes:** V-06g, V-06h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-images.test.ts` passa; `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros

## Detalhes de implementação
Caminhos relativos a `packages/api`. Skills: `layered-backend` e `trpc-nextjs`; para os arquivos do web, `apps/web/AGENTS.md`.

- **O serviço não conhece skills:** recebe `sourceType`, pede a fonte ao registro e chama `resolve`. Nada é lido antes de `resolve` autorizar.
- **`view`:** hash da fonte atual → experiência pronta pela chave → grava a abertura e devolve `outdated: false`. Sem ela, devolve a da última abertura com `outdated: true` e os arquivos que a geraram. `view` é consultada a cada 3 s: grave a abertura só quando ela mudar.
- **`state` do item:** com experiência acessível, `ready` ou `outdated`, e o pedido vai em `request`. Sem ela, `generating`, `failed` ou `none`. Pedido cancelado não conta como falha.
- **`generate`:** ordem das recusas: fonte (`source_missing`, `source_too_large`, `source_empty`) e agente (`agent_settings_invalid`). O pedido leva `machineIdentity()`.
- **`cancel`:** aceita quem pediu ou quem tem hoje a mesma fonte. Em execução → `request_not_queued`.
- **`stalledMachine`:** nome da máquina quando o pedido está na fila há mais de 2 min e `hostBusy` é falso; `machineName` já formata o nome.
- **Imagem:** acesso ao projeto por `ProjectAccessService` e abertura registrada, sem consultar o GitHub. Qualquer recusa responde como imagem inexistente. Copie os cabeçalhos de `qaImageRoute.ts`.
- **`src/trpc.ts`:** `reason` passa a sair também de `ComprehensionError`.
- `src/infra/composition.ts` está com 100 linhas: não acrescente nada nele.

### Arquivos relevantes
- `src/routers/machine.ts` e `lazyController.ts`: router com controller injetado.
- `src/controllers/qaImageController.ts`, `apps/web/src/lib/http/qaImageRoute.ts`: padrão da rota de imagem.
- `src/application/services/machines/machineName.ts`.
- `test/usage-limits-read-performance.test.ts`: padrão de teste de tempo.

### Arquivos afetados
- `src/routers/index.ts`, `src/trpc.ts`, `src/server.ts`.

### Decisões relacionadas
- DEC-01, DEC-04 (§17) e §18.

## Premissas
- **Membro sem pasta** recebe `source_forbidden` em `view`; os motivos `checkout_missing` e `checkout_invalid` vêm da lista.

## Testes atribuídos
- [x] V-06a: Ana tem a experiência pronta e Bruno abre o mesmo item com conteúdo idêntico → Bruno a vê, sem pedido novo · serviço + Postgres, duas pessoas e duas pastas
- [x] V-06b: o arquivo de Bruno difere em uma linha → estado `none`, e a resposta não contém nenhum trecho exclusivo do arquivo de Ana · serviço + Postgres, duas pastas
- [x] V-06c: o arquivo muda depois de Ana abrir → `outdated: true`, com o conteúdo e os arquivos anteriores; `source.files` traz o texto novo · serviço + Postgres
- [x] V-06d: experiência gravada com `contract_version` 99 → `readable: false` e `content: null`, sem erro · serviço + Postgres
- [x] V-06e: `view`, `generate` e `cancel` por quem não tem o projeto → `NOT_FOUND`; por membro sem pasta → `source_forbidden`; sem sessão → `UNAUTHORIZED` · tRPC + Postgres
- [x] V-06f: `source_missing`, `source_too_large`, `agent_settings_invalid` e `request_not_queued` → cada um chega em `data.reason`, com mensagem em português · tRPC + Postgres
- [x] V-06g: imagem pedida por quem abriu → bytes PNG; por membro que não abriu e por quem perdeu o projeto → não encontrada · controller + Postgres
- [x] V-06h: Ana passa a ter outra experiência como última abertura → a imagem da anterior é recusada · controller + Postgres
- [x] V-08a: tipo fictício cuja fonte nega o acesso → `view` e `generate` recusam com o erro da fonte e nada é gravado · serviço + Postgres
- [x] V-05l: arquivo alterado entre abrir e Gerar → o pedido grava o texto novo · serviço + Postgres
- [x] V-05m: clique duplo e pedido de outra pessoa com a mesma fonte → o mesmo pedido nas três respostas · serviço + Postgres
- [x] V-05n: arquivo apagado, vazio e acima de 200 KB → `source_missing`, `source_empty` e `source_too_large`, sem pedido gravado · serviço + pasta real
- [x] V-05o: modelo salvo que saiu do catálogo → `agent_settings_invalid`, sem pedido gravado · serviço + Postgres
- [x] V-05p: na fila, cancela quem pediu e cancela outra pessoa com a mesma fonte; pessoa com fonte diferente é recusada; em execução → `request_not_queued` · serviço + Postgres
- [x] V-05q: na fila há 2 min 1 s sem outro em execução → `stalledMachine` com o nome da máquina; há 1 min 59 s, ou com outro em execução → `null` · serviço + Postgres, relógio injetado
- [x] V-07i: "Gerar outra" por quem abriu → pedido novo, com a imagem atual mantida; por quem não abriu, ou com chave inexistente → `experience_forbidden` · serviço + Postgres
- [x] V-01n: membro com pasta → três grupos com o estado de cada item; a resposta não traz o texto dos arquivos · tRPC + Postgres + pasta git
- [x] V-01o: sem pasta salva → `checkout_missing`; pasta apagada → `checkout_invalid` · tRPC + Postgres
- [x] V-14a: pasta git com 100 itens, com referências e cópias → a lista com estados sai em até 2 s · tRPC + Postgres + pasta git

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- `src/application/services/comprehension` não importa nada de `skill-human`.
- `typecheck` dos dois pacotes e `lint` do web sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-24 · 05.1 · `ComprehensionService.view` (reaproveitamento por hash, última abertura, versão de contrato) e composição. `vitest … test/comprehension-view.test.ts`: 5/5. Desvios em arquivos das tarefas 02: `findOpening` no lugar de `hasOpening` (a nova ilustração precisa do tipo e da referência da abertura); `list` no DAO de imagens; o upsert de `enqueueText` deixou de sobrescrever `contract_version` (um conteúdo antigo passava a parecer legível ao pedir de novo). Tipos da resposta em `application/comprehension/comprehensionViews.ts` e partes do serviço divididas em arquivos menores por causa do limite de 100 linhas.
- 2026-12-24 · 05.2 · gerar, cancelar e refazer. `… test/comprehension-requests.test.ts`: 7/7.
- 2026-12-24 · 05.3 · router, controller, erros e `reason` em `trpc.ts`. `… test/comprehension-router.test.ts`: 2/2.
- 2026-12-24 · 05.4 · `skillHuman.catalog`. `… test/skill-human-list.test.ts test/skill-human-catalog.test.ts test/skill-human-source.test.ts test/comprehension-dao.test.ts`: passou. Desvios em arquivos das tarefas 02 e 03: os estados do catálogo passaram a ser lidos em 3 consultas (antes eram até 4 por item e a experiência nova sem conteúdo escondia a anterior); `catalogOf` distingue `checkout_missing` de `checkout_invalid`; arquivo acima de 1 MB sumia da lista e agora aparece bloqueado.
- 2026-12-24 · 05.5 · rota `/api/comprehension-images/[imageId]`. `… test/comprehension-images.test.ts`: 2/2; `typecheck` da API e do web sem erros; `lint` do web sem erros (1 aviso que já existia em `useConversationScroll.ts`).
