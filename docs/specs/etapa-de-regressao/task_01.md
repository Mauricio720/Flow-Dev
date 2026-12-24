---
status: completed
title: Regra de testes da feature nos pedidos às sessões
type: backend
complexity: medium
---

# Task 01: Regra de testes da feature nos pedidos às sessões

## Visão geral
Cria o texto único da regra (BR-01 e precedência de REQ-002) e o inclui em todos os pedidos enviados antes da Regressão. Também reduz o escopo do planejamento e do reteste de QA. São funções puras de texto: não há banco nem tela.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia também as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001: todo pedido para implementar, revisar, testar ou corrigir antes da Regressão DEVE trazer a regra de BR-01.
- REQ-002: o pedido DEVE dizer que a regra prevalece sobre projeto, spec, tarefas e skills que peçam a suíte completa.
- REQ-003: a correção de bugs do QA DEVE continuar exigindo um teste de regressão por correção.
- REQ-004: o pedido de quebra em tarefas DEVE dizer que as tarefas não incluam a suíte completa.
- REQ-005: o planejamento do QA DEVE limitar-se ao que o trabalho criou ou alterou, sem jornadas vizinhas e sem reabrir cenários cujo resultado esperado não mudou.
- REQ-006: o reteste DEVE limitar-se aos bugs corrigidos e às jornadas que as correções tocaram.
- Não muda (§9): o QA continua tratando falha que também ocorre na base como preexistente.

## Interfaces
- **Consome:** as funções atuais `buildExecutionPrompt`, `buildGenerationPrompt`, `executionPromptOf`, `directWithCriteriaInstruction`, `criteriaApprovedMessage`, as de `reviewPrompts.ts` e as de `qaPrompts.ts`. As assinaturas não mudam.
- **Produz:** `FEATURE_TESTS_RULE: string` e `TASKS_WITHOUT_FULL_SUITE_RULE: string` em `packages/api/src/application/services/terminal/featureTestsRule.ts`.

## Mini-tarefas

- [x] **01.1 — Texto da regra nos pedidos de tarefas do plano e de quebra em tarefas**
  - **Arquivos:** `packages/api/src/application/services/terminal/featureTestsRule.ts` (criar), `terminalPromptCopy.ts`, `taskPlanPrompts.test.ts` (mesma pasta)
  - **Testes:** V-01a, V-01b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/terminal/taskPlanPrompts.test.ts` passa
  - **Nota:** `CONTINUATION_NOTE` é anexada depois de `EXECUTION_RULES`; basta a regra estar em `EXECUTION_RULES`, uma única vez.
- [x] **01.2 — Execução direta e revisão da execução direta**
  - **Arquivos:** `terminal/directPromptCopy.ts`, `terminal/terminalPromptCopy.ts`, `execution-review/executionReviewPrompts.ts` e `executionReviewPrompts.test.ts`; `packages/api/test/criteria-prompts.test.ts`, `packages/api/test/route-switch-effective-prompt.test.ts` (só se a expectativa mudar)
  - **Testes:** V-01c, V-01d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/execution-review/executionReviewPrompts.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/criteria-prompts.test.ts test/route-switch-effective-prompt.test.ts` passam
  - **Nota:** `criteria-prompts.test.ts` compara `DIRECT_VERIFICATION_RULE` com o texto literal antigo. Atualize a expectativa com o texto novo, por extenso.
- [x] **01.3 — Revisão e correções da revisão**
  - **Arquivos:** `review/reviewCopy.ts`, `review/reviewDirectCopy.ts`, `review/reviewPrompts.ts`, `review/reviewPrompts.test.ts`, `review/reviewRetryPrompt.test.ts` (só se a expectativa mudar)
  - **Testes:** V-01e, V-01f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/reviewPrompts.test.ts src/application/services/review/reviewRetryPrompt.test.ts` passa
  - **Nota:** `reviewPrompts.ts` tem 99 linhas (limite de 100); coloque o texto nos arquivos de cópia.
- [x] **01.4 — QA: escopo do plano e do reteste, e correções sem a suíte**
  - **Arquivos:** `review/cycleProfiles/qaPrompts.ts`, `review/cycleProfiles/qaPrompts.test.ts`
  - **Testes:** V-01g, V-02a, V-02b, V-02c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/qaPrompts.test.ts` passa
- [x] **01.5 — Prova única sobre todos os pedidos da tabela do §15**
  - **Arquivos:** `packages/api/src/application/services/terminal/featureTestsRule.test.ts` (criar)
  - **Testes:** V-01h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/terminal/featureTestsRule.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Caminhos curtos são relativos a `packages/api/src/application/services`. Skill: `layered-backend`.

A regra precisa dizer, em português e em um parágrafo: rode só os testes que o trabalho criou ou alterou, os que cobrem diretamente os arquivos alterados e os e2e dos fluxos que ele muda, além do typecheck e do lint dos pacotes alterados; não rode a suíte completa nem o e2e completo, porque a etapa de Regressão faz isso; isto prevalece sobre instruções do projeto, spec, tarefas e skills. Frases a remover: "Rode as verificações do projeto" (`directPromptCopy.ts`) e "Rode a suíte automatizada do projeto" (`qaPrompts.ts`, na correção e nas ressalvas).

O texto acompanha todo pedido, inclusive as continuações curtas (`EXECUTE_CONTINUATION`, `REVIEW_CONTINUATION`, `qaExecutionContinuationPrompt`), porque a sessão pode ter sido trocada ou resumida.

### Arquivos relevantes
- `terminal/purposePlanItem.ts`: monta o pedido da tarefa e da continuação.
- `terminal/terminalPromptBuilder.ts`: limite de 20.000 caracteres por pedido; a regra precisa ser curta.
- `packages/api/test/review-cycle-*.test.ts`: comparam com as próprias funções de pedido e não devem precisar de mudança.

### Arquivos afetados
- `terminalPromptCopy.ts`, `directPromptCopy.ts`, `reviewCopy.ts`, `reviewDirectCopy.ts`, `qaPrompts.ts`, `executionReviewPrompts.ts`.

### Decisões relacionadas
- DEC-03 (§17): a regra vive no pedido. As skills e o `AGENTS.md` ganham a exceção na task 08, porque durante a implementação valem as regras atuais (§24).

## Premissas
- As mensagens que só pedem critérios (`DIRECT_WITHOUT_CRITERIA_INSTRUCTION` e `ROUTE_SWITCH_CONFIRMED_MESSAGE`) também recebem a regra, porque a tabela do §15 inclui "sem critérios" e "após troca de rota". A mensagem de ajuste de critérios não recebe: ela não implementa nem testa.

## Testes atribuídos
- [ ] V-01a: pedido de um item do plano com 3 tarefas, novo e em continuação → traz a regra uma vez e a frase de precedência sobre o documento da tarefa · função pública
- [ ] V-01b: pedido de quebra em tarefas → diz que as tarefas não incluam a suíte completa · função pública
- [ ] V-01c: execução direta com critérios, após aprovação dos critérios, sem critérios e após troca de rota → cada uma traz a regra; "Rode as verificações do projeto" não aparece · função pública
- [ ] V-01d: revisão da execução direta nas rodadas 1 e 2, e correção com e sem orientação → cada pedido traz a regra · função pública
- [ ] V-01e: revisão inicial e continuação nas bases `tasks`, `criteria` e `issue` → cada pedido traz a regra · função pública
- [ ] V-01f: correção por relatório (inicial, continuação, ressalvas) e por lote (início, continuação, ressalvas, nova tentativa) → cada pedido traz a regra · função pública
- [ ] V-01g: correção de bugs do QA (inicial, continuação) e de ressalvas → a inicial e a de ressalvas exigem um teste de regressão por correção; nenhuma pede a suíte do projeto · função pública
- [ ] V-01h: lista com todos os pedidos da tabela do §15 → a regra aparece exatamente uma vez em cada um · funções públicas, sem dublê
- [ ] V-02a: planejamento do QA → limita aos comportamentos criados ou alterados, proíbe jornadas vizinhas e proíbe reabrir cenários cujo resultado esperado não mudou · função pública
- [ ] V-02b: reteste da rodada 2 → cobre os bugs do relatório e as jornadas tocadas; "jornada vizinha" não é mais pedida · função pública
- [ ] V-02c: execução do QA na rodada 1 → traz a regra e mantém a frase que trata falha da base como preexistente · função pública

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado, e todos os testes atribuídos passando.
- `rg "Rode as verificações do projeto|Rode a suíte automatizada do projeto|rode a suíte automatizada do projeto" packages/api/src --glob '!*.test.ts'` não encontra nada.
- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes uma vez, ao final; typecheck sem erros.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos com o resultado · desvios. -->
- 2026-12-23 · 01.1 · Criados textos únicos para BR-01 e para tarefas sem suíte completa; incluídos no pedido de geração e de execução; `taskPlanPrompts.test.ts` cobre regra e precedência. `pnpm --dir packages/api exec vitest run src/application/services/terminal/taskPlanPrompts.test.ts` → passou (9 testes). Primeiro intento sem dependências falhou ao resolver `vitest`; `pnpm install --offline --frozen-lockfile` preparou os links locais.
- 2026-12-23 · 01.2 · Incluída BR-01 nos pedidos de execução direta, aprovação dos critérios, troca de rota, revisão da execução e correção com/sem orientação. `executionReviewPrompts.test.ts` → passou (5); `criteria-prompts.test.ts route-switch-effective-prompt.test.ts` → passou (6), pelos dois comandos “Pronto quando”.
- 2026-12-23 · 01.3 · Incluída BR-01 em revisões iniciais/continuações, correções gerais, ressalvas e lotes. Primeira execução detectou expectativa de sufixo antiga para base direta; atualizada para refletir a regra adicionada. `pnpm --dir packages/api exec vitest run src/application/services/review/reviewPrompts.test.ts src/application/services/review/reviewRetryPrompt.test.ts` → passou (16 testes).
- 2026-12-23 · 01.4 · QA agora planeja só comportamentos criados/alterados, retesta bugs e jornadas tocadas e mantém um teste por correção sem pedir a suíte completa. `pnpm --dir packages/api exec vitest run src/application/services/review/cycleProfiles/qaPrompts.test.ts` → passou (9 testes).
- 2026-12-23 · 01.5 · Criado teste de função pública que percorre os pedidos listados em §15 e verifica uma ocorrência exata da regra, precedência e decomposição sem suíte. `pnpm --dir packages/api exec vitest run src/application/services/terminal/featureTestsRule.test.ts` → passou (2); `pnpm --dir packages/api typecheck` → passou.
- Fechamento · `pnpm --dir packages/api test` → passou (221 arquivos, 1365 testes). Primeira integração reportou 9 expectativas literais antigas e uma oscilação de `session-latency.test.ts`; atualizadas expectativas para os pedidos públicos e a latência isolada passou. Reexecução final de `pnpm --dir packages/api test:integration` → passou (404 arquivos, 1643 testes; 2 arquivos e 5 testes pulados). Busca de frases antigas → nenhuma ocorrência.
