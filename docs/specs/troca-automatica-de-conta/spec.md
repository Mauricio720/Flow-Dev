# Spec: Troca automática de conta ao estourar o limite

> **Status:** Em revisão · **Data:** 2026-12-17 · **Nível:** L3 spec-first (segue para spec-to-tasks) · **Origem:** Issue #52 (rota PRD, complexidade Alta)
> **Contexto lido:** specs `contas-de-assinatura-por-trabalho` (Issue #6) e `consumo-de-tokens` (Issue #48); `packages/api/src/application/services/terminal/` (`sessionExit.ts`, `sessionResume.ts`, `sessionAccountGate.ts`, `usageLimitNote.ts`, `launchSessionInput.ts`, `purposePlanItemStart.ts`); `application/services/usage-limits/`; `application/services/agent-accounts/workAccountService.ts`; `infra/terminal/agentSdkExit.ts` e `codex/codexTurnFailure.ts`; esquemas `agentAccounts.ts`, `tasks/terminal.ts`, `tasks/reviewCycles.ts`, `tasks/sessionPlanRuns.ts`, `tasks/reviewFixBatches.ts`, `tasks/publications.ts`, `tasks/manualTestGuides.ts`, `tasks/executionReviews.ts`; catálogo de notificações.

## Resumo para revisão

- **O que muda:** com a troca automática ligada no trabalho, quando a conta de IA de uma sessão esgota o limite, o Flow Dev encerra essa sessão e abre uma nova em outra conta do mesmo provedor, a de maior folga. A nova sessão recebe a conversa anterior e segue de onde a outra parou. Ao abrir uma sessão, a conta que a última leitura mostra esgotada é pulada. Cada troca deixa uma nota nas duas sessões e um aviso no sino.
- **Por quê:** hoje a etapa para quando a conta esgota, e a pessoa operadora precisa trocar a conta e reiniciar à mão (Issue #6 decidiu "bloquear e avisar"; esta Issue revê esse ponto).
- **Decisões principais:** DEC-01 a troca cria uma sessão sucessora, porque uma sessão não muda de conta; DEC-02 a sucessora assume o lugar da antiga em cada dono (plano, ciclos, publicação…); DEC-03 a escolha usa só a última leitura gravada de limites, sem chamar o CLI; DEC-04 a nota da sessão não leva o nome das contas (privacidade da Q-03 da Issue #6); DEC-05 o interruptor fica numa tabela própria por trabalho.
- **Riscos principais:** algum dono de sessão sem religação deixa a etapa presa na sessão antiga (mitigado pelo inventário da seção 14 e V-04); laço de trocas entre contas (REQ-011); conversa longa demais no prompt (limite de 60.000 caracteres).
- **Como vamos verificar:** serviços e worker contra o Postgres de teste real com runtimes roteirizados emitindo limite; componentes com RTL; um e2e da jornada ligar → estourar → continuar em outra conta.
- **Pendências:** nenhuma bloqueante. S-1 (vínculos a confirmar no inventário) é tarefa da primeira etapa técnica.

---

# Parte 1 — Produto

## 1. Contexto e problema

Cada pessoa cadastra várias contas de assinatura do Claude Code e do Codex e escolhe, por trabalho, a conta de cada provedor (Issue #6). O Flow Dev lê o uso de cada janela de limite de todas as contas a cada 2 minutos (Issue #48). Quando a conta esgota, a sessão para com "Limite de uso da conta X atingido. Libera às HH:MM", e a pessoa operadora recebe o aviso de limite.

Uma sessão fica presa à conta em que nasceu, porque a conversa mora na pasta daquela conta. Para continuar, a pessoa troca a conta do trabalho e reinicia a etapa: "Tentar de novo" na revisão e no QA, "Continuar" no plano, ou abre de novo a sessão da rota. Com execução do plano, revisão e QA rodando sozinhos, isso costuma acontecer quando ninguém está olhando, e o trabalho fica parado até a pessoa voltar.

## 2. Usuários e papéis

- **Pessoa operadora do trabalho:** liga e desliga a troca automática no trabalho; é a dona das contas usadas nas trocas e recebe o aviso.
- **Membro que só lê o trabalho:** vê se a troca está ligada e vê as notas de troca nas sessões, sem o nome das contas.
- **Administrador:** nenhum poder extra.

## 3. Objetivos

- **G1:** o trabalho continua sozinho quando a conta em uso esgota, enquanto houver outra conta do provedor com folga.
- **G2:** a sessão nova sabe o que a anterior estava fazendo, sem a pessoa repetir respostas.
- **G3:** a pessoa sabe quando e para qual conta o trabalho trocou.

## 4. Fora de escopo

- **Trocar de provedor (Claude ↔ Codex):** o usuário escolheu parar e avisar quando todas as contas do provedor esgotam.
- **Esperar o reinício e retomar sozinho:** mesma escolha.
- **Limiar configurável (trocar antes de 100%):** o usuário escolheu o erro do provedor somado à leitura de esgotada.
- **Ordem de prioridade ou lista de reservas por trabalho:** o critério escolhido é a maior folga.
- **Ligar por pessoa ou globalmente:** o interruptor é por trabalho.
- **Avisar por Telegram ou e-mail a cada troca:** só o sino; Telegram e e-mail continuam só quando a etapa para (aviso de limite de hoje).
- **Issue Author e Planejamento:** não são sessões do trabalho (como nas Issues #6 e #48).
- **Reenviar imagens anexadas na conversa anterior:** a conversa passada à sessão nova é só texto (B-05).

## 5. Histórias de usuário

### US-01 — Continuar sozinho em outra conta quando a sessão esgota (P1)
Como pessoa operadora, quero que uma sessão que esgotou a conta continue em outra conta minha, para o trabalho não ficar parado esperando por mim.
- **Por que P1:** é o pedido da Issue.
- **Teste independente:** ligar a troca, fazer uma sessão do plano receber o erro de limite e ver a sessão nova rodando em outra conta.
- **Cenários de aceite:**
  1. **Dado** que Ana opera o trabalho #42 com a troca ligada, conta preferida "Pessoal" (Claude) e as contas "Trabalho" (janela mais usada em 40%) e "Extra" (85%), **quando** a sessão do item 3 do plano recebe o erro de limite em "Pessoal", **então** essa sessão é encerrada e uma sessão nova do item 3 abre em "Trabalho", com o mesmo agente, modelo e esforço, e a execução do plano segue.
  2. **Dado** o cenário 1, **quando** Ana abre o diálogo do item 3, **então** vê a sessão nova, com a nota "O limite de uso da conta foi atingido. A sessão continua em outra conta, numa sessão nova." no fim da sessão antiga e "Continuação de uma sessão que atingiu o limite de uso." no início da nova.
  3. **Dado** que a troca está desligada no trabalho #42, **quando** a mesma sessão recebe o erro de limite, **então** ela para como hoje e nenhuma sessão nova é aberta.
  4. **Dado** que a revisão automática do trabalho #42 roda em "Pessoal" e recebe o erro de limite, **quando** a troca acontece, **então** o ciclo de revisão segue na sessão nova sem falhar e sem pedir "Tentar de novo".

### US-02 — Não abrir sessão numa conta já esgotada (P1)
Como pessoa operadora, quero que uma sessão nova não comece numa conta que o Flow Dev já sabe que está esgotada, para não perder uma tentativa.
- **Teste independente:** com a leitura da preferida em 100%, abrir uma sessão e ver em qual conta ela roda.
- **Cenários de aceite:**
  1. **Dado** a troca ligada e a última leitura de "Pessoal" com a janela de 5 h em 100% e reinício às 18:00, sendo agora 16:10, **quando** Ana abre "Gerar tarefas", **então** a sessão roda em "Trabalho" (maior folga) e o diálogo da sessão aberta mostra "Conta: Trabalho" (o diálogo de abertura continua mostrando a conta escolhida no trabalho).
  2. **Dado** o cenário 1, sendo agora 18:05 e a leitura ainda a mesma, **quando** Ana abre outra sessão, **então** ela roda em "Pessoal", porque o reinício já passou.
  3. **Dado** que todas as contas do Claude de Ana e o login padrão aparecem em 100%, **quando** ela abre uma sessão, **então** a sessão abre na preferida, como hoje.

### US-03 — Levar a conversa para a sessão nova (P1)
Como pessoa operadora, quero que a sessão nova receba a conversa da anterior, para não repetir respostas e decisões que já dei.
- **Teste independente:** estourar a sessão da rota depois de responder a perguntas e conferir que o prompt da sessão nova contém essas respostas.
- **Cenários de aceite:**
  1. **Dado** que, na sessão da rota, Ana respondeu "Opt-in por trabalho" a uma pergunta e o agente estourou o limite no turno seguinte, **quando** a sessão nova abre, **então** o primeiro pedido a ela contém a pergunta, a resposta de Ana e a instrução de continuar a partir do estado atual dos arquivos do trabalho.
  2. **Dado** que Ana enviou "agora rode os testes" e a sessão estourou antes de responder, **quando** a sessão nova abre, **então** essa mensagem chega a ela marcada como ainda sem resposta, e Ana não precisa reenviá-la.
  3. **Dado** uma conversa de 200.000 caracteres, **quando** a sessão nova abre, **então** ela recebe os últimos 60.000 caracteres da conversa, precedidos do aviso "Parte inicial da conversa omitida".

### US-04 — Parar e avisar quando não há para onde trocar (P1)
Como pessoa operadora, quero que, quando nenhuma outra conta tiver folga, o trabalho pare como hoje e diga isso, para eu saber que não adianta esperar a troca.
- **Teste independente:** com todas as contas em 100%, estourar uma sessão.
- **Cenários de aceite:**
  1. **Dado** a troca ligada e todas as outras contas do Claude de Ana e o login padrão em 100% com reinício futuro, **quando** a sessão estoura em "Pessoal", **então** ela para como hoje, com a nota de limite seguida de "Nenhuma outra conta do Claude Code tem limite disponível.", e Ana recebe o aviso de limite pelos canais de hoje.
  2. **Dado** que Ana tem só a conta "Pessoal" no Claude e o login padrão sem leitura, **quando** a sessão estoura em "Pessoal", **então** a sessão nova abre no login padrão (sem leitura conta como candidata, REQ-008).

### US-05 — Ligar, desligar e acompanhar as trocas (P2)
Como pessoa operadora, quero ligar a troca por trabalho e ser avisada a cada troca, para controlar quando outras assinaturas são gastas.
- **Teste independente:** ligar e desligar o interruptor e conferir a notificação no sino depois de uma troca.
- **Cenários de aceite:**
  1. **Dado** um trabalho novo, **quando** Ana abre "Contas deste trabalho", **então** o interruptor "Trocar de conta sozinho ao atingir o limite" aparece ligado.
  2. **Dado** uma troca de "Pessoal" para "Trabalho" no trabalho #42, **quando** Ana abre o sino, **então** vê "#42: a conta Pessoal atingiu o limite; o trabalho continua na conta Trabalho" com o atalho para a sessão nova, e não recebe Telegram nem e-mail por isso.
  3. **Dado** que Bruno só lê o trabalho #42, **quando** ele abre "Contas deste trabalho", **então** vê o estado do interruptor sem poder alterá-lo.

## 6. Requisitos funcionais

**Interruptor (US-05)**
- **REQ-001** (US-05): O sistema DEVE manter, por trabalho, a troca automática de conta ligada até a pessoa operadora desligá-la, inclusive nos trabalhos já existentes sem escolha salva (Issue #85).
- **REQ-002** (US-05): ENQUANTO a pessoa for a operadora do trabalho, o sistema DEVE permitir que ela ligue e desligue a troca automática; para as demais pessoas com acesso, DEVE mostrar o estado sem permitir alterá-lo.
- **REQ-003** (US-05): QUANDO o interruptor mudar, o sistema DEVE aplicar o novo estado às aberturas de sessão e aos limites detectados depois da mudança, sem alterar sessões já trocadas.

**Escolha da conta (US-02, US-04)**
- **REQ-004** (US-02): ENQUANTO a troca estiver ligada, QUANDO uma sessão do trabalho for aberta, o sistema DEVE usar a conta escolhida no trabalho para o agente, salvo se ela estiver esgotada (regra de esgotada na seção 7).
- **REQ-005** (US-02): SE a conta escolhida estiver esgotada na abertura e houver candidata (seção 7), ENTÃO o sistema DEVE abrir a sessão na candidata de maior folga.
- **REQ-006** (US-02, US-04): SE nenhuma candidata existir na abertura, ENTÃO o sistema DEVE abrir a sessão na conta escolhida, como hoje.
- **REQ-007** (US-01): O sistema DEVE manter a conta escolhida no trabalho inalterada depois de qualquer troca.
- **REQ-008** (US-04): O sistema DEVE tratar como candidata uma conta sem leitura de limites, colocando-a depois das contas com leitura.

**Troca durante a sessão (US-01, US-03, US-04)**
- **REQ-009** (US-01): ENQUANTO a troca estiver ligada, QUANDO o provedor recusar uma sessão do trabalho por limite de uso (na abertura, no meio de um turno ou ao retomar para entregar uma mensagem) e houver candidata, o sistema DEVE encerrar essa sessão e abrir uma sessão sucessora na candidata de maior folga.
- **REQ-010** (US-01): O sistema DEVE abrir a sucessora com a mesma finalidade, agente, modelo, esforço, item do plano ou ciclo e checkout da sessão antiga.
- **REQ-011** (US-01): O sistema NUNCA DEVE abrir uma sucessora numa conta que a mesma cadeia de continuação já deixou por limite.
- **REQ-012** (US-01): QUANDO a sucessora abrir, o sistema DEVE colocá-la no lugar da sessão antiga em tudo o que acompanha a sessão em curso da etapa (execução do plano, ciclo de revisão ou QA, lote de correção, publicação, instruções de teste manual, revisão da execução, sessão da rota), de modo que a etapa siga sem ação da pessoa.
- **REQ-013** (US-03): O sistema DEVE enviar à sucessora, como primeiro pedido, o pedido original da sessão antiga (quando houver), a conversa dela em texto e a instrução de continuar a partir do estado atual dos arquivos do trabalho.
- **REQ-014** (US-03): SE a sessão antiga tiver mensagem da pessoa ainda sem resposta, ENTÃO o sistema DEVE incluí-la no fim da conversa enviada, marcada como "ainda sem resposta", e não DEVE entregá-la de novo à sessão antiga.
- **REQ-015** (US-03): SE a conversa passar de 60.000 caracteres, ENTÃO o sistema DEVE enviar só os últimos 60.000, precedidos de "Parte inicial da conversa omitida".
- **REQ-016** (US-04): SE nenhuma candidata existir quando o provedor recusar por limite, ENTÃO o sistema DEVE manter o comportamento de hoje e acrescentar à nota de limite "Nenhuma outra conta do <provedor> tem limite disponível."
- **REQ-017** (US-01): SE a pessoa tiver pedido para interromper ou encerrar a sessão antes do limite, ENTÃO o sistema NÃO DEVE abrir sucessora.

**Avisos (US-01, US-05)**
- **REQ-018** (US-01): QUANDO houver troca, o sistema DEVE gravar na sessão antiga a nota "O limite de uso da conta foi atingido. A sessão continua em outra conta, numa sessão nova." e, na sucessora, "Continuação de uma sessão que atingiu o limite de uso.", com um atalho de uma para a outra.
- **REQ-019** (US-05): QUANDO houver troca, o sistema DEVE avisar a pessoa operadora só pelo sino, com o nome da conta esgotada, o nome da conta nova ("Login padrão" quando for o caso) e o atalho para a sucessora.
- **REQ-020** (US-01): QUANDO houver troca, o sistema NÃO DEVE emitir o aviso de limite nem o de sessão interrompida para a sessão antiga.

## 7. Regras de negócio

- **Candidatas** a uma troca de uma sessão do provedor P: as contas de P da pessoa operadora nesta máquina que estão logadas e não removidas, mais o login padrão de P (escolha do usuário: "como qualquer outra"). Ficam de fora: a conta da própria sessão, as contas que a cadeia já deixou por limite (REQ-011), as esgotadas e, no Codex, as que não oferecem o modelo da sessão no catálogo da conta (conta sem catálogo lido não é excluída; vale P-02).
- **Esgotada:** a última leitura da conta tem alguma janela com uso ≥ 100% cujo reinício ainda não passou, ou cujo reinício é desconhecido e a leitura tem menos de 5 h. Sem leitura, ou com leitura que falhou, a conta não é esgotada.
- **Folga:** 100 menos o maior percentual entre as janelas da última leitura. A maior folga vence; contas sem leitura vêm depois de todas com leitura; o empate é decidido pela conta mais antiga, e o login padrão fica por último no empate.
- **Cadeia de continuação:** a sessão original e as sucessoras dela. Cada sucessora aponta para a sessão que continuou.
- **Estados:** a sessão antiga termina como encerrada quando estourou num turno ou numa retomada, e como falha de abertura quando estourou antes de começar. Em nenhum desses casos ela pode ser retomada pela pessoa.
- **Permissões:** como em "Contas deste trabalho". Só a pessoa operadora liga ou desliga, e a troca só usa contas dela ou o login padrão.
- **Valores:** 60.000 caracteres de conversa; 5 h de validade para uma leitura de esgotada sem reinício; troca ligada por padrão.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | Duas sessões do mesmo trabalho estouram na mesma conta ao mesmo tempo | Cada uma escolhe sua candidata pela leitura gravada; podem cair na mesma conta | REQ-009 |
| B-02 | A candidata escolhida está deslogada quando a sucessora vai começar | A sucessora falha na abertura como hoje (conta deslogada); não há nova troca, porque não é limite | REQ-009 |
| B-03 | A sucessora também estoura | Nova troca, sem voltar a contas já deixadas pela cadeia; quando acabam as candidatas, vale REQ-016 | REQ-011 |
| B-04 | A pessoa desliga o interruptor enquanto uma sucessora roda | A sucessora segue; o próximo limite não troca | REQ-003 |
| B-05 | A conversa anterior tem imagens anexadas | A conversa enviada cita o nome dos anexos; as imagens não são reenviadas | REQ-013 |
| B-06 | A pessoa operadora tem uma só conta do provedor e o login padrão está esgotado | Interruptor aceito; no limite, vale REQ-016 | REQ-016 |
| B-07 | A conta da sessão é o login padrão e ele estoura | As contas da pessoa operadora são candidatas | REQ-009 |
| B-08 | A sessão antiga tinha pergunta ou permissão pendente | Os pedidos pendentes são cancelados como hoje; a pergunta entra na conversa enviada | REQ-013 |

## 9. Comportamento que não muda

- QUANDO a troca estiver desligada, o sistema DEVE CONTINUAR A parar a sessão por limite exatamente como hoje (nota "Libera às HH:MM", aviso de limite, "Tentar de novo" e "Continuar").
- QUANDO uma sessão for retomada pela pessoa, o sistema DEVE CONTINUAR A retomá-la na conta em que nasceu.
- O sistema DEVE CONTINUAR A abrir sessões na conta escolhida no trabalho quando ela não está esgotada.
- QUANDO uma sessão falhar por motivo que não é limite de uso, o sistema DEVE CONTINUAR A tratá-la como hoje, sem troca.
- O sistema DEVE CONTINUAR A mostrar o nome de uma conta só à dona dela (Q-03 da Issue #6).
- O sistema DEVE CONTINUAR A rodar o Issue Author e o Planejamento no login padrão.

## 10. Requisitos não funcionais

- **NFR-01** (desempenho): a escolha da candidata usa só dados gravados e não consulta o CLI. A sucessora é criada em até 5 s depois de registrado o fim da sessão antiga; a checagem de login dela segue o limite de 10 s de hoje.
- **NFR-02** (privacidade): as notas gravadas nas sessões não contêm nome de conta, e-mail nem caminho de diretório. O sino só chega à pessoa operadora, que é dona das contas citadas.
- **NFR-03** (observabilidade): cada troca registra no log `[accounts] switched session=<antiga> successor=<nova> from=<id|default> to=<id|default>`, sem e-mail.
- **NFR-04** (acessibilidade): o interruptor tem rótulo visível, funciona pelo teclado e informa o estado em texto.

## 11. Premissas e dependências

- **P-01:** a leitura de limites da Issue #48 está ativa e grava a última leitura de cada conta e do login padrão.
- **P-02:** os modelos do Claude estão disponíveis em todas as contas de assinatura do Claude; o Flow Dev não tem catálogo por conta do Claude. Uma sucessora cujo modelo a conta não aceita falha na abertura como hoje.
- **P-03:** uma sessão nova não consegue reabrir a conversa da antiga (ela fica na pasta da outra conta), por isso a conversa vai como texto.
- **Dependências:** Issues #6 e #48 implementadas.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

A troca é feita pelo serviço de sessões, no mesmo ponto onde o limite já é classificado. Há três entradas: a saída da sessão em `SessionExitHandling` (`failed` com `limit` na abertura e `crashed` com `limit` no turno) e a retomada em `SessionResume.pauseOnLimit`. Um `AccountSwitchService` novo decide se troca: confere o interruptor e os pedidos de interromper e encerrar, e escolhe a candidata com um `AccountCandidatePicker` puro, que recebe as contas, as leituras de `usage-limits` e a cadeia. Se houver candidata, numa única transação ele encerra a antiga, cria a sucessora (`continues_session_id`, a mesma finalidade e escolha, `agent_account_id` da candidata e o prompt de continuação) e religa os donos (DEC-02). As notas e o aviso vêm depois. Sem candidata, o fluxo de hoje segue, com a frase de REQ-016 na nota.

Na abertura, `WorkAccountService.resolve` passa a chamar o mesmo seletor quando o interruptor está ligado (REQ-004–006). O worker não muda: ele reivindica a sucessora como qualquer sessão nova, e o `SessionAccountGate` confere o login dela.

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| `AccountCandidatePicker` | Regras de candidata, esgotada e folga (seção 7) | `packages/api/src/application/services/agent-accounts/` | Novo |
| `AccountSwitchService` | Decide e executa a troca (REQ-009–017) | `application/services/agent-accounts/` | Novo |
| `ContinuationPrompt` | Monta o prompt com a conversa, o corte e a mensagem pendente (REQ-013–015) | `application/services/terminal/` | Novo |
| `AccountFailoverDao` / `DrizzleAccountFailoverDao` | Interruptor por trabalho | `application/agent-accounts/`, `infra/database/dao/agent-accounts/` | Novo |
| `SessionSuccessionDao` | Encerra a antiga, cria a sucessora e religa os donos numa transação | `application/database/dao/`, `infra/database/dao/terminal/` | Novo |
| `SessionExitHandling`, `SessionResume` | Chamam a troca antes de parar por limite; suprimem EV-20/EV-21 (REQ-020) | `application/services/terminal/` | Alterado |
| `WorkAccountService.resolve` | Pula a conta esgotada na abertura (REQ-004–006) | `application/services/agent-accounts/` | Alterado |
| `usageLimitNote` | Frase de REQ-016 | `application/services/terminal/` | Alterado |
| Catálogo de notificações | EV-28 só no sino (REQ-019) | `application/services/notifications/` | Alterado |
| Router `tasks.workAccounts` | `getFailover`/`setFailover` | `packages/api/src/routers/workAccounts.ts` | Alterado |
| "Contas deste trabalho" | Interruptor (REQ-001–002, NFR-04) | `apps/web/src/features/issues/assigned-work/components/` | Alterado |
| Histórico da sessão | Atalhos entre a antiga e a sucessora (REQ-018) | idem (diálogo do terminal) | Alterado |

## 14. Modelo de dados

Migration `0074_account_failover` (confira se continua livre ao criar), com `_rollback.sql`:

- **`task_account_failover`**: `task_id uuid pk → tasks (cascade)`; `enabled boolean not null default false`; `updated_by uuid null → users (set null)`; `version int not null default 1`; `updated_at timestamptz`. Sem linha = ligada (REQ-001); o `default false` da coluna não é usado, porque toda gravação informa `enabled`.
- **`task_terminal_sessions.continues_session_id uuid null → task_terminal_sessions (set null)`**, com índice único parcial `where continues_session_id is not null` (uma sucessora por sessão, o que protege contra troca dupla).
- **Dados existentes:** nenhum preenchimento. Os trabalhos sem escolha salva ficam ligados (Issue #85) e as sessões antigas sem cadeia.

**Inventário de vínculos (DEC-02):**

| Dono | Coluna | Na troca |
|---|---|---|
| Execução do plano | `task_session_plan_runs.current_session_id` | religa |
| Item do plano | `task_terminal_sessions.plan_item_id` da sucessora | copia |
| Ciclo de revisão e de QA | `review_session_id`, `execute_session_id` em `task_review_cycles` e `task_review_rounds` | religa a coluna que aponta para a antiga |
| Lote de correção | `session_id` em `task_review_fix_batches` e `task_review_fix_labels` | religa |
| Publicação | `task_publications.session_id` | religa |
| Instruções de teste manual | `task_manual_test_guides.session_id` | religa; `source_session_id` fica |
| Revisão da execução | `task_execution_reviews.reviewer_session_id` e `execution_session_id` (índice único por `execution_session_id`) | religa a coluna que aponta para a antiga |
| Sessão da rota, critérios de aceite, trocas de rota | confirmado em 2026-12-18 (S-1): não há ponteiro; `DrizzleTerminalExecutionDao.sessionsOf` (`drizzleTerminalExecutionDao.ts:22`) lista todas as sessões do trabalho e `readLastOpened` (`terminalLastOpened.ts:6`) pega a mais recente; trocas de rota e critérios são por `session_id` | não religa; a sucessora aparece sozinha |
| Revisão da execução (rodadas) | `task_execution_review_rounds` aponta para `review_id`, sem sessão | nada a religar |
| Outras colunas `*_session_id` | `task_terminal_attachments`, `task_artifacts`, `task_terminal_events`, mensagens e pedidos ficam na antiga; `operations.initiated_session_id` e `boundaries.session_id` são sessões web | nenhum dono novo |
| Mensagens, eventos, artefatos, critérios, trocas de rota, tokens | por `session_id` | ficam na antiga (histórico) |

## 15. Interfaces e contratos

```ts
type FailoverState = { enabled: boolean; version: number; canEdit: boolean };
tasks.workAccounts.getFailover({ taskId }): FailoverState                    // NOT_FOUND
tasks.workAccounts.setFailover({ taskId, enabled, version }): FailoverState  // FORBIDDEN not_operator | CONFLICT stale

type Candidate = { accountId: string | null; label: string; headroom: number | null; createdAt: Date | null };
interface AccountCandidatePicker {
  pick(input: { provider; model: string; current: string | null; left: (string | null)[]; accounts: AgentAccountRecord[]; readings: UsageLimitsRow[]; codexCatalogs; now: Date }): Candidate | null;
  isExhausted(reading: UsageLimitsRow | undefined, now: Date): boolean;
}
interface AccountSwitchService {
  onLimit(input: { session: TerminalSessionRecord; oldStatus: "ended" | "launch_failed"; reason: string; pendingMessage?: PendingMessage }): Promise<{ switched: true; successorId: string; fromLabel: string; toLabel: string } | { switched: false; reason: "disabled" | "requested_stop" | "no_candidate" | "already_switched" }>;
}
```

- A nota de REQ-016 é montada por `SessionExitHandling`, a partir do resultado de `onLimit`.
- A visão da sessão no histórico ganha `continuation: { previousSessionId: string | null; successorSessionId: string | null }`.
- EV-28: `{ group: "failures", subject: "a conta de IA atingiu o limite e o trabalho trocou de conta", action: "Acompanhe a sessão nova no trabalho." }`, com `channels: ["bell"]` no catálogo. O detalhe leva os dois nomes; o destinatário é a pessoa operadora (NFR-02).

## 16. Fluxos principais

1. **Limite no turno (`crashed`, `limit`):**
   1. `SessionExitHandling.handle` chama `AccountSwitchService.onLimit`.
   2. O serviço confere o interruptor e `interruptRequestedAt`/`endRequestedAt` (REQ-017).
   3. Lê as contas, as leituras e a cadeia (as contas já deixadas pela cadeia) e chama `pick`.
   4. Com candidata, `SessionSuccessionDao.succeed` (uma transação) faz três coisas: cria a sucessora `opening` (com `prepared_at`, o estado de fila do worker) com o prompt de continuação, marca a antiga `ended` e religa os donos do inventário.
   5. Depois grava as notas (REQ-018), registra EV-28 e o log, e cancela os pedidos pendentes da antiga.
   6. Sem candidata, segue o `interrupt` de hoje, com a nota de REQ-016.
2. **Limite na abertura (`failed`, `limit`):** igual, mas a antiga fica `launch_failed` (o motivo é a nota de limite), e a sucessora recebe o prompt original sem conversa.
3. **Limite ao retomar:** `SessionResume.pauseOnLimit` chama `onLimit` com a mensagem não entregue. Na troca, a mensagem vai para o prompt (REQ-014) e é marcada como encerrada na antiga, sem a entregar de novo.
4. **Abertura:** `WorkAccountService.resolve` devolve a escolhida. Se o interruptor estiver ligado e `isExhausted` valer para ela, chama `pick` (sem cadeia) e devolve a candidata ou a escolhida (REQ-006).

## 17. Decisões técnicas

### DEC-01 — A troca cria uma sessão sucessora
- **Decisão:** a sessão antiga termina, e uma nova, ligada por `continues_session_id`, abre na outra conta.
- **Alternativas consideradas:**
  - Trocar a conta da própria sessão: a conversa mora na pasta da conta (DEC-01 da Issue #6), e retomar em outra conta não encontra a conversa.
  - Copiar a pasta de conversa entre contas: depende do formato interno de cada CLI e mistura dados de contas diferentes.
- **Consequências:** o histórico fica dividido em duas sessões com atalhos entre elas, e os tokens contam separados por sessão.

### DEC-02 — Religar os donos na mesma transação
- **Decisão:** um DAO único conhece o inventário da seção 14 e atualiza cada dono que aponta para a antiga.
- **Alternativas consideradas:**
  - Os leitores seguirem a cadeia: espalha a regra por todos os leitores, e os ciclos (revisão, QA) que leem `review_session_id` continuariam vendo a antiga encerrada e falhariam.
  - Usar o "Tentar de novo" de cada etapa: cada etapa tem uma regra diferente, e a sessão da rota não tem retry.
- **Consequências:** um dono novo de sessão no futuro precisa entrar no inventário. V-04 falha se algum dono do inventário não for religado.

### DEC-03 — A escolha usa só a leitura gravada
- **Decisão:** `pick` é puro e usa a tabela de limites da Issue #48 (até 2 min de atraso).
- **Alternativas consideradas:** consultar o CLI de cada candidata na hora (até 10 s por conta e custo do `/usage` experimental).
- **Consequências:** uma leitura atrasada pode escolher uma conta que acabou de esgotar. Isso gera uma nova troca (B-03), limitada pela cadeia.

### DEC-04 — As notas da sessão não citam a conta
- **Decisão:** as notas são texto fixo. A conta de cada sessão aparece no campo de conta do histórico, que já respeita a dona (Q-03 da Issue #6). Só o sino, que vai à pessoa operadora, cita os nomes.
- **Alternativas consideradas:** uma nota com o nome resolvido por quem lê, o que exigiria notas estruturadas novas.
- **Consequências:** a nota de limite de hoje, que cita o nome, não muda nesta Issue (ver Sugestões).

### DEC-05 — O interruptor fica numa tabela própria
- **Decisão:** `task_account_failover` por trabalho, com versão.
- **Alternativas consideradas:**
  - Uma coluna em `task_agent_accounts`: não existe linha quando a escolha é o login padrão.
  - Uma coluna em `tasks`: mistura uma preferência pessoal da pessoa operadora com o registro do trabalho.
- **Consequências:** é uma tabela pequena, lida junto com as escolhas de conta.

## 18. Segurança, privacidade e permissões

- `setFailover` confere a pessoa operadora no serviço (`requireOperate`), como `set`.
- A troca roda no worker com o `userId` da sessão. As candidatas são filtradas pela dona e pelo `hostId`, e o `SessionAccountGate` confere de novo ao iniciar a sucessora.
- A conversa enviada à sucessora já pertence ao trabalho e não sai da máquina por outro caminho (NFR-02).

## 19. Observabilidade

Log de NFR-03. Quando não há troca, `[accounts] switch_skipped session=<id> reason=disabled|requested_stop|no_candidate`.

## 20. Migração, rollout e reversão

- A migration 0074 entra antes do código, e tudo é opcional.
- Sem flag: desde a Issue #85 o interruptor vem ligado, e a troca vale até a pessoa desligá-lo.
- **Reversão:** o rollback apaga a tabela e a coluna. As sucessoras viram sessões comuns; as antigas continuam encerradas.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Um dono fora do inventário prende a etapa na sessão antiga | Média | Alto | S-1 confirma o inventário na primeira tarefa; V-04 cobre cada dono |
| Laço de trocas por leitura atrasada | Baixa | Médio | REQ-011 e o índice único de sucessora |
| O prompt de continuação passa da janela do modelo | Baixa | Médio | Corte em 60.000 caracteres (REQ-015) |
| Os ciclos de revisão e QA reagem ao `ended` da antiga antes da religação | Média | Alto | Religação e encerramento na mesma transação; V-05 com o worker do ciclo real |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

Segue a skill `software-testing`, com uma ficha de risco por linha.

- **Ferramentas:** Vitest (unidade e `test:integration` com o Postgres descartável de `packages/api`), RTL em `apps/web`, Playwright com o worker de sessões e o runtime roteirizado do e2e.
- **O que é real:** o Postgres em toda regra de transação, religação, índice único e permissão; o worker do ciclo de revisão, do QA e do plano nos testes de continuidade; o catálogo de notificações e o gravador de entregas.
- **Dublês:** os runtimes roteirizados (`scriptedSessionRuntime`, `scriptedCodexAppServer`) emitindo o limite na abertura, no turno e na retomada; o inspetor de login falso; as leituras de limite gravadas direto na tabela, com relógio injetado.
- **Controle:** `now` injetado para reinício e validade de 5 h; ids fixos; as conversas de teste geradas com tamanho exato para o corte.
- **Jornada ponta a ponta:** ligar o interruptor em "Contas deste trabalho", fazer a sessão roteirizada do item do plano estourar e ver a sessão nova, com a nota e a conta nova no diálogo.
- **Sem prova automática:** o texto real de limite dos CLIs atuais e a troca com assinaturas reais; se o agente de fato continua bem a partir da conversa em texto.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | Seção 7, REQ-005, 008, 011, B-01, B-07 | Conta esgotada escolhida; reinício passado ignorado; empate instável; volta a conta já deixada; modelo do Codex ausente aceito | `AccountCandidatePicker` puro com relógio fixo | 100% com reinício futuro → esgotada; reinício passado → candidata; sem reinício com leitura de 6 h → candidata; sem leitura depois das lidas; empate → mais antiga, padrão por último; cadeia exclui; modelo ausente exclui |
| V-02 | US-05 (cen. 1, 3), REQ-001–003 | Ligado não é o padrão; leitor altera; versão velha grava | Serviço + router com Postgres real, duas pessoas | Sem linha → ligado; operadora desliga e liga; leitor → FORBIDDEN; versão velha → CONFLICT |
| V-03 | US-02 (cen. 1–3), REQ-004–007 | A abertura usa a esgotada; a escolha do trabalho é sobrescrita; todas esgotadas bloqueiam | `WorkAccountService.resolve` + Postgres real, leituras gravadas | Esgotada → maior folga; reinício passado → preferida; todas esgotadas → preferida; a escolha continua igual |
| V-04 | REQ-009, 010, 012, 017, DEC-02, inventário | Algum dono fica na antiga; a sucessora perde item, ciclo ou modelo; troca dupla; troca depois de pedido de encerrar | `SessionSuccessionDao` + `AccountSwitchService` com Postgres real | Um caso por linha do inventário; os campos copiados; duas chamadas concorrentes → uma sucessora; `endRequestedAt` → sem troca |
| V-05 | US-01 (cen. 1, 4), REQ-012 | O plano pausa ou o ciclo de revisão/QA falha depois da troca | Worker real do plano e dos ciclos + Postgres + runtime roteirizado | O item do plano estoura → a execução segue na sucessora; a revisão estoura → o ciclo segue; o lote de correção estoura → o lote segue |
| V-06 | US-03, REQ-013–015, B-05, B-08 | A conversa ausente ou fora de ordem; o corte errado; a mensagem pendente perdida ou entregue duas vezes | `ContinuationPrompt` + mensagens no Postgres real | Pergunta e resposta presentes; 200.000 → os últimos 60.000 com o aviso; a pendente marcada e não reentregue; anexo citado pelo nome |
| V-07 | Fluxos 1–3, REQ-009, B-02, B-03 | O limite na abertura ou na retomada não troca; a sucessora que estoura volta à conta anterior | `SessionExitHandling`/`SessionResume` + Postgres + runtimes roteirizados (Claude e Codex) | `failed`+`limit` → `launch_failed` + sucessora; `crashed`+`limit` → `ended` + sucessora; retomada → sucessora com a mensagem; a segunda troca pula a primeira conta; a candidata deslogada → falha de abertura sem nova troca |
| V-08 | US-04, REQ-016, B-06 | Sem candidata, a sessão some ou o aviso não sai | Mesma fronteira de V-07 | Todas esgotadas → nota com a frase nova + EV-20; uma conta só → idem; desligado → igual a hoje |
| V-09 | REQ-018–020, US-05 (cen. 2), NFR-02, NFR-03 | Nome de conta na nota; EV-20/EV-21 duplicado; EV-28 por e-mail ou Telegram | Gravador de notificações real + Postgres | Notas sem nome; EV-28 só no sino com os dois nomes; sem EV-20/EV-21 na troca; log sem e-mail |
| V-10 | Seção 9 | A troca desligada muda algo; a retomada manual muda de conta | Suítes atuais de sessão, limite e revisão + asserções novas | Desligado → nota "Libera às" e EV-20 como hoje; "Continuar"/"Tentar de novo" iguais |
| V-11 | REQ-002, REQ-018, NFR-04 | Interruptor sem rótulo ou editável por quem lê; atalhos ausentes | Componentes com RTL, tRPC falso | Interruptor com rótulo e teclado; leitor vê o estado desabilitado; o histórico mostra "Continuação de…" e "Continua em…" |
| V-12 | US-01 (cen. 1–2) ponta a ponta | As partes não se conectam na tela | Playwright, app real + banco do e2e + worker com runtime roteirizado | Ligar a troca, a sessão da rota estoura (a continuidade do plano é provada em V-05a), o diálogo mostra a sucessora com a nota e a conta nova |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` passam; `pnpm --dir apps/web test` passa.
- `pnpm typecheck` e `pnpm lint` passam.
- `pnpm --dir apps/web e2e:prepare` (por causa da migration 0074) e o spec da V-12 passam.
- Nenhum `[PRECISA ESCLARECER]` restante; S-1 resolvido e a seção 14 atualizada com o inventário confirmado.

---

## Questões em aberto

- **S-1 (RESOLVIDA em 2026-12-18, mini-tarefa 04.1; inventário confirmado na seção 14, sem dono novo):** confirmar como a tela encontra a "sessão atual" da rota, das instruções de teste manual e dos critérios de aceite, e se algum dono além do inventário aponta para a sessão em curso. — **Sugestão:** se a leitura for "a mais recente da finalidade", a sucessora aparece sozinha; caso contrário, entra no inventário de DEC-02. — **Impacto se ficar em aberto:** a etapa pode ficar presa na sessão antiga.

## Sugestões fora do escopo

- **Tirar o nome da conta da nota de limite de hoje** ("Limite de uso da conta X atingido"), que quem só lê também vê: hoje ela contraria a Q-03 da Issue #6.
- **Aviso quando uma conta passar de 80%** (sugestão já registrada na Issue #48): combina com a troca para escolher melhor.
- **Retomar sozinho quando a primeira conta liberar**, para quem quiser a automação completa.
- **Somar os tokens da cadeia** no diálogo, já que a troca divide a conversa em sessões.

## Histórico

- 2026-12-17 — Criação da spec a partir da Issue #52. Decisões do usuário: gatilho = erro do provedor + leitura de esgotada antes de abrir; todas as sessões em andamento reabrem em outra conta e continuam; sem candidata, parar e avisar como hoje; opt-in por trabalho, com a conta escolhida como preferida; critério = maior folga pela leitura; login padrão entra como qualquer outra conta; a sessão nova leva a conversa; aviso por nota na sessão + sino.
- 2026-12-18 — Revisão 001, lote 3: a spec passa a registrar o que o código seguiu. A sucessora nasce `opening` (com `prepared_at`); o contrato de `onLimit` recebe `oldStatus` e `reason` e devolve `fromLabel`/`toLabel` ou o motivo de não trocar, com a nota de REQ-016 montada por `SessionExitHandling`; conta Codex sem catálogo lido não é excluída (P-02). Decisões da pessoa: US-02 cen. 1 mostra a conta efetiva no diálogo da sessão aberta, e o e2e de V-12 usa a sessão da rota (continuidade do plano em V-05a).
- 2026-12-31 — Issue #85: a troca passa a vir ligada por padrão, também nos trabalhos existentes sem escolha salva. Substitui o opt-in decidido em 2026-12-17; a escolha salva continua tendo precedência.
