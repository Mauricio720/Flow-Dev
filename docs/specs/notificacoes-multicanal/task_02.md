---
status: completed
title: Registro multicanal e pontos de registro novos
type: backend
complexity: high
---

# Task 02: Registro multicanal e pontos de registro novos

## Visão geral
O recorder passa a dividir cada evento num item de `notification_inbox` e numa entrega `email` e outra `telegram`, guardando o texto do agente cortado em 3.000 caracteres. Os pontos de registro atuais passam a enviar o `detail`, o QA passa a gerar EV-17/18/19 e as sessões interrompidas geram EV-20/21. É o que alimenta o sino (task 07) e o despacho (task 04).

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-002: QUANDO um ciclo de QA terminar com veredito, ressalvas ou falha, o sistema DEVE registrar EV-17, EV-18 ou EV-19, e não EV-10, EV-05 ou EV-15.
- REQ-003: QUANDO uma sessão terminar por limite de uso da conta, ao abrir ou durante o trabalho, o sistema DEVE registrar EV-20, e não EV-13 nem EV-21.
- REQ-004: QUANDO um evento for registrado, o sistema DEVE criar para a operadora um item no app e uma entrega por e-mail e outra pelo Telegram, cada um uma única vez por ocorrência.
- REQ-005 (registro): o item do app aparece no registro; as entregas nascem com `due_at` = registro + 120 s.
- REQ-006: o sistema DEVE guardar o texto do agente da tabela "Texto do agente" da §7, como estava no momento.
- §7 EV-21: só quando a sessão fica interrompida sem parada pela operadora e fora de limite de uso.
- NFR-01: erro ao gravar item ou entregas vira só o log `notification_record_failed`; a transição conclui.
- Não muda (§9): EV-01 a EV-16 continuam registrados nos mesmos pontos.

## Interfaces
- **Consome:** `NotificationDetail`, `NotificationChannelPreferences.readChannels`, tabelas `notification_inbox` e `notification_deliveries.channel` (task 01).
- **Produz:**
  - `WorkNotificationRecorder.record(event)` com `event.detail?: NotificationDetail`; grava `content.detail` com `text` cortado em 3.000 + "… continua no Flow Dev".
  - `notificationFanOut.ts`: `buildChannelRecords(event, preferences, now)` → `{ inboxItem | null; deliveries: { channel: "email" | "telegram"; occurrenceKey; dueAt; content }[] }`.
  - `truncateAgentText(text: string): string` (constante `AGENT_TEXT_LIMIT = 3000`, sufixo `"… continua no Flow Dev"`).
  - Eventos EV-17–21 registrados com `refs` que a relevância (task 04) usa: EV-17/18/19 com `cycleId`; EV-20/21 com `sessionId`.

## Mini-tarefas

- [x] **02.1 — Recorder divide o evento em item do app e entregas por canal**
  - **Arquivos:** `packages/api/src/application/services/notifications/workNotificationRecorder.ts` (alterar), `notificationFanOut.ts` (criar), `agentTextTruncation.ts` (criar), `workNotificationRecorder.test.ts` (alterar), `packages/api/src/infra/database/dao/notifications/drizzleNotificationInboxDao.ts` (criar, só `insertIfAbsent`), `drizzleNotificationDeliveryDao.ts` (alterar: `channel`), `packages/api/test/notification-recorder.test.ts` e `notification-record-failure.test.ts` (alterar)
  - **Testes:** V-01a, V-01b, V-01c, V-01d, V-01e, V-01f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run src/application/services/notifications/workNotificationRecorder.test.ts` e `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-recorder.test.ts test/notification-record-failure.test.ts` passam
- [x] **02.2 — Texto do agente nos pontos de registro atuais (EV-01 a EV-16)**
  - **Arquivos:** `packages/api/src/application/services/notifications/captureNotificationPoints.ts` (alterar), os pontos que hoje chamam `record` para EV-01, EV-02, EV-03, EV-04, EV-05, EV-10, EV-12 a EV-16 (localize com `grep -rn "\"EV-" packages/api/src/application`), `packages/api/test/notification-points-*.test.ts` afetados (alterar)
  - **Testes:** V-01g, V-01h
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-planning.test.ts test/notification-points-publication.test.ts test/notification-points-review-plan-publication.test.ts test/notification-points-session.test.ts test/notification-points-turn-end.test.ts` passa
  - **Nota:** EV-06, EV-07, EV-08, EV-09, EV-11 e EV-21 não levam `detail` (§7).
- [x] **02.3 — QA registra EV-17, EV-18 e EV-19**
  - **Arquivos:** `packages/api/src/application/services/review/qaStepTurn.ts` (alterar), `packages/api/src/application/services/review/reviewNotification.ts` (alterar: escolhe o código pelo `cycle.kind`), `packages/api/test/notification-points-qa.test.ts` (criar, com `test/qa-cycle-support.ts`)
  - **Testes:** V-03a, V-03b, V-03c, V-03d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-qa.test.ts test/notification-points-review-plan-publication.test.ts` passa
- [x] **02.4 — Sessões interrompidas registram EV-20 ou EV-21**
  - **Arquivos:** `packages/api/src/application/services/terminal/sessionExit.ts` (alterar), `packages/api/src/application/services/terminal/orphanRecovery.ts` (alterar), o ponto de EV-13 na abertura da sessão (alterar: limite de uso vira EV-20), `packages/api/test/notification-points-interruption.test.ts` (criar)
  - **Testes:** V-02a, V-02b, V-02c, V-02d, V-02e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-interruption.test.ts test/notification-points-session.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** use a mesma detecção de limite de uso de `usageLimitNote.ts`; o texto de EV-20 é o aviso com o horário de liberação, quando conhecido.

## Detalhes de implementação
Siga a §16 passo 1. A chave de ocorrência continua `<código>:<tarefa>:<ocorrência>`; a unicidade por canal vem da migration. O item do app nasce `read_at = null`, `resolved_at = null` e sem o texto do agente em `content` (§14); só as entregas levam `content.detail`. Preferência App lida no registro (§7 tabela de canais); as entregas são sempre gravadas, e o despacho (task 04) aplica as preferências de e-mail e Telegram na hora do envio.

### Arquivos relevantes
- `packages/api/src/application/services/notifications/workNotificationRecorder.ts`: registro atual (uma entrega de e-mail).
- `packages/api/src/application/services/review/reviewNotification.ts` e `qaStepTurn.ts`: onde a review e o QA terminam.
- `packages/api/src/application/services/terminal/sessionExit.ts`, `orphanRecovery.ts`, `usageLimitNote.ts`: fim de sessão, recuperação de órfãs, detecção de limite.
- `packages/api/test/qa-cycle-support.ts`, `session-request-support.ts`: montagem de ciclos e sessões reais.

### Arquivos afetados
- Recorder, DAO de entregas e de caixa, pontos de registro em `services/review` e `services/terminal`.

### Decisões relacionadas
- DEC-01: divisão no registro, uma linha por canal.
- DEC-06: texto copiado no registro e cortado em 3.000.

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-01a: Ana dona do claim do #41; EV-02 registrado às 10:00 → 1 linha em `notification_inbox` (não lida) e 2 em `notification_deliveries` (`email`, `telegram`) com `due_at` 10:02 · recorder + Postgres, relógio injetado.
- [ ] V-01b: mesma ocorrência registrada 2× → continua 1 item e 1 entrega por canal.
- [ ] V-01c: `detail.text` com 3.500 caracteres → `content.detail.text` com os 3.000 primeiros + "… continua no Flow Dev"; texto de 2.999 fica igual.
- [ ] V-01d: Ana com a coluna App desligada (ou o grupo do evento desligado no App) → nenhum item no app; as 2 entregas são criadas (US-06 cen. 2).
- [ ] V-01e: DAO da caixa lança erro → log `notification_record_failed` sem texto do agente, a transição conclui e as entregas existem.
- [ ] V-01f: trabalho sem claim → nenhum item e nenhuma entrega.
- [ ] V-01g: publicação bloqueada com motivo "branch protegida" → EV-16 com `detail.text = "branch protegida"`; EV-05 com o início do relatório; EV-01 com rota e motivos (US-04 cen. 2) · serviços reais + Postgres.
- [ ] V-01h: pedido de pergunta → EV-02 com `detail = { kind: "question", requestId, questions }`; pedido de permissão → `{ kind: "permission", requestId, title }`; EV-08 sem `detail`.
- [ ] V-03a: ciclo `qa` termina aprovado → EV-17 com o início do relatório; nenhum EV-10 · `qaStepTurn` + Postgres.
- [ ] V-03b: ciclo `qa` termina com ressalvas → EV-18; nenhum EV-05.
- [ ] V-03c: ciclo `qa` entra em falha → EV-19 com o motivo; nenhum EV-15.
- [ ] V-03d: ciclo `review` continua registrando EV-05, EV-10 e EV-15 como antes.
- [ ] V-02a: sessão de execução cai com "Limite de uso da conta Pessoal atingido. Libera às 20:30" → EV-20 com esse texto; nenhum EV-21 (US-05 cen. 2) · `sessionExit` + Postgres.
- [ ] V-02b: sessão não abre por limite de uso → EV-20; nenhum EV-13.
- [ ] V-02c: sessão cai sem limite de uso → EV-21 sem `detail`.
- [ ] V-02d: worker reinicia e `orphanRecovery` marca a sessão como interrompida → EV-21.
- [ ] V-02e: operadora para a sessão → nenhum evento (US-05 cen. 4).

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando; suítes `notification-points-*` existentes verdes.
- `pnpm --dir packages/api typecheck` e `pnpm lint` sem erros.

## Registro de execução
- 02.4: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-interruption.test.ts test/notification-points-session.test.ts` — passou (2 arquivos, 10 testes); `pnpm --dir packages/api typecheck` — passou; `pnpm lint` — passou. V-02a/b exercitam `SessionExitHandling` e `DrizzleTerminalSessionDao` com sessão e conta no Postgres; V-02c–e cobrem interrupção inesperada, recuperação de órfã e parada pela operadora. `orphanRecovery.ts`, `SessionMessageDao` e `DrizzleSessionMessageDao` leem a última nota de limite para distinguir EV-20 de EV-21 após reinício.
- 02.3: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-qa.test.ts test/notification-points-review-plan-publication.test.ts` — passou (2 arquivos, 11 testes); `pnpm --dir packages/api typecheck` — passou. Os testes de review confirmam que `review` mantém EV-05/10/15, enquanto QA produz EV-17/18/19 com detalhe do relatório ou motivo.
- Fora dos arquivos listados: `application/services/review/cycleTurnTypes.ts` tipa a leitura do conteúdo do relatório e `infra/reviewStepComposition.ts` injeta o recorder no turno de QA; ambos são necessários para transportar o detalhe e gravar os eventos.
- 02.2: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-planning.test.ts test/notification-points-publication.test.ts test/notification-points-review-plan-publication.test.ts test/notification-points-session.test.ts test/notification-points-turn-end.test.ts` — passou (5 arquivos, 22 testes); `pnpm --dir packages/api typecheck` — passou.
- Fora dos arquivos listados: `infra/planRunStepComposition.ts` recebeu `notifications` no construtor do `PlanRunStep`; sem essa composição, EV-08 não era gravado, embora seu ponto já existisse.
- 02.1: `pnpm --dir packages/api exec vitest run src/application/services/notifications/workNotificationRecorder.test.ts` — passou (1 arquivo, 3 testes); `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-recorder.test.ts test/notification-record-failure.test.ts` — passou (2 arquivos, 2 testes); `pnpm --dir packages/api typecheck` — passou.

- Fora dos arquivos listados: `application/database/dao/notificationInboxDao.ts` contém o contrato da caixa exigido pelas camadas; `workNotificationComposition.ts` e `test/support/notificationPoints.ts` compõem os novos DAOs/serviço de preferências para produção e testes. O tipo de entrega permite canal opcional para preservar registros de e-mail existentes como `email`.

Correções de revisão, registradas em 2026-12-08 (review-002 · M-2). Os comandos abaixo foram rodados na data do registro, sobre o código já corrigido.

- review-001 · I-4 (parâmetros e tamanho): `buildChannelRecords`, `buildInboxItem`, `buildDeliveries` e `writeRecords` passaram a receber objetos, e `reviewStepTurn.ts` voltou a 100 linhas. `pnpm --dir packages/api exec vitest run src/application/services/notifications/workNotificationRecorder.test.ts` — passou (1 arquivo, 3 testes); `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-worker.test.ts test/notification-recorder.test.ts test/notification-points-qa.test.ts test/notification-points-review-plan-publication.test.ts` — passou (4 arquivos, 15 testes).
- review-002 · B-1 (02.2, EV-02 para todo pedido aberto): `drizzleSessionStatusDao.transition` passou a devolver `asking → asking` em `request_opened`, e o broker registra o EV-02 de cada pedido. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/notification-points-session.test.ts test/notification-points-session-opening.test.ts` — passou (2 arquivos, 7 testes); `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/session-requests.test.ts test/session-request-final.test.ts test/notification-relevance-channels.test.ts` — passou (3 arquivos, 11 testes).
- Fechamento das correções: `pnpm --dir packages/api test` — passou (189 arquivos, 1189 testes); `pnpm --dir packages/api test:integration` — passou (350 arquivos e 2 pulados; 1426 testes e 5 pulados); `pnpm --dir packages/api typecheck` — passou; `pnpm lint` — passou.
