---
status: completed
title: Worker em duas etapas
type: backend
complexity: critical
---

# Task 08: Worker em duas etapas

## Visão geral
Liga o pipeline à fila. O worker lê, guarda a leitura conferida, compõe e grava. Quando algo falha, a pessoa continua com o que ficou pronto, e a nova tentativa refaz só o que faltou. Imagens que não mudaram são mantidas.

<critical>
- LEIA a spec (`spec.md`), o apêndice `contrato.md`, as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 10.4.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001 e REQ-040 (dados): leitura conferida antes da composição, com a etapa gravada.
- US-04, REQ-041 a REQ-043, regra 7.5, B-02 e B-03: o que fica e o que se refaz depois de cada falha.
- REQ-052 e regra 7.4: imagem de mesma identidade mantida; só as demais são pedidas.
- NFR-02: no máximo duas composições por execução. NFR-05: imagem só com finalidade e cena.
- §16 e §19: transações sob o mesmo lease e fence; log por pedido.
- Não muda (§9): um texto e uma imagem por máquina; segunda tentativa só em `provider_failed` e `interrupted`; reaproveitamento por conteúdo; vagas dos outros agentes.

## Interfaces
- **Consome:** `ComprehensionPipeline` (04); `illustrationIdentity` (02); colunas da 0077 e `readableExperience` (07).
- **Produz:**

```ts
type StoredKnowledge = { version: 2; units: UnitV2[]; report: ExperienceReportV2; choice: AgentChoice };
interface ComprehensionWorkerDao { /* atuais, e: */
  beginStage(claim, stage: RequestStage): Promise<boolean>;
  saveKnowledge(claim, knowledge: StoredKnowledge): Promise<boolean>;   // grava e passa a composing
  failComposition(claim, reason: ComprehensionFailure, partial: StoredKnowledge): Promise<boolean>;
}
type ComprehensionClaim = /* atual */ & { stage: RequestStage | null; knowledge: StoredKnowledge | null };
```

  - `CONTRACT_VERSION` passa a 2.
  - A task 10 usa a CLI falsa por etapa, com `createComprehensionWorkerPool`.

## Mini-tarefas

- [x] **08.1 — Leitura guardada e leitura parcial no banco**
  - **Arquivos:** `src/application/database/dao/comprehensionWorkerDao.ts`, `src/infra/database/dao/comprehension/{comprehensionClaim,drizzleComprehensionWorkerDao,comprehensionSettlement}.ts`, `comprehensionStageSettlement.ts`, `test/comprehension-stages.test.ts` (criar)
  - **Testes:** V-05i, V-05j, V-05k
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-stages.test.ts test/comprehension-claim.test.ts test/comprehension-settlement.test.ts` passa
- [x] **08.2 — Gerar em duas etapas**
  - **Arquivos:** `src/controllers/{comprehensionTextWorker,comprehensionClaimRun}.ts`, `src/infra/comprehensionWorkerComposition.ts`, `experienceContent.ts` (versão), `test/comprehension-worker-support.ts`, `test/comprehension-service-support.ts`, `test/comprehension-text-worker.test.ts`, `test/comprehension-two-stages.test.ts` (criar)
  - **Testes:** V-05l, V-05m, V-05n, V-05o, V-05p
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-two-stages.test.ts test/comprehension-text-worker.test.ts` passa
- [x] **08.3 — Tentar de novo e retomar sem refazer a leitura**
  - **Arquivos:** `src/infra/database/dao/comprehension/comprehensionEnqueue.ts`, `src/controllers/comprehensionTextWorker.ts`, `test/comprehension-stage-recovery.test.ts` (criar), `test/comprehension-worker-recovery.test.ts`
  - **Testes:** V-05q, V-05r, V-05s, V-05t, V-05u
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-stage-recovery.test.ts test/comprehension-worker-recovery.test.ts` passa
- [x] **08.4 — Manter as imagens que não mudaram**
  - **Arquivos:** `src/infra/database/dao/comprehension/{comprehensionSettlement,illustrationSettlement}.ts` (criar o segundo), `src/controllers/comprehensionIllustrationWorker.ts`, `test/comprehension-kept-images.test.ts` (criar), `test/comprehension-illustration-worker.test.ts`
  - **Testes:** V-04d, V-04e, V-04f, V-04g, V-04h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-kept-images.test.ts test/comprehension-illustration-worker.test.ts test/comprehension-illustration-redo.test.ts test/comprehension-images.test.ts` passa
- [x] **08.5 — Log por etapa e retirada da geração v1**
  - **Arquivos:** `src/controllers/comprehensionWorkerEvents.ts`, `test/comprehension-worker-pool.test.ts` e o apoio dele; remover `generate` do gateway, `comprehensionPrompt.ts`, `verifyExperience.ts`, `pruneBlocks.ts`, o JSON Schema da v1, `resources/agents/skill-human/SKILL.md` e os testes deles
  - **Testes:** V-05v
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-worker-pool.test.ts test/comprehension-new-source.test.ts test/comprehension-view.test.ts test/comprehension-requests.test.ts` e `pnpm --dir packages/api exec vitest run src/application/comprehension src/application/services/comprehension src/infra/comprehension src/infra/agents/agentInstructions.test.ts` passam; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros

## Detalhes de implementação
Caminhos relativos a `packages/api`. Skill: `layered-backend`.

- **Fence em toda gravação:** `beginStage`, `saveKnowledge` e `failComposition` usam `hasActiveClaim`, como `completeText`. Se uma delas devolver falso, o resultado é `stale` e nada mais é gravado.
- **Sucesso:** a transação grava o conteúdo, ajusta as imagens, registra a abertura, apaga `knowledge` e conclui o pedido.
- **Falha na composição:** `failComposition` mantém `knowledge` e só grava a leitura parcial se a experiência não tem conteúdo. A tabela exige agente, modelo, esforço e data junto com o conteúdo; por isso `knowledge` guarda também quem fez a leitura.
- **Abandono:** `sweepComprehension` encerra pedidos sem passar pelo worker. Se o pedido já tinha `knowledge` e a experiência não tem conteúdo, a varredura também grava a leitura parcial, na mesma transação.
- **Segunda tentativa automática:** enquanto houver outra tentativa, `provider_failed` devolve o pedido à fila com a etapa e a leitura.
- **Copiar a leitura:** no `enqueueText`, olhe o último pedido de texto da mesma experiência que não foi cancelado. Copie se ele falhou, tem `knowledge` e a versão é a atual. A fonte igual já está garantida, porque outra fonte é outra experiência.
- **Imagens:** calcule a identidade de cada ilustração nova e compare com as gravadas. Mesma identidade: fica, com o mesmo id, mesmo que a chave tenha mudado. Existe unicidade por chave: apague primeiro as que saem e troque as chaves sem colisão no meio.
- **Log:** etapa final, duração de cada etapa, leitura reaproveitada, tentativas de composição, módulos por tipo, descartados por motivo e imagens mantidas. Sem texto da fonte, do pedido ou das recusas.
- Os testes existentes que gravam conteúdo v1 continuam válidos para a abertura; os do worker passam a roteiros por etapa.

### Arquivos relevantes
- `src/controllers/comprehensionClaimRun.ts`: decisão entre falhar e devolver à fila.
- `test/comprehension-worker-recovery.test.ts`: queda do serviço com relógio injetado.

### Arquivos afetados
- `test/fixtures/agents/fakeCli.mjs`: já responde por etapa (04.2).

### Decisões relacionadas
- DEC-01 e DEC-03 (§17); riscos da §21.

## Premissas
- **Agente trocado entre as etapas:** a experiência registra o agente da composição; a leitura parcial, o da leitura.
- **Cancelar uma nova tentativa** não perde a leitura guardada: o pedido seguinte volta a usá-la.

## Testes atribuídos
- [x] V-05i: leitura guardada com o pedido em execução → etapa composição e leitura completa no pedido; com fence antigo → nada gravado · DAO + Postgres
- [x] V-05j: falha definitiva na composição, sem conteúdo → leitura parcial gravada, abertura registrada e leitura mantida no pedido; com conteúdo → experiência intacta · DAO + Postgres
- [x] V-05k: pedido em composição abandonado além do prazo → falho por interrupção e leitura parcial legível para quem pediu · DAO + Postgres; relógio injetado
- [x] V-05l: item sem experiência → a `view` mostra a etapa leitura, depois composição e, no fim, a experiência com plano e seções; a leitura guardada some do pedido · serviço + worker + Postgres; CLI falsa
- [x] V-05m: falha na leitura sem experiência → motivo e etapa leitura, sem leitura parcial; com experiência → ela continua · serviço + worker + Postgres; CLI falsa
- [x] V-05n: falha na composição sem experiência → leitura parcial com motivo; com experiência v2 ou v1 → ela continua · serviço + worker + Postgres; CLI falsa
- [x] V-05o: primeira composição recusada e segunda aceita → pronta, com uma leitura e duas composições · serviço + worker + Postgres; CLI falsa
- [x] V-05p: duas recusas → `composition_invalid`, uma execução, duas composições e nenhuma tentativa automática · serviço + worker + Postgres; CLI falsa
- [x] V-05q: Tentar de novo depois da falha na composição → a CLI recebe só o pedido de composição, e a explicação substitui a leitura parcial · serviço + worker + Postgres; CLI falsa
- [x] V-05r: a fonte muda entre a falha e o Tentar de novo → leitura e composição para a fonte nova · serviço + worker + Postgres; CLI falsa
- [x] V-05s: o serviço cai entre a leitura e a composição → a mesma máquina retoma na composição, com uma leitura no total · worker + Postgres; relógio injetado
- [x] V-05t: erro da CLI na composição → volta à fila uma vez e retoma na composição; no segundo erro → falha com leitura parcial · worker + Postgres; CLI falsa
- [x] V-05u: nova tentativa cancelada na fila e outra pedida → a leitura é reaproveitada; "Gerar de novo" em experiência pronta → refaz as duas etapas · serviço + worker + Postgres; CLI falsa
- [x] V-05v: pedido pronto e pedido com falha → uma linha de log cada, com os campos da §19 e sem nenhum trecho da fonte, do pedido ou da recusa · worker + Postgres
- [x] V-04d: gerar de novo com a mesma finalidade e cena → a imagem mantém o id e nenhum pedido de imagem é criado, mesmo com a chave trocada entre duas ilustrações · workers + Postgres; CLI falsa
- [x] V-04e: uma cena muda e a outra não → só a mudada é pedida de novo, e a imagem antiga dela sai · workers + Postgres; CLI falsa
- [x] V-04f: imagem antiga sem identidade → refeita na próxima geração · workers + Postgres; CLI falsa
- [x] V-04g: pedido de imagem gravado pela CLI → só finalidade e cena, sem fonte, afirmações nem caminhos · worker de imagem + CLI falsa
- [x] V-04h: Codex sem login → experiência completa e imagem com `agent_unavailable`; Tentar de novo cria só o pedido da imagem · serviço + workers + Postgres; CLI falsa

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- Da v1 sobram só os tipos e a conversão usados ao abrir.
- `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-25 · 08.1 · `beginStage`, `saveKnowledge` e `failComposition` sob o mesmo claim; leitura parcial também na varredura. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-stages.test.ts test/comprehension-claim.test.ts test/comprehension-settlement.test.ts` — passou (3 arquivos, 11 testes); `typecheck` da API — passou. Desvios: `comprehensionClaimGuard.ts` (claim ativo e abertura, usados pelas duas liquidações) e `test/comprehension-knowledge-support.ts`; o claim ganhou `sourceHash` para a identidade das imagens (08.4).
- 2026-12-25 · 08.2 · Worker lê, guarda a leitura, compõe pelo pipeline e grava a v2; falha definitiva depois da leitura vai para `failComposition`; `CONTRACT_VERSION` = 2. `vitest run --config vitest.integration.config.ts` nos 15 arquivos `comprehension-*`/`skill-human-list` afetados — passou (60 testes); `typecheck` da API — passou. Desvios: `completeQueuedText` passou a gravar a linha v1 direto (o settlement só aceita v2); as etapas são observadas com um gateway que envolve o real, sem mudar a CLI falsa. `comprehensionWorkerComposition.ts` não precisou mudar.
- 2026-12-25 · 08.3 · `enqueueText` copia a leitura do último pedido não cancelado que falhou; o worker retoma na composição. `vitest … test/comprehension-stage-recovery.test.ts test/comprehension-worker-recovery.test.ts` — passou (10 testes); typecheck — ok.
- 2026-12-25 · 08.4 · Imagens mantidas pela identidade (`illustrationSettlement.ts`), com troca de chaves em dois passos; pedidos de imagem falhos são apagados e os ativos cancelados. `vitest … test/comprehension-kept-images.test.ts test/comprehension-illustration-worker.test.ts test/comprehension-illustration-redo.test.ts test/comprehension-images.test.ts` (mais settlement, stages, two-stages e views) — passou (36 testes); unitários de composição e gateway — 34 testes; typecheck — ok. Desvios: `ILLUSTRATION_CHOICE` passou ao núcleo para o worker de texto calcular a identidade; `completeText` devolve `{ keptImages }` para o log.
- 2026-12-25 · 08.5 · Log com etapa, duração por etapa, leitura reaproveitada, composições, módulos por tipo, descartes por motivo e imagens mantidas; removidos `generate`, o prompt, a poda, o esquema da v1, `SKILL.md` e os testes deles. Integração (worker-pool, new-source, view, requests, two-stages, text-worker, recovery, kept-images, illustration-worker, example-command) — passou; `vitest run src/application/comprehension src/application/services/comprehension src/infra/comprehension src/infra/agents/agentInstructions.test.ts` — 26 arquivos, 71 testes; typecheck da API e do web — passaram. Desvios: os casos de seção não coberta e de cancelamento foram portados para `verifyReading.test.ts` e `localComprehensionStages.test.ts`; `comprehensionStageFacts.ts` mantém o worker abaixo de 100 linhas.
