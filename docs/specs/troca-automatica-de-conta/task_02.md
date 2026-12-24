---
status: completed
title: Escolha da candidata e abertura que pula conta esgotada
type: backend
complexity: medium
---

# Task 02: Escolha da candidata e abertura que pula conta esgotada

## Visão geral
Cria o `AccountCandidatePicker` puro (regras de candidata, esgotada e folga da seção 7) e faz `WorkAccountService.resolve` pular a conta escolhida quando ela está esgotada e a troca está ligada. Entrega US-02 de ponta a ponta no backend.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`: arquivos ≤ 100 linhas, funções ≤ 30, sem comentários) antes de começar. Leia as skills obrigatórias citadas em "Detalhes de implementação".
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy`; valor esperado tirado da spec; dublês só em dependências lentas ou externas; relógio (`now`) e ids controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso comprovados por comando. A revisão contra a spec (spec-conformance) acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- Seção 7 (candidatas, esgotada, folga, empate, valores 5 h).
- REQ-004, REQ-005, REQ-006, REQ-007, REQ-008.
- REQ-011 (o `pick` recebe `left` e exclui essas contas).
- NFR-01: `pick` usa só dados gravados, sem chamar o CLI.
- Não muda (§9): abre na escolhida quando ela não está esgotada; Issue Author e Planejamento seguem no login padrão.

## Interfaces
- **Consome:** `AccountFailoverDao.find` (task_01); `UsageLimitsDao` (`application/usage-limits/usageLimitsDao.ts`) para `UsageLimitsRow`; `AgentAccountRecord`; catálogos do Codex (`services/terminal/codexAccountCatalogs.ts`).
- **Produz:**
  - `packages/api/src/application/services/agent-accounts/accountCandidatePicker.ts`: `type Candidate = { accountId: string | null; label: string; headroom: number | null; createdAt: Date | null }`; `pick(input: { provider; model: string; current: string | null; left: (string | null)[]; accounts: AgentAccountRecord[]; readings: UsageLimitsRow[]; codexCatalogs; now: Date }): Candidate | null`; `isExhausted(reading: UsageLimitsRow | undefined, now: Date): boolean`. `accountId: null` = login padrão.
  - `AccountCandidateSource` (ou nome equivalente) que carrega contas logadas não removidas da operadora no `hostId`, leituras e catálogos — reutilizado pela task_04.

## Mini-tarefas

- [x] **02.1 — `isExhausted` e folga**
  - **Arquivos:** `accountCandidatePicker.ts` (criar, ou `accountExhaustion.ts` se passar de 100 linhas), `accountCandidatePicker.test.ts` (criar, ao lado)
  - **Testes:** V-01a, V-01b, V-01c, V-01d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/agent-accounts/accountCandidatePicker.test.ts` passa
- [x] **02.2 — `pick`: filtros, ordem e empate**
  - **Arquivos:** mesmos de 02.1 (+ `accountCandidateOrder.ts` se precisar dividir)
  - **Testes:** V-01e, V-01f, V-01g, V-01h, V-01i, V-01j
  - **Pronto quando:** teste acima passa; `pnpm --dir packages/api typecheck` sem erros
- [x] **02.3 — Fonte das candidatas e `resolve` que pula a esgotada**
  - **Arquivos:** `packages/api/src/application/services/agent-accounts/accountCandidateSource.ts` (criar), `workAccountService.ts`, `workAccountResolution.ts`, `packages/api/test/work-account-failover-open.test.ts` (criar)
  - **Testes:** V-03a, V-03b, V-03c, V-03d, V-03e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/work-account-failover-open.test.ts test/work-account-open.test.ts test/work-account-service.test.ts` passa

## Detalhes de implementação
Fluxo 4 da spec (§16). `resolve` chama `pick` com `left: []` e `current` = escolhida só quando o interruptor está ligado e `isExhausted` vale. Leituras com falha não contam como esgotada. Use `now` injetado. Skill: `layered-backend`.

### Arquivos relevantes
- `services/usage-limits/usageWindowRules.ts`, `usageLimitsStateView.ts`: forma das janelas e do reinício.
- `services/terminal/codexAccountCatalogs.ts`, `codexCatalogRules.ts`: modelo oferecido por conta do Codex.
- `packages/api/test/work-account-open.test.ts`: suporte para abrir sessão com conta escolhida.

### Decisões relacionadas
- DEC-03 (só leitura gravada).

## Premissas
- P-02: Claude não tem catálogo por conta; o filtro de modelo vale só para o Codex.

## Testes atribuídos
- [x] V-01a: leitura com janela 100% e reinício 18:00, now 16:10 → `isExhausted` true
- [x] V-01b: mesma leitura, now 18:05 → false
- [x] V-01c: 100% sem reinício, leitura de 6 h atrás → false; de 4 h atrás → true
- [x] V-01d: sem leitura ou leitura com falha → false; folga = 100 − maior percentual (janelas 40% e 20% → 60)
- [x] V-01e: "Trabalho" 40% e "Extra" 85% → escolhe "Trabalho" (B-01: duas chamadas iguais escolhem a mesma)
- [x] V-01f: conta sem leitura fica depois de todas as lidas, mas é escolhida quando as lidas estão esgotadas (REQ-008, US-04 cen. 2)
- [x] V-01g: empate de folga → a mais antiga; login padrão por último no empate
- [x] V-01h: `current` e contas em `left` nunca são escolhidas (REQ-011); `current: null` (login padrão, B-07) → contas da operadora são candidatas
- [x] V-01i: Codex com modelo ausente do catálogo da conta → excluída
- [x] V-01j: todas esgotadas ou excluídas → `null`
- [x] V-03a: ligada, "Pessoal" esgotada (100%, reinício futuro) → `resolve` devolve "Trabalho" e a sessão grava `agent_account_id` de "Trabalho" · serviço + Postgres, leituras gravadas
- [x] V-03b: reinício já passou → devolve "Pessoal"
- [x] V-03c: todas as contas e o login padrão esgotados → devolve "Pessoal" (REQ-006)
- [x] V-03d: depois da abertura em outra conta, `task_agent_accounts` continua com "Pessoal" (REQ-007)
- [x] V-03e: interruptor desligado com "Pessoal" esgotada → devolve "Pessoal" (§9)

## Critérios de sucesso
- [x] Todas as mini-tarefas marcadas; testes atribuídos passando.
- [x] `pick` não importa nada de infra nem do CLI.
- [x] Typecheck de `packages/api` sem erros.

## Registro de execução

- 02.1/02.2 (2026-12-17): criados `accountExhaustion.ts` (esgotada e folga), `accountCandidatePicker.ts` (classe `AccountCandidatePicker` com `pick`/`isExhausted`; `Candidate`, `CodexCatalogs`, `PickInput`), e os testes `accountCandidatePicker.test.ts` (V-01a–d), `accountCandidatePickerOrder.test.ts` (V-01e–j) com `accountCandidatePickerSupport.ts` (arquivo de testes dividido para respeitar 100 linhas). Decisões: leitura sem `limits.available` conta como sem leitura; folga = 100 menos o maior percentual (literal da spec); catálogo do Codex ausente (`null`) ou modelo vazio não exclui a candidata. `pnpm --dir packages/api exec vitest run src/application/services/agent-accounts` → 10 passaram.
- 02.3: `accountCandidateSource.ts` (contas ativas do provedor + leituras do dono + catálogos do Codex, o do login padrão vem de `hosts.codexStatus`), `workAccountOpening.ts` (novo; lê o interruptor, só chama `pick` quando a escolhida está esgotada, `left: []`), `WorkAccountService.resolve` agora delega a ele; `resolve` recebe `model?` (o `SessionLauncher` passa o modelo da escolha) para o filtro do Codex, por isso alterei `sessionLauncher.ts` e o tipo `resolveAccount` em `terminalComposition.ts` (fora da lista de arquivos da tarefa, necessário para o filtro de modelo). `createWorkAccountService` passou a receber `{ hostId, env?, now? }` (limite de 3 parâmetros). `test/work-account-failover-open.test.ts` + `work-account-failover-support.ts`: `test/work-account-failover-open.test.ts test/work-account-open.test.ts test/work-account-service.test.ts` → 13 passaram; typecheck sem erros.

