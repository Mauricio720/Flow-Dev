---
status: completed
title: Banco da compreensão — migration 0076 e acesso aos dados
type: backend
complexity: high
---

# Task 02: Banco da compreensão — migration 0076 e acesso aos dados

## Visão geral
Cria as quatro tabelas da §14 e os dois acessos a elas: um para o serviço (pedir, cancelar, abrir) e outro para o worker (pegar, renovar, encerrar). A concorrência mora aqui: um pedido ativo por vez, lease com fence e uma retomada só.

<critical>
- LEIA a spec (`spec.md`), as restrições globais de `_tasks.md` e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- RODE SÓ OS TESTES INDICADOS, por arquivo. Não rode a suíte completa de nenhum pacote. Os e2e rodam uma vez, na mini-tarefa 09.3.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- §14 e §20: migration `0076_comprehension.sql`, aditiva e com rollback; `project_agent_settings.agent` passa a aceitar `skill_human`.
- REQ-012: um pedido ativo por experiência, tipo e ilustração, garantido no banco.
- B-07 (dados): a mesma máquina retoma uma vez; na segunda queda, ou após 10 min com o lease vencido, o pedido falha com `interrupted` e libera outro.
- B-10: ao gravar um texto novo, as imagens antigas somem e as ilustrações ativas são canceladas.
- NFR-03 (dados): no máximo um texto e uma ilustração em execução por máquina.
- Não muda (§9): escolhas de agente já salvas e o padrão atual.

## Interfaces
- **Consome (task 01):** `SourceFile`, `UnreadReference`, `ExperienceContent`, `ExperienceReport`, `ComprehensionFailure`, `CONTRACT_VERSION`.
- **Produz:**
  - `packages/api/src/application/database/dao/comprehensionDao.ts`:

```ts
type ExperienceKey = { projectId: string; profile: string; sourceHash: string };
type OpeningKey = { userId: string; projectId: string; sourceType: string; sourceRef: string };
interface ComprehensionDao {
  findByKey(key: ExperienceKey): Promise<StoredExperience | null>;
  findById(experienceId: string): Promise<StoredExperience | null>;
  lastOpened(key: OpeningKey): Promise<StoredExperience | null>;
  recordOpening(key: OpeningKey, experienceId: string): Promise<void>;
  hasOpening(userId: string, experienceId: string): Promise<boolean>;
  enqueueText(input: NewTextRequest): Promise<StoredRequest>;
  enqueueIllustration(input: NewIllustrationRequest): Promise<StoredRequest>;
  findRequest(requestId: string): Promise<StoredRequest | null>;
  cancelQueued(requestId: string): Promise<StoredRequest | null>;
  latestRequests(experienceId: string): Promise<StoredRequest[]>;
  hostBusy(input: { hostId: string; kind: RequestKind; now: Date }): Promise<boolean>;
  states(input: CatalogStatesQuery): Promise<StoredItemState[]>;
}
```

  - `packages/api/src/application/database/dao/comprehensionWorkerDao.ts`: `claim({ hostId, kind })`, `heartbeat(claim)`, `completeText(claim, result)`, `completeIllustration(claim, result)`, `fail(claim, reason)`, `requeue(claim)` e `sweep()`. `ComprehensionClaim` traz `requestId`, `experienceId`, `projectId`, `profile`, `kind`, `illustrationKey`, `hostId`, `fence`, `attempts`, `files`, `unread`, `requestedBy`, `sourceType` e `sourceRef`.
  - `packages/api/src/application/database/dao/comprehensionImageDao.ts`: `find(imageId): Promise<{ id: string; projectId: string; experienceId: string } | null>` e `readContent(imageId)`.
  - Constantes em `packages/api/src/application/comprehension/comprehensionWorkerRules.ts`: `COMPREHENSION_LEASE_MS = 60_000`, `COMPREHENSION_ABANDONED_MS = 600_000`, `COMPREHENSION_MAX_ATTEMPTS = 2`.

## Mini-tarefas

- [x] **02.1 — Migration 0076, rollback e esquema Drizzle**
  - **Arquivos:** `packages/api/drizzle/0076_comprehension.sql`, `0076_comprehension_rollback.sql` (criar), `drizzle/meta/_journal.json`, `drizzle/MIGRATION.md`; `src/infra/database/schema/comprehension.ts` (criar), `schema/projectAgentSettings.ts`, `schema.ts`; `test/databaseMigrations.ts`, `test/comprehension-migration.test.ts` (criar), `test/agent-settings-dao.test.ts`
  - **Testes:** V-12a, V-12b, V-12c, V-12d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-migration.test.ts test/agent-settings-dao.test.ts` passa
  - **Nota:** o `when` do journal precisa ser maior que o da 0075 (`1795800000016`).
- [x] **02.2 — Pedir, cancelar, abrir e ler estados**
  - **Arquivos:** `src/application/database/dao/comprehensionDao.ts`, `src/infra/database/dao/comprehension/drizzleComprehensionDao.ts`, `comprehensionEnqueue.ts`, `comprehensionStates.ts` (criar), `test/comprehension-support.ts`, `test/comprehension-dao.test.ts` (criar)
  - **Testes:** V-05a, V-05b, V-05c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-dao.test.ts` passa
- [x] **02.3 — Pegar, renovar, repetir e abandonar pedidos**
  - **Arquivos:** `src/application/database/dao/comprehensionWorkerDao.ts`, `src/application/comprehension/comprehensionWorkerRules.ts`, `src/infra/database/dao/comprehension/drizzleComprehensionWorkerDao.ts`, `comprehensionClaim.ts` (criar), `test/comprehension-claim.test.ts` (criar)
  - **Testes:** V-05d, V-05e, V-05f, V-09a, V-09b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-claim.test.ts` passa
- [x] **02.4 — Gravar texto e ilustração sem perder o que já estava pronto**
  - **Arquivos:** `src/infra/database/dao/comprehension/comprehensionSettlement.ts`, `drizzleComprehensionImageDao.ts` (criar), `src/application/database/dao/comprehensionImageDao.ts` (criar), `test/comprehension-settlement.test.ts` (criar)
  - **Testes:** V-05g, V-05h, V-07a, V-07b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-settlement.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Caminhos relativos a `packages/api`. Skill: `layered-backend`.

- **Colunas:** exatamente as da §14. `source_files` guarda `{ files, unread }`, porque o worker precisa das referências não lidas para o relatório e a tela, para REQ-036. `profile` e `source_type` são texto sem lista fechada.
- **Índice parcial único:** (`experience_id`, `kind`, `coalesce(illustration_key, '')`) onde `state in ('queued','running')`. No conflito, `enqueueText` relê e devolve o pedido ativo.
- **Pegar um pedido:** `for update skip locked`, só do próprio `host_id`. "Uma por máquina" não pode depender de haver um processo só: em desenvolvimento o `tsx watch` pode sobrepor dois. Use um advisory lock por (`host_id`, `kind`) na transação e recuse se houver outro `running` com lease válido.
- **Toda gravação final** confere `fence`, `state = 'running'` e o lease. Resultado atrasado não grava nada.
- **`completeText`**, em uma transação: conteúdo, relatório, agente, modelo, esforço, `contract_version` e `generated_at`; apaga imagens; cancela ilustrações ativas; cria um pedido por ilustração do conteúdo, com o `host_id` e o `requested_by` do texto; grava a abertura de quem pediu; encerra o pedido.
- **Imagem trocada recebe `id` novo:** a rota de imagem responde com cache imutável.
- **`states`** responde a lista inteira em uma consulta (NFR-01), por (`profile`, `source_hash`) e pela última abertura.

### Arquivos relevantes
- `src/infra/database/dao/tasks/planningWorkerClaim.ts`: padrão de claim, lease e fence.
- `src/infra/database/schema/tasks/qaImages.ts`: `bytea` e as checagens de tamanho.
- `test/fixture.ts`, `test/work-machines-migration-support.ts`: projeto, usuários e teste de migration.

### Arquivos afetados
- `src/infra/database/schema.ts` e `test/databaseMigrations.ts`: uma linha cada.
- `test/agent-settings-dao.test.ts`: o nome do caso que cita "outside issue_author and planning".

### Decisões relacionadas
- DEC-04 e DEC-05 (§17).

## Premissas
- **Fila de máquina desligada:** um pedido que nunca começou continua na fila. A saída é o aviso de REQ-015 e o Cancelar; a §16 só encerra pedidos com lease vencido.

## Testes atribuídos
- [ ] V-12a: banco na 0075 com escolhas de `issue_author` e `planning` salvas → a 0076 aplica e as duas linhas ficam idênticas · migration em Postgres
- [ ] V-12b: depois da 0076 → `skill_human` é aceito e um agente desconhecido é recusado · Postgres
- [ ] V-12c: rollback com uma linha `skill_human` e uma experiência → somem as quatro tabelas e só a linha `skill_human`; a 0076 aplica de novo · migration em Postgres
- [ ] V-12d: apagar o projeto → somem experiências, pedidos, imagens e aberturas dele · Postgres
- [ ] V-05a: dois `enqueueText` simultâneos para a mesma fonte → um pedido só, com o mesmo id nas duas respostas · DAO + Postgres
- [ ] V-05b: cancelar na fila → `cancelled` e um novo pedido é aceito; cancelar em execução → `null` e o pedido segue · DAO + Postgres
- [ ] V-05c: estados de cinco itens (sem experiência, em geração, pronta, com fonte diferente da última aberta, falhou sem experiência) → cada um com o estado da §7.4, em uma consulta · DAO + Postgres
- [ ] V-05d: lease vencido na primeira execução → a mesma máquina pega de novo com fence maior; na segunda queda → `failed` com `interrupted` · DAO + Postgres, relógio injetado
- [ ] V-05e: lease vencido há 9 min 59 s → outra máquina não encerra; há 10 min → encerra com `interrupted` e um novo pedido é aceito · DAO + Postgres, relógio injetado
- [ ] V-05f: `requeue` na primeira tentativa → volta à fila; na segunda → não há terceira · DAO + Postgres
- [ ] V-05g: `completeText` com fence antigo → nada muda na experiência · DAO + Postgres
- [ ] V-05h: `fail` com uma experiência já pronta → o conteúdo anterior continua o mesmo e o motivo fica no pedido · DAO + Postgres
- [ ] V-07a: texto regravado com uma imagem pronta e uma ilustração em execução → a imagem some, o pedido antigo vira `cancelled` e o resultado atrasado dele não é gravado · DAO + Postgres
- [ ] V-07b: nova ilustração concluída sobre uma existente → fica uma imagem, com `id` novo; se falhar, a antiga continua · DAO + Postgres
- [ ] V-09a: dois `claim` simultâneos de texto na mesma máquina, com dois pedidos na fila → só um é entregue; a ilustração pode rodar junto · DAO + Postgres
- [ ] V-09b: pedido da máquina `casa:ana` → `notebook:ana` não o recebe · DAO + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- `drizzle/MIGRATION.md` tem a seção da 0076, com o que o rollback perde.
- `pnpm --dir packages/api typecheck` sem erros; nenhuma regra do `AGENTS.md` violada.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->

- 2026-12-24 · 02.2 · DAO de leituras, aberturas, enqueue e cancelamento; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-dao.test.ts` passou (2 testes).
- 2026-12-24 · 02.3 · lease, fence, retry e isolamento host/kind; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-claim.test.ts` passou (2 testes).
- 2026-12-24 · 02.4 · settlement de texto/imagem, abertura e PNG; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-settlement.test.ts` passou (4 testes); `pnpm --dir packages/api typecheck` passou.

- 2026-12-24 · 02.1 · migration 0076, rollback, schema, journal, documentação e testes de Postgres; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension-migration.test.ts test/agent-settings-dao.test.ts` passou (2 arquivos/8 testes).
