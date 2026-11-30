---
status: completed
title: "Perfis do ciclo, documento de etapa e prompts de QA"
type: backend
complexity: high
---

# Task 02: Perfis do ciclo, documento de etapa e prompts de QA

## Visão geral
Extrair o perfil de Revisão e definir as regras puras de QA. Disponibilizar as duas skills nas sessões e provar que o comportamento atual da Revisão continua igual.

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
- **REQ-041**: As sessões DEVEM receber qa-report e qa-execution com prefixo flow-dev mesmo sem skills no checkout.
- **B-01**: Relatório repetido DEVE ser recusado com o motivo exato de §7.4.
- **DEC-03**: Planejamento e teste DEVEM ser turnos distintos na mesma sessão.
- **DEC-04**: O documento DEVE ser {pasta}/qa/etapa.md.
- **DEC-08**: A sessão DEVE mapear o Verdict; o Flow Dev NÃO DEVE analisar o texto do relatório para decidir o veredito.

## Interfaces
- Consome: kind e novos papéis da tarefa 01; AgentChoice/SessionChoice do catálogo existente.
- Produz: cycleProfiles/reviewProfile.ts e qaProfile.ts; perfil selecionado por kind define documento, finalidades, valores por turno, prompts e validação.
- Produz: regras de §7.1 e prompts de §7.5, usados pelo motor; etapa plano não incrementa round; blocked usa motivo ou fallback.

## Mini-tarefas

- [x] **02.1 — Extrair o perfil de Revisão mantendo seus contratos**
  - **Arquivos:** `packages/api/src/application/services/review/cycleProfiles/reviewProfile.ts (criar)`; `packages/api/src/application/services/review/cycleProfiles/cycleProfile.ts (criar)`; `packages/api/src/application/services/review/reviewCycleRules.ts`; `packages/api/src/application/services/review/reviewStageReader.ts`; `packages/api/src/application/services/review/reviewPrompts.ts`; `packages/api/src/application/services/review/reviewRetryPrompt.ts`; `packages/api/src/application/services/review/cycleProfiles/reviewProfile.test.ts (criar)`.
  - **Testes:** V-02a.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/reviewProfile.test.ts src/application/services/review/reviewCycleRules.test.ts src/application/services/review/reviewStageReader.test.ts src/application/services/review/reviewPrompts.test.ts src/application/services/review/reviewRetryPrompt.test.ts` passa, com resultado registrado.

- [x] **02.2 — Validar documento de QA por turno, autoria e tempo**
  - **Arquivos:** `packages/api/src/application/services/review/cycleProfiles/qaProfile.ts (criar)`; `packages/api/src/application/services/review/cycleProfiles/qaStageValidation.ts (criar)`; `packages/api/src/application/services/review/cycleProfiles/qaProfile.test.ts (criar)`; `packages/api/src/application/services/review/reviewStageReader.ts`.
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-01e, V-01f.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/qaProfile.test.ts` passa, com resultado registrado.

- [x] **02.3 — Definir transições e ações de QA sem limite de rodadas**
  - **Arquivos:** `packages/api/src/application/services/review/cycleProfiles/qaRules.ts (criar)`; `packages/api/src/application/services/review/cycleProfiles/qaRules.test.ts (criar)`; `packages/api/src/application/services/review/reviewCycleRules.ts`.
  - **Testes:** V-02b, V-02c, V-02d, V-02e.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/qaRules.test.ts` passa, com resultado registrado.

- [x] **02.4 — Gerar prompts exatos e retomada com substituta**
  - **Arquivos:** `packages/api/src/application/services/review/cycleProfiles/qaPrompts.ts (criar)`; `packages/api/src/application/services/review/cycleProfiles/qaPrompts.test.ts (criar)`; `packages/api/src/application/services/review/reviewRetryPrompt.ts`.
  - **Testes:** V-03a, V-03b, V-03c, V-03d, V-03e, V-03f, V-03g, V-03h.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/qaPrompts.test.ts src/application/services/review/reviewRetryPrompt.test.ts` passa, com resultado registrado.
  - **Nota:** A spec chama o conjunto de sete prompts incluindo a seleção de substituta; manter textos esperados literais ancorados em §7.5, sem montar o oráculo usando o próprio builder.

- [x] **02.5 — Injetar skills e classificar a captura das finalidades de QA**
  - **Arquivos:** `packages/api/src/application/terminal/sessionContext.ts`; `packages/api/src/infra/terminal/fileSessionContextBuilder.ts`; `packages/api/src/application/services/terminal/terminalEventIngestion.ts`; `packages/api/test/session-context-builder.test.ts`; `packages/api/src/application/services/terminal/terminalEventIngestionPlan.test.ts`; `apps/web/e2e/terminal-execution.spec.ts (ajustar lista de skills)`.
  - **Testes:** V-13g, V-13h.
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-context-builder.test.ts`. `pnpm --dir packages/api exec vitest run src/application/services/terminal/terminalEventIngestionPlan.test.ts`. `pnpm --dir packages/api typecheck` passa, com resultado registrado.
  - **Nota:** Não editar as skills originais ou suas cópias .claude; apenas ampliar FLOW_DEV_SKILLS e o contexto. O E2E da lista alterada será executado junto da tarefa 07, que detém o ambiente Playwright.

## Detalhes de implementação
A extração deve ser incremental, sem criar segundo motor. ReviewRole público pode permanecer exclusivo de Revisão, com tipo interno de papel compartilhado. Não expor qa_plan como review no DTO QA; mapear reviewer persistido para qa no contrato QA. A validade usa step_started_at do turno, e não do ciclo; a versão do relatório vem dos artefatos da sessão da vez. Ler .agents/skills/qa-report e qa-execution e as referências citadas na spec para entender por que os comandos precisam iniciar cada mensagem.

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
- [ ] **V-02a**: kind=review selecionado após extração → mesmos valores, documento reviews/etapa.md, prompts, ações e transições existentes · perfil e regras reais, expectativas anteriores preservadas.
- [ ] **V-01a**: Turnos QA planejamento, QA teste e Execução recebem os seis valores de §7.3 → aceita somente plano no planejamento, execute/aprovada/ressalvas no teste, qa na execução e bloqueada nos turnos de QA · perfil/leitor reais.
- [ ] **V-01b**: Documento gravado antes de step_started_at ou por outra sessão → inválido, mesmo com valor permitido; evento da sessão da vez após o início é aceito · leitor real com eventos explícitos.
- [ ] **V-01c**: Teste conclui com relatório sem edição da sessão na mesma vez, sem .md ou fora de docs/qa/reports/ → inválido · validação real com datas controladas.
- [ ] **V-01d**: Relatório com caminho absoluto, travessia ou já usado em qualquer rodada anterior do ciclo → inválido; repetido dá O relatório indicado em {documento} não é novo. · validação real.
- [ ] **V-01e**: bloqueada com motivo e sem motivo → preserva a frase ou usa motivo não informado · perfil real.
- [ ] **V-01f**: Documento contém chaves adicionais → ignora extras e mantém etapa/relatorio/motivo válidos · leitor real.
- [ ] **V-02b**: Testando recebe plano → permanece reviewing, round=1 e muda qa_plan para qa; execute/aprovada/ressalvas/bloqueada produzem os estados de §7.1 · regras reais.
- [ ] **V-02c**: Estados QA recebem stop/retry/accept/fix → somente ações de §7.1 são aceitas; finais não admitem continuação, e aceitação/parada encerram · regras reais parametrizadas pelas transições permitidas.
- [ ] **V-02d**: retry em failed → mantém rodada e papel; fix em caveats → executa na mesma rodada; qa da Execução na rodada 9 → Testando na rodada 10 · regras reais.
- [ ] **V-02e**: Falha de documento em failed seguida de etapa válida → permite a transição prevista; ressalvas não são estado final e conservam sessões · regras reais.
- [ ] **V-03a**: Início de QA → mensagem exata de planejamento §7.5, começa por /flow-dev:qa-report docs/qa e inclui bloqueio · builder real.
- [ ] **V-03b**: plano concluído → mensagem exata de teste começa por /flow-dev:qa-execution docs/qa e contém regras-do-teste e bloqueio · builder real.
- [ ] **V-03c**: Rodada >=2 → reteste exato com relatório anterior, jornadas tocadas e uma vizinha; regras-do-teste e bloqueio presentes · builder real.
- [ ] **V-03d**: Primeira Execução → prompt inicial exato: regressão por correção, suíte, proibição de alterar docs/qa/ e de commit/push/PR · builder real.
- [ ] **V-03e**: Nova reprovação com sessão de Execução existente → continuação exata de §7.5 · builder real.
- [ ] **V-03f**: Pedir correção de ressalvas com ou sem sessão de Execução → prompt exato de ressalvas · builder real.
- [ ] **V-03g**: QA substituta antes de plano, depois de plano na rodada 1 e em reteste; Execução substituta → planejamento, teste, reteste e inicial do papel respectivamente · seleção real.
- [ ] **V-03h**: Caminhos inválidos em documento/relatório/pasta → builder recusa; caminho válido deriva docs/qa/reports/{data}-{último segmento}-rodada-{n}.md com relógio controlado · validação real.
- [ ] **V-13g**: Projeto sem skills próprias, contexto gerado para Claude e Codex → cópias qa-report e qa-execution disponíveis sob flow-dev, mantendo disable-model-invocation:true · builder real e filesystem temporário.
- [ ] **V-13h**: Eventos qa e qa_execute capturam artefatos → QA guarda Markdown do plano/relatórios e Execução acompanha pasta do conjunto como review_execute; outras finalidades continuam somente Markdown · ingestão real, captura binária exclusiva do fechamento da rodada.

## Critérios de sucesso
- Todas as mini-tarefas marcadas com prova executada e todos os casos atribuídos implementados e passando.
- Interfaces e resultados observáveis acima atendem à spec, sem alterar os comportamentos preservados de §9.
- Typecheck dos pacotes alterados sem erros; lint pertinente (`pnpm lint`) sem violações novas.
- Suítes completas dos pacotes alterados executadas uma vez ao final e registradas conforme AGENTS.md.
- Alterações de rota/build/fluxo coberto exigem build e apenas Playwright afetado, com e2e:prepare; o gate consolidado da jornada está em 07.2.
- Nenhum teste pulado conta como verificado; limitações são registradas como limitações, nunca como sucesso.

## Registro de execução
<!-- Preencher por mini-tarefa: data, resultado, comandos e códigos de saída, desvios, limitações. -->

- 2026-11-29 · 02.1 concluída. `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/reviewProfile.test.ts src/application/services/review/reviewCycleRules.test.ts src/application/services/review/reviewStageReader.test.ts src/application/services/review/reviewPrompts.test.ts src/application/services/review/reviewRetryPrompt.test.ts` → passou (5 arquivos, 33 testes). API `reviewCycleRules` preservada como reexport; perfil agrega metadados, leitura, prompts e regras sem alterar os oráculos da Revisão.

- 2026-11-29 · 02.2 concluída. `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/qaProfile.test.ts` → passou (6 testes). Cobre os três papéis e seis valores, frescor/autoria, relatório novo em docs/qa/reports, repetição, motivo de bloqueio e chaves extras.

- 2026-11-29 · 02.3 concluída. `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/qaRules.test.ts` → passou (4 testes). Cobre planejamento, veredictos, bloqueio, ações por estado, retry sem troca de rodada, correção na mesma rodada e reteste sem limite artificial.

- 2026-11-29 · 02.4 concluída. `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/qaPrompts.test.ts src/application/services/review/reviewRetryPrompt.test.ts` → passou (2 arquivos, 11 testes). Os sete prompts QA são montados com textos literais da spec, relatório derivado por data/segmento/rodada e seleção de prompt para sessão substituta.

- 2026-11-29 · 02.5 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-context-builder.test.ts` → passou (1 arquivo, 6 testes); `pnpm --dir packages/api exec vitest run src/application/services/terminal/terminalEventIngestionPlan.test.ts` → passou (1 arquivo, 6 testes); `pnpm --dir packages/api typecheck` → passou. As skills QA são copiadas no contexto flow-dev e o E2E espera ambas. Desvios necessários: `lockedSessionFolder.ts` resolve a pasta do ciclo para `qa`/`qa_execute`; `LockedSession` carrega a finalidade e a ingestão não atribui documentos QA à skill de planejamento; dois testes de integração atualizam a lista de skills copiada.

- 2026-11-29 · Gates finais de 02: `pnpm --dir packages/api test` → passou (170 arquivos, 1.089 testes); `pnpm --dir packages/api test:integration` → passou após atualizar os dois oráculos que esperavam a lista antiga (271 arquivos passaram, 2 já pulados; 1.154 testes passaram, 5 já pulados); `pnpm lint` → passou; typecheck passou no Pronto quando de 02.5. A primeira execução de integração falhou apenas nas duas expectativas de skills, ambas passaram isoladas e a suíte completa passou após a correção.
- 2026-11-29 · Confirmação para conclusão: os três comandos do Pronto quando de 02.5 rerodados passaram — integração `test/session-context-builder.test.ts` (1 arquivo, 6 testes), `terminalEventIngestionPlan.test.ts` (1 arquivo, 6 testes) e `pnpm --dir packages/api typecheck`.

### Correções da review-001 — 2026-11-29
- I-3 e M-1: o motor passou a consultar os perfis de QA e Revisão para regras, prompts, leitura do documento e finalidade das sessões; as classes paralelas de turno e ações foram removidas. O caminho do documento de etapa foi centralizado. A spec permaneceu inalterada.
- `pnpm --dir packages/api exec vitest run src/application/services/review` → 11 arquivos, 59 testes, saída 0; `pnpm typecheck` → saída 0.
