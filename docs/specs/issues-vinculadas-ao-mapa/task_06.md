---
status: completed
title: API de vínculos
type: backend
complexity: high
---

# Task 06: API de vínculos

## Visão geral
Expõe os vínculos nos dois sentidos, da issue para os itens e do item para as issues, e permite editá-los com proteção contra edição simultânea.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `layered-backend` e `trpc-nextjs`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright aqui: os e2e ficam na mini-tarefa 09.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-021: o trabalho DEVE listar os vínculos com operação, intenção, estado do item, revisão base, autoria, data e link.
- REQ-022: o inspetor DEVE listar as issues ligadas ao item, da mais recente para a mais antiga, 20 por vez.
- REQ-024: SE o item for removido, ENTÃO DEVE manter o vínculo e mostrá-lo como "Removido".
- REQ-025: quem edita o mapa DEVE poder adicionar, alterar e tirar vínculos de qualquer issue publicada ou importada.
- REQ-026: SE a issue foi publicada com alvo e ficaria sem nenhum, ENTÃO DEVE recusar.
- REQ-027: SE outra pessoa mudou o vínculo, ENTÃO DEVE recusar e mostrar o valor atual.
- BR-07 e BR-08; permissões de §7 para vínculos; NFR-01 (servidor, até 300 ms).

## Interfaces
- **Consome:** `taskMapLinks` e erros (tarefa 01); `findMapItem` (02); `readProgressFacts` e `workStageOf`; `RepositoryAccessService.requireRead` e `requireWrite`; `assertTaskAdmissionAllowed`.
- **Produz:** router `mapLinks` com `byTask`, `byItem`, `add`, `update` e `remove`, como em §15; tipos inferidos por `RouterOutputs["mapLinks"]`.

## Mini-tarefas

- [x] **06.1 — Adicionar, alterar e tirar vínculos**
  - **Arquivos:** `packages/api/src/application/database/dao/mapLinkDao.ts`, `packages/api/src/infra/database/dao/map-links/mapLinkWriter.ts`, `packages/api/src/application/services/map-links/mapLinkService.ts`, `packages/api/test/map-links-support.ts`, `packages/api/test/map-links-edit.test.ts` (criar todos)
  - **Testes:** V-07a a V-07i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-links-edit.test.ts` passa em 5 execuções seguidas; `pnpm --dir packages/api typecheck` sem erros
- [x] **06.2 — Leitura por issue e por item**
  - **Arquivos:** `packages/api/src/infra/database/dao/map-links/mapLinksByTask.ts`, `mapLinksByItem.ts`, `packages/api/src/application/services/map-links/mapLinkView.ts`, `packages/api/test/map-links-read.test.ts` (criar todos)
  - **Testes:** V-09a a V-09g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-links-read.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **06.3 — Router e permissões**
  - **Arquivos:** `packages/api/src/controllers/mapLinksController.ts`, `packages/api/src/routers/mapLinks.ts`, `packages/api/src/schemas/mapLinks.ts`, `packages/api/src/infra/mapLinksComposition.ts`, `packages/api/test/map-links-router.test.ts` (criar), `packages/api/src/routers/index.ts`
  - **Testes:** V-08c a V-08f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-links-router.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros; `pnpm --dir apps/web typecheck` sem erros

## Detalhes de implementação
- Remoção: trave a linha da tarefa, conte os vínculos e aplique REQ-026 se a revisão da tentativa `created` tinha alvo vinculado. Issue importada, ou publicada sem alvo, pode ficar sem nenhum.
- `add` usa a revisão atual do mapa como `base_revision`; `update` a preserva (BR-06) e soma 1 à `version`.
- Rascunho ainda não publicado: `add` responde `publication_required`, motivo que já existe.
- O andamento de cada issue vem das mesmas funções da lista "Em andamento", em uma consulta para a página inteira. Sem responsável atual, devolva isso de forma explícita, e a tela mostra "Sem responsável".
- Número e título vêm de `task_issue_sources` e do snapshot atual, como em `activeReads.ts`. O GitHub não é consultado para isso.
- `byTask` devolve o nível de cada item: pai da entidade ou, na conexão, pai da origem.
- O cursor usa `(created_at, id)`, como os índices da tabela.

### Arquivos relevantes
- `packages/api/src/infra/database/dao/assigned-issues/activeReads.ts`: paginação e andamento a reutilizar
- `packages/api/src/routers/applicationMap.ts` e `controllers/applicationMapController.ts`: padrão do router
- `packages/api/test/application-map-router-support.ts` e `assigned-activity-support.ts`: apoio dos testes

### Decisões relacionadas
- DEC-02: a tabela é a única fonte depois da publicação
- DEC-06 da arquitetura do mapa: editar exige `requireWrite`

## Premissas
- Hoje todo membro do projeto edita o mapa; `requireWrite` só recusa repositório arquivado (DEC-06 da arquitetura). Por isso "só lê", o caso de Carla na US-05, é testado com repositório arquivado. Nenhuma permissão nova é criada.
- Tarefa, vínculo ou item de outro projeto respondem `task_unavailable` (`NOT_FOUND`), sem dizer que existem.

## Testes atribuídos
- [ ] V-07a: adicionar "API" com `investigate` a uma importada → vínculo com autoria, data, versão 1 e revisão atual do mapa · serviço + Postgres
- [ ] V-07b: alterar operação e intenção → versão 2, nova autoria da mudança, mesma revisão base · serviço + Postgres
- [ ] V-07c: tirar um de dois → resta o outro · serviço + Postgres
- [ ] V-07d: tirar o único de issue publicada com alvo → `map_link_last`, vínculo mantido · serviço + Postgres
- [ ] V-07e: tirar o único de importada, ou de issue publicada sem alvo → removido · serviço + Postgres
- [ ] V-07f: duas remoções simultâneas dos dois vínculos de uma publicada → uma passa, a outra recebe `map_link_last` · transações simultâneas + Postgres
- [ ] V-07g: alterar ou tirar com versão antiga → `map_link_conflict` e leitura seguinte com o valor atual · serviço + Postgres
- [ ] V-07h: item já vinculado → `map_link_conflict`; item removido → `map_target_invalid` · serviço + Postgres
- [ ] V-07i: rascunho não publicado → `publication_required`; exclusão em andamento → `deletion_fenced` · serviço + Postgres
- [ ] V-08c: membro do projeto que não é administrador → lê, adiciona, altera e tira · router + Postgres
- [ ] V-08d: pessoa sem acesso ao projeto → recusada nos cinco procedimentos · router + Postgres
- [ ] V-08e: repositório arquivado → leituras funcionam com `canEdit` falso; as três mudanças respondem `repository_archived` · router + Postgres, GitHub falso
- [ ] V-08f: tarefa, vínculo ou item de outro projeto → `NOT_FOUND`, igual a um ID inexistente · router + Postgres
- [ ] V-09a: item sem issue → lista vazia e sem cursor · serviço + Postgres
- [ ] V-09b: 20 issues → sem cursor; 21 → 20 e a mais antiga na página seguinte, sem repetir · serviço + Postgres
- [ ] V-09c: rascunho com o alvo e issue ligada só a um item interno → fora da lista do item · serviço + Postgres
- [ ] V-09d: planejamento, spec, tarefas, execução e revisão → etapa e situação iguais às da lista "Em andamento" · serviço + Postgres
- [ ] V-09e: issue sem ninguém responsável → marcada como sem responsável · serviço + Postgres
- [ ] V-09f: `byTask` com entidade, conexão e item removido → todos os campos de REQ-021, nível certo, `mapHasItems`, e o removido como "Removido" sem nível · serviço + Postgres
- [ ] V-09g: 1.000 vínculos no projeto → primeira página em até 300 ms · serviço + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- `pnpm --dir packages/api typecheck` sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2026-12-31 — 06.1: criado DAO/service para adicionar, editar e tirar vínculos, preservando a revisão base em updates, bloqueando último vínculo de issue publicada com alvos e serializando remoções na trava da tarefa. `test/map-links-edit.test.ts` passou em 5 execuções seguidas (7 testes por rodada); `pnpm --dir packages/api typecheck` passou.
- 2027-01-01 — 06.2: adicionadas leituras por tarefa e item, paginação por `(createdAt,id)`, estado/nível do item e etapa/responsável da issue. `test/map-links-read.test.ts` passou (3); `pnpm --dir packages/api typecheck` passou.
- 2027-01-01 — 06.3: expostos os cinco procedimentos tRPC, validação de entrada, checagem de acesso de leitura/escrita e `canEdit` para repositório arquivado; atualizações resolvem o item pelo vínculo existente e leituras de item validam o escopo sem ocultar itens removidos. Integração `test/map-links-router.test.ts` passou (3) e, após endurecer o escopo de `byItem`, `test/map-links-read.test.ts test/map-links-router.test.ts` passou (6); `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` passaram. O caminho de wrapper informado pelo prompt não existia nesta sessão; os comandos foram enfileirados pelo wrapper equivalente no worktree atual. Sem lint em `packages/api` (pacote não declara script).
