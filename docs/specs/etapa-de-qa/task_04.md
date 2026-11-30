---
status: completed
title: "Início e condução automática do ciclo de QA"
type: backend
complexity: high
---

# Task 04: Início e condução automática do ciclo de QA

## Visão geral
Entregar o fluxo P1 no backend: iniciar após Revisão aprovada, planejar, testar, corrigir e retestar nas mesmas sessões. Conectar o motor compartilhado aos perfis, captura transacional e pedidos da operadora com recuperação e autorização reais.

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
- **US-01**: DEVE atender os quatro cenários de início, padrões e recusa cruzada.
- **US-02**: DEVE atender os quatro cenários de planejamento, reprovação, aprovação e app indisponível.
- **US-04**: DEVE atender ressalvas, aceitação, correção, falhas e parada; a apresentação fica na tarefa 06.
- **REQ-002**: DEVE usar escolhas do último QA ou padrões de sessões.
- **REQ-003**: DEVE iniciar reviewing/qa_plan, rodada 1, partial=false e pasta da revisão aprovada.
- **REQ-004**: DEVE exigir o último review por started_at em approved|accepted.
- **REQ-005**: DEVE recusar qualquer segundo ciclo não final, nomeando o tipo ativo.
- **REQ-006**: DEVE pedir confirmação de sessões abertas com contagem.
- **REQ-007**: DEVE devolver o mesmo ciclo para o mesmo requestKey.
- **REQ-008**: DEVE exigir posse para start/request.
- **REQ-010**: plano válido DEVE mandar teste à mesma sessão, sem mudar rodada.
- **REQ-011**: execute DEVE registrar rejeição, relatório e capturas antes de passar à Execução.
- **REQ-012**: aprovada DEVE registrar rodada e encerrar sessões.
- **REQ-013**: ressalvas DEVE registrar rodada e manter sessões abertas.
- **REQ-014**: qa da Execução DEVE incrementar rodada e mandar reteste.
- **REQ-015**: bloqueada DEVE parar por falha com motivo/fallback.
- **REQ-016**: Documento inválido DEVE falhar com o texto de §7.4.
- **REQ-017**: Pergunta ou permissão pendente DEVE impedir leitura e avanço.
- **REQ-018**: DEVE continuar no máximo uma sessão por papel, salvo substituição, sem limite de rodadas.
- **REQ-019**: Interrupção/encerramento antecipado DEVE falhar.
- **REQ-020**: Perda de posse ou planejamento não aprovado DEVE parar e encerrar sessões.
- **REQ-021**: Parar confirmado DEVE encerrar sessões e conservar mudanças do checkout.
- **REQ-022**: retry DEVE repetir a etapa na sessão disponível ou substituta sem mudar rodada.
- **REQ-023**: stop em failed DEVE encerrar o QA.
- **REQ-024**: accept DEVE aceitar ressalvas e encerrar sessões.
- **REQ-025**: fix em caveats DEVE executar na mesma rodada com prompt de ressalvas.
- **REQ-026**: Versão obsoleta DEVE recusar com qa_cycle_changed.
- **NFR-06**: DEVE registrar kind em todos os logs e evento qa_images_captured com contagens sem conteúdo sensível.
- **B-11**: Duas ações concorrentes DEVEM aceitar a primeira e recusar a segunda.
- **B-12**: Ambiente de browser indisponível DEVE resultar em bloqueada ou falha por documento ausente.
- **B-13**: Revisão posterior DEVE fechar o gate e conservar QA anterior visível.

## Interfaces
- Consome: perfis QA/Revisão da tarefa 02; captura/DAO transacional da tarefa 03; WorkAuthorization, ReviewCycleStep, ReviewMessenger, SessionResumeStep existentes.
- Produz: QaCycleController, QaCycleService, qaStartChecks; tasks.qa.get/start/request e schemas/qa.ts com DTOs exatos de §15 (content/plan vêm na 05).
- start({projectId,taskId,requestKey,qa,executor,confirmOpenSessions?}) => {cycleId}; request({projectId,taskId,cycleId,revision,action:stop|retry|accept|fix}) => {ok:true}.
- get => gate/defaults/cycle com stepRole=qa_plan|qa|execute, sessions.qa/execute, pending, needsAnswer e rounds com reportVersionId/at. Erros via mapTaskError: qa_gate_closed, review_cycle_active, qa_cycle_active, qa_sessions_open{count}, qa_cycle_changed.

## Mini-tarefas

- [x] **04.1 — Definir gate, padrões e pré-condições no serviço**
  - **Arquivos:** `packages/api/src/application/services/review/qaCycleService.ts` (criar), `packages/api/src/application/services/review/qaStartChecks.ts` (criar), `packages/api/src/infra/database/dao/review/drizzleReviewCycleDao.ts`, `packages/api/test/qa-cycle-start.test.ts` (criar).
  - **Testes:** V-04a, V-04b, V-04c, V-04f.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-start.test.ts` passa exercitando o serviço e Postgres reais.
  - **Nota:** Nesta etapa a prova passa pela API do serviço. A 04.2 conecta o transporte e estende os mesmos casos pela fronteira pública, sem criar outro dono de teste.

- [x] **04.2 — Expor início e leitura leve com autorização**
  - **Arquivos:** `packages/api/src/controllers/qaCycleController.ts` (criar), `packages/api/src/routers/qa.ts` (criar), `packages/api/src/schemas/qa.ts` (criar), `packages/api/src/routers/tasks.ts`, `packages/api/src/controllers/taskErrorMapper.ts`, `packages/api/src/application/services/tasks/taskErrors.ts`, `packages/api/src/infra/qaComposition.ts` (criar), `packages/api/src/server.ts`, `packages/api/test/qa-cycle-start.test.ts`.
  - **Testes:** V-04d, V-04e; estender V-04a–c para a entrada pública sem duplicar sua propriedade.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-start.test.ts` passa com controller/procedures e autorização reais; sem abertura de sessão pelo processo web.
  - **Nota:** Schemas e DTOs seguem §15, inclusive pending/needsAnswer e erro com contagem. Controller e router finos, dependências compostas em infra. O worker abre a sessão no próximo tick.

- [x] **04.3 — Garantir idempotência e recusa cruzada em concorrência**
  - **Arquivos:** `packages/api/src/application/services/review/qaCycleService.ts`; `packages/api/src/application/services/review/qaStartChecks.ts`; `packages/api/src/application/services/review/reviewStartChecks.ts`; `packages/api/src/infra/database/dao/review/drizzleReviewCycleDao.ts`; `packages/api/test/qa-cycle-start.test.ts`.
  - **Testes:** V-04g, V-04h, V-04i.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-start.test.ts test/review-cycle-start.test.ts` passa, com resultado registrado.

- [x] **04.4 — Conectar planejamento e primeiro teste ao motor compartilhado**
  - **Arquivos:** `packages/api/src/application/services/review/reviewCycleStep.ts`; `packages/api/src/application/services/review/reviewStepOpen.ts`; `packages/api/src/application/services/review/reviewStepTurn.ts`; `packages/api/src/application/services/review/reviewStageLoader.ts`; `packages/api/src/application/services/review/reviewMessenger.ts`; `packages/api/src/infra/reviewStepComposition.ts`; `packages/api/src/infra/lazyReviewLauncher.ts`; `packages/api/test/qa-cycle-step.test.ts (criar)`; `packages/api/test/qa-cycle-support.ts (criar)`.
  - **Testes:** V-05a, V-05b, V-05c.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-step.test.ts test/review-cycle-step.test.ts` passa, com resultado registrado.
  - **Nota:** O runtime dos testes pode escrever PNG pelo filesystem temporário da fixture nesta fase. O suporte binário do runtime E2E é isolado em 07.1.

- [x] **04.5 — Encadear correção e reteste com recuperação**
  - **Arquivos:** `packages/api/src/application/services/review/reviewStepTurn.ts`; `packages/api/src/application/services/review/reviewStepOpen.ts`; `packages/api/src/application/services/review/reviewStageLoader.ts`; `packages/api/src/infra/database/dao/review/drizzleReviewCycleWorkerDao.ts`; `packages/api/test/qa-cycle-rounds.test.ts (criar)`; `packages/api/test/qa-cycle-recovery.test.ts (criar)`.
  - **Testes:** V-05d, V-05e, V-07l.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-rounds.test.ts test/qa-cycle-recovery.test.ts test/review-cycle-rounds.test.ts test/review-cycle-restart.test.ts` passa, com resultado registrado.

- [x] **04.6 — Aplicar ações da operadora com revisão otimista**
  - **Arquivos:** `packages/api/src/application/services/review/reviewStepActions.ts`; `packages/api/src/application/services/review/reviewRetryPrompt.ts`; `packages/api/src/application/services/review/qaCycleService.ts`; `packages/api/src/application/services/review/reviewCycleFinisher.ts`; `packages/api/test/qa-cycle-request.test.ts (criar)`.
  - **Testes:** V-05f, V-06a, V-06b, V-06c.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-request.test.ts test/review-cycle-request.test.ts test/review-cycle-caveats.test.ts` passa, com resultado registrado.

- [x] **04.7 — Tratar falhas, pendências, perda de posse e logs**
  - **Arquivos:** `packages/api/src/application/services/review/reviewStepFailure.ts`; `packages/api/src/application/services/review/reviewStepTurnFailure.ts`; `packages/api/src/application/services/review/reviewStepGuards.ts`; `packages/api/src/application/services/review/reviewLog.ts`; `packages/api/src/application/services/review/qaImageCapture.ts`; `packages/api/test/qa-cycle-failures.test.ts (criar)`; `packages/api/test/qa-cycle-pending.test.ts (criar)`.
  - **Testes:** V-06d, V-06e, V-06f, V-06g, V-06h, V-06i.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-failures.test.ts test/qa-cycle-pending.test.ts test/review-cycle-failures.test.ts test/review-cycle-pending.test.ts`. `pnpm --dir packages/api typecheck` passa, com resultado registrado.

## Detalhes de implementação
Espelhar ReviewCycleController/ReviewCycleService e testes test/review-cycle-*. O worker continua tick de 1 s e deve processar ambos os tipos. O perfil resolve qa_plan e qa para a mesma sessão persistida no campo review_session_id; o DTO usa qa. Capturar relatório primeiro como artefato, extrair imagens da versão guardada, e persistir rodada+imagens na mesma transação. Registros sem bytes de imagem não podem virar falha do ciclo. Validade de etapa usa o novo início de cada turno e autoria dos eventos. Não derivar o veredito do conteúdo do relatório.

### Arquivos relevantes
- `spec.md`, em especial §7, §13–§16 e §23: contrato e oráculos.
- `_tasks.md`: dependências, ondas, controle e cobertura.
- `packages/api/src/application/services/review/` e `packages/api/test/review-cycle-*.test.ts`: padrão a preservar.

### Arquivos afetados
Os arquivos estão enumerados por mini-tarefa acima. Helpers e testes novos devem permanecer na pasta da responsabilidade e respeitar o limite de tamanho; registre cada extração necessária no log.

### Decisões relacionadas
- DEC-01: conforme §17 da spec e o escopo desta tarefa.
- DEC-03: conforme §17 da spec e o escopo desta tarefa.
- DEC-04: conforme §17 da spec e o escopo desta tarefa.
- DEC-08: conforme §17 da spec e o escopo desta tarefa.

## Premissas
Nenhuma adicional às premissas P-01–P-07 da spec.

## Testes atribuídos
- [ ] **V-04a**: Última Revisão approved ou accepted e nenhum ativo → get abre gate e start cria QA round=1, qa_plan, partial=false, pasta correta · controller/serviço e Postgres reais.
- [ ] **V-04b**: Sem Revisão ou última Revisão failed/stopped/caveats/em andamento, inclusive revisão nova após QA aprovado → início recusado com código de §15; QA antigo continua retornado em get · controller e Postgres reais.
- [ ] **V-04c**: Sem QA prévio → padrões de sessões; com QA prévio → qa/executor do último QA por started_at, sem confundir com review · consultas reais.
- [ ] **V-04d**: Há k sessões abertas → qa_sessions_open com contagem, sem criar ciclo; confirmação permite iniciar · controller e Postgres reais.
- [ ] **V-04e**: Não operadora chama start ou request → FORBIDDEN; membro leitor chama get → dados sem operação autorizada · WorkAuthorization real e Postgres real.
- [ ] **V-04f**: Escolha inválida, serviço ausente, checkout/skill indisponível → pré-condições de sessão existentes recusam sem criar ciclo · guard real e portas externas controladas.
- [ ] **V-04g**: Repetição da mesma chave pelo mesmo ator, inclusive após resposta perdida → mesmo cycleId e nenhum ciclo/sessão duplicado · Postgres real.
- [ ] **V-04h**: Dois starts de QA simultâneos com chaves distintas → somente um ciclo; perdedor recebe qa_cycle_active · transações concorrentes reais.
- [ ] **V-04i**: QA ativo ao iniciar Revisão → qa_cycle_active; Revisão ativa ao iniciar QA → review_cycle_active; corrida entre os tipos mantém um único ciclo e erro nomeia o vencedor · serviços e Postgres reais.
- [ ] **V-05a**: QA novo termina planejamento válido → recebe teste na mesma sessão, round=1, step_started_at renovado e sem aceitar documento antigo · motor/entrega/DAOs e Postgres reais, runtime roteirizado.
- [ ] **V-05b**: Teste aprovado na rodada 1 com relatório e captura → registra versão/imagem atomicamente, aprova e encerra QA sem abrir Execução · motor e Postgres reais.
- [ ] **V-05c**: Vários ticks repetem o mesmo fim de turno → uma transição, uma rodada e uma mensagem; relatório grande ainda registra rodada/version indisponível · worker e Postgres reais.
- [ ] **V-05d**: Plano → not ready com capturas → Execução → qa → ready → duas rodadas, apenas duas sessões continuadas, relatório novo em cada rodada e encerramento final · motor/entrega/retomada, runtime roteirizado e Postgres reais.
- [ ] **V-05e**: Reinício do serviço entre abertura e vínculo, e entre mensagem e avanço → retoma sem sessão, rodada, captura ou entrega duplicada; turno da sessão que não é da vez é ignorado · recuperação real com interrupções controladas.
- [ ] **V-07l**: Rodada real com todas as capturas inválidas → veredito é registrado e ciclo transita normalmente com motivos persistidos · motor e Postgres reais.
- [ ] **V-05f**: Ressalvas → fix → Execução → qa → rodada 2 → aprovação, reutilizando sessões; fix sem Execução anterior abre com prompt de ressalvas · motor e Postgres reais.
- [ ] **V-06a**: accept em caveats → accepted e sessões encerradas; stop em reviewing/executing/failed → stopped e sessões encerradas, sem desfazer checkout · worker e Postgres reais.
- [ ] **V-06b**: retry em failed → mesma rodada e mensagem; sessão encerrada é substituída com prompt do estágio correto, sem repetir planejamento já concluído · retomada real.
- [ ] **V-06c**: Duas abas enviam stop com mesma revision → primeira ação efetiva, segunda qa_cycle_changed; ação inválida e ciclo de outro trabalho não alteram estado · controller e Postgres reais.
- [ ] **V-06d**: QA grava bloqueada com motivo/sem motivo em planejamento ou teste → failed com O QA não conseguiu testar: {motivo}, preservando rodada · motor e Postgres reais.
- [ ] **V-06e**: Turno sem documento novo/válido ou relatório repetido → failed com motivo específico de §7.4; documento válido posterior destrava pelo mesmo motor · captura/leitor e Postgres reais.
- [ ] **V-06f**: Pergunta ou permissão pendente em sessão do ciclo → nenhum documento lido nem avanço até resolver; depois segue normalmente · fluxo de interação e Postgres reais.
- [ ] **V-06g**: Sessão da vez interrompida/encerrada/launch_failed → failed com motivo exato, sem passagem para outro papel · motor real.
- [ ] **V-06h**: Perda de posse ou planejamento refeito/não aprovado → stopped, motivo exato e pedido de encerramento de ambas as sessões · guard/worker e Postgres reais.
- [ ] **V-06i**: Transições e captura com sucesso/falhas → logs contêm cycleId, kind, round e contagens por motivo, evento qa_images_captured; não incluem bytes, relatório ou prompt · logger de teste, motor/captura reais.

## Critérios de sucesso
- Todas as mini-tarefas marcadas com prova executada e todos os casos atribuídos implementados e passando.
- Interfaces e resultados observáveis acima atendem à spec, sem alterar os comportamentos preservados de §9.
- Typecheck dos pacotes alterados sem erros; lint pertinente (`pnpm lint`) sem violações novas.
- Suítes completas dos pacotes alterados executadas uma vez ao final e registradas conforme AGENTS.md.
- Alterações de rota/build/fluxo coberto exigem build e apenas Playwright afetado, com e2e:prepare; o gate consolidado da jornada está em 07.2.
- Nenhum teste pulado conta como verificado; limitações são registradas como limitações, nunca como sucesso.

## Registro de execução
<!-- Preencher por mini-tarefa: data, resultado, comandos e códigos de saída, desvios, limitações. -->

- 2026-11-29 · 04.1 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-start.test.ts` → passou (1 arquivo, 5 testes), com serviço, guard e Postgres reais. Gate aceita só revisão final approved/accepted; cria `qa_plan` na pasta aprovada, consulta padrões exclusivamente do QA, conta sessões abertas e aplica as pré-condições da sessão. Desvios necessários: contrato `ReviewCycleDao` e implementação adicionam busca por tipo e papel inicial; `taskErrors.ts` ganha razões QA; `qa-cycle-support.ts` antecipa o suporte de fixture que a tarefa 04.4 também prevê, para compartilhar a montagem real do serviço.

- 2026-11-29 · 04.2 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-start.test.ts` → passou (1 arquivo, 6 testes); `pnpm --dir packages/api typecheck` → passou. `tasks.qa.get/start` usam controller, procedures e schemas próprios; leitura usa gate de projeto e início usa `WorkAuthorization`; o processo web persiste o ciclo sem lançar sessão. A leitura leve inclui gate, escolhas, papel, sessões, rodadas, pendências e `needsAnswer` da sessão da vez. Desvios necessários: `reviewCycleView.ts` e `drizzleReviewCycleView.ts` passam a expor versões/datas e uma leitura tipada para ciclos QA, mantendo o `view()` de Revisão filtrado; o router de tarefas liga `qa` sem alteração em `server.ts`, pois o servidor exporta o `appRouter` composto.

- 2026-11-29 · 04.3 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-start.test.ts test/review-cycle-start.test.ts` → passou (2 arquivos, 20 testes). Postgres confirma repetição idempotente, duas aberturas QA concorrentes com uma vencedora, recusa entre QA/Revisão nos dois sentidos e corrida cruzada com um único ciclo reviewing. `ReviewCycleService` agora informa o tipo vencedor quando a violação do índice ativo ocorre.

- 2026-11-29 · 04.4 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-step.test.ts test/review-cycle-step.test.ts` → passou (2 arquivos, 4 testes). O worker compartilhado inicia o perfil QA em `qa_plan`, conduz o primeiro teste na mesma sessão QA e registra uma rodada aprovada com a versão do relatório, encerrando o ciclo; ticks seguintes não duplicam rodada nem abertura. Extensões necessárias: papéis QA no contrato do DAO do worker, propósitos `qa`/`qa_execute`, chaves idempotentes por papel, loader de etapa QA e roteamento do turno no motor compartilhado; `qa-cycle-support.ts` ganhou fixture de worker com Postgres e runtime roteirizado. Captura transacional de imagens continua pendente para 04.7.

- 2026-11-29 · 04.5 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-rounds.test.ts test/qa-cycle-recovery.test.ts test/review-cycle-rounds.test.ts test/review-cycle-restart.test.ts` → passou (4 arquivos, 7 testes); após a extração interna, `test/qa-cycle-step.test.ts test/review-cycle-step.test.ts` também passou (2 arquivos, 4 testes). Postgres/runtime confirmam rejeição com relatório, Execução na mesma rodada, reteste QA na rodada 2 com apenas duas sessões e reuso da chave de abertura depois de reinício antes do vínculo. Um relatório com referência de captura ausente não impede a aprovação da rodada; persistência e motivo de falha por imagem ficam para 04.7. Extração necessária por limite de tamanho: lógica QA foi isolada em `qaCycleTurn.ts`, mantendo `ReviewStepTurn` abaixo de 100 linhas; o DAO já oferecia gravação de execução/rodadas.

- 2026-11-29 · 04.6 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-request.test.ts test/review-cycle-request.test.ts test/review-cycle-caveats.test.ts` → passou (3 arquivos, 12 testes); `test/qa-cycle-rounds.test.ts` passou (2 testes), incluindo ressalvas → fix na mesma rodada → reteste aprovado na rodada 2. QA agora valida ação e revisão no serviço, persiste pedido autorizado pela rota e o worker processa stop/accept/retry/fix, mantendo as sessões existentes quando aplicável. Arquivos adicionais necessários: `qaCycleActions.ts` isola ações QA pelo limite de tamanho; controller/router/schema expõem `tasks.qa.request`; `taskErrors.ts` e `taskErrorMessage.ts` incluem conflito de revisão QA; `reviewStepComposition.ts` compõe o executor QA.

- 2026-11-29 · 04.7 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-failures.test.ts test/qa-cycle-pending.test.ts test/review-cycle-failures.test.ts test/review-cycle-pending.test.ts` → passou (4 arquivos, 10 testes); `pnpm --dir packages/api typecheck` → passou. Cobertos bloqueio com/sem motivo em planejamento e teste, documento inválido, falha ao abrir sessão, perda de posse e pergunta/permissão pendentes; logs QA carregam `kind`, ciclo, rodada e papel sem conteúdo sensível. Relatório é lido da versão capturada, imagens são preparadas do checkout e persistidas com veredito/rodada na mesma transação; imagem ausente mantém a rodada com motivo `not_found`. Arquivos adicionais necessários: `qaCycleTurn.ts` e `qaRoundRecorder.ts` isolam o fluxo QA; worker DAO adiciona leitura de versão/rodada e gravação atômica; composição conecta `QaImageCapture`; contrato da exclusão coordenada passa a manter `kind` e papel QA para logar corretamente o encerramento.

- 2026-11-29 · Task 04 concluída. `pnpm --dir packages/api test` → passou (172 arquivos, 1.094 testes); `pnpm --dir packages/api test:integration` → passou (280 arquivos, 1.186 testes; 2 arquivos e 5 testes pulados pela suíte); `pnpm lint` → código 0. O workspace só executa lint configurado em `apps/web`; `packages/api` não possui script nem configuração ESLint própria.

### Correções das review-001 e review-002 — 2026-11-29
- Review-001: B-1, retentativa da Execução com prompts do QA para sessão viva, substituta e ressalvas; B-2 e I-1, rodada com relatório grande e verificação de todos os caminhos anteriores; I-2, testes de gate, interrupção, encerramento e planejamento; I-3 e M-1, motor compartilhado parametrizado por perfis e extrações de tamanho. A sessão de Execução também recebe a continuação após nova reprovação.
- Review-002 B-1: uma falha no teste da primeira rodada pode ser retomada sem relatório anterior; os testes partem de `plano` → `bloqueada` com runtime roteirizado e cobrem a sessão viva até aprovação e a substituta encerrada, com o texto literal da spec.
- `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-actions.test.ts test/qa-cycle-request.test.ts test/review-cycle-request.test.ts` → 3 arquivos, 12 testes, saída 0. Antes da correção B-1, os dois cenários novos falharam com `pendingAction: retry`.
- Na correção anterior, `pnpm --dir packages/api test:integration` → 1.207 testes passando, 5 opt-in pulados, saída 0; uma repetição concorrente falhou em latência e entrega de mensagem e foi confirmada com sucesso após testes isolados e uma nova suíte completa.
- Verificação final da review-002: `pnpm --dir packages/api test` → 1.101 testes em 172 arquivos, saída 0; `pnpm --dir packages/api test:integration` → 1.208 testes em 286 arquivos, com 5 testes opt-in em 2 arquivos pulados, saída 0; `pnpm typecheck` → API e web passaram, saída 0.
