---
title: "Revisão de conformidade 002: Troca automática de conta ao estourar o limite"
type: test
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 1
---

# Revisão de conformidade 002: Troca automática de conta ao estourar o limite

> **Data:** 2026-12-18 · **Escopo:** feature inteira, depois da rodada de correções da review-001 (`reviews/correcoes-001.md`) · **Intervalo:** mudanças não commitadas sobre `HEAD` (a015550) na branch `flow/issue-52`
> **Spec:** `docs/specs/troca-automatica-de-conta/spec.md`, `_tasks.md`, `task_01.md` a `task_06.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `software-testing`, `e2e-environment`

## Veredito: APROVADO COM RESSALVAS

Os cinco achados da review-001 foram corrigidos. Rodei de novo cada Conferência e todas passaram. As suítes completas, o typecheck, o lint e o e2e V-12 passam.

Sobra um achado Menor, num teste criado pela própria rodada de correções. O caso do "Tentar de novo" da revisão passaria mesmo se a nova tentativa não abrisse nenhuma sessão.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 1 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 222 arquivos, 1369 testes passaram | ✅ |
| `pnpm --dir packages/api test:integration` | exit 0 · 421 arquivos passaram, 2 pulados · 1700 testes passaram, 5 pulados (inclui os 5 arquivos novos da rodada) | ✅ |
| `pnpm typecheck` (api + web) | exit 0 | ✅ |
| `pnpm lint` | exit 0 · 0 erros, 1 aviso antigo (`useConversationScroll.ts:10`, fora desta feature) | ✅ |
| `pnpm --dir apps/web exec playwright test e2e/account-failover.spec.ts` | exit 0 · 1 passou, 0 pulados (banco e2e já migrado com 0071 na review-001) | ✅ |
| `pnpm --dir apps/web test` | não repetido. A rodada de correções não tocou nenhum arquivo de `apps/web` (`find apps/web/src apps/web/e2e -newer reviews/review-001.md` sem saída). Na review-001: 238 arquivos, 1321 testes passaram | — |
| `scan_diff.py --worktree --max-lines 100` | nenhuma dependência nova; 0 dicas por categoria; o único arquivo longo é `schema.ts` (141 linhas, igual à base) | — |

## Conferência dos achados da review-001

| Achado | Conferência rodada | Resultado |
|---|---|---|
| I-1 | `test/account-switch-chain-prompt.test.ts`, `account-switch-service.test.ts`, `continuation-transcript.test.ts` na suíte de integração | ✅ corrigido. `ContinuationTranscriptSource.load` lê a cadeia pela raiz (`continuationTranscriptSource.ts:19-24`, `drizzleSessionChainDao.ts:18-21`), usa o `prompt.md` só da raiz e aplica um único corte à conversa juntada. O teste confere o pedido original e a introdução uma vez só e o bloco de conversa com no máximo 60.000 caracteres e com o aviso. Na abertura vale `ownPrompt` (`accountSwitchService.ts:60-61`), com teste próprio |
| I-2 | `test/session-limit-switch-pending.test.ts`, `session-resume-limit-switch.test.ts`, `continuationPrompt.test.ts` | ✅ corrigido. `splitUnanswered` (`continuationEntries.ts:19-25`) tira as mensagens da pessoa posteriores à última resposta e as manda uma vez sob `CONTINUATION_PENDING_HEADING`. O caso (a) cobre a sessão viva com a mensagem entregue e `crash`+`limit`. O caso (b) cobre a retomada, com a mensagem uma vez só e `undelivered: true` na antiga |
| I-3 | `test/session-limit-switch-codex.test.ts` | ✅ corrigido. São 3 casos com `AccountCandidateSource` real sobre o Postgres e catálogos gravados: sucessora Codex em "Extra" pulando "Trabalho", sem catálogo de `gpt-5.5`; `no_candidate` quando nenhuma conta oferece o modelo; e a abertura via `WorkAccountService.resolve({ agent: "codex" })` |
| M-1 | `test/account-switch-off-retry.test.ts` | 🟡 passa. O caso do plano ("Continuar") está bom. O caso da revisão ("Tentar de novo") tem a asserção fraca (M-1 desta revisão) |
| M-2 | `grep -n "sucessora \`queued\`" spec.md` → nenhuma saída; `grep -n "already_switched" spec.md` → linha 231 | ✅ corrigido. Também registrados na spec: §7 (catálogo do Codex), US-02 cen. 1 (linha 64), V-12 (linha 340) e o Histórico |

O que as correções tocaram e foi reconferido:
- `accountSwitchService.ts`: `promptOf` agora tem 6 linhas, e o caminho de abertura continua provado por V-07a.
- `accountSwitchComposition.ts`: a mesma instância de `chain` é usada na troca e na leitura da conversa.
- `accountCandidateSource.ts`: o conteúdo é igual ao da review-001. O arquivo só foi regravado no teste de mutação descrito em `correcoes-001.md`.
- Os suportes de teste alterados (`account-switch-support.ts`, `continuation-transcript.test.ts`) não perderam asserções.

## Conformidade com a spec

Quem mudou desde a review-001:

| Item | Status | Evidência |
|---|---|---|
| REQ-009 | ✅ | Claude: V-07a, V-07b, V-07f. Codex: `session-limit-switch-codex.test.ts` |
| REQ-013 | ✅ | pedido original da raiz, conversa da cadeia e instrução; `account-switch-chain-prompt.test.ts` |
| REQ-014 / US-03 cen. 2 | ✅ | `continuationEntries.ts:19-25`; I-2a (turno) e I-2b (retomada, sem reentrega) |
| REQ-015 / US-03 cen. 3 | ✅ | um único corte sobre a conversa da cadeia (`continuationPrompt.ts:16-19` recebe a conversa juntada); V-06b + teste da cadeia |
| Seção 7 (Codex) | ✅ | filtro de modelo provado com catálogos gravados |
| Não muda #1 (troca desligada) | ✅ | V-08d, V-10b ("Continuar" do plano abre em "Pessoal", sem sucessora). A prova do "Tentar de novo" é fraca: M-1 |
| US-02 cen. 1, V-12 | ✅ | spec atualizada conforme a decisão da pessoa (linhas 64 e 340); V-12a passa |

Os demais itens seguem ✅ como na review-001: REQ-001–008, 010–012 e 016–020, B-01 a B-08, NFR-01–04, DEC-01–05, migration 0071, S-1 e fora de escopo. O código deles não mudou e as suítes passam.

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| `.ts` ≤ 100 linhas (`code-standards.md`) | ✅ | maiores arquivos novos da rodada: `account-switch-off-retry.test.ts` (46), `session-limit-switch-pending.test.ts` (56), `continuationEntries.ts` (36) |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, sem linhas em branco dentro de funções | ✅ | conferido nos arquivos alterados |
| Sem comentários | ✅ | o scanner não achou nenhum comentário novo |
| Constantes para números e textos | ✅ | `PENDING_MESSAGE_SEPARATOR`, `MAX_CHAIN_LENGTH`, `CODEX_MODEL` |
| Camadas (`layered-backend`) | ✅ | `idsFromRoot` no contrato `application/database/dao/sessionChainDao.ts`, com implementação Drizzle em `infra/` |
| Verificação proporcional (`AGENTS.md`) | ✅ | uma execução completa de cada suíte alterada; e2e só do spec afetado |

## Achados

### M-1 (Menor) — O teste do "Tentar de novo" com a troca desligada passa mesmo sem nova sessão
- **Onde:**
  - `packages/api/test/account-switch-off-retry.test.ts:41-44`: depois de `request(world, "retry")`, o único teste é `sessions.every((session) => session.agentAccountId === world.pessoal.id && session.continuesSessionId === null)`.
- **Contra:** V-10 e o item 1 da seção 9 ("Tentar de novo" igual a hoje), mais a regra da skill `software-testing` de que a asserção deve cair no efeito observável.
- **Problema:** se o "Tentar de novo" não abrisse nenhuma sessão, a lista continuaria só com a sessão interrompida, que já está em "Pessoal" e sem `continues_session_id`. O `every` passaria do mesmo jeito. O teste não prova que a nova tentativa aconteceu na conta escolhida.
- **Correção esperada:** depois do retry, conferir que existe uma segunda sessão de revisão, diferente da interrompida. Ela deve estar em "Pessoal" e com `continuesSessionId: null`. Opcional: conferir que o ciclo saiu de `failed`.
- **Teste de regressão:** o próprio caso, reforçado. Com `request(world, "retry")` comentado temporariamente, o teste precisa falhar.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-switch-off-retry.test.ts` → passa; `grep -n "toHaveLength(2)\|not.toBe(failedSessions\[0\]" packages/api/test/account-switch-off-retry.test.ts` → pelo menos 1 linha

## O que depende de você
- **Verificação manual (§22), da review-001, ainda aberta:** o texto real de limite das CLIs atuais e a troca com assinaturas reais do Claude Code e do Codex. Conferir também se o agente de fato continua bem a partir da conversa em texto, agora com a conversa da cadeia inteira e a mensagem pendente no fim.

## Falhas preexistentes
Nenhuma.

O registro de correções cita uma falha isolada de `session-limit-switch-fallback.test.ts` (V-09e) sob carga, na primeira execução do lote 1. Ela não se repetiu nesta revisão: a suíte completa passou.

## Divergências entre o relatório do implementador e a evidência
- `correcoes-001.md`, M-1: "'Tentar de novo' da revisão (`request retry`) segue em 'Pessoal'". O teste não prova que uma nova sessão foi aberta (M-1 acima).
- Os demais registros conferem com a evidência. Os números da integração agora são 1700 passados, contra 1695 no registro do lote 1, porque o lote 2 acrescentou 5 testes.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | test | low | M-1 | task_05 · 05.4 | — |

### Lote 1 — Reforçar o teste do "Tentar de novo" com a troca desligada · test · low

> Leia `docs/specs/troca-automatica-de-conta/reviews/review-002.md` (achado M-1). Edite só `packages/api/test/account-switch-off-retry.test.ts`.
> 1. **M-1** (task_05 · 05.4, V-10b): no caso "Tentar de novo on the review…", depois do retry, confira que há uma segunda sessão de revisão, com `id` diferente de `failedSessions[0].id`, `agentAccountId` igual a `world.pessoal.id` e `continuesSessionId: null`. Mantenha a checagem de que nenhuma sessão tem `continues_session_id`. Confirme que o teste falha se a chamada `request(world, "retry")` for removida, e depois a restaure.
>
> Restrições: nenhuma mudança em código de produção. O arquivo fica com até 100 linhas, sem comentários e sem linhas em branco dentro de funções.
> Ao terminar, rode e mostre a saída de `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-switch-off-retry.test.ts`. Registre em `reviews/correcoes-002.md`.
