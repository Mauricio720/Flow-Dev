---
status: completed
title: "Leitura do plano, relatórios e rota autenticada de imagens"
type: backend
complexity: high
---

# Task 05: Leitura do plano, relatórios e rota autenticada de imagens

## Visão geral
Expor o conteúdo completo sob demanda, vinculado ao ciclo e à versão guardada. Servir evidências pelo banco com autorização real, mesmo sem checkout.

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
- **REQ-037**: As capturas DEVEM continuar acessíveis depois da remoção do worktree.
- **REQ-045**: Membros com leitura DEVEM acessar etapa, plano, relatórios e imagens; controles continuam exclusivos da operadora.
- **REQ-046**: DEVE responder 401 sem sessão e 404 para imagem inexistente ou inacessível, conforme contrato específico §15/V-08.
- **NC-04**: QA NÃO DEVE mudar o gate de publicação (§9).

## Interfaces
- Consome: tasks.qa.get/start/request, report_version_id por rodada, artefatos capturados por sessão e QaImageDao.
- Produz: tasks.qa.content({projectId,taskId,cycleId,round}) => {report:{markdown}|{unavailable:too_large|missing,path},images:{sourcePath,imageId,failure}[]}.
- Produz: tasks.qa.plan({projectId,taskId,cycleId}) => {documents:{path,group:journeys|charters|scenarios|other,markdown}[]}.
- Produz: GET /api/qa-images/:imageId → bytes com 200, 401 sem sessão, 404 sem acesso/inexistente; nunca consultar worktree na leitura.

## Mini-tarefas

- [x] **05.1 — Consultar versão do relatório e mapa fechado da rodada**
  - **Arquivos:** `packages/api/src/controllers/qaCycleController.ts`; `packages/api/src/application/services/review/qaContentService.ts (criar)`; `packages/api/src/application/database/dao/qaContentDao.ts (criar)`; `packages/api/src/infra/database/dao/review/drizzleQaContentDao.ts (criar)`; `packages/api/src/routers/qa.ts`; `packages/api/src/schemas/qa.ts`; `packages/api/src/infra/qaComposition.ts`; `packages/api/test/qa-content.test.ts (criar)`.
  - **Testes:** V-09a, V-09b.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-content.test.ts` passa, com resultado registrado.

- [x] **05.2 — Consultar somente documentos de plano gravados no ciclo**
  - **Arquivos:** `packages/api/src/application/services/review/qaContentService.ts`; `packages/api/src/infra/database/dao/review/drizzleQaContentDao.ts`; `packages/api/src/controllers/qaCycleController.ts`; `packages/api/src/routers/qa.ts`; `packages/api/test/qa-plan.test.ts (criar)`.
  - **Testes:** V-09c, V-09d.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-plan.test.ts` passa, com resultado registrado.
  - **Nota:** Selecionar artefatos capturados das sessões de QA deste ciclo; não listar indiscriminadamente a árvore viva docs/qa de todos os ciclos.

- [x] **05.3 — Servir bytes com autorização e cabeçalhos de segurança**
  - **Arquivos:** `packages/api/src/controllers/qaImageController.ts (criar)`; `packages/api/src/infra/qaImageComposition.ts (criar)`; `packages/api/src/infra/database/dao/review/drizzleQaImageDao.ts`; `packages/api/src/server.ts`; `apps/web/src/app/api/qa-images/[imageId]/route.ts (criar)`; `apps/web/src/lib/http/qaImageRoute.ts (criar)`; `packages/api/test/qa-image-route.test.ts (criar)`.
  - **Testes:** V-08a, V-08b, V-08c.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-image-route.test.ts` passa, com resultado registrado.
  - **Nota:** Entrada da rota fina, no padrão task-images/[imageId]; a consulta que encontra a imagem também restringe acesso ao projeto, sem autorização apenas no cliente. Ler guia local do Next antes de alterar código da rota.

- [x] **05.4 — Provar independência do checkout e leitura leve**
  - **Arquivos:** `packages/api/test/qa-content.test.ts`; `packages/api/test/qa-image-route.test.ts`; `packages/api/test/qa-cycle-start.test.ts`; `packages/api/src/application/services/review/qaCycleService.ts`; `packages/api/src/infra/database/dao/review/drizzleQaContentDao.ts`.
  - **Testes:** V-08d, V-10a, V-04j.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-content.test.ts test/qa-image-route.test.ts test/qa-cycle-start.test.ts`. `pnpm --dir packages/api typecheck`. `pnpm --dir apps/web typecheck` passa, com resultado registrado.

## Detalhes de implementação
Arquitetura obrigatória: layered-backend e trpc-nextjs, rota fina com controller composto em infra. Espelhar taskImageController, taskImageRoute e o DAO autorizado de imagens existente. Usar alias @/ nos testes de integração para chamar a rota real, sem iniciar Next. Os nomes SessionChoice/QaChoice da spec são conceituais; AgentChoice é o tipo concreto existente, sem criar catálogo duplicado.

### Arquivos relevantes
- `spec.md`, em especial §7, §13–§16 e §23: contrato e oráculos.
- `_tasks.md`: dependências, ondas, controle e cobertura.
- `packages/api/src/application/services/review/` e `packages/api/test/review-cycle-*.test.ts`: padrão a preservar.
- `apps/web/src/features/issues/assigned-work/components/ReviewStage.tsx` e `hooks/useReviewTab.tsx`: referência de fluxo.

### Arquivos afetados
Os arquivos estão enumerados por mini-tarefa acima. Helpers e testes novos devem permanecer na pasta da responsabilidade e respeitar o limite de tamanho; registre cada extração necessária no log.

### Decisões relacionadas
- DEC-02: conforme §17 da spec e o escopo desta tarefa.
- DEC-05: conforme §17 da spec e o escopo desta tarefa.

## Premissas
Nenhuma em aberto. Decidido pela operadora em 2026-11-29 e já na spec (REQ-046, §15): 401 sem sessão, 404 sem acesso ou id inexistente, como em `task-images`.

## Testes atribuídos
- [ ] **V-09a**: Duas rodadas com versões distintas do mesmo artefato e captura → content retorna a versão vinculada à rodada solicitada e só seu mapa; ids de outro ciclo/trabalho não atravessam autorização · controller/DAO e Postgres reais.
- [ ] **V-09b**: Relatório >1 MB ou versão ausente → too_large ou missing com path, preservando a rodada; não lê filesystem nem inventa Markdown · Postgres real.
- [ ] **V-09c**: QA grava/regrava jornadas, charters, scenarios e outros Markdown do plano → plan retorna cada documento na última versão, agrupado corretamente; docs de outro ciclo/sessão, relatórios e etapa.md não entram · eventos/artefatos e Postgres reais.
- [ ] **V-09d**: QA reaproveita plano sem editar documentos no ciclo → documents vazio; membro leitor obtém plano/relatório, não membro recebe recusa de leitura · WorkAuthorization e Postgres reais.
- [ ] **V-08a**: GET sem sessão → 401 sem bytes, inclusive para id conhecido · rota real e resolvedor de sessão controlado.
- [ ] **V-08b**: Ator autenticado sem acesso ao projeto e id inexistente → mesmo 404 sem bytes; linha de imagem com failure não é servida · rota/controller e Postgres reais.
- [ ] **V-08c**: Membro com leitura → 200 com bytes e tipo corretos; nosniff, CSP default-src none com sandbox e Cache-Control private,max-age=31536000,immutable · rota e autorização reais.
- [ ] **V-08d**: Captura persistida e checkout removido → membro ainda recebe mesmos bytes pela rota e Markdown pela versão guardada · FS temporário removido, rota e Postgres reais.
- [ ] **V-10a**: get de QA com plano/relatório/imagens grandes → DTO só contém estado/metadados, sem markdown ou bytes; content/plan são chamadas independentes · procedures e Postgres reais.
- [ ] **V-04j**: Estado de QA muda enquanto critérios de publicação permanecem iguais → regras de publicação existentes continuam ignorando kind=qa · integração com gate real se presente; se Issue #20 ausente, provar que leituras review-only permanecem e registrar ausência sem criar gate novo.

## Critérios de sucesso
- Todas as mini-tarefas marcadas com prova executada e todos os casos atribuídos implementados e passando.
- Interfaces e resultados observáveis acima atendem à spec, sem alterar os comportamentos preservados de §9.
- Typecheck dos pacotes alterados sem erros; lint pertinente (`pnpm lint`) sem violações novas.
- Suítes completas dos pacotes alterados executadas uma vez ao final e registradas conforme AGENTS.md.
- Alterações de rota/build/fluxo coberto exigem build e apenas Playwright afetado, com e2e:prepare; o gate consolidado da jornada está em 07.2.
- Nenhum teste pulado conta como verificado; limitações são registradas como limitações, nunca como sucesso.

## Registro de execução
<!-- Preencher por mini-tarefa: data, resultado, comandos e códigos de saída, desvios, limitações. -->

- 2026-11-29 · 05.1 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-content.test.ts` → passou (1 arquivo, 3 testes). A consulta autenticada retorna o Markdown da versão vinculada à rodada, apenas as imagens dela, `missing` sem versão e `too_large` acima de 1 MiB; referências a ciclo fora do escopo viram `task_unavailable`. O DAO filtra ciclo por QA, tarefa e projeto e só consulta artefatos pelo caminho e tarefa guardados; não há leitura do filesystem.
- 2026-11-29 · 05.2 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-plan.test.ts` → passou (1 arquivo, 2 testes; código 0). O plano usa somente versões `qa-report` capturadas por sessões das rodadas do ciclo, escolhe a versão mais alta por caminho, agrupa jornadas/charters/cenários/outros e exclui etapa, relatórios e evidências. Os testes verificam exclusão de outro ciclo, plano vazio quando nada foi capturado e autorização do membro leitor versus usuário sem acesso. Nenhum arquivo fora da lista foi alterado nesta mini-tarefa.
- 2026-11-29 · 05.3 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-image-route.test.ts` → passou (1 arquivo, 3 testes; código 0). A rota real resolve a sessão, lê bytes persistidos e verifica autorização de leitura do projeto; ids inexistentes, capturas com falha e falta de acesso respondem 404 sem bytes, enquanto falta de sessão responde 401. A resposta válida inclui tipo, nosniff, CSP restritiva e cache privado imutável. Arquivo extra: `packages/api/vitest.integration.config.ts` mapeia o marcador Next `server-only` ao módulo vazio do próprio pacote para permitir importar a Route Handler real no Vitest; não altera a configuração de produção.
- 2026-11-29 · 05.4 concluída. Pronto quando: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-content.test.ts test/qa-image-route.test.ts test/qa-cycle-start.test.ts` → passou (3 arquivos, 15 testes; código 0); `pnpm --dir packages/api typecheck` → passou; `pnpm --dir apps/web typecheck` → passou. A rota entrega imagem e Markdown persistidos após remover o diretório de checkout associado à sessão; `qa.get` mantém metadados de rodada sem Markdown ou bytes, e conteúdo/plano são leituras separadas. V-04j confirma que `findLatest` e o gate de publicação continuam considerando o ciclo Review quando o estado de QA muda. O teste de coordenação que saiu de `qa-cycle-start.test.ts` foi preservado e executado separadamente: `test/qa-cycle-coordination.test.ts` → passou (1 arquivo, 4 testes; código 0), extraído para manter o limite de 100 linhas por arquivo. Arquivos extras necessários à tipagem após ampliar os propósitos da sessão: `packages/api/test/qa-cycle-start-support.ts`, `packages/api/test/qa-cycle-coordination.test.ts`, `apps/web/src/features/issues/assigned-work/sessionDialogCopy.ts`, `apps/web/src/features/issues/assigned-work/sessionStageModel.ts` e `apps/web/src/test/review.ts`; os dois primeiros extraem testes existentes e os demais completam tipos/defaults sem antecipar a aba da Task 06.
- Verificação final da Task 05: `pnpm --dir packages/api test` → passou (172 arquivos, 1.094 testes); `pnpm --dir packages/api test:integration` → passou (284 arquivos, 1.197 testes; 2 arquivos/5 testes pulados pela suíte); `pnpm --dir apps/web test` → passou (144 arquivos, 793 testes); typechecks de API e web → passaram; `pnpm lint` → passou; `pnpm build` → passou e listou `/api/qa-images/[imageId]`. O build emitiu dois avisos de rastreamento dinâmico em `packages/api/src/infra/agents/agentInstructions.ts`, fora do escopo desta tarefa. Nenhum spec Playwright existente cobre a nova rota de bytes; não houve Playwright nesta tarefa.

### Correções da review-001 — 2026-11-29
- B-2: conteúdo de relatório grande é identificado sem criar uma versão impossível; a rodada preserva caminho e veredito. M-2: a rota autoriza o projeto antes de buscar os bytes da imagem; o padrão de UUID ganhou nome.
- `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-content.test.ts test/qa-cycle-rounds.test.ts test/qa-cycle-failures.test.ts test/qa-cycle-step.test.ts` → 4 arquivos, 12 testes, saída 0; `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-image-route.test.ts` → 4 testes, saída 0.
