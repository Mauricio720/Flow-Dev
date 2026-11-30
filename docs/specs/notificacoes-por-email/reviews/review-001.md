---
title: "Revisão de conformidade 001: Notificações por e-mail (feature inteira)"
type: backend
complexity: critical
verdict: REPROVADO
lotes: 3
---

# Revisão de conformidade 001: Notificações por e-mail (feature inteira)

> **Data:** 2026-11-30 · **Escopo:** feature inteira (task_01 a task_06, todas `completed`, 21/21 mini-tarefas) · **Intervalo:** mudanças não commitadas sobre `79b273c` (worktree `flow/issue-32`)
> **Spec:** `docs/specs/notificacoes-por-email/spec.md`, `_tasks.md`, `task_01.md`…`task_06.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`; skills obrigatórias `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment` (regras centrais); `software-testing` como régua dos testes.

## Veredito: REPROVADO

Todas as verificações passam, mas dois defeitos bloqueiam: os links de confirmação e de desativação levam o próprio hash guardado no banco, o que anula NFR-04; e as regras "Cancela se" de EV-06, EV-07 e EV-09 consultam tabelas legadas (`task_messages`, `task_operations`), então nunca cancelam no fluxo real. Os testes dos dois casos foram escritos sobre o comportamento errado e por isso passam.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 2 | 2 | 3 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir packages/api test` | exit 0 · 175 arquivos, 1114 testes passaram | ✅ |
| `PATH=/usr/lib/postgresql/19/bin:$PATH pnpm --dir packages/api test:integration` | exit 0 · 299 arquivos passaram, 2 pulados (já existentes) · 1249 testes passaram, 5 pulados | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 151 arquivos, 821 testes passaram | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 · banco `flow_dev_e2e` recriado e migrado | ✅ |
| `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts` (V-14) | exit 0 · 1 passed, sem skip nem fixme | ✅ |
| `pnpm --dir apps/web build` | exit 0 · rotas `/settings/notifications`, `/settings/notifications/confirm`, `/notifications/unsubscribe` | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 139 arquivos; 1 arquivo longo (`schema.ts`, já com 132 linhas na main); dicas de `secret-like` são fixtures de teste; `hollow-assertion` são `vi.fn` vazios, não asserções | — |

O `pnpm build` da raiz não foi rodado; rodei o build do `apps/web`, que é o pacote com rotas novas (`packages/api` não tem build próprio além do typecheck).

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 | ✅ | `notificationConfirmation.ts:10-16` · `notification-settings-service.test.ts` "saves a valid normalized address…" |
| REQ-002 | 🔀 | Funciona, mas o "token" aceito é o hash guardado (`drizzleNotificationSettingsDao.ts:16`); ver B-1 |
| REQ-003 | ✅ | `notificationsCopy.ts` `INVALID_LINK_HEADING`; testes de 25 h, outra conta, link substituído |
| REQ-004 | ✅ | `toView` mantém `email` com `pendingEmail` · teste "keeps the previous confirmed address…" |
| REQ-005 | ✅ | `notificationEmailAddress.ts:1-5` · `notificationEmailAddress.test.ts` |
| REQ-006 | ✅ | `notificationConfirmation.ts:12` · teste "limits confirmation sends to five per hour…" |
| REQ-007 | ✅ | `workNotificationRecorder.ts:19` (`occurrence_key` único) · `notification-recorder.test.ts` |
| REQ-008 | ✅ | `DISPATCH_DELAY_MS = 120_000`; despacho só com `next_attempt_at <= now` · `notification-dispatch.test.ts` |
| REQ-009 | ❌ (EV-06/07/09) · ✅ (demais) | `drizzleNotificationRelevanceDao.ts:51-58, 72-75` consulta tabelas que o fluxo de sessões não usa; ver B-2. EV-08/09 cancelam por qualquer review já existente; ver I-1 |
| REQ-010 | ✅ | `notificationDispatchChecks.ts:13-14` · teste "discards changed operators…" |
| REQ-011 | ✅ | `notificationDispatchChecks.ts:15-19` · testes de grupo, geral e sem endereço |
| REQ-012 | 🟡 | `notificationDispatchRetry.ts:11-16`; testado 3× 429 → `failed`, falta "429, 429, ok → `sent` na 3ª" (V-10a) |
| REQ-013 | ✅ | `notificationDispatchRetry.ts:18-19` · teste 422 → `failed` na 1ª |
| REQ-014 | ✅ | `notificationDispatcher.ts:42` · teste "clears the warning after a later delivery" |
| REQ-015 | 🟡 | Conta 24 h a partir de `due_at` (transição + 2 min), não da transição; ver M-2 |
| REQ-016 / NFR-01 | 🟡 | Recorder engole erros (`workNotificationRecorder.ts:20-22`); V-04 pede serviço de transição real com recorder que lança, só há teste unitário com DAO falso; ver I-2 |
| REQ-017 | ✅ | `drizzleNotificationSettingsDao.ts:16` (`case when email is null`) · teste "enables every group on first confirmation" |
| REQ-018 | ✅ | `updateSwitches`, lido na hora do envio · `notifications-router.test.ts`, e2e V-14 |
| REQ-019 | 🔀 | Desliga só o geral sem login (`notifications-unsubscribe.test.ts`), mas o token do link é o hash guardado; ver B-1 |
| REQ-020 | ✅ | `NotificationsPage.tsx` aviso + formulário desabilitado · `NotificationsPage.test.tsx` |
| REQ-021 / REQ-022 / DEC-06 | ✅ | `notificationEmailEvent.ts` · `notificationEmailEvent.test.ts` |
| §7 catálogo EV-01–16 | ✅ | `notificationCatalog.ts` com assuntos iguais à §7 |
| EV-01, EV-12 (V-05) | ✅ | `notifyingPlanningWorkerDao.ts` · `notification-points-planning.test.ts` |
| EV-02, 03, 04, 13 (V-06) | ✅ | `sessionRequestBroker.ts`, `criteriaService.ts`, `routeSwitchService.ts`, `drizzleTerminalSessionDao.ts` · `notification-points-session.test.ts` |
| EV-06, 07, 09 registro (V-06) | ✅ | `captureNotificationPoints.ts` · `notification-points-turn-end.test.ts` |
| EV-05, 08, 10, 11, 14, 15, 16 (V-07) | ✅ | `reviewNotification.ts`, `planRunCompleter.ts`, `planRunPauser.ts`, `publicationNotification.ts` · `notification-points-review-plan-publication.test.ts`, `notification-points-publication.test.ts` |
| §7 Ações próprias não notificam | ✅ | Pausa da operadora e aceitar/parar não passam pelos pontos (testado em V-07) |
| §7 Confirmação sem atraso | ✅ | `dueAt: now` em `notificationConfirmation.ts:15` |
| §7 Estados da página | ✅ | `NotificationStatus.tsx`, `NotificationsPage.test.tsx` |
| B-01, B-02, B-05, B-06, B-07 | ✅ | testes de despacho, recorder, cascata, `NotificationUnsubscribe.test.tsx`, `confirmNotificationEmail.test.ts` |
| B-03 | 🟡 | Sem teste do worker voltando após 3 h com linhas válidas e vencidas; ver I-2 |
| B-04 | ✅ | `notification-dispatch-retry.test.ts` |
| B-08 | 🟡 | O link antigo é recusado (testado), mas a confirmação antiga ainda na fila é enviada ao endereço novo com link morto; ver M-1 |
| Não muda #1 (transição) | ✅ | Pontos chamados depois da gravação; recorder nunca lança; suítes existentes verdes |
| Não muda #2 (login GitHub) | ✅ | `auth.ts` intocado; `destination.ts` só aceita novos destinos de retorno (testado em `auth.test.ts`) |
| Não muda #3 (tela do trabalho) | ✅ | Nenhum arquivo da tela do trabalho no diff; só o link no `ShellHeader.tsx` |
| NFR-02 | ✅ | Laço de 5 s (`notificationsWorker.ts:5`) |
| NFR-03 | ✅ | Logs só com `deliveryId`, `kind`, `taskId`; `last_error` só código · teste confere que o endereço não aparece no log |
| NFR-04 | ❌ | Ver B-1 |
| NFR-05 | ✅ | Campo com `label`, interruptores `role="switch"` com rótulo; e-mail com link de texto e URL por extenso no texto simples |
| §14 migration + rollback | ✅ | `0064_notifications.sql` e `_rollback.sql`; registrada em `test/databaseMigrations.ts`; `notifications-migration.test.ts` |
| §19 logs | ✅ | `notification_sent/discarded/retry/failed`, `notification_record_failed`, `notifications_disabled` |
| §20 sem variáveis → `not_configured` | ✅ | `notificationDispatchChecks.ts:10` |
| DEC-01 | ✅ | Fila com `due_at` e reavaliação na hora do envio |
| DEC-02 | ✅ | Registro depois da transição, erro engolido |
| DEC-03 | ✅ | Tabela própria de preferências, login inalterado |
| DEC-04 | ✅ | `resendEmailSender.ts` com `fetch`; nenhuma dependência nova no `package.json` (só scripts) · `resend-email-sender.test.ts` contra servidor HTTP local |
| DEC-05 | ✅ | `cli/notificationsWorker.ts`, script `notifications:worker` e incluído no `dev` |
| V-14 | ✅ | e2e executado nesta revisão: 1 passed |
| Fora de escopo | ✅ | Nada de QA, push, resumo, `List-Unsubscribe` ou e-mail de teste |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| `.ts` ≤ 100 linhas (`code-standards.md`, "File Size") | ✅ | Todos os arquivos novos ≤ 100 (`drizzleNotificationRelevanceDao.ts`, `notification-dispatch.test.ts` e `notification-relevance-waiting.test.ts` com exatamente 100). `schema.ts` passou de 132 para 133, mas já estourava o limite na main. |
| Funções ≤ 30 linhas, ≤ 3 parâmetros | ✅ | Nenhuma função longa; dependências em objetos |
| Sem comentários (`code-standards.md`, "Comments") | ✅ | O scanner não achou comentários adicionados |
| Sem linhas em branco dentro de funções | ✅ | A linha em branco nova de `sessionRequestBroker.ts` fica entre membros da classe |
| Constantes nomeadas | ✅ | Com pequenas exceções em literais de estado (`"pending"`, `"approved"`) no DAO de relevância, no mesmo estilo dos DAOs vizinhos |
| Segredos fora do código (`code-standards.md`, "Sensitive Data") | ✅ | `RESEND_API_KEY` por env; `"e2e-resend-key"` é fixture do fake Resend |
| Camadas (skill `layered-backend`) | ✅ | Portas em `application/`, implementações em `infra/`; EV-13 dentro do DAO está previsto na §13 da spec |
| tRPC (skill `trpc-nextjs`) | ✅ | `protectedProcedure` em `settings.*`, `publicProcedure` só em `unsubscribe`, erros por `TRPCError` |
| Estrutura do frontend (skill `nextjs-folder-structure`) | ✅ | Rotas finas em `app/`, módulo em `features/notifications/` |
| E2E (`e2e-testing.md`) | ✅ | Locators por papel e rótulo, dados próprios, credenciais por env |
| Verificação proporcional (`AGENTS.md`, "Verificação") | ✅ | Os registros das tarefas mostram os comandos; reexecutados aqui |

## Achados

### B-1 (Bloqueante) — Os links de confirmação e de desativação levam o hash guardado no banco
- **Onde:**
  - `notificationConfirmation.ts:13-15`: `const tokenHash = hashNotificationToken(input.generateToken())`. O token bruto é descartado; o hash vai para `pending_token_hash` e também para `notification_deliveries.refs` e `occurrence_key`.
  - `notificationDispatcher.ts:49-50`: o link de confirmação usa `token=${tokenHash}`. Em `:34` e `:55`, o link de desativação usa `settings.unsubscribeTokenHash`.
  - `drizzleNotificationSettingsDao.ts:16`: `eq(pendingTokenHash, input.tokenHash)` compara o valor recebido direto com a coluna. Em `:23`, `findByUnsubscribeHash(token)` faz o mesmo.
  - `notificationSettingsService.ts:33,41` não aplicam hash ao token recebido.
- **Contra:** NFR-04 ("ficam guardados só como hash"), §18 e a restrição global do `_tasks.md`.
- **Problema:** o valor guardado é a própria credencial. Quem lê o banco, um backup ou `notification_deliveries.refs` pode confirmar o endereço de outra conta (logado nela) e desligar as notificações de qualquer pessoa sem login. Os testes escondem o defeito, porque confirmam com o hash lido do banco (`notification-settings-service.test.ts:31-33, 42, 49, 59-62, 87-91`; `notifications-unsubscribe.test.ts:14-15`). A V-02h ("nenhuma coluna com o token em claro") passa, mas só no sentido literal.
- **Correção esperada:**
  - O e-mail leva um token com ao menos 128 bits que não está guardado em lugar nenhum.
  - O banco guarda só `sha256(token)`, e `confirm` e `unsubscribe` aplicam o hash ao valor recebido antes de comparar.
  - Como o worker monta o e-mail depois, o token precisa ser derivável na hora do envio sem ficar guardado. Proposta: HMAC com segredo do servidor; ver "Atualizações de spec a discutir", item 1.
  - Os testes passam a usar o token bruto capturado do e-mail (sender em memória) e provam que o hash guardado, enviado como token, é recusado.

### B-2 (Bloqueante) — As regras "Cancela se" de EV-06, EV-07 e EV-09 consultam tabelas que o fluxo de sessões não usa
- **Onde:**
  - `drizzleNotificationRelevanceDao.ts:54` e `:73`: procuram mensagens da operadora em `taskMessages`. Essa tabela é do chat legado de geração e planejamento; as mensagens da sessão ficam em `task_terminal_messages` (`drizzleSessionMessageDao.ts:19-20`).
  - `:56`: `eq(taskOperations.kind, purpose === "generate_tasks" ? "generate" : "plan")`. "Geração de tarefas começou" é uma sessão `purpose = 'generate_tasks'`, e "plano de execução começou" é uma linha em `task_session_plan_runs`. As operações `generate` e `plan` são a geração legada e o planejamento de rota.
- **Contra:** REQ-009 e §7, colunas "Cancela se" de EV-06 ("A operadora enviou mensagem na sessão depois disso, ou a geração de tarefas começou"), EV-07 ("…ou o plano de execução começou") e EV-09 ("…ou a operadora enviou mensagem na sessão").
- **Problema:** no uso real, a operadora responde na sessão, ou abre a sessão de tarefas ou o plano, e 2 min depois recebe "a spec está pronta para revisão" ou "as tarefas foram geradas" mesmo assim. É o excesso de e-mail que a spec quer evitar (risco 1 e objetivo 4). Os testes semeiam justamente as tabelas legadas (`notification-relevance-waiting.test.ts:79, 93, 96`), então continuariam passando com a regra errada. Além disso, a regra filtra por trabalho, e a spec pede mensagem "na sessão" (`refs.sessionId`).
- **Correção esperada:**
  - EV-06, EV-07 e EV-09 cancelam se houver mensagem `role = 'user'` em `task_terminal_messages` da sessão `refs.sessionId` criada depois de `delivery.createdAt`.
  - EV-06 também cancela se uma sessão `purpose = 'generate_tasks'` do trabalho foi aberta depois do evento.
  - EV-07 também cancela se um `task_session_plan_runs` do trabalho foi criado depois do evento.
  - Os testes usam as tabelas reais do fluxo e o caminho real de envio de mensagem (`DrizzleSessionMessageDao.insertUserMessage`).

### I-1 (Importante) — EV-08 e EV-09 são descartados se o trabalho já teve qualquer review
- **Onde:** `drizzleNotificationRelevanceDao.ts:64-68`. `reviewStarted(taskId)` busca qualquer ciclo do trabalho, sem filtro de data, e EV-08 (`:31`) e EV-09 (`:70`) o usam.
- **Contra:** §7, EV-08 "A review do trabalho começou" e EV-09 "A review começou", ambos depois do evento.
- **Problema:** se a operadora parar uma review e rodar um novo plano de execução, o "a execução terminou" do plano novo sempre é descartado como `resolved`. O teste (`notification-relevance-rest.test.ts:11-17`) só cobre o caso sem review anterior.
- **Correção esperada:** considerar só ciclos com `started_at > delivery.createdAt`, com um teste que tenha um ciclo `stopped` anterior ao evento e espere que ele continue relevante.

### I-2 (Importante) — Faltam três testes atribuídos pela matriz
- **Onde:**
  - `workNotificationRecorder.test.ts` é o único teste de V-04 e usa DAO falso.
  - `notification-dispatch.test.ts` não tem o cenário B-03.
  - `notification-dispatch-retry.test.ts:29-46` cobre 3× 429, mas não "429, 429, ok".
- **Contra:** §23 V-04 ("serviço da transição real + recorder que lança"), V-09 ("worker volta após 3 h e envia as válidas") e V-10a ("429, 429, ok → `sent` na 3ª").
- **Problema:**
  - Um ponto de registro que deixasse escapar uma exceção (um decorador ou leitura antes do `record`, como `NotifyingPlanningWorkerDao.decisionIdOf`) derrubaria a transição sem nenhum teste falhar.
  - A combinação de vencimento com linhas ainda válidas depois de uma parada longa não é exercitada.
  - O sucesso na última tentativa permitida não é provado.
- **Correção esperada:**
  - Um teste de integração com um serviço real, por exemplo `PlanRunCompleter` ou `CriteriaService`, recebendo um recorder cujo `record` lança: a transição conclui e o estado gravado é o mesmo.
  - Um teste de despacho com relógio 3 h à frente e duas linhas, uma válida (enviada) e outra de mais de 24 h (`expired`).
  - Um teste com sender roteirizado 429, 429 e 200, que termine em `sent` com `attempts` registrado.

### M-1 (Menor) — Uma confirmação antiga ainda na fila é enviada ao endereço novo com link morto
- **Onde:** `notificationDispatchChecks.ts:11, 28`. Para `address_confirmation`, a única checagem é `settings.pendingEmail` existir; `currentDestination` (`:25`) envia ao `pendingEmail` atual.
- **Contra:** B-08 e §7 Confirmação ("um link novo invalida os anteriores").
- **Problema:** se a pessoa salvar A e depois B antes de o worker rodar, B recebe dois e-mails, um deles com o link de A, que já não vale. Uma confirmação que ficou mais de 24 h na fila também sai com link vencido.
- **Correção esperada:** descartar (`superseded`/`expired`) a confirmação cujo token não é mais o pendente atual ou cujo `pending_expires_at` já passou.

### M-2 (Menor) — O vencimento de 24 h é contado a partir de `due_at`
- **Onde:** `notificationDispatchChecks.ts:12`: `deps.now - delivery.dueAt > 24h`.
- **Contra:** REQ-015 ("até 24 h depois da transição").
- **Problema:** como `due_at` é a transição mais 2 min, a janela real é de 24 h 02 min. Além disso, o valor 24 h fica como literal, contra a regra de constantes nomeadas.
- **Correção esperada:** medir a partir de `created_at` (a transição) com uma constante `DELIVERY_EXPIRY_MS`, e testar no limite de 24 h 1 min contado da transição.

### M-3 (Menor) — `for update skip locked` libera a trava antes do processamento
- **Onde:** `drizzleNotificationDeliveryDao.ts:11-15`. A transação termina logo depois do `select … for update skip locked`, e as linhas são processadas fora dela.
- **Contra:** §16, fluxo 2 (o worker pega as linhas com `for update skip locked`).
- **Problema:** dois workers (um `dev` duplicado ou dois hosts) podem pegar as mesmas linhas. O `Idempotency-Key` com `delivery.id` evita o envio duplicado no Resend, então o impacto é baixo, mas a trava não faz o que diz.
- **Correção esperada:**
  - Ao reivindicar, marcar as linhas: por exemplo, empurrar `next_attempt_at` para `now + lease` dentro da mesma transação.
  - Ou processar cada linha dentro da transação que a trava.
  - Teste com dois `claimDue` concorrentes que não devolvem as mesmas linhas.

## Atualizações de spec a discutir

1. **Como derivar os tokens dos links sem guardá-los (NFR-04, B-1).** O worker envia o e-mail de forma assíncrona e o rodapé de todo e-mail de evento precisa do token de desativação, então "guardar só o hash" exige um token derivável na hora do envio.
   - **Proposta:** `token = HMAC-SHA256(segredo do servidor, propósito + userId + nonce)`, com o `nonce` aleatório guardado e o banco com `sha256(token)`. Trocar o `nonce` invalida o link.
   - **Segredo:** `BETTER_AUTH_SECRET` ou uma variável nova, `NOTIFICATION_TOKEN_SECRET`.
   - A spec precisa registrar essa escolha (DEC nova e variável na §15/§20).
2. **EV-13 e EV-16 juntos.** Quando a sessão de publicação não abre, `markLaunchFailed` registra EV-13 e `launchPublication` registra EV-16, e a operadora recebe dois e-mails pelo mesmo fato. O próprio implementador anotou isso na task_05. Opções:
   - EV-13 exclui sessões `purpose = 'publish'`;
   - ou o catálogo aceita os dois e-mails.
3. **Contrato do recorder mudou.** `WorkNotificationEvent` ganhou `content?: { pullRequestUrl }`, e o recorder passou a depender de `NotificationContentDao` (`workNotificationRecorder.ts:6-8`). O código está certo, porque o despacho precisa do nome do projeto, do número e do título, mas a §15 ainda mostra a forma antiga.
4. **EV-02 em pedidos de permissão.** `request_opened` leva a sessão a "perguntando" também em pedidos de permissão de comando ou arquivo, e o e-mail diz "o agente fez uma pergunta". A spec diz "passa a 'perguntando'", o que cobre os dois casos, mas o assunto só descreve perguntas. Falta confirmar se pedidos de permissão devem notificar e com que texto.

## Divergências entre o relatório do implementador e a evidência

- **task_04:** registra V-02h ("o banco guarda só hashes") como passando e a tarefa como `completed`. O teste passa, mas o hash guardado é o próprio token do link (B-1). O registro de execução da task_05 já apontava esse problema; mesmo assim, as tasks 03 e 04 seguem `completed` sem correção.
- **task_02 (02.2):** registra "7 testes passam" para a relevância de EV-01–08. Eles passam, mas semeiam tabelas que o fluxo real não usa para EV-06 e EV-07 (B-2).
- **Fechamentos de task_01 a task_06:** os números de testes e o e2e conferem com as execuções desta revisão.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | critical | B-1, M-1 | task_03, task_04 | decisão do item 1 de "spec a discutir" |
| 2 | backend | high | B-2, I-1 | task_02 | — |
| 3 | test | medium | I-2, M-2, M-3 | task_02, task_03 | 1 |

**Podem rodar em paralelo:** 1 e 2, que têm arquivos disjuntos. O 3 vem depois do 1, porque os dois mexem em `notificationDispatchChecks.ts`.

### Lote 1 — Tokens dos links só como hash · backend · critical

> Leia `docs/specs/notificacoes-por-email/reviews/review-001.md` (B-1, M-1 e o item 1 de "Atualizações de spec a discutir"), a spec (NFR-04, §15, §18) e `.claude/rules/code-standards.md`. Antes de codar, confirme com a pessoa a forma de derivar o token (proposta: HMAC-SHA256 com segredo do servidor sobre propósito + userId + nonce aleatório guardado) e registre a decisão na spec, como DEC nova e variável nova, se houver.
> 1. **B-1** (task_04 · 04.1, 04.3; task_03 · 03.2) — `notificationConfirmation.ts`, `notificationDispatcher.ts`, `notificationSettingsService.ts`, `drizzleNotificationSettingsDao.ts`, `notificationTokens.ts`, `infra/notificationComposition.ts`:
>    - O e-mail de confirmação e o de evento levam um token de ≥ 128 bits que não está guardado em nenhuma coluna. `pending_token_hash`, `unsubscribe_token_hash`, `refs` e `occurrence_key` guardam só o hash ou o nonce.
>    - `confirm` e `unsubscribe` aplicam o hash ao token recebido antes de comparar.
>    - Ajuste `isNotificationToken` (`apps/web/src/lib/navigation/notificationRoutes.ts`) e `NOTIFICATION_CONFIRM_DESTINATION` (`packages/api/src/application/auth/destination.ts`) se o formato mudar.
>    - Testes: em `notification-settings-service.test.ts` e `notifications-unsubscribe.test.ts`, use o token bruto capturado do e-mail pelo `InMemoryEmailSender` (ou recalculado pela função injetada). Prove que enviar o valor guardado no banco como token devolve `invalid_link` e que nenhuma coluna contém o token bruto.
> 2. **M-1** (task_03 · 03.2) — `notificationDispatchChecks.ts`: uma confirmação cujo token não é mais o pendente atual, ou cujo `pending_expires_at` passou, é descartada (`superseded` ou `expired`) sem envio. Teste: salvar A e depois B com o despacho parado; ao despachar, sai um só e-mail, para B, com o link de B.
>
> Restrições: `.ts` ≤ 100 linhas, funções ≤ 30 linhas, sem comentários, sem dependências novas, segredo só por variável de ambiente (acrescente-a ao `prepareE2eEnvironment.ts` e ao ambiente do e2e se for nova).
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck`, `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-settings-service.test.ts test/notifications-unsubscribe.test.ts test/notifications-router.test.ts test/notification-dispatch.test.ts`, `pnpm --dir apps/web e2e:prepare` e `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts`. Não marque como concluído sem essa saída.

### Lote 2 — Regras "Cancela se" sobre as tabelas reais · backend · high

> Leia `reviews/review-001.md` (B-2, I-1) e a §7 da spec (colunas "Cancela se" de EV-06, EV-07, EV-08, EV-09). Corrija sem alterar nada fora do listado.
> 1. **B-2** (task_02 · 02.2, 02.3) — `infra/database/dao/notifications/drizzleNotificationRelevanceDao.ts`. O arquivo está com 100 linhas: separe as regras de captura em um arquivo próprio, por exemplo `notificationCaptureRelevanceReads.ts`.
>    - EV-06, EV-07 e EV-09 cancelam se houver `task_terminal_messages` com `role = 'user'` na sessão `refs.sessionId` criada depois de `delivery.createdAt`.
>    - EV-06 também cancela se uma sessão `task_terminal_sessions.purpose = 'generate_tasks'` do trabalho foi aberta depois do evento.
>    - EV-07 também cancela se um `task_session_plan_runs` do trabalho foi criado depois do evento.
>    - Nada de `task_messages` nem `task_operations` nessas regras.
>    - Testes em `test/notification-relevance-waiting.test.ts`: reescreva os dois casos de EV-06/07 usando `DrizzleSessionMessageDao.insertUserMessage`, uma sessão `generate_tasks` e um plan run. Acrescente um caso negativo: mensagem em outra sessão não cancela.
> 2. **I-1** (task_02 · 02.2, 02.3) — mesmo DAO: EV-08 e EV-09 só cancelam por ciclo de review com `started_at > delivery.createdAt`. Teste: um ciclo `stopped` anterior ao evento mantém EV-08 relevante; um ciclo iniciado depois o cancela.
>
> Restrições: `.ts` ≤ 100 linhas, funções ≤ 30 linhas, sem comentários, constantes nomeadas para estados e propósitos.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck`, `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-relevance-waiting.test.ts test/notification-relevance-rest.test.ts test/notification-dispatch.test.ts`.

### Lote 3 — Testes faltantes e ajustes do despacho · test · medium

> Depois do lote 1. Leia `reviews/review-001.md` (I-2, M-2, M-3) e a §23 da spec (V-04, V-09, V-10).
> 1. **I-2** (task_02 · 02.1; task_03 · 03.2, 03.3):
>    - (a) V-04: teste de integração com um serviço de transição real (`PlanRunCompleter` ou `CriteriaService`) e um recorder cujo `record` lança. A transição conclui e o estado gravado é igual ao de sem recorder.
>    - (b) B-03: despacho com relógio 3 h à frente e duas linhas, uma válida (→ `sent`) e outra criada há mais de 24 h (→ `discarded/expired`).
>    - (c) V-10a: sender roteirizado 429, 429, 200 → `sent` na 3ª tentativa, `attempts` correto e `last_failure_at` nulo.
> 2. **M-2** (task_03 · 03.2) — `notificationDispatchChecks.ts`: vencimento medido a partir de `created_at` com a constante `DELIVERY_EXPIRY_MS`. Teste no limite (24 h 1 min desde a transição → `expired`; 23 h 59 min → segue).
> 3. **M-3** (task_01 · 01.1; task_03 · 03.2) — `drizzleNotificationDeliveryDao.ts`: `claimDue` deixa as linhas reivindicadas indisponíveis a outro worker até o fim do processamento, por exemplo empurrando `next_attempt_at` por um lease na mesma transação. Teste com duas chamadas concorrentes de `claimDue` sem linhas em comum.
>
> Restrições: testes com Postgres real e relógio injetado, sem `sleep` fixo; `.ts` ≤ 100 linhas (separe arquivos de teste se preciso); sem comentários.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api typecheck`, `pnpm --dir packages/api test` e `PATH="/usr/lib/postgresql/19/bin:$PATH" pnpm --dir packages/api test:integration`.
