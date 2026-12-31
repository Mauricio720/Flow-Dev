---
status: completed
title: Fila de pedidos e conversa do mapa
type: backend
complexity: high
---

# Task 03: Fila de pedidos e conversa do mapa

## Visão geral
Registra a mensagem e o pedido com a identidade da máquina e controla o ciclo dele: fila, execução com lease, cancelamento, nova tentativa e queda. Ainda não chama a IA nem grava o mapa.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Dividir um arquivo para respeitar o limite de 100 linhas é permitido. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- NÃO rode a suíte completa nem e2e nesta tarefa: só os arquivos de teste citados, o typecheck e o lint dos pacotes alterados. Os e2e rodam na 09.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova.
</critical>

## Requisitos
- REQ-001: o pedido guarda a mensagem, o nível aberto e o item selecionado.
- REQ-007: um pedido ativo por pessoa e projeto. B-05: clique duplo ou reenvio gera um só.
- REQ-010: cancelar a remoção ou enviar outra mensagem descarta a pendente e registra isso na conversa.
- REQ-013 e B-06: a conversa é gravada no servidor, por pessoa e projeto, e o pedido não depende da página.
- REQ-017 (servidor): cancelar na fila ou em execução; o cancelado não muda o mapa.
- REQ-016 (parte): "Tentar de novo" cria um novo pedido com a mesma mensagem.
- B-07: retomado uma vez; na segunda queda, falha como interrompido.

## Interfaces
- **Consome:** tabelas da 01; tipos da 02; `RepositoryAccessService.requireRead/requireWrite`; `machineIdentity()`.
- **Produz:**
  - `application/database/dao/mapChatDao.ts`: `MapChatDao`, com `submit`, `retry`, `cancel`, `discardRemoval` e as leituras de pedido;
  - `application/database/dao/mapChatWorkerDao.ts`: `MapChatWorkerDao = { claim(hostId): Promise<MapChatClaim | null>; heartbeat(claim): Promise<boolean>; fail(claim, reason): Promise<boolean>; requeue(claim): Promise<boolean>; sweep(): Promise<number> }`;
  - `MapChatClaim = { requestId; mapId; projectId; userId; hostId; fence; attempts; message; context }`, com `context = { levelId: string | null; selected: { kind: "entity" | "connection"; id: string } | null }`;
  - `infra/database/dao/application-map/mapChatClaimGuard.ts`: `hasActiveMapClaim(tx, claim, now)`, usado pela 04 dentro da transação de gravação;
  - `application/application-map/mapErrors.ts`: `MapError` com `reason`, e `MapRequestFailure = "agent_missing" | "agent_signed_out" | "usage_limit" | "model_unavailable" | "timeout" | "invalid_output" | "provider_failed" | "interrupted" | "access_lost" | "repository_archived"`;
  - `application/services/application-map/mapChatService.ts`: `MapChatService`, com `send`, `retry`, `cancel` e `discardRemoval`, todos recebendo `(actor, input)`.

## Mini-tarefas

- [x] **03.1 — Enviar: mapa criado no primeiro pedido, mensagem e pedido em uma transação**
  - **Arquivos:** `packages/api/src/application/database/dao/mapChatDao.ts`, `packages/api/src/application/application-map/mapErrors.ts`, `packages/api/src/infra/database/dao/application-map/drizzleMapChatDao.ts` e `mapChatSubmission.ts`, `packages/api/src/application/services/application-map/mapChatService.ts`, `packages/api/test/application-map-support.ts`, `packages/api/test/application-map-send.test.ts` (criar)
  - **Testes:** V-05a, V-05b, V-05c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-send.test.ts` passa
- [x] **03.2 — Fila por máquina: assumir, renovar, retomar e falhar**
  - **Arquivos:** `packages/api/src/application/application-map/mapChatWorkerRules.ts`, `packages/api/src/application/database/dao/mapChatWorkerDao.ts`, `packages/api/src/infra/database/dao/application-map/drizzleMapChatWorkerDao.ts`, `mapChatClaim.ts` e `mapChatClaimGuard.ts`, `packages/api/test/application-map-claim.test.ts` (criar)
  - **Testes:** V-05f, V-05g, V-05h, V-05i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-claim.test.ts` passa
- [x] **03.3 — Cancelar, tentar de novo e descartar a remoção pendente**
  - **Arquivos:** `drizzleMapChatDao.ts`, `mapChatService.ts`, `packages/api/src/infra/database/dao/application-map/mapRemovalDiscard.ts` (criar), `packages/api/test/application-map-request-actions.test.ts` (criar)
  - **Testes:** V-05d, V-05e, V-05k, V-04d, V-04e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-request-actions.test.ts` passa e `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Espelhe `infra/database/dao/comprehension/comprehensionClaim.ts` (advisory lock por máquina, `for update skip locked`, `fence` e varredura) e `comprehensionClaimGuard.ts`. Relógio injetado em todos os DAOs.

- Lease de 60 s e no máximo 2 tentativas, como o Skill Human.
- `send` com `requestKey` já usada pela pessoa devolve o pedido original. Com outra chave e um pedido ativo, lança `MapError("request_active")`, e a mensagem não é gravada.
- O índice único parcial decide a corrida entre dois envios; traduza a violação para o mesmo erro.
- Cada pedido fica no `host_id` da máquina em que foi feito. O `retry` usa a máquina em que a pessoa clicou.

### Arquivos relevantes
- `packages/api/src/infra/database/dao/comprehension/`: padrão da fila.
- `packages/api/test/fixture.ts` e `comprehension-service-support.ts`: mundo de teste com projeto, membros e GitHub dublado.

### Decisões relacionadas
- DEC-02 (spec §17): fila própria por máquina.

## Premissas
- `retry` não repete a mensagem da pessoa na conversa; o novo pedido aponta para a mesma mensagem.
- Cancelar um pedido e descartar uma remoção exigem só leitura. Eles não mudam o mapa e continuam possíveis se o repositório for arquivado no meio.
- O descarte aparece na conversa como uma mensagem do sistema, "Remoção descartada".

## Testes atribuídos
Fronteira: serviço, DAO e PostgreSQL reais; relógio controlado; GitHub dublado pelo `fixture`.
- [ ] V-05a: o mesmo `requestKey` duas vezes, inclusive ao mesmo tempo → um pedido e uma mensagem, com nível e item selecionado gravados
- [ ] V-05b: outro envio com um pedido ativo → recusado, e a segunda mensagem não aparece na conversa
- [ ] V-05c: Ana e Bruno no mesmo projeto, e Ana em dois projetos → os pedidos são aceitos e não se bloqueiam
- [ ] V-05d: cancelar um pedido na fila → fica cancelado e nenhuma máquina o assume
- [ ] V-05e: cancelar em execução → o `heartbeat` seguinte devolve falso, e a guarda recusa gravar com aquele `fence`
- [ ] V-05f: lease vencido na primeira execução → retomado com `fence` maior e tentativa 2
- [ ] V-05g: segunda queda → falhou, com motivo interrompido, e não é assumido de novo
- [ ] V-05h: a execução antiga tenta encerrar o pedido depois da retomada → recusada pelo `fence`
- [ ] V-05i: dois pedidos na mesma máquina → o segundo só é assumido quando o primeiro termina
- [ ] V-05k: tentar de novo um pedido que falhou → novo pedido na fila com a mesma mensagem e o mesmo contexto; um pedido concluído não pode ser repetido
- [ ] V-04d: cancelar a remoção pendente → descartada, registrada na conversa, e o mapa não muda
- [ ] V-04e: enviar outra mensagem com uma remoção pendente → a remoção é descartada, com o registro antes da nova mensagem

## Critérios de sucesso
- Mini-tarefas marcadas, com o "Pronto quando" executado, e testes atribuídos passando.
- Nenhum teste usa espera fixa para simular concorrência ou prazo.
- Typecheck de `packages/api` sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-30 · 03.1 · Criados `MapChatDao`, `MapError`, serviço de envio, persistência transacional do mapa/mensagem/pedido e testes PostgreSQL para idempotência concorrente, pedido ativo e isolamento por pessoa/projeto. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-send.test.ts` — passou (1 arquivo, 3 testes). A primeira execução apontou o acesso incorreto ao DB no helper; corrigido e repetido com sucesso.
- 2026-12-30 · 03.2 · Criados claim por host, lease de 60 s, fence, guarda de claim, varredura com uma retomada e falha interrompida na segunda queda. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-claim.test.ts` — passou (1 arquivo, 4 testes). A primeira execução encontrou comparação uuid/texto no join da mensagem e o cenário de fila usava a mesma pessoa (bloqueado corretamente); corrigidos e repetidos com sucesso. Após ajuste do envio para gravar o ID da mensagem no contexto interno do pedido, 03.1 foi executada novamente e passou.
- 2026-12-30 · 03.3 · Implementados cancelamento por pessoa, retry na máquina atual sem repetir mensagem e descarte de remoção serializado com envio. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/application-map-request-actions.test.ts` — passou (1 arquivo, 5 testes); `pnpm --dir packages/api typecheck` — passou.
