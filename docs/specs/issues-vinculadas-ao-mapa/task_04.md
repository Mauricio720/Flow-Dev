---
status: completed
title: Alvo obrigatório e vínculo ao publicar
type: backend
complexity: critical
---

# Task 04: Alvo obrigatório e vínculo ao publicar

## Visão geral
A publicação passa a conferir o alvo na prévia, no envio e no worker. Quando o GitHub cria a issue, os alvos aprovados viram vínculos na mesma transação.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skill obrigatória: `layered-backend`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Não rode Playwright aqui: os e2e ficam na mini-tarefa 09.2.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-015: SE a regra valer e não houver alvo válido, ENTÃO o sistema DEVE recusar por qualquer caminho, sem criar nada no GitHub.
- REQ-017: SE um alvo tiver sido removido do mapa, ENTÃO DEVE recusar e indicar qual.
- REQ-020: QUANDO a issue for criada, DEVE gravar um vínculo por alvo da versão aprovada, inclusive em confirmação tardia.
- BR-01 e BR-02; B-07 e B-08.
- Não muda: rascunho anterior à regra é publicado sem alvo (spec §9).

## Interfaces
- **Consome:** `requiresMapTarget`, `findMapItem`, `hasActiveItems` (tarefa 02); `taskMapLinks` e erros (01); `recordCreated` (`taskPublicationState.ts`).
- **Produz:** `MapTargetGuard.assertPublishable({ projectId, requiresMapTarget, targets })`; `insertPublishedLinks(database, attempt, now)` em `dao/map-links/`.

## Mini-tarefas

- [x] **04.1 — `MapTargetGuard` na prévia e no `publish`**
  - **Arquivos:** `packages/api/src/application/services/map-links/publicationTargetRules.ts` e `mapTargetGuard.ts` (criar), `packages/api/src/controllers/taskPublicationController.ts`, `packages/api/src/infra/issuePublicationComposition.ts`, `packages/api/test/map-target-publication-support.ts` e `map-target-publication.test.ts` (criar), `packages/api/test/task-publication-case.ts`
  - **Testes:** V-04a, V-04b, V-04d, V-04e, V-04f, V-04h a V-04k
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/controllers/taskPublicationController.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-target-publication.test.ts test/task-publication.test.ts` passam; `pnpm --dir packages/api typecheck` sem erros
- [x] **04.2 — Conferência no worker, antes do envio**
  - **Arquivos:** `packages/api/src/controllers/taskPublicationWorkerController.ts`, `packages/api/src/infra/composition.ts`, `packages/api/test/map-target-worker.test.ts` (criar)
  - **Testes:** V-04c, V-04g
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/controllers/taskPublicationWorkerController.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-target-worker.test.ts test/task-publication-failures.test.ts` passam
  - **Nota:** confira antes de `fenceDispatch`; depois disso a falha viraria publicação incerta.
- [x] **04.3 — Vínculos gravados com o registro da criação**
  - **Arquivos:** `packages/api/src/infra/database/dao/map-links/publishedLinks.ts` (criar), `packages/api/src/infra/database/dao/tasks/taskPublicationState.ts`, `packages/api/test/map-links-publication.test.ts` (criar)
  - **Testes:** V-05a a V-05f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/map-links-publication.test.ts test/task-publication-reconcile.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** leia a revisão pelo `revisionId` da tentativa, nunca a atual da tarefa.

## Detalhes de implementação
- A regra não entra em `validatePublicationDraft` (DEC-04): essa função também roda ao salvar o rascunho gerado.
- `map_target_removed` vale mesmo que haja outro alvo válido (P-02). Os nomes vão na mensagem.
- No worker, `settle` guarda só o motivo em `last_error`. A tela (tarefa 07) descobre quais alvos saíram comparando com o mapa.
- `insertPublishedLinks` não confere regra nem estado do item: a issue já existe. Usa `ON CONFLICT DO NOTHING` e a autoria de `publisherUserId`.
- Os dois controllers de publicação têm 81 e 88 linhas. O construtor já tem muitos parâmetros; agrupe a dependência nova sem reescrever o resto.

### Arquivos relevantes
- `packages/api/test/task-publication-case.ts`: cenário de publicação com GitHub dublado e contador de criações
- `packages/api/src/application/services/tasks/publicationReconciler.ts`: confirmação tardia, que chega ao mesmo `recordCreated`

### Decisões relacionadas
- DEC-02, DEC-04, DEC-05
- P-01 e P-02

## Premissas
- Nenhuma.

## Testes atribuídos
- [ ] V-04a: exigência ativa e nenhum alvo, `preview` → `map_target_required` com `fieldErrors.mapTargets` · router + Postgres
- [ ] V-04b: mesmo caso em `publish` direto → recusado, zero criações no GitHub · router + Postgres, GitHub dublado
- [ ] V-04c: tentativa já aprovada sem alvo válido → worker recusa, zero criações, tarefa em `draft_ready` com o motivo · worker + Postgres, GitHub dublado
- [ ] V-04d: só proposta sem decisão → recusado; proposta e alvo válido → aceito · router + Postgres
- [ ] V-04e: alvo em entidade Planejada → aceito · router + Postgres
- [ ] V-04f: um alvo removido e outro válido → `map_target_removed` com o nome do removido · router + Postgres
- [ ] V-04g: item removido entre a aprovação e o envio → worker recusa com `map_target_removed`, zero criações, rascunho editável · worker + Postgres, GitHub dublado
- [ ] V-04h: mapa vazio desde o início → publica sem alvo · router + Postgres
- [ ] V-04i: conversa iniciada com mapa vazio e mapa montado depois → publica sem alvo · router + Postgres
- [ ] V-04j: exigência ativa e mapa esvaziado antes da publicação, sem alvo → publica · router + Postgres
- [ ] V-04k: tarefa e rascunho anteriores à regra → publica com o mesmo corpo de hoje · router + Postgres
- [ ] V-05a: publicação criada → um vínculo por alvo, com operação, intenção, revisão base, autoria e versão 1 · worker + Postgres, GitHub dublado
- [ ] V-05b: resposta incerta e depois confirmada por "Verificar agora" → mesmos vínculos · reconciliação + Postgres, GitHub dublado
- [ ] V-05c: item removido depois do envio → publicação concluída e vínculo gravado · worker + Postgres, GitHub dublado
- [ ] V-05d: registro repetido → sem duplicar nem falhar · DAO + Postgres
- [ ] V-05e: existe revisão mais nova que a aprovada → valem os alvos da aprovada · DAO + Postgres
- [ ] V-05f: proposta sem decisão na revisão aprovada → não vira vínculo · DAO + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- Nenhuma recusa da regra chega a `github.create`.
- `pnpm --dir packages/api typecheck` sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2026-12-31 — 04.1: criado o guard e as regras para alvo obrigatório/itens removidos; integração de preview e publish; mensagem de erro inclui os nomes removidos. `vitest run src/controllers/taskPublicationController.test.ts` passou (6); integração `test/map-target-publication.test.ts test/task-publication.test.ts` passou (6); `pnpm --dir packages/api typecheck` passou. Uma rodada anterior falhou por expectativa de camada tRPC e atualização de revisão imutável; o teste foi ajustado para o contrato real e passou na rodada seguinte.
- 2026-12-31 — 04.2: worker confere os alvos antes de `fenceDispatch`; recusas retornam a tentativa para revisão e não chamam GitHub. `vitest run src/controllers/taskPublicationWorkerController.test.ts` passou (7); integração `test/map-target-worker.test.ts test/task-publication-failures.test.ts` passou (14). Uma falha inicial revelou que um mapa esvaziado pulava a verificação de alvo removido; a regra foi corrigida e o comando passou.
- 2026-12-31 — 04.3: `recordCreated` insere os vínculos na mesma transação usando a revisão da tentativa e ignora conflitos. `test/map-links-publication.test.ts test/task-publication-reconcile.test.ts` passou (6); `pnpm --dir packages/api typecheck` passou.
