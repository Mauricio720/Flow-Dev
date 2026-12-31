# Correções da revisão 002

## Lote 1

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| M-1 | corrigido | V-01h: alterar, usar como pai e remover entidade já removida; alterar conexão já removida; referência desconhecida continua como veio; pai vazio é recusado. Casos vizinhos: conexão usada como entidade, entidade usada como conexão e `ref` de criação recusada mostram o nome (falhou antes de `planLabels.ts`). | `pnpm --dir packages/api exec vitest run src/application/application-map/planMapChanges.test.ts --reporter=verbose`: passou, com os três casos V-01h novos listados. |
| M-2 | corrigido | V-01k: o mesmo alvo repetido, por um ou dois apelidos, sai uma vez e alvos distintos continuam; conexão já removida e pedida duas vezes não grava nada e é recusada uma vez. | `pnpm --dir packages/api exec vitest run src/application/application-map/removalRules.test.ts --reporter=verbose`: 5 passaram. Sem o `Set`, os dois casos falham. |
| M-3 | corrigido | V-07f: 0, 49, 50, 51 e 55 removidos; limite dividido entre entidades e conexões; os mais recentes ficam e a ordem dos apelidos ativos não muda. | `pnpm --dir packages/api exec vitest run src/infra/application-map/mapPrompt.test.ts --reporter=verbose`: 9 passaram. Sem o limite, os casos de 51, 55 e o misto falham. |

Verificações do lote, depois da última mudança:

- `pnpm --dir packages/api exec vitest run src/application/application-map src/infra/application-map`: 9 arquivos, 48 passaram.
- `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map`: 21 arquivos, 80 passaram.
- `pnpm --dir packages/api typecheck`: sem erros. A API não tem script de lint.
- `cd packages/api && npx tsc --noEmit --noUnusedLocals --noUnusedParameters`: nada nos arquivos do mapa; restam três avisos em `drizzleTaskPlanningDao.ts` e `routeSwitchReads.ts`, que este lote não alterou.
- E2E não rodado: o lote só muda textos de recusa e o índice acima de 50 removidos, sem tocar nas jornadas. A rodada de e2e é a do lote 2.

## Lote 2

| Achado | Status | Teste de regressão | Conferência |
|---|---|---|---|
| I-1 | corrigido | Os 15 casos ausentes (V-02c, V-02e, V-03b, V-03c, V-03e, V-04h, V-04i, V-05j, V-06f, V-06g, V-06h, V-06j, V-08b, V-08c, V-08d) e os 7 reduzidos (V-02a, V-02b, V-04a, V-06b/V-06d, V-06e, V-08a, V-08e) existem com o ID no título, em arquivos `*-cases.ts` importados pelos testes listados em "Onde". Os casos antigos foram mantidos. | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map --reporter=verbose`: 21 arquivos, 168 passaram (eram 80), e cada ID aparece na lista. |

Como os casos foram montados:

- task_04: PostgreSQL real e `RepositoryAccessService` real, com o GitHub dublado pelo `fixture`.
- task_05: V-06b, V-06d, V-06e, V-06f, V-06g e V-05j passam por `createMapChatWorker`, `LocalMapAgentGateway`, `mapAgentFailure` e a CLI falsa, com Claude e Codex. V-05j confere os 5 min pedidos ao runner e encurta o prazo para 3 s. V-06h usa relógio falso.
- task_06: router, `ApplicationMapController`, os três serviços e o banco reais, um procedimento por caso.
- Vizinhos acrescentados: V-06c (CLI deslogada, também sem título antes), falha não classificada com nova tentativa, modelo fora do catálogo sem chamar a CLI, confirmação simultânea, acesso perdido pelo projeto e pelo GitHub, `cancel` e `discardRemoval` liberados em repositório arquivado, e os limites de 2 min e do lease em V-06j.
- V-08d: o motivo do arquivamento é conferido em `view`. `history` e `chat` só respondem, porque o contrato da spec §15 põe `readOnlyReason` apenas em `view`.

Para ver se os testes acusam defeito, o código de produção foi quebrado em 18 pontos, um por vez, e restaurado (conferido por hash). Cada quebra reprovou o teste correspondente. Os casos não revelaram defeito, e nenhum código de produção mudou neste lote.

Verificações do lote, depois da última mudança nos testes:

- Integração do mapa: o comando da tabela.
- `pnpm --dir packages/api exec vitest run src/application/application-map src/infra/application-map src/infra/agents/agentInstructions.test.ts src/application/services/projects src/cli/allWorkers.test.ts`: 19 arquivos, 122 passaram.
- `pnpm --dir packages/api typecheck`: sem erros. A API não tem script de lint, e a web não mudou neste lote. O `tsconfig` da API não inclui `test/`.
- `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/application-map.spec.ts e2e/application-map-navigation.spec.ts`: 3 passaram na primeira execução (V-14a 9,5 s, V-14b 1,9 s, V-13a 28,9 s). A V-13a segue perto do limite de 30 s; a carga da máquina chegou a 13,7.

Fora do I-1 e não alterado: `task_05.md` e `task_06.md` também atribuem V-07c, V-08f e V-08k, e nenhum teste do mapa traz esses IDs no título.
