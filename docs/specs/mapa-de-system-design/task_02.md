---
status: completed
title: Regras puras do mapa
type: backend
complexity: high
---

# Task 02: Regras puras do mapa

## Visão geral
Define os tipos do mapa e as regras que decidem o que entra e o que é recusado, sem banco nem IA. É a base da gravação (04), do agente (05) e da tela (07).

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Dividir um arquivo para respeitar o limite de 100 linhas é permitido. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- NÃO rode a suíte completa nem e2e nesta tarefa: só os arquivos de teste citados, o typecheck e o lint dos pacotes alterados. Os e2e rodam na 09.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova.
</critical>

## Requisitos
- REQ-002: criar, alterar, conectar e remover em qualquer nível.
- REQ-006: mudança que depende de uma recusada também é recusada.
- REQ-012: retorno recusado enquanto o pai ou uma ponta continuar removido, dizendo o que falta voltar.
- BR-01 a BR-05: campos, estado inicial, referências a código, conexões e hierarquia.
- BR-10: 300 entidades e 600 conexões ativas.
- B-03 (parte): referência desconhecida recusa só aquela mudança. B-04: limite ou regra quebrada recusa só ela, com o motivo.
- REQ-023 (regra): lugar livre perto das entidades ligadas.

## Interfaces
- **Consome:** nada das outras tarefas.
- **Produz**, em `packages/api/src/application/application-map/`:
  - `mapTypes.ts`: `EntityType`, `EntityState`, `ConnectionType`, `ConnectionDirection`, `CodeRef = { path: string; symbol: string | null }`, `MapEntity`, `MapConnection`, `MapPosition`, `MapSnapshot = { revision: number; layout: number; entities: MapEntity[]; connections: MapConnection[]; positions: MapPosition[] }`. Entidade e conexão trazem `version` e `removedAt`;
  - `mapLimits.ts`: constantes de BR-01, BR-04 e BR-10;
  - `mapOperations.ts`: `Operation` e `MapAgentOutput`, como na spec §15;
  - `mapReferences.ts`: `ReadReference = { alias: string; kind: "entity" | "connection"; id: string; version: number }`;
  - `planMapChanges(input: { snapshot: MapSnapshot; references: ReadReference[]; operations: Operation[] }): MapPlan`, com `MapPlan = { changes: PlannedChange[]; removalTargets: string[]; restoreTargets: string[]; refused: RefusedChange[] }` e `RefusedChange = { label: string; reason: string }`;
  - `removalSet(snapshot: MapSnapshot, entityIds: string[]): RemovalList`, com `RemovalList = { items: RemovalItem[]; listHash: string }`;
  - `restorableItems(snapshot: MapSnapshot, group: string[]): { restored: string[]; refused: RefusedChange[] }`;
  - `findFreeSpot(input: { occupied: Point[]; neighbors: Point[] }): Point`.

## Mini-tarefas

- [x] **02.1 — Tipos, limites e validação de campos**
  - **Arquivos:** `mapTypes.ts`, `mapLimits.ts`, `mapOperations.ts`, `mapReferences.ts`, `entityRules.ts`, `connectionRules.ts`, `fieldRules.test.ts` (criar)
  - **Testes:** V-01b, V-01c, V-01d, V-01j
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/application-map/fieldRules.test.ts` passa
- [x] **02.2 — Plano das operações, em ordem, com hierarquia, limites e dependências**
  - **Arquivos:** `planMapChanges.ts`, `planReferences.ts`, `hierarchyRules.ts`, `planMapChanges.test.ts`, `planMapLimits.test.ts` (criar)
  - **Testes:** V-01a, V-01e, V-01f, V-01g, V-01h, V-01i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/application-map/planMapChanges.test.ts src/application/application-map/planMapLimits.test.ts` passa
- [x] **02.3 — Conjunto da remoção e retorno**
  - **Arquivos:** `removalSet.ts`, `restorableItems.ts`, `removalRules.test.ts` (criar)
  - **Testes:** V-01k, V-01l
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/application-map/removalRules.test.ts` passa
- [x] **02.4 — Lugar livre no nível**
  - **Arquivos:** `findFreeSpot.ts`, `findFreeSpot.test.ts` (criar)
  - **Testes:** V-09a, V-09b, V-09c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/application-map` passa e `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
- `planMapChanges` recebe o mapa **atual** e as versões que a IA leu. Um item cuja versão mudou é recusado com "outra pessoa mudou este item durante o pedido" (REQ-020). A prova com banco fica na 04.
- As operações são avaliadas em ordem contra o mapa já modificado pelas anteriores. Assim, um ciclo formado por duas operações do mesmo pedido é pego na segunda.
- Um item criado no pedido é identificado pelo `ref` até ser gravado; o banco gera o ID (DEC-04 da arquitetura).
- Uma mudança que não altera nenhum dado não entra em `changes` (BR-08).
- `listHash` usa IDs e versões em ordem estável, para não depender da ordem da consulta.
- `label` é o nome da entidade ou "Origem → Destino" da conexão. Os motivos são frases em pt-BR, prontas para a tela.

### Arquivos relevantes
- `packages/api/src/application/comprehension/composition/`: exemplo de regras puras com motivo de recusa.
- `packages/api/src/application/services/tasks/draftRules.ts`: hash de conferência com `node:crypto`.

### Decisões relacionadas
- DEC-01 (spec §17): a IA devolve operações, e só o servidor grava.

## Premissas
- Um caminho de referência a código é relativo quando não começa por `/`, não tem letra de unidade nem segmento `..`. O sistema não confere se o arquivo existe (BR-03).

## Testes atribuídos
Fronteira: regras puras, sem dublês.
- [ ] V-01a: uma operação válida de cada tipo, no nível principal e dentro de uma entidade → cada uma vira a mudança correspondente, com os dados pedidos
- [ ] V-01b: criar com estado nulo → planejado; com `identified` → identificado
- [ ] V-01c: nome vazio ou com 81 caracteres, tecnologia com 81, responsabilidade com 501, 21 referências e caminho absoluto ou com `..` → só aquela mudança é recusada, com a regra; nos limites exatos (80, 80, 500, 20) entra
- [ ] V-01d: conexão de uma entidade com ela mesma, protocolo com 41 caracteres ou evidência com 501 → recusada; segunda conexão entre as mesmas pontas → aceita; direção nula → da origem para o destino
- [ ] V-01e: mover uma entidade para dentro dela mesma ou de uma descendente → recusada por hierarquia
- [ ] V-01f: no mesmo pedido, "A dentro de B" e depois "B dentro de A" → a primeira entra, a segunda é recusada
- [ ] V-01g: com 299 entidades, a 300ª entra e a 301ª é recusada com o limite; o mesmo com 600 e 601 conexões; removidas não contam
- [ ] V-01h: criar uma entidade inválida e uma conexão que a usa → as duas recusadas, e a conexão diz de qual item dependia
- [ ] V-01i: três operações, uma com apelido desconhecido → só ela é recusada
- [ ] V-01j: campo nulo em uma alteração → valor mantido; campo em `clear` → valor apagado
- [ ] V-01k: "Backend" com 2 filhas, uma delas com neta, e conexões das descendentes → o conjunto traz todos, sem repetição; o hash é o mesmo em outra ordem e muda quando uma versão muda
- [ ] V-01l: retorno de item cujo pai continua removido, e de conexão com uma ponta removida → recusado, com o nome do que falta voltar; com o pai no mesmo grupo → volta
- [ ] V-09a: nível vazio → devolve a posição inicial
- [ ] V-09b: uma vizinha ligada e espaço ao redor → posição sem sobreposição e mais perto da vizinha do que da entidade não ligada
- [ ] V-09c: vizinhança toda ocupada → posição livre que não encosta em nenhuma figura

## Critérios de sucesso
- Mini-tarefas marcadas, com o "Pronto quando" executado, e testes atribuídos passando.
- Nenhum arquivo desta tarefa importa Drizzle, tRPC ou `infra/`.
- Typecheck de `packages/api` sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-30 · 02.1 · Criados contratos, limites e validadores puros de entidade/conexão, com casos de fronteira e limpeza de campos. `pnpm --dir packages/api exec vitest run src/application/application-map/fieldRules.test.ts` — passou (1 arquivo, 4 testes).
- 2026-12-30 · 02.2 · Implementado planejamento ordenado com dependências, ciclos hierárquicos, limites ativos e campos nulos/clear. `pnpm --dir packages/api exec vitest run src/application/application-map/planMapChanges.test.ts src/application/application-map/planMapLimits.test.ts` — passou (2 arquivos, 7 testes). A primeira execução detectou o estado nulo de criação sendo recusado; regra corrigida e comando repetido com sucesso.
- 2026-12-30 · 02.3 · Implementados o conjunto estável de remoção com descendentes/conexões e o retorno condicionado a pais e pontas disponíveis. `pnpm --dir packages/api exec vitest run src/application/application-map/removalRules.test.ts` — passou (1 arquivo, 2 testes). A primeira execução só divergiu na ordem não especificada do retorno; o teste passou a conferir o conjunto esperado.
- 2026-12-30 · 02.4 · Implementado posicionamento inicial e busca de ponto livre próximo às entidades ligadas, com testes de nível vazio, proximidade e ocupação. `pnpm --dir packages/api exec vitest run src/application/application-map` — passou (5 arquivos, 17 testes); `pnpm --dir packages/api typecheck` — passou. Os dois comandos foram repetidos após ajustar o clear de `codeRefs` para `[]` e passaram novamente. `planChangeFields.ts` foi extraído para manter `planMapChanges.ts` abaixo de 100 linhas.
