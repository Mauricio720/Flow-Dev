---
status: completed
title: Leitura dos limites no serviço de sessões
type: backend
complexity: high
---

# Task 02: Leitura dos limites no serviço de sessões

## Visão geral
Mapeadores puros das respostas do Claude e do Codex, as duas probes (SDK e app-server, com 20 s de limite), o `UsageLimitsRefresher` sequencial e o `UsageLimitsStep` de 2 min ligado no serviço de sessões. Ao fim, o worker grava a cada 2 min os limites de cada conta logada e dos logins padrão.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md/CLAUDE.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001: ENQUANTO o serviço de sessões rodar, o sistema DEVE ler a cada 2 min (`USAGE_LIMITS_REFRESH_MS = 120_000`) as contas ativas e logadas da máquina e o login padrão de cada provedor.
- REQ-003: SE uma leitura falhar, ENTÃO o sistema DEVE manter a última leitura boa e registrar hora e motivo (via `saveFailure`).
- REQ-004: a leitura NÃO DEVE enviar mensagem ao modelo nem criar conversa.
- REQ-006, REQ-007, RN-01, RN-02: janelas com rótulo, percentual inteiro truncado em 0–100, ordem (mais curta primeiro; por modelo depois da geral de mesma duração); `no_subscription_limits`.
- RN-07: só contas ativas, "Logada", desta máquina; login padrão só se o CLI estiver instalado.
- NFR-01: nada de `accountId`, `planType`, `rateLimitUpsell`, `subscription_type` ou credenciais na saída; logs só com id interno, provedor, resultado e duração.
- NFR-02, NFR-04, B-02, B-03, B-05, B-09, B-10.
- §19: logs `usage-limits` e `usage-limits-cycle`.
- Não muda (§9): o catálogo do Codex continua a cada 10 min.

## Interfaces
- **Consome:** `UsageLimitsDao.saveRead/saveFailure` e tipos de `application/usage-limits/usageLimitsTypes.ts` (task 01); leitura de contas ativas da máquina já usada por `CodexCatalogPublisher` (`accounts`, `home`); `query` do `@anthropic-ai/claude-agent-sdk` 0.3.330 (`usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET({ skipBehaviors: true })`); `codexCatalogTransport`/RPC do app-server.
- **Produz:**
  - `mapClaudeUsage(raw: unknown): UsageLimitsView` e `mapCodexRateLimits(raw: unknown): UsageLimitsView` em `application/services/usage-limits/` (lançam `UsageLimitsReadError("Formato de resposta não reconhecido")`);
  - `windowLabelForMinutes(minutes: number | null): string` (RN-01);
  - porta `UsageLimitsProbe` (§15) em `application/usage-limits/usageLimitsProbe.ts` com `UsageLimitsReadError`;
  - `ClaudeUsageLimitsProbe`, `CodexUsageLimitsProbe` em `infra/usage-limits/`;
  - `UsageLimitsRefresher.run(): Promise<void>` e `UsageLimitsStep`.

## Mini-tarefas

- [x] **02.1 — Mapeadores Claude/Codex com RN-01/RN-02 e uso adicional**
  - **Arquivos:** `packages/api/src/application/services/usage-limits/usageWindowRules.ts` (criar), `claudeUsageMapper.ts` (criar), `codexRateLimitsMapper.ts` (criar), `extraUsageMapper.ts` (criar), `packages/api/src/application/services/usage-limits/usageLimitsMappers.test.ts` (criar), fixtures gravadas sem dados pessoais em `packages/api/src/application/services/usage-limits/fixtures/` (criar)
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-01e, V-01f, V-01g, V-01h, V-02a, V-02b, V-02c, V-02d, V-02e, V-02f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/usage-limits/usageLimitsMappers.test.ts` passa
  - **Nota:** as fixtures vêm das respostas reais de 2026-12-16 (§11), com `accountId`/e-mail trocados por valores fictícios; gere os tipos do Codex com `codex app-server generate-ts --out <tmp>` se precisar conferir campos.
- [x] **02.2 — Probes do Claude e do Codex com 20 s de limite**
  - **Arquivos:** `packages/api/src/application/usage-limits/usageLimitsProbe.ts` (criar), `packages/api/src/infra/usage-limits/claudeUsageLimitsProbe.ts` (criar), `packages/api/src/infra/usage-limits/codexUsageLimitsProbe.ts` (criar), `packages/api/test/usage-limits-probe.test.ts` (criar), app-server falso por stdio em `packages/api/test/support/` (reaproveitar o de `codex-catalog-transport.test.ts` se houver)
  - **Testes:** V-06a, V-06b, V-06c, V-06d, V-06e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run test/usage-limits-probe.test.ts` passa; typecheck sem erros
- [x] **02.3 — `UsageLimitsRefresher`: ciclo sequencial, sem sobreposição, falha isolada**
  - **Arquivos:** `packages/api/src/application/services/usage-limits/usageLimitsRefresher.ts` (criar), `usageLimitsTargets.ts` (criar: contas logadas + 2 padrões), `packages/api/src/application/services/usage-limits/usageLimitsRefresher.test.ts` (criar)
  - **Testes:** V-03a, V-03b, V-03c, V-03d, V-03e, V-03f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/usage-limits/usageLimitsRefresher.test.ts` passa
- [x] **02.4 — `UsageLimitsStep` de 2 min ligado no worker**
  - **Arquivos:** `packages/api/src/application/services/usage-limits/usageLimitsStep.ts` (criar), `packages/api/src/infra/sessionWorkerParts.ts`, `packages/api/src/application/services/usage-limits/usageLimitsStep.test.ts` (criar)
  - **Testes:** V-03g, V-16b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/usage-limits/usageLimitsStep.test.ts` e os testes do `codexCatalogStep` passam; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Espelhe `CodexCatalogStep`/`CodexCatalogPublisher` (`application/services/terminal/`) e `LocalCodexCatalogProbe` (`infra/terminal/codex/codexCatalogProbe.ts`). A probe do Claude chama `query()` com fila vazia, `persistSession: false`, sem `settingSources` e sem ferramentas, e `CLAUDE_CONFIG_DIR` da conta (ou nenhum, no padrão). A do Codex abre o app-server com `CODEX_HOME` da conta e chama `account/rateLimits/read`. "Codex não encontrado" e "não logada" não são gravados como falha: viram `not_installed`/`needs_login` na leitura (task 03); o refresher só pula o alvo.

### Arquivos relevantes
- `packages/api/src/application/services/terminal/codexCatalogStep.ts`, `codexCatalogPublisher.ts`: molde do passo e do publicador.
- `packages/api/src/infra/terminal/codex/codexCatalogTransport.ts`, `codexCatalogProbe.ts`: abrir o app-server.
- `packages/api/src/infra/terminal/agentSdkSession.ts`: como o SDK é chamado hoje.
- `packages/api/src/infra/sessionWorkerParts.ts` (linha ~92): onde o passo do catálogo é montado.

### Decisões relacionadas
- DEC-01, DEC-02 (spec §17).

## Premissas
- Q-01: "Semana · Opus" / "Semana · Sonnet" para `seven_day_opus`/`seven_day_sonnet`; `model_scoped[].display_name` quando existir ("Semana · <display_name>").

## Testes atribuídos
- [x] V-01a: resposta Claude Pro gravada (five_hour 14, seven_day 18) → janelas ["Janela de 5 h" 14, "Semana" 18], nessa ordem, com `resetsAt` ISO · mapeador puro
- [x] V-01b: Codex free (só `primary` de 43.200 min em 100) → uma janela "30 dias" 100, nenhuma "Janela de 5 h"/"Semana" · mapeador
- [x] V-01c: Codex com `rateLimitsByLimitId` com dois limites (principal + "gpt-5-codex") → janelas do principal e "gpt-5-codex · <rótulo>" (B-09) · mapeador
- [x] V-01d: `windowLabelForMinutes` 300 → "Janela de 5 h"; 10.080 → "Semana"; 2.880 → "2 dias"; 120 → "Janela de 2 h"; 90 → "Janela de 90 min"; null → "Janela" · função pura
- [x] V-01e: Claude com `rate_limits_available: false` → `{ available: false, reason: "no_subscription_limits" }` · mapeador
- [x] V-01f: utilização 99,6 → 99; 130 → 100; −2 → 0 · mapeador
- [x] V-01g: Claude com `seven_day`, `seven_day_opus` e `model_scoped` com `display_name` "Sonnet 4.5" → "Semana", "Semana · Opus", "Semana · Sonnet 4.5", geral antes das por modelo · mapeador
- [x] V-01h: resposta sem `rate_limits` (formato novo) → lança `UsageLimitsReadError` "Formato de resposta não reconhecido" (B-05) · mapeador
- [x] V-02a: Claude `extra_usage` ligado, limite 50, usado 12,5, 25%, "USD", 2 casas → `{ provider: "claude", enabled: true, usedCredits: 12.5, monthlyLimit: 50, utilization: 25, currency: "USD", decimals: 2 }` · mapeador
- [x] V-02b: `extra_usage` desligado → `enabled: false` · mapeador
- [x] V-02c: Codex `credits` ilimitados → `credits.unlimited: true`; com saldo "120" → `balance: "120"` · mapeador
- [x] V-02d: Codex `individualLimit` 40/10 com reinício → `spendLimit { limit: "40", used: "10", resetsAt }` · mapeador
- [x] V-02e: `extra_usage` sem moeda → `currency: null` (B-10) · mapeador
- [x] V-02f: saída serializada das fixtures não contém `accountId`, `planType`, `subscription_type`, `rateLimitUpsell` nem o e-mail da fixture (NFR-01) · mapeador
- [x] V-06a: probe do Claude com `query` dublê → nenhuma mensagem empurrada na fila; opções com `persistSession: false`, sem `settingSources`, sem ferramentas · dublê de `query`
- [x] V-06b: probe do Claude com `home` "/x" → `CLAUDE_CONFIG_DIR=/x` no ambiente; `home: null` → variável ausente · dublê de `query`
- [x] V-06c: probe do Codex contra app-server falso → chama `account/rateLimits/read` com `CODEX_HOME` da conta e devolve o `UsageLimitsView` mapeado · app-server falso por stdio
- [x] V-06d: app-server falso que nunca responde → falha "O provedor não respondeu a tempo" em 20 s (relógio falso) e o processo é encerrado (B-02) · app-server falso
- [x] V-06e: `usage` do Claude devolve objeto sem campos esperados → "Formato de resposta não reconhecido" · dublê de `query`
- [x] V-03a: 2 contas logadas + padrões instalados → probe chamada 4 vezes, uma por vez (nunca 2 abertas), `saveRead` 4 vezes · refresher com probe dublê e DAO em memória
- [x] V-03b: conta removida e conta "Deslogada" → nunca passadas à probe (RN-07) · refresher
- [x] V-03c: Codex não instalado → login padrão do Codex não lido; demais seguem · refresher
- [x] V-03d: probe lança na 1ª conta → `saveFailure` com o motivo para ela, `saveRead` para as outras, e `run` não rejeita (NFR-04) · refresher
- [x] V-03e: `run` chamado de novo enquanto o primeiro ainda roda → o segundo sai sem chamar a probe e loga `usage-limits-cycle` com `skipped: true` (B-03) · refresher
- [x] V-03f: logs `usage-limits` têm só `{ accountId | "default", provider, ok, ms, reason? }` · refresher
- [x] V-03g: `UsageLimitsStep` com relógio falso → dispara em 0 e em 120.000 ms, não em 60.000 · step
- [x] V-16b: montagem do worker continua com o passo do catálogo a cada 10 min e os testes existentes de `codexCatalogStep`/`codex-catalog-publisher` verdes · step + suíte existente

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- `pnpm --dir packages/api test` verde no fim da tarefa.
- Typecheck e lint do pacote sem erros; nenhum arquivo `.ts` acima de 100 linhas.

## Registro de execução

- 2026-12-16 — 02.1: criados em `application/services/usage-limits/`: `usageRawValues.ts`, `usageWindowRules.ts`, `extraUsageMapper.ts`, `claudeUsageMapper.ts`, `codexRateLimitsMapper.ts`; antecipado `application/usage-limits/usageLimitsProbe.ts` (porta + `UsageLimitsReadError`, que os mapeadores lançam). Testes divididos em `usageLimitsMappers.test.ts` (V-01d, V-01f, V-01h, V-02f), `claudeUsageMapper.test.ts` (V-01a, V-01e, V-01g, V-02a, V-02b, V-02e) e `codexRateLimitsMapper.test.ts` (V-01b, V-01c, V-02c, V-02d) para manter cada `.ts` ≤ 100 linhas. Pronto quando: `pnpm --dir packages/api exec vitest run src/application/services/usage-limits` → 3 arquivos, 33 testes passam; typecheck sem erros.
- Fixtures em `fixtures/*.json` são sintéticas, escritas a partir dos tipos do SDK 0.3.330 (`sdk.d.ts`) e do `codex app-server generate-ts` 0.159.3, com `accountId`, e-mail e plano fictícios; não foram gravadas de contas reais (a consulta real fica para o teste manual do usuário).
- Decisões pequenas: uma janela do Claude com `utilization` nulo é omitida; modelo repetido em `seven_day_opus`/`seven_day_sonnet` e `model_scoped` aparece uma vez; 1.440 min vira "1 dia" (a spec diz "<n> dias"); `rate_limits` sem nenhuma chave conhecida é "Formato de resposta não reconhecido".
- 2026-12-16 — 02.2: criados `infra/usage-limits/probeTimeout.ts`, `claudeUsageLimitsProbe.ts` e `codexUsageLimitsProbe.ts`; testes em `test/usage-limits-probe.test.ts` (Claude: V-06a, V-06b, V-06e, CLI ausente, timeout) e `test/usage-limits-codex-probe.test.ts` (V-06c, V-06d com app-server falso por stdio e verificação de que o processo filho morreu). Pronto quando: o comando da tarefa (`vitest run test/usage-limits-probe.test.ts`) não acha os arquivos com a config padrão (que só inclui `src/`); rodado com `--config vitest.integration.config.ts` → 2 arquivos, 7 testes passam; typecheck sem erros. O timeout de 20 s é injetável (`ProbeTimer`) para provar o prazo sem relógio global falso (que travaria o `killGroup`).
- Desvio de 02.2: V-06a diz "sem `settingSources`", mas no SDK 0.3.330 omitir a opção carrega todas as fontes; a probe passa `settingSources: []` (nenhuma), que é a intenção de REQ-004/§18. `home: null` herda o ambiente do serviço (como as sessões do login padrão) e o teste prova que `CLAUDE_CONFIG_DIR` fica ausente quando o ambiente não o define.
- 2026-12-16 — 02.3: criados `usageLimitsTargets.ts`, `usageLimitsRefresher.ts`, `usageLimitsRefresherSupport.ts` (dublês do teste), `usageLimitsRefresher.test.ts` (V-03a, V-03c, V-03d, V-03e, V-03f + motivo genérico sem vazar texto cru) e `test/usage-limits-targets.test.ts` (V-03b contra Postgres com o `DrizzleUsageLimitsDao` real). Para listar as contas logadas dos dois provedores acrescentei `listLoggedInAccounts(hostId)` à porta `UsageLimitsDao` e ao `DrizzleUsageLimitsDao` (`usageLimitsReads.ts`), sem mexer no `AgentAccountDao`. Pronto quando: `vitest run src/application/services/usage-limits/usageLimitsRefresher.test.ts` → 6 testes passam; `vitest run --config vitest.integration.config.ts test/usage-limits-targets.test.ts test/usage-limits-dao.test.ts` → 9 passam.
- 2026-12-16 — 02.4: criados `usageLimitsStep.ts` (primeiro ciclo sem bloquear o `start`, depois a cada 120.000 ms) e `infra/usageLimitsWorkerParts.ts`; `infra/sessionWorkerParts.ts` monta `usageLimits` e `WorkerOverrides.usageProbes`; fora da lista de arquivos, `infra/sessionWorkerComposition.ts` inicia/para o passo ao lado do catálogo. Com `NODE_ENV=test` e sem `usageProbes`, o passo fica desligado, para o worker de e2e (que herda o `PATH` real) não rodar `claude`/`codex` nem sobrescrever os limites que o seed grava. Pronto quando: `usageLimitsStep.test.ts` (V-03g e V-16b) → 3 testes passam; `test/codex-catalog-publisher.test.ts` e `test/codex-catalog-read.test.ts` → 4 passam; typecheck sem erros.
- Fim da tarefa: `pnpm --dir packages/api test` → 211 arquivos, 1308 testes passam; typecheck sem erros; todos os `.ts` novos ≤ 100 linhas. A suíte de integração completa roda no fim da tarefa 03 (a montagem do worker mudou).
