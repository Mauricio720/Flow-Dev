---
title: "Revisão de conformidade 001: Troca automática de conta ao estourar o limite"
type: backend
complexity: high
verdict: REPROVADO
lotes: 3
---

# Revisão de conformidade 001: Troca automática de conta ao estourar o limite

> **Data:** 2026-12-18 · **Escopo:** feature inteira (task_01 a task_06, todas `completed`, 20/20 mini-tarefas) · **Intervalo:** mudanças não commitadas sobre `HEAD` (a015550) na branch `flow/issue-52`
> **Spec:** `docs/specs/troca-automatica-de-conta/spec.md`, `_tasks.md`, `task_01.md` a `task_06.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

Todas as verificações passam, e o caminho principal está implementado e provado de ponta a ponta. Ficam três achados Importantes:
- o corte de 60.000 caracteres (REQ-015) deixa de valer a partir da segunda troca da mesma cadeia;
- a mensagem sem resposta (REQ-014 / US-03 cen. 2) não é marcada quando o limite vem no meio do turno, e na retomada aparece duas vezes;
- a troca no Codex não tem nenhum teste de integração (V-07).

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 3 | 2 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 222 arquivos, 1369 testes passaram | ✅ |
| `pnpm --dir packages/api test:integration` | exit 0 · 417 arquivos passaram, 2 pulados · 1690 testes passaram, 5 pulados | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 238 arquivos, 1321 testes passaram | ✅ |
| `pnpm typecheck` (api + web) | exit 0 | ✅ |
| `pnpm lint` | exit 0 · 0 erros, 1 aviso antigo (`useConversationScroll.ts:10`, fora desta feature) | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 · banco `flow_dev_e2e` recriado e migrado (0071) | ✅ |
| `pnpm --dir apps/web exec playwright test e2e/account-failover.spec.ts` | exit 0 · 1 passou, 0 pulados; log `[accounts] switched session=… successor=… from=<id> to=<id>` | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 106 arquivos; nenhuma dependência nova; 0 dicas por categoria; 1 arquivo longo (`schema.ts`, 141 linhas, já tinha 141 na base); 2 asserções removidas (as duas substituídas por asserções equivalentes ou mais fortes, conferido) | — |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 | ✅ | sem linha = `{ enabled: false, version: 0 }` (`accountFailoverService.ts:14,38`); V-02b; e2e começa `not.toBeChecked()` |
| REQ-002 | ✅ | `set` exige `requireOperate` no serviço (`accountFailoverService.ts:27`); V-02d/V-02f; leitor vê o interruptor desabilitado (`AccountFailoverSwitch.tsx:16`, `WorkAccountsSection.tsx:55-59`); V-11c |
| REQ-003 | ✅ | o interruptor é lido a cada abertura e a cada limite, sem cache (`workAccountOpening.ts:13`, `accountSwitchService.ts:38`) |
| REQ-004–006 | ✅ | `workAccountOpening.ts:12-21`; V-03a–c, V-03e (`work-account-failover-open.test.ts`) |
| REQ-007 | ✅ | V-03d e V-04m conferem `task_agent_accounts` inalterado |
| REQ-008 | ✅ | `accountCandidatePicker.ts:54`; V-01f |
| REQ-009 | 🟡 | Claude: abertura (V-07a), turno (V-07b) e retomada (V-07f) ✅. Codex: nenhum teste (ver I-3) |
| REQ-010 | ✅ | `drizzleSessionSuccessionDao.ts:14-17` copia finalidade, agente, modelo, esforço, item, ciclo e checkout; V-04a |
| REQ-011 | ✅ | `drizzleSessionChainDao.ts:11-21` + `accountCandidatePicker.ts:30`; V-01h, V-04n, V-07c |
| REQ-012 | ✅ | `successionOwnerRelinks.ts:10-22` (11 colunas do inventário) na mesma transação (`drizzleSessionSuccessionDao.ts:29-39`); V-04d–j; V-05a–d com os workers reais |
| REQ-013 | ✅ | `accountSwitchService.ts:59-63`, `continuationPrompt.ts:35-40`; V-06a, V-07b |
| REQ-014 | 🟡 | só funciona no caminho da retomada, e com a mensagem duplicada (I-2) |
| REQ-015 | 🟡 | o corte vale numa troca isolada (V-06b), mas não a partir da segunda troca da cadeia (I-1) |
| REQ-016 | ✅ | `usageLimitNote.ts:16-22`, `sessionExit.ts:47,53`; V-08a–c |
| REQ-017 | ✅ | `accountSwitchService.ts:40-41` relê a sessão; V-04l |
| REQ-018 | ✅ | `accountSwitchEffects.ts:16-17`, `SessionContinuationLinks.tsx`; V-07b, V-09a, V-11e, V-12a |
| REQ-019 | ✅ | `notificationCatalog.ts` EV-25 `channels: ["bell"]`; `notificationFanOut.ts:20`; V-09b/V-09c/V-09d |
| REQ-020 | ✅ | na troca, `sessionExit.ts:46,52` volta antes de `interrupt`; V-09e (`kindsOf` = `["EV-25"]`) |
| Seção 7 (candidatas, esgotada, folga, empate) | ✅ | `accountExhaustion.ts`, `accountCandidatePicker.ts:36-58`; V-01a–j |
| US-01 cen. 1–4 | ✅ | V-05a (plano), V-05b (revisão), V-12a (diálogo com as notas) |
| US-02 cen. 1 | ✅ | a sessão roda em "Trabalho" (V-03a), e o diálogo da sessão mostra a conta efetiva (V-12a). A pessoa aceitou essa leitura em 2026-12-18, que precisa ser registrada na spec (M-2) |
| US-02 cen. 2–3, US-04, US-05 | ✅ | V-03b/c, V-08b/c, V-11b/c, V-09b |
| US-03 cen. 1 e 3 | ✅ / 🟡 | cen. 1 ✅ (V-06a); cen. 3 só numa troca isolada (I-1) |
| US-03 cen. 2 | 🟡 | I-2 |
| B-01, B-02, B-03, B-04, B-05, B-06, B-07, B-08 | ✅ | V-01e, V-07d, V-07c, V-04k, V-06f, V-08c, V-01h, V-07e |
| Não muda #1 (desligada igual a hoje) | 🟡 | nota "Libera às" e EV-20 iguais a hoje (V-08d, V-10b). "Tentar de novo" e "Continuar" não são exercitados com a troca desligada (M-1) |
| Não muda #2 (retomada manual na conta de origem) | ✅ | V-10a |
| Não muda #3–#6 | ✅ | V-03b/e; V-07g; `historyAccountText`, sem mudança; Issue Author e Planejamento não passam pelo `resolve` |
| NFR-01 | ✅ | `pick` sem dependência de CLI; V-04o |
| NFR-02 | ✅ | notas fixas (`accountSwitchCopy.ts:1-2`); V-09a |
| NFR-03 | ✅ | `accountSwitchService.ts:33,45`; V-04k/V-04m; linha real no log do e2e |
| NFR-04 | ✅ | `input type="checkbox" role="switch"` com `<label>` e texto "Ligada"/"Desligada"; V-11b (clique e Espaço) |
| DEC-01–DEC-05 | ✅ | sucessora com `continues_session_id`; relinks na transação; só a leitura gravada; notas sem nome; tabela `task_account_failover` |
| Migration 0071 + rollback | ✅ | `0071_account_failover.sql`, `_rollback.sql`, journal; V-02a |
| S-1 | ✅ | resolvida e registrada na seção 14 da spec |
| Fora de escopo | ✅ | nenhuma troca de provedor, nenhuma retomada automática, nenhum Telegram ou e-mail na troca, nenhuma dependência nova |
| V-12 (e2e) | ✅ | usa a sessão da rota em vez do item do plano. A pessoa aceitou em 2026-12-18, e falta registrar na spec (M-2) |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| `.ts` ≤ 100 linhas (`code-standards.md`, "File Size") | ✅ | maior arquivo novo: `session-succession-owners.test.ts`, 99 linhas; `schema.ts` (141) já tinha esse tamanho na base |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, sem linhas em branco dentro de funções | ✅ | conferido nos arquivos novos e alterados; `createWorkAccountService` passou a receber um objeto de opções |
| Sem comentários (`code-standards.md`, "Comments") | ✅ | o scanner não achou nenhum comentário novo |
| Constantes para números e textos | ✅ | `CONTINUATION_MAX_CHARS`, `UNKNOWN_RESET_VALIDITY_MS`, cópias em `*Copy.ts` |
| Camadas (`layered-backend`) | ✅ | contratos em `application/`, Drizzle em `infra/`, controller fino, composição em `infra/*Composition.ts` |
| tRPC (`trpc-nextjs`) | ✅ | `getFailover`/`setFailover` com Zod e erro mapeado (`accountFailoverErrorMapper.ts`) |
| Pastas do frontend (`nextjs-folder-structure`) | ✅ | componente, hook e cópia dentro de `features/issues/assigned-work/` |
| E2E com locators acessíveis e sem credenciais no código (`e2e-testing.md`) | ✅ | `getByRole`/`getByText`; o spec roda sem pular |
| Verificação proporcional (`AGENTS.md`, "Verificação") | ✅ | suítes completas uma vez cada; o e2e só no spec afetado, depois do `e2e:prepare` |

## Achados

### I-1 (Importante) — A partir da segunda troca, a conversa passa de 60.000 caracteres e o pedido original se repete
- **Onde:**
  - `packages/api/src/application/services/agent-accounts/accountSwitchService.ts:59-63`: `promptOf` usa `loaded.originalPrompt` como "pedido original" sem nenhum corte
  - `packages/api/src/application/services/terminal/continuationTranscriptSource.ts:17`: `this.deps.context.readPrompt(sessionId)` lê o `prompt.md` da sessão que estourou. Numa sucessora, esse arquivo já é o prompt de continuação inteiro (pedido original, introdução, até 60.000 caracteres de conversa e instrução)
  - `packages/api/src/application/services/terminal/continuationPrompt.ts:16-19`: o corte só vale para a conversa da sessão atual
- **Contra:** REQ-015, US-03 cen. 3, e o risco "O prompt de continuação passa da janela do modelo" (§21), mitigado justamente pelo corte. O registro da task_03 e da task_05 anota a limitação, mas ela não foi decidida com a pessoa.
- **Problema:** na segunda troca, a sucessora recebe o prompt anterior inteiro mais a conversa nova: até cerca de 120.000 caracteres de conversa, com o pedido original, a introdução e a instrução repetidos. Cada troca seguinte soma mais 60.000. Cadeias longas são justamente o caso B-03.
- **Correção esperada:** o prompt de qualquer sucessora traz uma vez só o pedido original da sessão raiz da cadeia, e a conversa da cadeia inteira (das sessões mais antigas às mais novas) passa por um único corte de 60.000 caracteres, com "Parte inicial da conversa omitida" quando cortar. Na troca de abertura (`launch_failed`), segue valendo o prompt da sessão que falhou, sem conversa nova.
- **Teste de regressão:** teste de integração novo `packages/api/test/account-switch-chain-prompt.test.ts`. Cenário: cadeia raiz → sucessora 1 → sucessora 2, com cerca de 50.000 caracteres de conversa gravados em cada uma das duas primeiras. Asserções sobre o prompt da sucessora 2:
  - o pedido original da raiz aparece uma vez só;
  - `CONTINUATION_INTRO` aparece uma vez só;
  - o bloco de conversa tem no máximo 60.000 caracteres e começa com `CONTINUATION_OMITTED_NOTICE`;
  - o fim da conversa da sucessora 1 está presente.

  O teste falha no código atual.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-switch-chain-prompt.test.ts test/account-switch-service.test.ts test/continuation-transcript.test.ts` → passa

### I-2 (Importante) — Mensagem sem resposta não é marcada no limite do turno e aparece duplicada na retomada
- **Onde:**
  - `packages/api/src/application/services/terminal/sessionExit.ts:50-51`: `onCrashed` só repassa `context.pendingMessage`, que só a retomada preenche (`sessionResume.ts:76-77`). No limite durante o turno não há mensagem pendente.
  - `packages/api/src/application/services/terminal/continuationTranscriptSource.ts:18`: toda mensagem `user` da sessão entra na conversa como `Pessoa: …`, inclusive a que está sem resposta
  - `packages/api/src/application/services/terminal/sessionResume.ts:89-91` + `continuationPrompt.ts:31-33`: na retomada, a mesma mensagem também vai para o bloco "Mensagem da pessoa ainda sem resposta"
- **Contra:** REQ-014 ("SE a sessão antiga tiver mensagem da pessoa ainda sem resposta, ENTÃO … incluí-la no fim da conversa enviada, marcada como 'ainda sem resposta'") e US-03 cen. 2.
- **Problema:** quando a sessão está viva, a entrega empurra a mensagem na hora e a marca como entregue (`messageDelivery.ts:27-28`). Se o agente estoura no turno que essa mensagem abriu, a sucessora recebe "agora rode os testes" como uma fala comum da pessoa, sem a marca, e pode tratá-la como já atendida. Na retomada, a mensagem aparece duas vezes no prompt.
- **Correção esperada:** nos dois caminhos (turno e retomada), as mensagens da pessoa que vieram depois da última resposta do agente saem do bloco de conversa e aparecem uma vez só, no fim, sob `CONTINUATION_PENDING_HEADING`. Fica igual o resto do REQ-014: na retomada a mensagem é marcada `undelivered` na antiga e não é entregue de novo.
- **Teste de regressão:** teste de integração novo `packages/api/test/session-limit-switch-pending.test.ts`, com o mundo de `session-limit-switch-support.ts`:
  - (a) sessão viva recebe "agora rode os testes", a entrega acontece e o runtime roteirizado emite `crashed` com `limit`: o prompt da sucessora tem a mensagem depois de `CONTINUATION_PENDING_HEADING` e ela aparece uma única vez;
  - (b) V-07f estendido: na retomada a mensagem também aparece uma única vez.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-limit-switch-pending.test.ts test/session-resume-limit-switch.test.ts test/continuation-transcript.test.ts` → passa; `pnpm --dir packages/api exec vitest run src/application/services/terminal/continuationPrompt.test.ts` → passa

### I-3 (Importante) — A troca no Codex não tem nenhum teste de integração
- **Onde:**
  - `packages/api/src/application/services/agent-accounts/accountCandidateSource.ts:19-23`: `catalogsOf` (catálogos das contas e do login padrão via `hosts.codexStatus`) não é executado por nenhum teste
  - `packages/api/test/session-limit-switch.test.ts:26`: V-07b roda só com o runtime do Claude
  - `docs/specs/troca-automatica-de-conta/task_05.md`: V-07b está marcado `[x]` como "Claude e Codex", mas o registro (6) admite que o Codex ficou de fora
- **Contra:** V-07 ("runtimes roteirizados (Claude e Codex)"), Seção 7 ("no Codex, as que não oferecem o modelo da sessão no catálogo da conta"), REQ-009.
- **Problema:** o filtro de modelo só é provado pelo seletor puro (V-01i). A carga real do catálogo no banco e no host, o `model` repassado pelo `SessionLauncher` e a troca de uma sessão Codex nunca rodam juntos. Se `catalogsOf` devolvesse um mapa vazio, ou `resolve` não recebesse o modelo, nenhum teste falharia.
- **Correção esperada:** pelo menos um teste de integração da troca numa sessão Codex com contas e catálogos gravados. Ele deve provar que a conta cujo catálogo não oferece o modelo é pulada e que a sucessora abre na conta seguinte, de maior folga, que oferece o modelo. Um segundo caso cobre a abertura (`WorkAccountService.resolve` com `agent: "codex"`).
- **Teste de regressão:** novo `packages/api/test/session-limit-switch-codex.test.ts`, com o runtime roteirizado do Codex se ele já emitir `limit`, ou com `AccountSwitchService` + `AccountCandidateSource` reais sobre o Postgres. Contas: "Pessoal" (sessão), "Trabalho" (10%, catálogo sem `gpt-5.5`) e "Extra" (50%, com `gpt-5.5`). Sessão `model: "gpt-5.5"` → sucessora em "Extra". Caso de abertura: `resolve({ agent: "codex", model: "gpt-5.5" })` com "Pessoal" esgotada → "Extra".
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-limit-switch-codex.test.ts` → passa (e falha se `catalogsOf` devolver `new Map()`)

### M-1 (Menor) — V-10b não exercita "Tentar de novo" nem "Continuar" com a troca desligada
- **Onde:**
  - `packages/api/test/account-switch-continuity.test.ts:113-126`: só confere que a sessão fica `interrupted` com "Libera às 20:30" e sem sucessora
  - `docs/specs/troca-automatica-de-conta/task_05.md`: V-10b está marcado `[x]` com "'Tentar de novo' da revisão e 'Continuar' do plano se comportam como hoje"
- **Contra:** V-10 e o item 1 da seção 9 da spec.
- **Problema:** com a troca desligada, se "Continuar" do plano passasse a abrir uma sucessora ou a mudar de conta, esse teste não falharia. O código dessas ações não mudou, e as suítes antigas passam. Por isso o risco é baixo.
- **Correção esperada:** com a troca desligada e a sessão do plano interrompida por limite, "Continuar" retoma o plano na mesma conta ("Pessoal"), sem sessão com `continues_session_id`. O mesmo vale para o "Tentar de novo" da revisão.
- **Teste de regressão:** novo `packages/api/test/account-switch-off-retry.test.ts` (o arquivo atual está com 93 linhas), reaproveitando `planRunWithAccounts(…, { enabled: false })` e `reviewCycleWithAccounts`.
- **Conferência:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-switch-off-retry.test.ts` → passa

### M-2 (Menor, docs) — Registrar na spec o que o código seguiu
- **Onde:**
  - `docs/specs/troca-automatica-de-conta/spec.md:244` ("cria a sucessora `queued`")
  - `docs/specs/troca-automatica-de-conta/spec.md:231` (contrato `onLimit`)
  - `docs/specs/troca-automatica-de-conta/spec.md:123` (candidatas do Codex)
  - `docs/specs/troca-automatica-de-conta/spec.md:64` (US-02 cen. 1)
  - `docs/specs/troca-automatica-de-conta/spec.md:339` (V-12)
- **Contra:** §16 fluxo 1, §15 e §7. O código seguiu a única leitura possível ou uma premissa já registrada em `_tasks.md`.
- **Problema:** a spec ficou diferente do que foi feito:
  - não existe status `queued`: a sucessora nasce `opening`, com `prepared_at`, que é o estado de fila do worker (`terminalSessionStatus.ts:1`);
  - `onLimit` recebe `oldStatus` e `reason` e devolve `{ switched: false; reason }`, e a nota é montada em `SessionExitHandling` (premissa de `_tasks.md`);
  - no Codex, uma conta sem catálogo conhecido não é excluída (registro da task_02);
  - duas decisões da pessoa em 2026-12-18 ainda não estão na spec: US-02 cen. 1 e o e2e de V-12.
- **Correção esperada:**
  - §16 fluxo 1, passo 4: "cria a sucessora `opening` (com `prepared_at`)…";
  - §15: `onLimit(input: { session; oldStatus: "ended" | "launch_failed"; reason: string; pendingMessage? }): Promise<{ switched: true; successorId; fromLabel; toLabel } | { switched: false; reason: "disabled" | "requested_stop" | "no_candidate" | "already_switched" }>`, com a nota de REQ-016 montada pela saída da sessão;
  - §7, depois de "no Codex, as que não oferecem o modelo da sessão no catálogo da conta": acrescentar "(conta sem catálogo lido não é excluída; vale P-02)";
  - US-02 cen. 1: trocar "o diálogo de abertura mostra 'Conta: Trabalho'" por "o diálogo da sessão aberta mostra 'Conta: Trabalho' (o diálogo de abertura continua mostrando a conta escolhida no trabalho)";
  - V-12: trocar "a sessão do item estoura" por "a sessão da rota estoura (a continuidade do plano é provada em V-05a)".
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -n "sucessora \`queued\`" docs/specs/troca-automatica-de-conta/spec.md` → nenhuma saída; `grep -n "already_switched" docs/specs/troca-automatica-de-conta/spec.md` → 1 linha ou mais

## O que depende de você
- **Decidido pela pessoa em 2026-12-18 (já incluído em M-2 e no lote 3):**
  - US-02 cen. 1: aceitar. A conta efetiva aparece no diálogo da sessão aberta, e o diálogo de abertura mostra a conta escolhida no trabalho.
  - V-12: aceitar o e2e com a sessão da rota, porque a continuidade do plano está provada em V-05a.
- **Verificação manual (§22):** o texto real de limite das CLIs atuais e a troca com assinaturas reais do Claude Code e do Codex. Conferir também se o agente de fato continua bem a partir da conversa em texto.

## Falhas preexistentes
Nenhuma. O único aviso do lint (`apps/web/src/features/issues/assigned-work/hooks/useConversationScroll.ts:10`, `'Follow' is defined but never used`) não é falha e vem de fora desta feature.

## Divergências entre o relatório do implementador e a evidência
- `task_05.md`, V-07b `[x]` "Claude e Codex" → só o Claude é testado. O próprio registro admite isso, mas a caixa continua marcada (I-3).
- `task_05.md`, V-10b `[x]` "'Tentar de novo' da revisão e 'Continuar' do plano se comportam como hoje" → o teste não aciona nenhuma das duas ações (M-1).
- Os números das suítes conferem com os registros. Em `test:integration`, 1690 testes passaram contra os 1689 anotados, sem falhas.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | high | I-1, I-2 | task_03 · 03.1/03.2, task_04 · 04.4, task_05 · 05.2/05.3 | — |
| 2 | test | medium | I-3, M-1 | task_02 · 02.3, task_05 · 05.2/05.4 | — |
| 3 | docs | low | M-2 | task_04 · 04.2/04.4, task_02 · 02.2 | — |

**Podem rodar em paralelo:** 1, 2 e 3. O lote 1 mexe em código de produção e em arquivos de teste novos próprios. O lote 2 só cria arquivos de teste novos. O lote 3 só edita `spec.md`.

### Lote 1 — Conversa da cadeia com um único corte e mensagem pendente marcada · backend · high

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/troca-automatica-de-conta/reviews/review-001.md` (achados I-1 e I-2), a spec (REQ-013, REQ-014, REQ-015, §16 fluxos 1–3) e as regras do projeto.
> 1. **I-1** (task_03 · 03.2, task_04 · 04.4)
>    - Arquivos: `packages/api/src/application/services/agent-accounts/accountSwitchService.ts`, `packages/api/src/application/services/terminal/continuationTranscriptSource.ts` (e o DAO da cadeia ou da conversa, se precisar).
>    - Resultado esperado: o prompt de qualquer sucessora traz uma vez só o pedido original da sessão raiz da cadeia (siga `continues_session_id` até a raiz). A conversa de todas as sessões da cadeia, da mais antiga à mais nova, passa por um único corte de 60.000 caracteres com "Parte inicial da conversa omitida". Na troca de abertura (`launch_failed`), continua valendo o prompt da sessão que falhou, sem conversa.
>    - Teste: crie `packages/api/test/account-switch-chain-prompt.test.ts` com a cadeia raiz → sucessora 1 → sucessora 2 e cerca de 50.000 caracteres de conversa por sessão. Asserções: o pedido original e `CONTINUATION_INTRO` aparecem uma vez; a conversa tem no máximo 60.000 caracteres e começa com o aviso; o fim da conversa da sucessora 1 está presente.
>    - Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-switch-chain-prompt.test.ts test/account-switch-service.test.ts test/continuation-transcript.test.ts` → passa.
> 2. **I-2** (task_03, task_05 · 05.2/05.3)
>    - Arquivos: `continuationTranscriptSource.ts`, `continuationPrompt.ts` e, se preciso, `sessionExit.ts` e `sessionResume.ts`.
>    - Resultado esperado: nos dois caminhos (limite no turno e na retomada), as mensagens da pessoa posteriores à última resposta do agente saem do bloco de conversa e aparecem uma única vez, no fim, sob `CONTINUATION_PENDING_HEADING`. Na retomada, continuam marcadas `undelivered` na antiga e não são reentregues (REQ-014).
>    - Teste: crie `packages/api/test/session-limit-switch-pending.test.ts`. Caso (a): sessão viva recebe "agora rode os testes" (entregue) e o runtime roteirizado emite `crash` com `limit`; o prompt da sucessora tem a mensagem depois do título de pendente, uma única vez. Caso (b): na retomada (como em V-07f), a mensagem aparece uma única vez. Atualize `continuationPrompt.test.ts` se a assinatura mudar.
>    - Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-limit-switch-pending.test.ts test/session-resume-limit-switch.test.ts test/continuation-transcript.test.ts` e `pnpm --dir packages/api exec vitest run src/application/services/terminal/continuationPrompt.test.ts` → passam.
>
> Restrições: arquivos `.ts` com até 100 linhas, funções com até 30, no máximo 3 parâmetros, sem comentários, sem linhas em branco dentro de funções, constantes para números e textos. As notas não citam conta (NFR-02). Não defina `TEST_DATABASE_URL` e não crie dependências novas. Não edite `account-switch-continuity.test.ts` nem `session-limit-switch.test.ts`: o lote 2 cria arquivos próprios.
> Ao terminar, rode e mostre a saída de: os comandos de Conferência acima, `pnpm --dir packages/api typecheck` e, uma vez, `pnpm --dir packages/api test:integration`. Registre as correções em `reviews/correcoes-001.md`. Não marque como concluído sem essa saída.

### Lote 2 — Testes do Codex e da troca desligada · test · medium

> Pode rodar em paralelo ao lote 1, porque só cria arquivos novos. Leia `reviews/review-001.md` (achados I-3 e M-1) e a skill `software-testing`.
> 1. **I-3** (task_02 · 02.3, task_05 · 05.2)
>    - Arquivo: crie `packages/api/test/session-limit-switch-codex.test.ts` (e um suporte próprio, se passar de 100 linhas).
>    - Primeiro caso: sessão Codex `model: "gpt-5.5"` em "Pessoal", com "Trabalho" (10%, catálogo gravado sem `gpt-5.5`) e "Extra" (50%, com `gpt-5.5`). No limite, a sucessora abre em "Extra". Use o runtime roteirizado do Codex se ele emitir `limit`; senão, `AccountSwitchService` + `AccountCandidateSource` reais com Postgres.
>    - Segundo caso: `WorkAccountService.resolve({ agent: "codex", model: "gpt-5.5" })` com "Pessoal" esgotada devolve "Extra" (Seção 7, V-07).
>    - Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-limit-switch-codex.test.ts` → passa.
> 2. **M-1** (task_05 · 05.4)
>    - Arquivo: crie `packages/api/test/account-switch-off-retry.test.ts`.
>    - Com a troca desligada e a sessão do plano interrompida por limite, "Continuar" retoma na mesma conta ("Pessoal") e não cria sessão com `continues_session_id`. Faça o mesmo com o "Tentar de novo" da revisão (V-10, seção 9).
>    - Conferência: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-switch-off-retry.test.ts` → passa.
>
> Restrições: só arquivos de teste novos, nenhuma mudança em código de produção (se algum teste falhar por defeito real, registre e pare). As asserções usam valores tirados da spec, não `toBeTruthy`. Valem as mesmas regras de tamanho e estilo do lote 1.
> Ao terminar, rode e mostre a saída dos comandos de Conferência e de `pnpm --dir packages/api typecheck`. Registre em `reviews/correcoes-001.md`.

### Lote 3 — Atualizar a spec · docs · low

> Pode rodar em paralelo. Leia `reviews/review-001.md` (achado M-2). Edite só `docs/specs/troca-automatica-de-conta/spec.md`:
> 1. **M-2**:
>    - §16 fluxo 1, passo 4: troque "cria a sucessora `queued`" por "cria a sucessora `opening` (com `prepared_at`, o estado de fila do worker)".
>    - §15: troque o contrato de `onLimit` por `onLimit(input: { session: TerminalSessionRecord; oldStatus: "ended" | "launch_failed"; reason: string; pendingMessage?: PendingMessage }): Promise<{ switched: true; successorId: string; fromLabel: string; toLabel: string } | { switched: false; reason: "disabled" | "requested_stop" | "no_candidate" | "already_switched" }>` e acrescente que a nota de REQ-016 é montada por `SessionExitHandling`.
>    - §7 (Candidatas): depois de "no Codex, as que não oferecem o modelo da sessão no catálogo da conta", acrescente "(conta sem catálogo lido não é excluída; vale P-02)".
>    - Adicione uma linha no "Histórico" com a data.
>    - Conferência: `grep -n "sucessora \`queued\`" docs/specs/troca-automatica-de-conta/spec.md` → nenhuma saída; `grep -n "already_switched" docs/specs/troca-automatica-de-conta/spec.md` → 1 linha ou mais.
>
>    - US-02 cen. 1: troque "o diálogo de abertura mostra \"Conta: Trabalho\"" por "o diálogo da sessão aberta mostra \"Conta: Trabalho\" (o diálogo de abertura continua mostrando a conta escolhida no trabalho)" (decisão da pessoa em 2026-12-18).
>    - V-12 (matriz e §22, "Jornada ponta a ponta"): a sessão que estoura é a da rota, e a continuidade do plano é provada em V-05a (decisão da pessoa em 2026-12-18).
>
> Não altere requisitos nem decisões além disso.
