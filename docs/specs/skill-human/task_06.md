---
status: completed
title: Worker — gerar textos e ilustrações na máquina de quem pediu
type: backend
complexity: critical
---

# Task 06: Worker — gerar textos e ilustrações na máquina de quem pediu

## Visão geral
Cria os dois laços do `tasksWorker` que executam os pedidos: um de texto e um de ilustração, fora das duas vagas atuais. Ao terminar, um pedido feito pela API vira experiência conferida, e uma queda no meio não deixa nada preso.

<critical>
- LEIA a spec (`spec.md`), as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-011: o texto usa o agente, o modelo e o esforço salvos para "Skill Human".
- REQ-013 (dados): a falha guarda um motivo da §15.
- REQ-016: a experiência atual só é trocada quando a nova fica pronta.
- REQ-020 e REQ-021 (dados): o perfil guia a análise, e o que não foi encontrado fica no relatório.
- REQ-050 e REQ-051 (dados): com o texto pronto, as ilustrações são pedidas sozinhas, no máximo 2, e a experiência já pode ser lida.
- REQ-053 (dados): ilustração que falha não muda a experiência.
- REQ-060: um tipo novo gera e é lido só com registro.
- NFR-02, NFR-03, B-07, B-10 e §19.
- Não muda (§9): Issue Author, Planejamento e publicação continuam com as duas vagas atuais.

## Interfaces
- **Consome:** `verifyExperience`, `CONTRACT_VERSION` (01); `ComprehensionWorkerDao`, `comprehensionWorkerRules` (02); `ComprehensionTextGateway`, `ComprehensionImageGateway`, `ComprehensionRunError`, CLI falsa com `fake-scenario.json` (04); `createComprehensionRegistry`, `ComprehensionService` (05).
- **Produz:**

```ts
class ComprehensionTextWorker { tick(signal?: AbortSignal): Promise<boolean> }
class ComprehensionIllustrationWorker { tick(signal?: AbortSignal): Promise<boolean> }
class ComprehensionWorkerPool { run(signal: AbortSignal): Promise<void> }
function createComprehensionWorkerPool(input: { database: Database; runner: LocalAgentRunner; illustrations: CodexIllustrationRunner; hostId?: string; registry?: ComprehensionRegistry }): ComprehensionWorkerPool;
```

  - A task 09 usa `createComprehensionWorkerPool` com a CLI falsa.

## Mini-tarefas

- [x] **06.1 — Laço de texto: gerar, conferir e gravar**
  - **Arquivos:** `src/controllers/comprehensionTextWorker.ts`, `comprehensionWorkerLease.ts` (criar), `test/comprehension-worker-support.ts`, `test/comprehension-text-worker.test.ts` (criar)
  - **Testes:** V-05r, V-05s, V-05t, V-05u, V-09h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-text-worker.test.ts` passa
- [x] **06.2 — Segunda tentativa, queda do serviço e desligamento**
  - **Arquivos:** `src/controllers/comprehensionTextWorker.ts`, `src/application/comprehension/comprehensionWorkerRules.ts`, `test/comprehension-worker-recovery.test.ts` (criar)
  - **Testes:** V-05v, V-05w, V-05x
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-worker-recovery.test.ts` passa
- [x] **06.3 — Laço de ilustração**
  - **Arquivos:** `src/controllers/comprehensionIllustrationWorker.ts` (criar), `test/comprehension-illustration-worker.test.ts` (criar)
  - **Testes:** V-07j, V-07k, V-07l, V-07m
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-illustration-worker.test.ts` passa
- [x] **06.4 — Ligar os laços ao `tasksWorker`, com log**
  - **Arquivos:** `src/controllers/comprehensionWorkerPool.ts`, `comprehensionWorkerEvents.ts`, `src/infra/comprehensionWorkerComposition.ts` (criar), `src/cli/tasksWorker.ts`, `test/comprehension-worker-pool.test.ts` (criar)
  - **Testes:** V-09i, V-09j, V-09k
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-worker-pool.test.ts test/composition.test.ts` passa
- [x] **06.5 — Prova do encaixe com um tipo fictício**
  - **Arquivos:** `test/comprehension-new-source.test.ts` (criar)
  - **Testes:** V-06i, V-08b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-new-source.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Caminhos relativos a `packages/api`. Skill: `layered-backend`.

- **Padrão:** `taskPlanningWorkerController.ts` (tick, renovação a cada 15 s, aborto quando a renovação falha) e `taskWorkerController.ts` (laço com espera de 5 s). O que for comum aos dois laços fica em `comprehensionWorkerLease.ts`.
- **Escolha do agente:** resolvida ao pegar o pedido, não ao pedir. Se o modelo saiu do catálogo nesse meio tempo, o motivo é `agent_unavailable`.
- **Resultado:** `low_fidelity` → falha com esse motivo; `empty` → `invalid_output`. Só `provider_failed` e `interrupted` têm segunda tentativa.
- **Ilustração:** `purpose` e `scene` vêm do bloco de mesma chave no conteúdo gravado. Sem o bloco, o pedido é encerrado como cancelado.
- **Desligamento:** ao abortar (SIGTERM), o pedido não vira falha. Ele fica com o lease, que vence, e a mesma máquina retoma uma vez.
- **`tasksWorker.ts`:** `Promise.all` do pool atual com o novo. Um erro inesperado em um laço é registrado e o laço continua, sem derrubar o outro nem o pool atual. `sweep()` roda a cada volta do laço de texto.
- **Log:** uma linha por pedido, com id, perfil, agente, modelo, duração, resultado, motivo, unidades, descartes e seções não cobertas. Nunca texto da fonte nem do pedido.
- Nos testes, use `ProviderRunner` com `claudeBin` e `codexBin` apontando para a CLI falsa e um `HOME` temporário com `.codex/auth.json` e `fake-scenario.json`.

### Arquivos relevantes
- `src/controllers/planningWorkerEvents.ts`: formato do log.
- `src/infra/agentComposition.ts`: `ProviderRunner` do serviço, reaproveitado para o texto.
- `test/task-worker-claim.test.ts`: pedido de Issue Author em teste.

### Arquivos afetados
- `src/cli/tasksWorker.ts`.

### Decisões relacionadas
- DEC-03, DEC-05 e DEC-06 (§17).

## Premissas
- **Tempo limite não repete:** `timeout` falha na primeira vez, porque a §16 só repete `provider_failed` e `interrupted`.

## Testes atribuídos
- [x] V-05r: pedido na fila e CLI falsa com resposta válida → `view` mostra a experiência com conteúdo, relatório e os papéis não encontrados · serviço + worker + Postgres; CLI falsa
- [x] V-05s: experiência pronta e nova geração com limite de uso → a anterior continua na `view`, com o pedido `failed` e motivo `usage_limit` · serviço + worker + Postgres; CLI falsa
- [x] V-05t: "Gerar de novo" em execução → a `view` ainda mostra a anterior; ao terminar, mostra a nova · serviço + worker + Postgres; CLI falsa
- [x] V-05u: 5 de 20 trechos inexistentes → `low_fidelity`, sem segunda tentativa; resposta fora do formato → `invalid_output`, sem segunda tentativa · worker + Postgres; CLI falsa
- [x] V-05v: CLI sai com erro duas vezes → duas execuções e falha `provider_failed`; erro só na primeira → pronta · worker + Postgres; CLI falsa
- [x] V-05w: serviço abortado durante a geração → o pedido continua `running`; vencido o lease, a mesma máquina retoma e conclui; numa segunda queda → `interrupted` · worker + Postgres; relógio injetado
- [x] V-05x: execução que passa do tempo máximo → processo encerrado e motivo `timeout`, sem segunda tentativa · worker + Postgres; CLI falsa, limite injetado
- [x] V-06i: Ana pede, o arquivo muda antes de ela abrir o resultado → a `view` mostra a experiência pronta com `outdated: true` · serviço + worker + Postgres
- [x] V-07j: conteúdo com 2 ilustrações → a experiência está pronta antes das imagens; depois, as duas aparecem com texto alternativo · workers + Postgres; CLI falsa
- [x] V-07k: Codex sem login, com o texto gerado pelo Claude → experiência pronta e as duas ilustrações com `agent_unavailable` · workers + Postgres; CLI falsa
- [x] V-07l: texto regerado enquanto a imagem antiga é desenhada → a imagem antiga não é gravada, e só as novas são pedidas · workers + Postgres; CLI falsa
- [x] V-07m: "Gerar outra" que falha → a imagem atual continua; que conclui → a imagem muda de id · workers + Postgres; CLI falsa
- [x] V-08b: tipo fictício registrado só com fonte e perfil → pede, gera, confere e lê pela mesma API, sem tabela nem coluna nova · serviço + worker + Postgres; CLI falsa
- [x] V-09h: "Skill Human" salvo com Codex → a CLI chamada é a do Codex, com o modelo e o esforço salvos · worker + Postgres; CLI falsa
- [x] V-09i: texto do Skill Human em execução → pedidos de Issue Author e de Planejamento são atendidos sem esperar · pools reais + Postgres
- [x] V-09j: erro inesperado no laço de ilustração → o de texto e o pool atual seguem atendendo · pools + Postgres
- [x] V-09k: pedido concluído e pedido com falha → uma linha de log cada, com os campos da §19 e sem nenhum trecho da fonte · worker + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- `MAX_WORKER_SLOTS` e `WORK_KINDS` não mudaram.
- `pnpm --dir packages/api typecheck` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-24 · 06.1 · laço de texto, lease e `comprehensionClaimRun.ts` (o que os dois laços têm em comum). `… test/comprehension-text-worker.test.ts`: 6/6.
- 2026-12-24 · 06.2 · segunda tentativa, desligamento e abandono. `… test/comprehension-worker-recovery.test.ts test/comprehension-claim.test.ts test/comprehension-settlement.test.ts`: 10/10. Desvio em arquivo da tarefa 02: a varredura devolvia à fila o pedido com lease vencido, e numa máquina desligada ele nunca falhava; agora ele continua `running` até a própria máquina retomar ou passarem os 10 min (B-07). O DAO do worker passou a receber o relógio.
- 2026-12-24 · 06.3 · laço de ilustração. `… test/comprehension-illustration-worker.test.ts`: 5/5. Desvios: a gravação do texto cancela as ilustrações antes de apagar as imagens e a gravação final trava a linha do pedido (uma imagem antiga podia entrar na experiência nova); `pruneBlocks` limita a 2 ilustrações (REQ-050 não era aplicado em nenhum ponto).
- 2026-12-24 · 06.4 · pool, composição, log e `tasksWorker`. `… test/comprehension-worker-pool.test.ts test/composition.test.ts`: 6/6.
- 2026-12-24 · 06.5 · tipo fictício. `… test/comprehension-new-source.test.ts`: 2/2; `pnpm --dir packages/api typecheck` sem erros. Regressão dos arquivos tocados: `… test/comprehension-*.test.ts test/skill-human-*.test.ts test/composition.test.ts test/agent-settings*.test.ts test/migrations.test.ts`: 82/82; unitários de `comprehension`, `skill-human`, `infra/comprehension` e `infra/agents`: 113/113.
