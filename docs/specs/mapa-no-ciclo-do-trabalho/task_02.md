---
status: completed
title: Ligar skills, rules e specs a entidades
type: backend
complexity: medium
---

# Task 02: Ligar skills, rules e specs a entidades

## Visão geral
Entrega a API que lista, liga e tira skills, rules e specs de uma entidade do mapa. O catálogo vem da pasta local da própria pessoa, sem mudar o que a Skill Human mostra.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `layered-backend` e `trpc-nextjs`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright: os e2e ficam na 11.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-010: quem edita o mapa DEVE poder ligar skills, rules e specs encontradas na própria pasta.
- REQ-011: quem edita DEVE poder tirar uma ligação, mesmo sem pasta local.
- REQ-012: ligações com tipo, nome, caminho, autoria e data para todos.
- BR-03: o que pode ser ligado, até 20 por entidade, sem repetir.
- B-05 e B-06; permissões de §7; §18 (só caminho presente no catálogo).
- Não muda: a Skill Human lista só instruções, rules e skills (§9).

## Interfaces
- **Consome:** `mapEntityGuides` (01); `ProjectGuideSource.catalogOf`, `FsGuideFolderReader`, `RepositoryAccessService.requireRead/requireWrite`.
- **Produz:** `GuideFolderReader.listSpecs(folder): Promise<string[]>`; `MapGuideService` com `byEntity`, `options`, `add`, `remove`; router `mapGuides` (spec §15). Tipo `MapGuide = { id; kind: "skill" | "rule" | "spec"; name; path; otherPaths: string[]; createdByName; createdAt }`.

## Mini-tarefas

- [x] **02.1 — Specs na leitura da pasta**
  - **Arquivos:** `packages/api/src/infra/skill-human/fsGuideFolderReader.ts`, `guideSpecPaths.ts` (criar), `src/application/services/skill-human/guideTypes.ts`, `packages/api/test/skill-human-specs.test.ts` (criar)
  - **Testes:** V-05a, V-05b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/skill-human-specs.test.ts test/skill-human-list.test.ts test/skill-human-discovery.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** `list` não muda; specs saem de `git ls-files`, como as instruções.
- [x] **02.2 — Regras e gravação das ligações**
  - **Arquivos:** `packages/api/src/application/database/dao/mapGuideDao.ts` (criar), `src/application/services/map-guides/{mapGuideService,mapGuideCatalog}.ts` (criar), `src/infra/database/dao/map-guides/drizzleMapGuideDao.ts` (criar), `packages/api/test/map-guides.test.ts` (criar)
  - **Testes:** V-05c, V-05d, V-05e, V-05f, V-05g, V-05h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-guides.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** trave a entidade antes de contar, para o limite valer também em adições simultâneas.
- [x] **02.3 — Router e permissões**
  - **Arquivos:** `packages/api/src/schemas/mapGuides.ts`, `src/controllers/mapGuidesController.ts`, `src/routers/mapGuides.ts`, `src/infra/mapGuidesComposition.ts` (criar), `src/routers/index.ts`, `packages/api/test/map-guides-router.test.ts` (criar)
  - **Testes:** V-05i, V-12c, V-12d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-guides-router.test.ts` passa; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros

## Detalhes de implementação
- Padrão a espelhar: `mapLinks` (`mapLinkService.ts`, `mapLinksController.ts`, `routers/mapLinks.ts`).
- `ProjectGuideCatalog` já junta caminhos de conteúdo igual em `paths`; o primeiro vira `path`, e os demais, `other_paths`.
- O nome de uma spec é o da pasta que a contém.

### Arquivos relevantes
- `packages/api/src/application/services/skill-human/projectGuideSource.ts`: pasta da própria pessoa e motivos de falta
- `packages/api/test/skill-human-support.ts`: pasta com Git para os testes

### Arquivos afetados
- Os listados em cada mini-tarefa; os marcados com "(criar)" são novos.

### Decisões relacionadas
- DEC-04 (spec §17): ligação fora das revisões do mapa

## Premissas
- Hoje "só lê" significa repositório arquivado: todo membro com acesso a um repositório ativo edita o mapa (DEC-06 da arquitetura). Não crie permissão nova.

## Testes atribuídos
- [ ] V-05a: pasta com `docs/a/spec.md`, `docs/b/criterios.md`, `docs/a/notas.md` e um `spec.md` ignorado pelo Git → só os dois primeiros · pasta temporária com Git
- [ ] V-05b: a mesma pasta → a lista da Skill Human não traz nenhuma spec · pasta temporária com Git
- [ ] V-05c: ligar a rule "code-standards" → ligação com tipo, nome, caminho, autoria e data; revisão do mapa e versão da entidade iguais · serviço + Postgres + pasta
- [ ] V-05d: caminho fora do catálogo, com `../` ou de tipo trocado → `map_guide_invalid`, nada gravado · serviço + Postgres + pasta
- [ ] V-05e: 20ª ligação → aceita; 21ª → `map_guide_invalid`; com 19, duas adições simultâneas diferentes → fica em 20 · serviço + Postgres
- [ ] V-05f: ligar o mesmo item duas vezes, em sequência e ao mesmo tempo por duas pessoas → uma ligação, sem erro · serviço + Postgres
- [ ] V-05g: mesma rule em `.agents` e `.claude` → uma opção com os dois caminhos; ligar pelo segundo caminho não duplica · serviço + Postgres + pasta
- [ ] V-05h: tirar uma ligação sem pasta local → removida; as outras ficam · serviço + Postgres
- [ ] V-05i: sem pasta válida, `options` → motivo (`checkout_missing` ou `checkout_invalid`), sem erro; `byEntity` segue listando · router + Postgres
- [ ] V-12c: membro → lê e edita; repositório arquivado → `byEntity` com `canEdit` falso, e as outras três recusadas com `repository_archived`; sem acesso → recusado nas quatro · router + Postgres
- [ ] V-12d: entidade ou ligação de outro projeto → `NOT_FOUND`, igual a um ID inexistente · router + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- `mapGuides` responde aos quatro procedimentos da spec §15 com os acessos descritos.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- **02.1 (2027-01-01):** `GuideFolderReader.listSpecs` usa `git ls-files` e seleciona `spec.md`/`criterios.md`; catálogo Skill Human permanece igual. Testes indicados passaram (3 arquivos, 12 testes) e typecheck da API passou.
- **02.2 (2027-01-01):** catálogo unificado de skills, rules e specs; gravação valida caminho da pasta do ator, trava entidade, respeita 20 e torna repetição idempotente; remoção não depende de checkout. Teste indicado passou (1 arquivo, 4 testes) e typecheck da API passou.
- **02.3 (2027-01-01):** router `mapGuides` com `byEntity`, `options`, `add` e `remove`, acesso por projeto e composição. Teste de router passou (3 testes), typechecks da API e da web passaram.
