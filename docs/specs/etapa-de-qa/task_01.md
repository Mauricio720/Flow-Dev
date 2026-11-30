---
status: completed
title: "Persistência por tipo e isolamento da Revisão"
type: backend
complexity: high
---

# Task 01: Persistência por tipo e isolamento da Revisão

## Visão geral
Adicionar o tipo de ciclo e a tabela de capturas com migração reversível. Preservar as leituras, os padrões e a exclusão mútua da Revisão antes de ativar consumidores de QA.

<critical>
- LEIA spec.md, AGENTS.md da raiz e das pastas afetadas e .agents/rules/code-standards.md antes de começar; use as skills obrigatórias da camada.
- Cada mini-tarefa deve permanecer revisável em cerca de 10 minutos (até aproximadamente 200–300 linhas alteradas, testes incluídos). Se uma extração ultrapassar isso, divida e atualize os documentos antes de continuar, sem ampliar o escopo.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque [x] após executar e conferir seu Pronto quando.
- NÃO saia dos arquivos listados sem registrar motivo no Registro de execução; caminhos marcados como criar são propostas, os demais são referências existentes a conferir.
- TESTES JUNTO COM O CÓDIGO: leia .agents/skills/software-testing/SKILL.md e references/escolha-e-desenho.md. Asserções devem provar efeito observável específico, com oráculo da spec; nada de toBeTruthy, snapshot amplo ou apenas ausência de exceção. Use Postgres/FS/autorização reais onde indicado e dublês apenas nas fronteiras declaradas. Controle relógio/IDs; em regressão, reproduza antes de corrigir.
- Ao iniciar, mude status para in_progress aqui e no manifesto. Só conclua com todas as mini-tarefas e testes comprovados. Mantenha os registros de comandos/resultados; a revisão spec-conformance ocorre uma vez ao fim da feature.
- Respeite 100 linhas por arquivo .ts/classe, 30 por função, no máximo 3 parâmetros (ou objeto), sem comentários desnecessários, sem mais de 3 if/else encadeados e sem segredos. Divida módulos por responsabilidade.
- Durante implementação, execute somente testes afetados e agrupe typecheck do pacote; ao fim da tarefa execute uma única vez a suíte completa de cada pacote alterado (API: test e test:integration; web: test), repetindo só após falha/correção. Não defina TEST_DATABASE_URL; a integração sobe Postgres descartável. Não aumente timeout nem reduza workers.
- Rode comandos unidos por ponto e vírgula um de cada vez e confira o código de saída de cada um.
- Não execute commit/push/PR nem implementação de itens fora da spec. Para mudanças backend use layered-backend; transporte use trpc-nextjs; frontend use nextjs-folder-structure; E2E use e2e-environment. Esta tarefa não autoriza mudar skills.
</critical>

## Requisitos
- **DEC-01**: DEVE reutilizar ciclos/rodadas existentes; o índice de ciclo ativo continua global por trabalho.
- **DEC-07**: NÃO DEVE reutilizar nem alterar task_execution_* ou qa_result.
- **B-14**: DEVE parar sessões e ciclo antes de excluir o trabalho, apagando também as imagens.
- **NC-01**: DEVE preservar estados, prompts, textos e escolhas lembradas da Revisão (§9).
- **NC-03**: DEVE manter a lista Em andamento baseada apenas em ciclos review (§9).
- **MIG-01**: DEVE entregar migration 0061 e rollback, journal e FEATURE_MIGRATIONS, conforme §14 e §20.

## Interfaces
- Consome: task_review_cycles, task_review_rounds, task_terminal_sessions e task_images como padrão de bytea/checks.
- Produz: kind = review|qa, step_role = review|execute|qa_plan|qa, finalidades qa|qa_execute e task_qa_images com os campos e checks exatos de §14.
- Produz: contratos de persistência que distinguem kind nas leituras; findOpen(taskId) continua abrangendo ambos. Leitura por id valida tipo quando exposta como Revisão.

## Mini-tarefas

- [x] **01.1 — Adicionar kind e finalidades com compatibilidade dos registros antigos**
  - **Arquivos:** `packages/api/drizzle/0061_qa_cycles.sql (criar, primeira parte)`; `packages/api/drizzle/meta/_journal.json`; `packages/api/test/databaseMigrations.ts`; `packages/api/src/infra/database/schema/tasks/reviewCycles.ts`; `packages/api/src/infra/database/schema/tasks/terminal.ts`; `packages/api/src/application/services/review/reviewCycleTypes.ts`; `packages/api/src/application/database/dao/reviewCycleDao.ts`; `packages/api/src/application/terminal/sessionPurposeKind.ts`; `packages/api/test/qa-cycles-migration.test.ts (criar)`.
  - **Testes:** V-13a, V-13b.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycles-migration.test.ts` passa, com resultado registrado.
  - **Nota:** Manter os consumidores compilando: transportar kind com default review e acrescentar os novos literais sem trocar ainda as regras do motor.

- [x] **01.2 — Persistir capturas, limites e rollback completo**
  - **Arquivos:** `packages/api/drizzle/0061_qa_cycles.sql (completar)`; `packages/api/drizzle/0061_qa_cycles_rollback.sql (criar)`; `packages/api/src/infra/database/schema/tasks/qaImages.ts (criar)`; `packages/api/src/infra/database/schema.ts`; `packages/api/test/qa-cycles-migration.test.ts`.
  - **Testes:** V-13c, V-13d, V-13e.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycles-migration.test.ts` passa, com resultado registrado.

- [x] **01.3 — Filtrar as leituras de Revisão sem enfraquecer o índice global**
  - **Arquivos:** `packages/api/src/infra/database/dao/review/drizzleReviewCycleDao.ts`; `packages/api/src/infra/database/dao/review/drizzleReviewCycleView.ts`; `packages/api/src/infra/database/dao/review/drizzleReviewCycleWorkerDao.ts`; `packages/api/src/infra/database/dao/assigned-issues/reviewProgressReads.ts`; `packages/api/src/infra/database/dao/assigned-issues/workActivityReads.ts`; `packages/api/src/application/services/review/reviewStageLoader.ts`; `packages/api/test/qa-review-isolation.test.ts (criar)`.
  - **Testes:** V-12a, V-12b, V-12c, V-12d.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-review-isolation.test.ts test/review-cycle-dao.test.ts test/review-cycle-finished-read.test.ts` passa, com resultado registrado.
  - **Nota:** findLatest/padrões filtram kind; consultas do worker e findOpen não podem excluir QA. Adaptadores tipados devem preservar o contrato público tasks.review.*.

- [x] **01.4 — Excluir capturas junto do trabalho com parada coordenada**
  - **Arquivos:** `packages/api/src/infra/database/dao/issue-deletion/deletionPurge.ts`; `packages/api/src/infra/database/dao/issue-deletion/deletionPurge.test.ts`; `packages/api/test/qa-cycle-deletion.test.ts (criar)`; `packages/api/test/review-cycle-deletion.test.ts`.
  - **Testes:** V-13f.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-deletion.test.ts test/review-cycle-deletion.test.ts`. `pnpm --dir packages/api typecheck` passa, com resultado registrado.

## Detalhes de implementação
Espelhar 0053_review_cycles.sql, seu rollback e test/review-cycles-migration.test.ts. Não modificar task_review_rounds. Schema novo deve preservar FK restrict de project_id, cascades de round_id/task_id, tipos PNG/JPEG/GIF/WebP, sha256 e unicidade por rodada. O índice adicional é (task_id, kind, started_at desc). A primeira mini-tarefa deve adicionar campos e defaults compatíveis às implementações/fakes atingidos pelo contrato, registrando eventuais arquivos auxiliares.

### Arquivos relevantes
- `spec.md`, em especial §7, §13–§16 e §23: contrato e oráculos.
- `_tasks.md`: dependências, ondas, controle e cobertura.
- `packages/api/src/application/services/review/` e `packages/api/test/review-cycle-*.test.ts`: padrão a preservar.

### Arquivos afetados
Os arquivos estão enumerados por mini-tarefa acima. Helpers e testes novos devem permanecer na pasta da responsabilidade e respeitar o limite de tamanho; registre cada extração necessária no log.

### Decisões relacionadas
- DEC-01: conforme §17 da spec e o escopo desta tarefa.
- DEC-02: conforme §17 da spec e o escopo desta tarefa.
- DEC-07: conforme §17 da spec e o escopo desta tarefa.

## Premissas
P-06: reservar 0061; o checkout termina em 0058. Antes de executar a migration, conferir o estado real das issues #20/#22 e reconciliar journal/FEATURE_MIGRATIONS sem inventar migrations vazias ou renumerar trabalho alheio. Essa coordenação não exige implementar #20/#22.

## Testes atribuídos
- [ ] **V-13a**: Banco com ciclos e sessões de Revisão anteriores → após migrar, todos os ciclos têm kind=review e preservam estado, rodadas, relatórios e vínculos · Postgres real.
- [ ] **V-13b**: Insert de tipos/papéis/finalidades inválidos → constraints recusam; review e qa válidos são aceitos · Postgres real.
- [ ] **V-13c**: Banco com ciclos review e qa, sessões e capturas → rollback remove somente dados/estrutura de QA, restaura checks e preserva Revisão · Postgres real.
- [ ] **V-13d**: Imagem com conteúdo/failure incoerentes, tamanho diferente de octet_length, >5.242.880 bytes ou source_path repetido na rodada → escrita recusada; mesma origem em outra rodada é aceita · Postgres real.
- [ ] **V-13e**: Migração e rollback com registros legados task_execution_* e qa_result preenchidos → valores e estrutura legados preservados · Postgres real.
- [ ] **V-12a**: QA mais recente que uma Revisão → tasks.review.get e padrões da Revisão continuam retornando apenas review; id de QA não vaza pela view de Revisão · controller e Postgres reais.
- [ ] **V-12b**: QA em execução ou concluído → workActivityReads e reviewProgressReads preservam estágio e última atividade derivados da Revisão · consultas e Postgres reais.
- [ ] **V-12c**: Revisão ativa e tentativa de inserir QA, e ordem inversa → índice único recusa o segundo ciclo; ciclos finais permitem um novo · Postgres real.
- [ ] **V-12d**: Perfil/leituras alterados → suíte existente da Revisão passa sem mudar os oráculos de estados, textos e prompts · testes existentes com Postgres real, além dos unitários.
- [ ] **V-13f**: Trabalho com QA não final, rodadas, imagens e sessões → exclusão para o ciclo e as sessões antes do purge e não deixa imagens órfãs; imagens de outro trabalho permanecem · serviço de exclusão e Postgres reais.

## Critérios de sucesso
- Todas as mini-tarefas marcadas com prova executada e todos os casos atribuídos implementados e passando.
- Interfaces e resultados observáveis acima atendem à spec, sem alterar os comportamentos preservados de §9.
- Typecheck dos pacotes alterados sem erros; lint pertinente (`pnpm lint`) sem violações novas.
- Suítes completas dos pacotes alterados executadas uma vez ao final e registradas conforme AGENTS.md.
- Alterações de rota/build/fluxo coberto exigem build e apenas Playwright afetado, com e2e:prepare; o gate consolidado da jornada está em 07.2.
- Nenhum teste pulado conta como verificado; limitações são registradas como limitações, nunca como sucesso.

## Registro de execução
<!-- Preencher por mini-tarefa: data, resultado, comandos e códigos de saída, desvios, limitações. -->

- 2026-11-29 · 01.1 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycles-migration.test.ts` → passou (1 teste). A primeira tentativa falhou por dependências ausentes neste worktree; `pnpm install --frozen-lockfile --offline` preparou node_modules sem alterar lockfile, e a execução final passou. Nenhum desvio de escopo.
- 2026-11-29 · 01.2 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycles-migration.test.ts` → passou (5 testes). Cobriu dados de Revisão migrados, constraints, rollback seletivo, payload legado `qa_result`, limites e unicidade de imagens. Sem desvios.
- 2026-11-29 · 01.3 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-review-isolation.test.ts test/review-cycle-dao.test.ts test/review-cycle-finished-read.test.ts` → passou (3 arquivos, 8 testes). Os dois primeiros ciclos do teste revelaram ajustes necessários no FROM e na normalização de timezone do oráculo; corrigidos e a execução final passou. Leituras de Revisão filtram `kind=review`; `findOpen` e worker continuam globais.

- 2026-11-29 · 01.4 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-deletion.test.ts test/review-cycle-deletion.test.ts` → passou (2 arquivos, 4 testes); `pnpm --dir packages/api typecheck` → passou. A primeira execução de integração expôs IDs de fixture compartilhados; a prova foi isolada em um segundo trabalho mínimo, e a execução final passou. O primeiro typecheck encontrou o contrato de papel expandido em consumidores da Revisão; mantive o contrato de Revisão estreito e a união de papéis no tipo compartilhado.
- 2026-11-29 · Fechamento da tarefa 01: `pnpm --dir packages/api test` → 166 arquivos/1.069 testes passaram; `pnpm --dir packages/api test:integration` → 271 arquivos passaram, 2 skips existentes; 1.154 testes passaram, 5 skips existentes; `pnpm lint` → código 0. A primeira integração completa falhou em rollbacks antigos que não removiam 0061 antes de 0053 e em um teste de worker isolado; ajustada a ordem dos rollbacks, migration tests passaram e a execução completa seguinte passou. Arquivos auxiliares fora da lista das mini-tarefas: `test/review-cycles-migration.test.ts` e `test/terminal-tracking-migration.test.ts`, para respeitar a ordem reversa/normal de migrations após a nova 0061.
