---
status: completed
title: Escolha do revisor na abertura e na troca de rota
type: backend
complexity: medium
---

# Task 03: Escolha do revisor na abertura e na troca de rota

## Visão geral
Aceita o campo `reviewer` na abertura de uma sessão da rota direta e na decisão da troca para Execução direta, valida contra o catálogo e grava o registro da revisão da execução na mesma transação que cria ou troca a sessão. É o que liga o fluxo novo (DEC-04).

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia as skills indicadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-003: ao abrir a sessão de execução direta ou confirmar a troca, gravar a escolha do revisor ligada à sessão, na mesma transação.
- REQ-004: agente, modelo ou esforço fora do catálogo → recusa com a mensagem atual, trocando "da sessão" por "da revisão" (ex.: "O modelo X não está mais disponível no Codex. Troque o modelo da revisão."), sem gravar nada.
- Contrato §15: `reviewerChoice` (discriminated union `same`/`other`, `.strict()`), opcional, padrão `{ mode: "same" }`, em `route` e em `routeSwitch.decide`.
- Permissão §7.5: só a dona escolhe (o caminho de abertura e de troca já exige isso).
- Não muda (§9): a troca continua aplicando modelo e esforço da própria sessão; sessões de rotas PRD/Tech Spec não ganham registro.
- P-03: a conta do revisor de outro agente segue a regra de conta por trabalho; aqui só se valida a escolha, a conta é resolvida na abertura da sessão de revisão (task 04).

## Interfaces
- **Consome:** `ExecutionReviewDao.create` (task 01); `agentChoiceSchema` e a validação de catálogo de `routeSwitchChoice.ts`/`launchSessionInput.ts`.
- **Produz:** `reviewerChoiceSchema` exportado de `packages/api/src/schemas/terminal.ts`; tipo `ReviewerChoice` inferido; campo `reviewer?` no input de abertura (`kind: "route"`) e de `routeSwitch.decide`.

## Mini-tarefas

- [x] **03.1 — Contrato e validação de catálogo do revisor**
  - **Arquivos:** `packages/api/src/schemas/terminal.ts`, `packages/api/src/application/services/terminal/reviewerChoiceCheck.ts` (criar), `reviewerChoiceCheck.test.ts` (criar)
  - **Testes:** V-04f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/terminal/reviewerChoiceCheck.test.ts` passa
- [x] **03.2 — Gravar a escolha na abertura da sessão direta**
  - **Arquivos:** `packages/api/src/application/services/terminal/launchSessionInput.ts`, `terminalOpenSteps.ts` ou `sessionStarter.ts` (onde a sessão é inserida), `packages/api/test/execution-review-launch.test.ts` (criar)
  - **Testes:** V-04a, V-04b, V-04c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-launch.test.ts` passa
- [x] **03.3 — Gravar a escolha na troca para Execução direta**
  - **Arquivos:** `packages/api/src/application/services/terminal/routeSwitchService.ts`, `routeSwitchChoice.ts`, `packages/api/test/execution-review-route-switch.test.ts` (criar)
  - **Testes:** V-04d, V-04e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/execution-review-route-switch.test.ts test/route-switch-decide.test.ts test/route-switch-choice.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Skills: `trpc-nextjs` (input Zod), `layered-backend` (validação no serviço, gravação na mesma transação). Espelhe como a troca já valida `choice` em `routeSwitchChoice.ts` e o suporte de teste `route-switch-choice-support.ts`.

### Arquivos relevantes
- `packages/api/src/application/services/terminal/routeSwitchChoice.ts`: validação de catálogo existente e mensagem "da sessão".
- `packages/api/test/route-switch-choice-support.ts`: seed de catálogo para testes.

### Arquivos afetados
- `packages/api/src/schemas/terminal.ts`, serviço de abertura e `routeSwitchService.ts`.

### Decisões relacionadas
- DEC-04 (§17): o registro só nasce aqui; sem ele a sessão segue o fluxo antigo.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-04f: `reviewerChoiceSchema` rejeita chave extra e `other` sem `choice`; checagem com modelo fora do catálogo do Codex → "O modelo X não está mais disponível no Codex. Troque o modelo da revisão." · regra pura com catálogo literal
- [x] V-04a: abrir sessão da rota efetiva direta sem `reviewer` → uma linha em `task_execution_reviews` com `reviewer_mode = same`, `state = implementing`, ligada à sessão criada · serviço + Postgres
- [x] V-04b: abrir com `{ mode: "other", choice: Codex · gpt-5 · Alto }` → linha com agente, modelo e esforço gravados; sessão de rota Tech Spec → nenhuma linha
- [x] V-04c: abrir com modelo do revisor removido do catálogo → erro de REQ-004, nenhuma sessão e nenhuma linha gravadas (US-02 cen. 4)
- [x] V-04d: confirmar troca PRD → direta com `reviewer` other → linha ligada à sessão trocada; modelo e esforço da sessão aplicados como hoje
- [x] V-04e: confirmar troca com revisor inválido → recusa de REQ-004, troca continua pendente, nenhuma linha gravada

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando; testes existentes de route-switch continuam verdes.
- Typecheck e lint do pacote sem erros.

## Registro de execução

- 2026-12-16 — contrato: `reviewerChoiceSchema` exportado de `schemas/terminal.ts` (opcional em `route` da abertura e em `sessionDecideRouteSwitchInputSchema`, que mora em `schemas/session.ts` e importa o schema); tipo `ReviewerChoice` em `application/terminal/reviewerChoice.ts`; `resolveReviewerChoice` em `reviewerChoiceCheck.ts` valida o catálogo e troca "da sessão." por "da revisão." na mensagem (sem escolha ou `same` devolve `{ mode: "same" }`).
- Abertura: `OpenPurpose` (route) ganhou `reviewer`; `SessionPurposeResolver.resolve` valida e devolve `ResolvedPurpose.reviewer`; `SessionLauncher.startManual` repassa `executionReviewer` só quando a sessão é purpose `route` com rota efetiva `direct_execution` (`planning.route`); `DrizzleTerminalSessionDao.create` grava a revisão na mesma transação da sessão. `createReview` ficou idempotente (`onConflictDoNothing`) porque uma sessão com `launch_failed` é reaberta com o mesmo request key.
- Troca: `RouteSwitchController`/`RouteSwitchService.decide` aceitam `reviewer`, validam antes de gravar (a troca continua pendente se inválido) e `decideRouteSwitch` cria a revisão na mesma transação, depois de aplicar modelo e esforço da sessão. A recusa (decline) não grava nada.
- Escolha de projeto: o reviewer é validado mesmo quando a rota da sessão não é direta (a tela só mostra o campo na direta); nada é gravado nesse caso. As ferramentas do agente do revisor (`assertTools`) não são checadas na abertura; falha de abertura da sessão de revisão segue o B-01 (task 04).
- 03.1: `vitest run src/application/services/terminal/reviewerChoiceCheck.test.ts` → 5 passaram. 03.2: `vitest run --config vitest.integration.config.ts test/execution-review-launch.test.ts` → 4 passaram. 03.3: `test/execution-review-route-switch.test.ts test/route-switch-decide.test.ts test/route-switch-choice.test.ts` → 16 passaram; `pnpm --dir packages/api typecheck` sem erros.
- Regressão: `test/terminal-open*.test.ts`, `terminal-schema`, `terminal-preflight-purpose`, `criteria-prompts` (33 testes) e `vitest run src/application/services/terminal` (222 testes) verdes.
