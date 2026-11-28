---
status: completed
title: Reutilizar o ciclo de revisão com base critérios ou Issue
type: backend
complexity: high
---

# Task 04: Reutilizar o ciclo de revisão com base critérios ou Issue

## Visão geral

Entrega revisão da rota direta sem conjunto sintético de tarefas. A base e a versão aprovada ficam fixas no ciclo, mantendo máquina de estados, guardas comuns e ações existentes.

> Spec: [spec.md](spec.md). Dependências e ordem: [_tasks.md](_tasks.md).

<critical>
- LEIA spec.md, AGENTS.md/CLAUDE.md e regras aplicáveis antes de começar. Siga .agents/rules/code-standards.md (inclusive limite de 100 linhas de código por arquivo) e mantenha espelhos .claude quando forem alterados.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque [x] após executar e ver passar o Pronto quando. Caminhos novos estão identificados; divida helpers/testes por responsabilidade para respeitar limites de tamanho.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Não implemente sugestões fora do escopo, não altere skills, estados/vereditos do ciclo ou publique código.
- TESTES JUNTO COM O CÓDIGO: leia .agents/skills/software-testing/SKILL.md e references/escolha-e-desenho.md. Use cenário → resultado da spec → fronteira real; asserções específicas, relógio/IDs controlados e dublês só nos runtimes externos. Não copie o resultado da implementação nem use mera ausência de exceção.
- Ao começar, mude status para in_progress aqui e no manifesto. Atualize contagem e anote comandos, resultados e desvios por mini-tarefa. completed exige todas as provas; nenhuma revisão individual é exigida.
- A revisão spec-conformance acontece uma vez na feature inteira, depois de todas as tarefas completed; se reprovada, corrigir e revisar novamente.
</critical>

## Requisitos

- REQ-018: DEVE iniciar base criteria na pasta aprovada e revisar Issue mais versão capturada.
- REQ-019: DEVE exigir withoutCriteria explícito sem aprovação e criar base issue em docs/specs/issue-<N>/.
- REQ-020: DEVE manter estados, ações e transições, dispensar contagem/conjunto apenas para bases diretas e instruir execução a não alterar critérios.
- RN-06 e RN-07: DEVE fixar base no ciclo e preservar todas as demais checagens de início.
- US-03 cenários 1–2 e US-04 cenários 1–2; B-03, B-04 e B-09: DEVE exigir confirmação quando a IA ignorou critérios, ler versão aprovada e preservar base Issue após aprovação posterior.
- DEC-03: DEVE reaproveitar ciclo sem _tasks.md sintético nem mudança de skills; §9 preserva rotas PRD/Tech Spec e ciclo atual.

## Interfaces

- **Consome:** Critérios aprovados da decisão vigente e versão capturada da task_02; colunas basis/criteria_id da task_01; ciclo da spec #9.
- **Produz:** reviewBasis.ts; tasks.review.get com basis:tasks|criteria|issue|null e criteria:{path;approvedBy;approvedAt}|null; start com withoutCriteria:boolean e erro review_criteria_missing; prompts e guardas por base.

## Mini-tarefas

- [x] **04.1 — Resolver base, pasta e checagens de início**
  - **Arquivos:** `packages/api/src/application/services/review/reviewBasis.ts (criar)`, `packages/api/src/application/services/review/reviewBasis.test.ts (criar)`, `packages/api/src/application/services/review/reviewCycleService.ts`, `packages/api/src/application/services/review/reviewStartChecks.ts`, `packages/api/src/application/database/dao/reviewCycleDao.ts`, `packages/api/src/infra/database/dao/review/drizzleReviewCycleDao.ts`, `packages/api/src/schemas/review.ts`, `packages/api/test/review-direct-start.test.ts (criar)`.
  - **Testes:** V-09a, V-10a, V-10b, V-10c.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-direct-start.test.ts && rtk pnpm --dir packages/api exec vitest run src/application/services/review/reviewBasis.test.ts` passa.
  - **Nota:** Para tasks preservar partial/allowOpenSessions. Para direta usar withoutCriteria separado de partial; manter ciclo ativo, acesso, catálogo, serviço, checkout e sessões abertas.

- [x] **04.2 — Prompts por base e conteúdo aprovado imutável**
  - **Arquivos:** `packages/api/src/application/services/review/reviewCopy.ts`, `packages/api/src/application/services/review/reviewPrompts.ts`, `packages/api/src/application/services/review/reviewRetryPrompt.ts`, `packages/api/src/application/services/review/reviewPrompts.test.ts`, `packages/api/src/application/services/review/reviewRetryPrompt.test.ts`, `packages/api/src/application/services/review/reviewStageLoader.ts`, `packages/api/test/review-direct-basis.test.ts (criar)`.
  - **Testes:** V-09b, V-09c, V-09d, V-10d.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run src/application/services/review/reviewPrompts.test.ts src/application/services/review/reviewRetryPrompt.test.ts && rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-direct-basis.test.ts` passa.
  - **Nota:** Assegurar que o contrato entregue ao agente contenha a versão aprovada; apontar somente ao arquivo mutável não cumpre B-04. Reutilizar artefatos existentes; não sobrescrever checkout para restaurar critérios. Aplicar às continuações, ressalvas e substitutas.

- [x] **04.3 — Conduzir rodadas e expor base no get**
  - **Arquivos:** `packages/api/src/application/services/review/reviewStepGuards.ts`, `packages/api/src/application/services/review/reviewCycleTypes.ts`, `packages/api/src/application/services/review/reviewCycleView.ts`, `packages/api/src/application/services/review/reviewStepOpen.ts`, `packages/api/src/application/services/review/reviewMessenger.ts`, `packages/api/src/application/database/dao/reviewCycleWorkerDao.ts`, `packages/api/src/infra/database/dao/review/drizzleReviewCycleWorkerDao.ts`, `packages/api/src/infra/database/dao/review/drizzleReviewCycleView.ts`, `packages/api/src/controllers/reviewCycleController.ts`, `packages/api/src/routers/review.ts`, `packages/api/test/review-direct-rounds.test.ts (criar)`.
  - **Testes:** V-09e, V-09f.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-direct-rounds.test.ts` passa.
  - **Nota:** Conjunto legível só para tasks; continuar checando posse/planejamento e documento recente da sessão da vez. Leituras do ciclo usam basis persistida, não aprovação posterior.

- [x] **04.4 — Preservar oráculos de tarefas e ciclo existentes**
  - **Arquivos:** `packages/api/test/review-cycle-start.test.ts`, `packages/api/test/review-cycle-guards.test.ts`, `packages/api/test/review-cycle-rounds.test.ts`, `packages/api/test/review-cycle-retry.test.ts`, `packages/api/test/review-direct-regression.test.ts (criar)`.
  - **Testes:** V-11a.
  - **Pronto quando:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-cycle-start.test.ts test/review-cycle-guards.test.ts test/review-cycle-rounds.test.ts test/review-cycle-retry.test.ts test/review-direct-regression.test.ts && rtk pnpm --dir packages/api typecheck` passa.
  - **Nota:** Acrescentar regressões de bases diretas sem reescrever expectativas das rotas com tarefas. Não é etapa para criar testes de comportamentos anteriores sem prova: cada comportamento novo já leva teste em 04.1–04.3.

## Detalhes de implementação

Espelhe os padrões existentes abaixo e os contratos da spec; não crie abstrações ou decisões novas para preencher lacunas. Cada teste atribuído especifica sua fronteira. Testes em packages/api/test exigem --config vitest.integration.config.ts; a configuração padrão inclui apenas src/**/*.test.ts.

### Arquivos relevantes

- `packages/api/src/application/services/review/reviewCycleService.ts`: padrão ou restrição a consultar.
- `packages/api/src/application/services/review/reviewStepGuards.ts`: padrão ou restrição a consultar.
- `packages/api/test/review-cycle-rounds.test.ts`: padrão ou restrição a consultar.

### Arquivos afetados

Os caminhos exatos e a indicação de criação constam em cada mini-tarefa. Os arquivos de publicação da task 06 são previstos e não existem ainda.

### Decisões relacionadas

DEC-03 e DEC-02; §15/§16 definem exposição e invariância da base.

### Skills obrigatórias

- `.agents/skills/layered-backend/SKILL.md`.
- `.agents/skills/trpc-nextjs/SKILL.md`.
- `.agents/skills/software-testing/SKILL.md`.

## Premissas

A skill spec-conformance permanece intacta. Os testes com runtime roteirizado verificam o contrato entregue, sem afirmar que agentes reais obedecem.

## Testes atribuídos

- [x] V-09a: Direta com critérios aprovados e sessão existente → ciclo criteria, criteria_id correto e pasta dos critérios, sem exigir conjunto · serviço/Postgres reais.
- [x] V-09b: Prompt inicial criteria → contrato Issue + critérios aprovados + regras e revisões na pasta, sem instrução de _tasks.md · builder real.
- [x] V-09c: Checkout regrava critérios após aprovação → revisão recebe conteúdo aprovado capturado, não arquivo alterado · arquivo/captura/Postgres e serviço reais.
- [x] V-09d: Reprovação, continuação, ressalvas ou sessão substituta → execução recebe 'Não altere os critérios.' e revisão conserva contrato/base · prompts/ciclo reais.
- [x] V-09e: Revisão roteirizada execute → execução review → revisão aprovada → rodadas e fechamento iguais à #9, sem contagem de tarefas · Postgres/worker reais, runtime roteirizado.
- [x] V-09f: Ciclo direto sem _tasks.md continua; posse/planejamento inválidos param e documento antigo/outra sessão não avança → apenas guarda de conjunto dispensada · Postgres/worker reais.
- [x] V-10a: Direta sem aprovação inicia sem withoutCriteria → review_criteria_missing e nenhum ciclo · serviço/Postgres reais.
- [x] V-10b: Sem aprovação, withoutCriteria=true → basis=issue e pasta docs/specs/issue-42/; prompt/relatório pedidos como sem critérios · serviço/Postgres/runtime roteirizado.
- [x] V-10c: Aprovar critérios depois de ciclo issue iniciado → ciclo antigo continua issue e novo ciclo usa criteria · serviço/Postgres reais.
- [x] V-10d: Nova rodada/retry do ciclo issue → preserva marca sem critérios, Issue e regras, sem exigir _tasks.md · prompts/ciclo reais.
- [x] V-11a: Rotas PRD/Tech Spec e linhas legadas tasks → mesmas guardas, prompts, contagem, ações, limites e documento da #9; suítes existentes permanecem com mesmos oráculos · funções/ciclo/Postgres reais.

## Critérios de sucesso

- Todas as mini-tarefas marcadas somente após seus comandos passarem e todos os casos atribuídos comprovados.
- Revisão direta percorre rodadas até aprovada, com contrato imutável e regressão das bases tasks coberta.
- Ao fechar a tarefa, executar rtk pnpm --dir packages/api test e rtk pnpm --dir packages/api test:integration uma vez, sem TEST_DATABASE_URL; typecheck API após agrupar edições.
- Não aumentar timeouts nem reduzir workers. Explicar qualquer verificação bloqueada; não descrevê-la como aprovada.

## Registro de execução

- 2026-11-27 · 04.1 — `reviewBasis.ts` (base, pasta e base exibida antes do ciclo) e `reviewStartTarget.ts` (novo). Com rota efetiva direta, o início usa a base `criteria` (pasta dos critérios, `criteria_id`) ou, com `withoutCriteria`, a base `issue` (`docs/specs/issue-<N>`); sem nenhum dos dois, `review_criteria_missing` (PRECONDITION_FAILED, "Sem critérios aprovados neste trabalho."). Nas rotas com tarefas, o conjunto e a contagem seguem como antes. As demais checagens (ciclo ativo, sessões abertas, escolhas, serviço, checkout, skills) não mudaram. `get` devolve `basis` (a do último ciclo, ou a que um início usaria) e `criteria`. Os fatos vêm de `DrizzleReviewPlanningSource` (novo; `readApprovedPlanning` + critérios aprovados da decisão vigente). Desvios: `taskErrorMapper.ts`, `reviewComposition.ts` e o suporte de teste `review-cycle-support.ts` (que passa `planning`). `vitest run --config vitest.integration.config.ts test/review-direct-start.test.ts` → 4/4; `vitest run reviewBasis.test.ts` → 3/3.
- 2026-11-27 · 04.2 — `reviewDirectCopy.ts` (novo) tem os prompts das bases `criteria` e `issue`, sem `_tasks.md`; a base `issue` pede "sem critérios". As funções de `reviewPrompts.ts` aceitam `basis` opcional, e sem ele a saída é idêntica à de antes. As execuções diretas terminam com "Não altere os critérios.". `reviewDirectContract.ts` (novo) anexa às mensagens da revisão (abertura, continuações e substitutas, via `ReviewStepOpen` e `ReviewMessenger`) a Issue e o conteúdo da versão aprovada dos critérios, lido por `DrizzleReviewContractSource` (novo) a partir de `criteria_id`, e nunca do checkout. `reviewStepActions.ts` e `reviewStepTurn.ts` (fora da lista) passam `basis`; `sessionWorkerParts.ts` expõe `database`. `reviewStageLoader.ts` não precisou mudar. `vitest run reviewPrompts.test.ts reviewRetryPrompt.test.ts` → 12/12; `test/review-direct-basis.test.ts` → 2/2.
- 2026-11-27 · 04.3 — `reviewStepGuards.ts` só exige o conjunto legível na base `tasks`; a posse e o planejamento continuam valendo para todas. `basis` entrou no `ReviewCycleView` e nos registros dos DAOs. O controller e o router não mudaram: o `get` já repassa a view do serviço. `vitest run --config vitest.integration.config.ts test/review-direct-rounds.test.ts` → 2/2.
- 2026-11-27 · 04.4 — `test/review-direct-regression.test.ts` (novo). As suítes da #9 continuam com os mesmos oráculos: `review-cycle-start/guards/rounds/retry` + regressão → 23/23; typecheck da API sem erros.
- Fechamento: `pnpm --dir packages/api test` → 978 passaram. `pnpm --dir packages/api test:integration` → 1037 passaram e 5 foram pulados. `pnpm --dir apps/web test` → 710 passaram. `tsc --noEmit` do web sem erros, depois de acrescentar `basis`/`criteria` aos fixtures de `src/test/review.ts`. `pnpm --dir apps/web lint` sem erros (a API não tem script de lint).
