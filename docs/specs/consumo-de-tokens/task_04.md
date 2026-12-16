---
status: completed
title: Tokens por sessão no runtime e no worker
type: backend
complexity: high
---

# Task 04: Tokens por sessão no runtime e no worker

## Visão geral
Os runtimes do Claude (SDK) e do Codex passam a emitir os totais acumulados de tokens por `RuntimeHandlers.onTokenUsage`; o worker aplica RN-05 e grava nas colunas da sessão; a leitura da conversa devolve `tokens`. O runtime roteirizado ganha um passo que emite totais, para o e2e da task 06.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-016, RN-04: guardar entrada (sem cache), cache lido, cache gravado e saída; Claude = soma do `modelUsage` de todos os modelos da mensagem `result`; Codex = `tokenUsage.total` de `thread/tokenUsage/updated` da thread principal, entrada = entrada − cache lido − cache gravado (negativo vira 0 e loga), raciocínio não somado.
- REQ-020, RN-05: na primeira emissão de uma execução, total menor que o guardado vira base; o exibido é base + informado; dentro da mesma execução cada total substitui o anterior.
- B-07, B-08, B-12 (`bigint`, sem estouro).
- §9: falha ao gravar só loga `token-usage-save-failed` com o id da sessão; o fluxo da sessão não muda, nem a nota de limite de uso.

## Interfaces
- **Consome:** colunas `tokens_*` de `task_terminal_sessions` (task 01); `RuntimeHandlers` (`application/terminal/agentSessionRuntime.ts`); `sessionHandlers.ts`.
- **Produz:**
  - `type RuntimeTokenTotals = { input: number; cacheRead: number; cacheWrite: number; output: number }` e `RuntimeHandlers.onTokenUsage?(totals: RuntimeTokenTotals): void`;
  - `claudeTokenTotals(result): RuntimeTokenTotals` e `codexTokenTotals(tokenUsage): RuntimeTokenTotals`;
  - na leitura da sessão/conversa consumida pelo `SessionDialogPanel`: `tokens: (RuntimeTokenTotals & { total: number; at: string }) | null`;
  - passo roteirizado `tokens` em `scriptedSessionSteps.ts` (ex.: `{ kind: "tokens", input, cacheRead, cacheWrite, output }`).

## Mini-tarefas

- [x] **04.1 — Mapeadores de tokens (RN-04)**
  - **Arquivos:** `packages/api/src/infra/terminal/tokenTotals.ts` (criar), `packages/api/src/infra/terminal/tokenTotals.test.ts` (criar), fixtures gravadas de `result` e `thread/tokenUsage/updated`
  - **Testes:** V-07a, V-07b, V-07c, V-07d, V-07e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/terminal/tokenTotals.test.ts` passa
- [x] **04.2 — `onTokenUsage` no SDK do Claude e na sessão do Codex**
  - **Arquivos:** `packages/api/src/application/terminal/agentSessionRuntime.ts`, `packages/api/src/infra/terminal/agentSdkMessages.ts`, `agentSdkSession.ts`, `packages/api/src/infra/terminal/codex/codexSessionEvents.ts`, `agentSdkMessages.test.ts`, teste do Codex em `packages/api/test/codex-runtime-token-usage.test.ts` (criar)
  - **Testes:** V-09a, V-09b, V-09c
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/terminal/agentSdkMessages.test.ts test/codex-runtime-token-usage.test.ts` passa; typecheck sem erros
- [x] **04.3 — Handler do worker com RN-05, gravação e leitura na sessão**
  - **Arquivos:** `packages/api/src/application/services/terminal/sessionHandlers.ts`, `packages/api/src/application/services/terminal/sessionTokenUsage.ts` (criar: RN-05), `packages/api/src/infra/database/dao/terminal/terminalSessionWrites.ts` (gravar), DAO/consulta que monta a leitura da conversa (ver `sessionAccountView.ts` e `drizzleTerminalExecutionDao.ts`, onde a conta da sessão é lida), `packages/api/test/session-token-usage.test.ts` (criar)
  - **Testes:** V-08a, V-08b, V-08c, V-08d, V-08e, V-08f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-token-usage.test.ts` passa; typecheck sem erros
- [x] **04.4 — Passo roteirizado que emite totais**
  - **Arquivos:** `packages/api/src/infra/terminal/scriptedSessionSteps.ts`, `scriptedStepContent.ts`, `scriptedSessionSteps.test.ts`
  - **Testes:** V-09d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/infra/terminal/scriptedSessionSteps.test.ts` passa

## Detalhes de implementação
A base (RN-05) vive em `tokens_base`; "primeira emissão da execução" é controlada pelo handler da execução atual (memória do handler, não do banco). Para saber se o total veio menor, compare o total informado com o total guardado (base + último). Terminal externo (sem SDK) nunca chama o handler (B-06).

### Arquivos relevantes
- `packages/api/src/application/services/terminal/sessionHandlers.ts`: onde `onAssistantText`/`onExit` são ligados.
- `packages/api/src/application/services/terminal/sessionAccountView.ts`: como um dado da sessão chega à leitura do diálogo.
- `packages/api/test/codex-runtime-start.test.ts`: padrão de teste do runtime Codex com notificações dublês.

### Decisões relacionadas
- DEC-03, DEC-05 (spec §17).

## Premissas
- No Codex, `cachedInputTokens`/`cacheWriteInputTokens` estão dentro de `inputTokens` e `reasoningOutputTokens` dentro de `outputTokens` (§11).

## Testes atribuídos
- [x] V-07a: `result` do Claude com `modelUsage` de dois modelos (opus: 1.000/200.000/8.000/3.000; haiku: 200/50.000/0/400) → `{ input: 1200, cacheRead: 250000, cacheWrite: 8000, output: 3400 }` · mapeador
- [x] V-07b: Codex `total` com `inputTokens` 10.000, `cachedInputTokens` 7.000, `cacheWriteInputTokens` 1.000, `outputTokens` 900 → `{ input: 2000, cacheRead: 7000, cacheWrite: 1000, output: 900 }` · mapeador
- [x] V-07c: Codex com `reasoningOutputTokens` 300 e `outputTokens` 900 → `output: 900` · mapeador
- [x] V-07d: Codex com `inputTokens` 100 e `cachedInputTokens` 500 → `input: 0` e um log de aviso · mapeador
- [x] V-07e: totais acima de 2³¹ (3.000.000.000) → valor exato, não negativo (B-12) · mapeador
- [x] V-09a: `AgentSdkSession` com stream dublê emitindo `result` → `onTokenUsage` chamado uma vez com os totais de V-07a · stream dublê
- [x] V-09b: sessão Codex recebe `thread/tokenUsage/updated` da thread principal → `onTokenUsage` chamado · notificações dublês
- [x] V-09c: `thread/tokenUsage/updated` de outra thread (subagente) → `onTokenUsage` não chamado · notificações dublês
- [x] V-09d: roteiro com passo `tokens` → o runtime roteirizado chama `onTokenUsage` com os valores do passo · runtime roteirizado
- [x] V-08a: duas emissões crescentes na mesma execução (100 → 250 de saída) → coluna `tokens_output` = 250, não 350 · handler + Postgres
- [x] V-08b: sessão com 1.000 guardados é retomada e a 1ª emissão traz 200 → exibido 1.200; 2ª emissão traz 300 → exibido 1.300 (base aplicada uma vez) · handler + Postgres
- [x] V-08c: retomada em que a 1ª emissão traz 1.500 (maior que 1.000) → exibido 1.500, base nula · handler + Postgres
- [x] V-08d: DAO de gravação lança → log `token-usage-save-failed` com o id da sessão, a sessão segue e `onExit` normal · handler com DAO dublê
- [x] V-08e: emissão e depois saída por limite de uso → totais mantidos e a nota de limite igual à de hoje (B-08) · handler + Postgres
- [x] V-08f: leitura da conversa de sessão com tokens → `tokens` com `total` = soma dos quatro e `at`; sessão antiga sem colunas → `tokens: null` (B-07) · DAO + Postgres

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- `pnpm --dir packages/api test` e `test:integration` verdes no fim da tarefa.
- Typecheck e lint do pacote sem erros.

## Registro de execução

- 2026-12-16 — 04.1: criados `infra/terminal/tokenTotals.ts` (`claudeTokenTotals`, `codexTokenTotals`) e `tokenTotals.test.ts` (V-07a a V-07e). Os dados do teste são sintéticos, montados dentro do teste a partir dos valores da tarefa e dos tipos do SDK 0.3.330 e do app-server 0.159.3; não há fixtures gravadas de mensagens reais. Pronto quando: `vitest run src/infra/terminal/tokenTotals.test.ts` → 8 testes passam.
- 2026-12-16 — 04.2: `RuntimeTokenTotals` e `onTokenUsage?` em `agentSessionRuntime.ts`; `resultTokenTotals` em `agentSdkMessages.ts`; `agentSdkObserver.ts` (novo, para `agentSdkSession.ts` ficar em 100 linhas); `codexSessionEvents.ts`, `codexSession.ts` (passa o log) e `codexMethods.ts` (`tokenUsage`). V-09a em `agentSdkSessionTokens.test.ts` (arquivo próprio pelo limite de linhas); V-09b e V-09c em `test/codex-runtime-token-usage.test.ts`. Pronto quando: os testes do SDK (11) e `test/codex-runtime-token-usage.test.ts` + `codex-runtime-start.test.ts` passam com a config de integração; typecheck sem erros.
- 2026-12-16 — 04.3: porta `SessionTokenDao` (`application/database/dao/sessionTokenDao.ts`), `sessionTokenUsage.ts` (RN-05), `drizzleSessionTokenDao.ts`, `sessionHandlers.ts`; leitura por `terminalExecutionTokens.ts`, `sessionTokensView.ts`, `drizzleTerminalExecutionDao.ts` e `terminalExecutionReader.ts`. Desvio: a gravação ficou num DAO próprio, não em `terminalSessionWrites.ts`. V-08a a V-08e em `test/session-token-usage.test.ts` e V-08f em `test/session-token-usage-read.test.ts`: 7 testes passam.
- 2026-12-16 — 04.4: passo `{ kind: "tokens", input, cacheRead, cacheWrite, output }` em `scriptedSessionSteps.ts` e `scriptedStepContent.ts`; V-09d em `scriptedSessionSteps.test.ts` → 5 testes passam.
- Fora da lista de arquivos: `infra/sessionWorkerParts.ts` passaria de 100 linhas, então `selectRuntime` foi para `infra/sessionRuntimeSelection.ts`, e `infra/usageLimitsWorkerParts.ts` (tarefa 02) virou `infra/usageWorkerParts.ts`, que monta o passo de limites e o `SessionTokenUsage`. `apps/web/src/test/execution.ts` ganhou `tokens: null`, porque o typecheck da web quebrava com o campo novo.
- Fim da tarefa: `pnpm --dir packages/api test` → 213 arquivos, 1320 testes passam; `test:integration` → 382 arquivos passam (2 pulados), 1542 testes passam, 5 pulados; `pnpm --dir apps/web test` → 222 arquivos, 1215 testes passam; `pnpm typecheck` (raiz) sem erros; `eslint` no arquivo alterado da web sem avisos. `packages/api` não tem script de lint. `infra/database/schema.ts` tem 140 linhas (já tinha 139; é o índice de exports).
