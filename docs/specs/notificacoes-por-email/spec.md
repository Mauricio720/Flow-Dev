# Spec: Notificações por e-mail sobre as etapas do trabalho

> **Status:** Em revisão · **Data:** 2026-11-29 · **Nível:** L3 spec completa (Issue #32)
> **Contexto lido:** Issue #32; `auth.ts` e `githubProfile.ts` (e-mail sintético); `workStageRule.ts`, `workAuthorization.ts`; serviços de transição listados na §13; schemas de `task_publications` e `task_artifact_versions`; `cli/issueDeletionWorker.ts`; specs `autenticacao-multiplos-metodos` (DEC-03) e `revisao-na-execucao-direta`; documentação da API do Resend.

## Resumo para revisão

- **O que muda:** a operadora de um trabalho recebe e-mail quando ele passa a esperar por ela (aprovar o planejamento, responder uma pergunta ou um cartão do agente, decidir sobre ressalvas), quando uma etapa termina e libera a próxima (spec, tarefas, execução, review, PR aberto) e quando algo falha. Ela cadastra e confirma o endereço numa página pessoal "Notificações" e liga ou desliga cada grupo de eventos.
- **Por quê:** hoje ela só descobre que o trabalho parou à espera dela abrindo o Flow Dev.
- **Decisões principais:** DEC-01 fila de envio no banco com atraso de 2 min e nova checagem antes de enviar; DEC-02 eventos registrados nos serviços que já fazem cada transição; DEC-03 endereço próprio, confirmado por link, separado do login; DEC-04 Resend por `fetch` direto, sem SDK; DEC-05 worker próprio.
- **Riscos principais:** (1) excesso de e-mail, mitigado pelo atraso com cancelamento e por uma chave única por ocorrência; (2) falha no e-mail travar uma etapa, mitigado porque registrar o evento nunca falha a transição (NFR-01); (3) vazamento de conteúdo do trabalho para o Resend, mitigado porque o e-mail só leva metadados (REQ-021).
- **Como vamos verificar:** regras puras (catálogo, cancelamento, novas tentativas, texto do e-mail), DAOs e worker com Postgres real e relógio controlado, cliente do Resend contra um servidor HTTP falso, testes de componente da página e uma jornada e2e (cadastrar, confirmar pelo link capturado, desligar um grupo).
- **Pendências:** nenhuma.

---

# Parte 1 — Produto

## 1. Contexto e problema

Um trabalho atravessa planejamento, spec, tarefas, execução, review e publicação. Em vários pontos ele para à espera da operadora: a rota precisa de aprovação, o agente faz uma pergunta, um cartão de critérios ou de troca de rota aguarda decisão, a review termina com ressalvas. Em outros, uma etapa termina e a próxima já pode começar. As sessões levam de minutos a horas, então a operadora sai da tela e o trabalho fica parado até ela voltar por acaso.

O Flow Dev não envia e-mail hoje. O endereço guardado para quem entra pelo GitHub é sintético (`github-<id>@flowdev.invalid`, porque o login pede só `read:user`), então não serve como destino.

## 2. Usuários e papéis

- **Pessoa operadora** (dona do claim do trabalho): é a única que pode agir no trabalho e a única que recebe os e-mails dele.
- **Qualquer pessoa logada:** cadastra o próprio endereço e as próprias preferências; não vê nem altera as de outra pessoa.
- **Membro com leitura do projeto:** não recebe e-mail dos trabalhos de outras pessoas.

## 3. Objetivos

1. Saber por e-mail, sem abrir o Flow Dev, que um trabalho espera por mim, que uma etapa terminou ou que algo falhou.
2. Chegar à tela do trabalho com um clique a partir do e-mail.
3. Escolher para onde os e-mails vão e quais grupos recebo, e parar de receber com um clique.
4. Não receber e-mail de algo que já resolvi na tela.

## 4. Fora de escopo

- **Eventos da etapa de QA:** a etapa ainda não existe na `main`. A Issue futura de QA acrescenta os eventos dela ao catálogo da §7.
- **Notificação dentro do app, push, Slack ou outros canais:** a Issue restringe a e-mail.
- **Resumo diário ou agrupamento de vários eventos num e-mail:** não pedido; o atraso de 2 min já reduz o volume.
- **E-mail a cada fim de turno do agente:** decidido fora (gera muitos e-mails por sessão). Só os fins de turno específicos da §7 notificam.
- **Texto do agente no e-mail** (pergunta, veredito da review, motivo de falha): fica de fora por privacidade (DEC-06).
- **Notificar outras pessoas além da operadora** (autor, membros, admins).
- **Usar o e-mail do GitHub ou do login:** decidido pelo cadastro próprio (DEC-03).
- **Eventos anteriores à entrega:** nada é enviado retroativamente.

## 5. Histórias de usuário

### US-01 — Cadastrar e confirmar o endereço (P1)
Como pessoa operadora, quero informar meu e-mail e confirmá-lo, para passar a receber notificações no endereço certo.
- **Por que P1:** sem endereço confirmado nada é enviado.
- **Teste independente:** na página Notificações, cadastrar o endereço, abrir o link recebido e ver "Confirmado".
- **Cenários de aceite:**
  1. **Dado** Ana sem endereço cadastrado, **quando** salva `ana@empresa.com`, **então** vê "Enviamos um link de confirmação para ana@empresa.com" e o estado "Aguardando confirmação", e um e-mail com o link sai para esse endereço.
  2. **Dado** o link enviado há 3 h, **quando** Ana o abre logada, **então** vê "E-mail confirmado" e a página mostra o endereço confirmado com os interruptores ligados.
  3. **Dado** o link enviado há 25 h, **quando** Ana o abre, **então** vê "Este link expirou" com o botão "Enviar novo link", e o endereço continua não confirmado.
  4. **Dado** Ana com `ana@empresa.com` confirmado, **quando** salva `ana@pessoal.com`, **então** os e-mails continuam indo para `ana@empresa.com` até ela confirmar o novo.

### US-02 — Saber que o trabalho espera por mim (P1)
Como operadora, quero um e-mail quando o trabalho para à espera de uma decisão minha, para não deixá-lo parado.
- **Por que P1:** é o pedido central da Issue.
- **Teste independente:** com o endereço confirmado, provocar uma pergunta do agente, esperar 2 min sem responder e receber o e-mail com o link do trabalho.
- **Cenários de aceite:**
  1. **Dado** o trabalho #41 "Exportar relatório" com Ana como operadora, **quando** o agente faz uma pergunta e ela não responde em 2 min, **então** Ana recebe "Flow Dev · #41 Exportar relatório: o agente fez uma pergunta" com o botão "Abrir o trabalho".
  2. **Dado** a mesma pergunta, **quando** Ana responde em 1 min, **então** nenhum e-mail sai.
  3. **Dado** a review do #41 terminou com ressalvas, **quando** passam 2 min sem decisão, **então** Ana recebe "…: a review terminou com ressalvas".
  4. **Dado** o grupo "Esperando você" desligado, **quando** o agente pergunta, **então** nenhum e-mail sai.

### US-03 — Saber que uma etapa terminou (P1)
Como operadora, quero um e-mail quando uma etapa termina e a seguinte pode começar, para iniciá-la sem ficar vigiando.
- **Teste independente:** concluir um plano de execução e receber "a execução terminou, você pode iniciar a review".
- **Cenários de aceite:**
  1. **Dado** o plano do #41 com 3 sessões, **quando** a última conclui, **então** 2 min depois Ana recebe "…: a execução terminou, você pode iniciar a review".
  2. **Dado** a review aprovada do #41, **quando** passam 2 min sem aceite, **então** Ana recebe "…: a review foi aprovada, aceite para publicar".
  3. **Dado** o PR #88 aberto para o #41, **quando** a publicação termina, **então** Ana recebe "…: o pull request foi aberto".
  4. **Dado** Ana iniciou a review 1 min depois de o plano concluir, **então** o e-mail de "execução terminou" não sai.

### US-04 — Saber que algo falhou (P2)
Como operadora, quero um e-mail quando uma etapa falha, para corrigir e retomar.
- **Cenários de aceite:**
  1. **Dado** a publicação do #41 bloqueada, **quando** passam 2 min, **então** Ana recebe "…: a publicação foi bloqueada".
  2. **Dado** o grupo "Falhas" desligado, **quando** a review falha, **então** nenhum e-mail sai.

### US-05 — Controlar o que recebo (P2)
Como operadora, quero ligar e desligar as notificações por grupo e parar de recebê-las pelo próprio e-mail, para receber só o que me serve.
- **Cenários de aceite:**
  1. **Dado** Ana confirmada, **quando** desliga "Etapa concluída", **então** os eventos desse grupo deixam de gerar e-mail e os outros continuam.
  2. **Dado** um e-mail recebido, **quando** Ana clica "Desativar estes e-mails" no rodapé e confirma na página que abre, **então** vê "Notificações desativadas" sem precisar entrar, e nenhum e-mail sai até ela religar.
  3. **Dado** as três últimas tentativas de entrega de um e-mail falharam, **quando** Ana abre Notificações, **então** vê "O último e-mail não foi entregue em 29/11/2026 14:32".

## 6. Requisitos funcionais

**Endereço e confirmação**
- **REQ-001** (US-01): QUANDO a pessoa salvar um endereço válido, o sistema DEVE guardá-lo como pendente e enviar a ele um e-mail com um link de confirmação válido por 24 h.
- **REQ-002** (US-01): QUANDO a pessoa abrir um link de confirmação válido estando logada com a conta dona dele, o sistema DEVE tornar aquele endereço o confirmado e invalidar o link.
- **REQ-003** (US-01): SE o link estiver expirado, já usado, substituído por outro mais novo ou pertencer a outra conta, ENTÃO o sistema DEVE mostrar "Este link expirou ou não é válido" com "Enviar novo link" e não alterar o endereço.
- **REQ-004** (US-01): ENQUANTO um endereço novo estiver pendente, o sistema DEVE continuar enviando ao endereço confirmado anterior, se houver.
- **REQ-005** (US-01): SE o endereço tiver formato inválido ou mais de 254 caracteres, ENTÃO o sistema DEVE recusar com "Informe um e-mail válido" sem enviar nada.
- **REQ-006** (US-01): SE a pessoa pedir mais de 5 links de confirmação em 1 h, ENTÃO o sistema DEVE recusar com "Muitos envios. Tente de novo em alguns minutos".

**Eventos e envio**
- **REQ-007** (US-02, US-03, US-04): QUANDO ocorrer uma transição do catálogo da §7, o sistema DEVE registrar uma notificação para a operadora do trabalho naquele momento, uma única vez por ocorrência.
- **REQ-008** (US-02–04): O sistema DEVE enviar cada notificação de evento de trabalho 2 min depois da transição, e não antes.
- **REQ-009** (US-02–04): QUANDO chegar a hora de enviar, SE a condição de cancelamento do evento (§7) já tiver ocorrido, ENTÃO o sistema DEVE descartar a notificação sem enviar.
- **REQ-010** (US-02–04): QUANDO chegar a hora de enviar, SE a pessoa não for mais a operadora do trabalho, ENTÃO o sistema DEVE descartar a notificação.
- **REQ-011** (US-02–05): QUANDO chegar a hora de enviar, SE a pessoa não tiver endereço confirmado, estiver com as notificações desativadas ou com o grupo do evento desligado, ENTÃO o sistema DEVE descartar a notificação.
- **REQ-012** (US-02–04): SE uma tentativa de envio falhar por erro temporário do provedor (limite de taxa, indisponibilidade, rede), ENTÃO o sistema DEVE tentar de novo, até 3 tentativas no total, com 1 min e depois 5 min de espera.
- **REQ-013** (US-05): SE a terceira tentativa falhar, ou o provedor recusar de forma definitiva (endereço ou remetente inválidos, chave recusada), ENTÃO o sistema DEVE desistir do envio e registrar a data da falha para a página Notificações.
- **REQ-014** (US-05): QUANDO um envio posterior for entregue, o sistema DEVE apagar o aviso de falha.
- **REQ-015** (US-02–04): SE uma notificação não tiver sido enviada até 24 h depois da transição, ENTÃO o sistema DEVE descartá-la como vencida.
- **REQ-016** (US-02–04): SE registrar ou enviar uma notificação falhar, ENTÃO a transição da etapa DEVE ser concluída normalmente.

**Preferências**
- **REQ-017** (US-05): QUANDO o endereço for confirmado pela primeira vez, o sistema DEVE ligar as notificações e os três grupos.
- **REQ-018** (US-05): QUANDO a pessoa ligar ou desligar o interruptor geral ou o de um grupo, o sistema DEVE salvar a escolha e aplicá-la às notificações ainda não enviadas.
- **REQ-019** (US-05): QUANDO a pessoa confirmar "Desativar estes e-mails" na página aberta pelo link do rodapé, o sistema DEVE desligar o interruptor geral dela sem exigir login.
- **REQ-020** (US-05): ENQUANTO o servidor não tiver o envio de e-mail configurado, a página Notificações DEVE mostrar "O envio de e-mails não está configurado neste servidor" e desabilitar o cadastro.

**Conteúdo**
- **REQ-021** (US-02–04): O e-mail de evento DEVE conter só: nome do projeto, número e título da Issue, o que aconteceu, o que fazer agora, o botão "Abrir o trabalho" com o endereço da tela do trabalho e um rodapé com o motivo do envio, o link para a página Notificações e o link "Desativar estes e-mails". No evento de PR aberto, também o endereço do PR.
- **REQ-022** (US-02–04): O e-mail DEVE ser enviado em português, em HTML e em texto simples.

## 7. Regras de negócio

**Catálogo de eventos.** "Destinatária" é sempre a operadora do claim no momento da transição. "Cancela se" é verificado na hora de enviar (REQ-009).

| Código | Grupo | Quando registra | Cancela se, na hora de enviar | Assunto (após "Flow Dev · #N Título: ") |
|---|---|---|---|---|
| EV-01 | Esperando você | O planejamento termina com rota recomendada, aguardando aprovação | A rota já foi aprovada ou o planejamento foi refeito | o planejamento está pronto para aprovação |
| EV-02 | Esperando você | Uma sessão do trabalho (execução ou review) passa a "perguntando" | A sessão saiu de "perguntando" | o agente fez uma pergunta |
| EV-03 | Esperando você | Aparece um cartão de critérios de aceite na rota direta | O cartão foi aprovado ou ajustado | os critérios de aceite aguardam sua aprovação |
| EV-04 | Esperando você | Aparece um cartão de troca de rota | O cartão foi confirmado ou descartado | o agente sugeriu trocar de rota |
| EV-05 | Esperando você | A review termina com ressalvas | O ciclo saiu de "ressalvas" | a review terminou com ressalvas |
| EV-06 | Etapa concluída | O agente da spec termina o turno tendo capturado uma versão nova da spec | A operadora enviou mensagem na sessão depois disso, ou a geração de tarefas começou | a spec está pronta para revisão |
| EV-07 | Etapa concluída | O agente de tarefas termina o turno tendo capturado uma versão nova do manifesto de tarefas | A operadora enviou mensagem na sessão depois disso, ou o plano de execução começou | as tarefas foram geradas |
| EV-08 | Etapa concluída | O plano de execução conclui todos os itens | A review do trabalho começou | a execução terminou, você pode iniciar a review |
| EV-09 | Etapa concluída | Na rota direta, primeiro fim de turno da sessão depois de critérios aprovados e com ao menos uma edição de arquivo (um por sessão) | A review começou ou a operadora enviou mensagem na sessão | a execução direta terminou, você pode iniciar a review |
| EV-10 | Etapa concluída | A review é aprovada | A review foi aceita ou encerrada | a review foi aprovada, aceite para publicar |
| EV-11 | Etapa concluída | A publicação abre o pull request | Nunca | o pull request foi aberto |
| EV-12 | Falhas | O planejamento falha sem nova tentativa automática agendada | O planejamento foi refeito | o planejamento falhou |
| EV-13 | Falhas | Uma sessão do trabalho não consegue abrir | Uma sessão nova do trabalho foi aberta | a sessão não conseguiu abrir |
| EV-14 | Falhas | O plano de execução é pausado pelo sistema (não pela operadora) | O plano foi retomado | o plano de execução foi pausado |
| EV-15 | Falhas | A review entra em falha | A review foi retomada ou encerrada | a review falhou |
| EV-16 | Falhas | A publicação é bloqueada | Uma nova publicação começou | a publicação foi bloqueada |

**Outras regras**
- **Ocorrência única:** uma ocorrência é a combinação de evento, trabalho e o identificador que muda a cada repetição (sessão e pedido, ciclo e rodada, execução do plano, publicação, versão capturada). A mesma ocorrência registrada duas vezes gera um só e-mail.
- **Ações da própria operadora não notificam:** parar a review, pausar o plano, aceitar a review.
- **Endereço:** minúsculas, sem espaços nas pontas, até 254 caracteres e formato `local@domínio` com ponto no domínio. Um mesmo endereço pode estar confirmado em mais de uma conta (cada pessoa prova que o recebe).
- **Confirmação:** um link novo invalida os anteriores. O e-mail de confirmação não espera os 2 min e segue as novas tentativas de REQ-012.
- **Estados da página Notificações:** Sem e-mail → Aguardando confirmação → Confirmado (com interruptores); nos dois últimos aparece o aviso de falha quando houver (REQ-013).
- **Desativar pelo rodapé:** afeta só o interruptor geral; os grupos ficam como estavam para quando ela religar.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | O claim do trabalho é liberado durante os 2 min | Notificação descartada | REQ-010 |
| B-02 | O agente pergunta, a operadora responde, e ele pergunta de novo | Cada pergunta é uma ocorrência; só sai e-mail das que passarem de 2 min sem resposta | EV-02 |
| B-03 | O worker fica parado 3 h e volta | Envia as notificações ainda válidas pela regra "Cancela se"; descarta as de mais de 24 h | REQ-009, REQ-015 |
| B-04 | O Resend responde 429 nas três tentativas | Desiste, mostra o aviso de falha; a etapa não muda | REQ-012, REQ-013, REQ-016 |
| B-05 | O trabalho é apagado antes do envio | A notificação some com ele, sem envio | REQ-009 |
| B-06 | O link do rodapé é aberto depois de a pessoa religar as notificações | A página pede confirmação de novo e desliga ao confirmar | REQ-019 |
| B-07 | Link de confirmação aberto sem login | A pessoa entra e volta ao link | REQ-002 |
| B-08 | Duas abas salvam endereços diferentes | Vale o último salvo; o link do primeiro deixa de valer | §7 Confirmação |

## 9. Comportamento que não muda

- QUANDO qualquer etapa mudar de estado, o sistema DEVE CONTINUAR A fazer a transição com o mesmo resultado, a mesma ordem e o mesmo tempo, com ou sem e-mail configurado.
- QUANDO a pessoa entrar pelo GitHub, o sistema DEVE CONTINUAR A pedir só `read:user` e a guardar o e-mail sintético do login.
- QUANDO a tela do trabalho for exibida, o sistema DEVE CONTINUAR A mostrar as mesmas etapas e os mesmos estados.

## 10. Requisitos não funcionais

- **NFR-01** (confiabilidade): registrar uma notificação não pode lançar erro para o serviço que fez a transição; uma falha de registro vira só uma linha de log.
- **NFR-02** (prazo): com o worker rodando e o provedor disponível, o e-mail de evento sai entre 2 min e 2 min 15 s depois da transição, e o de confirmação em até 15 s.
- **NFR-03** (privacidade): o endereço nunca aparece em logs nem para outras pessoas; o e-mail leva só os campos de REQ-021.
- **NFR-04** (segurança): tokens de confirmação e de desativação têm ao menos 128 bits aleatórios e ficam guardados só como hash.
- **NFR-05** (acessibilidade): na página, os interruptores e o campo têm rótulo e funcionam pelo teclado; no e-mail, o botão é um link com texto e a versão em texto simples traz o endereço por extenso.

## 11. Premissas e dependências

- O servidor tem um domínio de remetente verificado no Resend; sem ele, o envio falha de forma definitiva (REQ-013).
- O endereço público do Flow Dev, usado nos links, é o mesmo já configurado para o login.
- O worker de notificações roda junto com os demais (`pnpm dev` e produção).
- A Issue de QA (futura) acrescenta os eventos dela ao catálogo.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

Os serviços que já fazem cada transição do catálogo chamam a porta `WorkNotificationRecorder`, que grava uma ocorrência numa fila no banco (`notification_deliveries`). Um worker novo envia cada ocorrência quando ela vence, depois de reavaliar o estado atual, pelo Resend (DEC-01 a DEC-05; passos na §16). Endereço e preferências ficam em `user_notification_settings`, editados pelo router `notifications` na página `/settings/notifications`, ligada no cabeçalho ao lado de "Contas de IA". O e-mail de confirmação usa a mesma fila, sem atraso.

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| Catálogo de eventos | Códigos EV-01–16, grupo, assunto, ação, chave da ocorrência | `application/services/notifications/notificationCatalog.ts` | Novo |
| `WorkNotificationRecorder` | Resolve a operadora e grava a ocorrência (REQ-007, NFR-01) | `application/services/notifications/` | Novo |
| Regras de relevância | "Cancela se" por evento (REQ-009) a partir de leituras atuais | `application/services/notifications/notificationRelevance*.ts` | Novo |
| Despacho | Checagens, montagem, envio, novas tentativas e descarte por vencimento (REQ-008–015) | `application/services/notifications/notificationDispatcher.ts` | Novo |
| Modelos de e-mail | Assunto, HTML e texto (REQ-021, REQ-022) | `application/services/notifications/notificationEmail*.ts` | Novo |
| Serviço de preferências | Endereço, confirmação, interruptores, desativação pelo rodapé (REQ-001–006, 017–020) | `application/services/notifications/notificationSettingsService.ts` | Novo |
| `EmailSender` (porta) + `ResendEmailSender` | Envio HTTP e tradução de erros | `application/notifications/` + `infra/notifications/` | Novo |
| DAOs | `notification_deliveries`, `user_notification_settings` | `application/database/dao/` + `infra/database/dao/notifications/` | Novo |
| Pontos de registro | Chamada ao recorder após a transição (EV-01/12: `infra/notifications/notifyingPlanningWorkerDao.ts` em volta do DAO do worker de planejamento; EV-02: `sessionRequestBroker.ts`; EV-03: `criteriaService.ts`; EV-04: `routeSwitchService.ts`; EV-13: `drizzleTerminalSessionDao.ts` (`markLaunchFailed`); EV-06/07/09: `artifactCaptureService.ts` → `captureNotificationPoints.ts`, no fim do turno que captura versões; EV-05/10: `reviewStepTurn.ts`; EV-15: `reviewStepFailure.ts` e `reviewStepTurnFailure.ts`; EV-08: `planRunCompleter.ts`; EV-14: `planRunPauser.ts`; EV-11/16: `publicationFinisher.ts` e `publicationLaunch.ts`) | `application/services/{terminal,review,plan-run,publication,notifications}/`, `infra/` | Alterado |
| Worker | Laço de despacho | `cli/notificationsWorker.ts`, script `notifications:worker` e `dev` | Novo |
| Router | `notifications.*` | `routers/notifications.ts` | Novo |
| Página Notificações | Estados da §7, formulário, interruptores, aviso de falha | `app/settings/notifications/`, `features/notifications/` | Novo |
| Páginas de link | Confirmação (logada) e desativação (pública) | `app/settings/notifications/confirm/`, `app/notifications/unsubscribe/` | Novo |
| Cabeçalho | Link "Notificações" | `ShellHeader.tsx` | Alterado |

## 14. Modelo de dados

Migration `0064_notifications` com rollback. A `0061` e a `0062` estão reservadas pelas Issues #16 e #25, ainda fora da `main`; confirme o número livre ao implementar.

- **`user_notification_settings`**: `user_id` uuid PK → `users` (cascade); `email` text null (confirmado); `email_confirmed_at` timestamptz null; `pending_email` text null; `pending_token_hash` text null; `pending_expires_at` timestamptz null; `enabled` boolean default true; `notify_waiting`, `notify_completed`, `notify_failures` boolean default true; `unsubscribe_token_hash` text not null; `last_failure_at` timestamptz null; `updated_at`. Check: `pending_token_hash` e `pending_expires_at` presentes juntos com `pending_email`.
- **`notification_deliveries`**: `id` uuid PK; `user_id` → `users` (cascade); `kind` text (`address_confirmation` ou o código do evento); `task_id` uuid null → `tasks` (cascade); `project_id` uuid null; `occurrence_key` text unique; `refs` jsonb (identificadores para "Cancela se": sessão, ciclo e rodada, execução do plano, publicação, versão); `content` jsonb (projeto, número, título, URL do PR quando houver); `state` text check in (`pending`, `sent`, `discarded`, `failed`); `discard_reason` text null; `due_at`, `next_attempt_at` timestamptz; `attempts` int default 0; `last_error` text null (código, nunca o endereço); `provider_id` text null; `created_at`, `sent_at`. Índice parcial `(next_attempt_at) where state = 'pending'`.
- O endereço de destino é lido das preferências na hora do envio, não gravado na linha. A exceção é a confirmação, que envia ao `pending_email` atual.
- **Dados existentes:** nenhuma linha nova é criada para quem já existe; sem preferências, ninguém recebe.

## 15. Interfaces e contratos

```ts
type WorkNotificationEvent = {
  code: NotificationEventCode;
  projectId: string; taskId: string;
  occurrence: string;
  refs: Record<string, string | number>;
};
interface WorkNotificationRecorder { record(event: WorkNotificationEvent): Promise<void> }

type OutgoingEmail = { to: string; subject: string; html: string; text: string; idempotencyKey: string };
type EmailSendFailure = { code: "rate_limited" | "unavailable" | "network" | "rejected" | "unauthorized"; transient: boolean };
interface EmailSender { send(email: OutgoingEmail): Promise<{ providerId: string }> }

notifications.settings.get()                → { configured; state: "none" | "pending" | "confirmed"; email; pendingEmail; enabled; groups: { waiting; completed; failures }; lastFailureAt }
notifications.settings.saveEmail({ email }) → mesma forma | BAD_REQUEST invalid_email | TOO_MANY_REQUESTS
notifications.settings.resendConfirmation() → mesma forma | TOO_MANY_REQUESTS | PRECONDITION_FAILED no_pending
notifications.settings.confirm({ token })   → mesma forma | BAD_REQUEST invalid_link
notifications.settings.update({ enabled?, groups? }) → mesma forma
notifications.unsubscribe({ token })        → { done: true } | BAD_REQUEST invalid_link   (publicProcedure)
```

`ResendEmailSender` faz `POST {RESEND_API_URL}/emails` com `Authorization: Bearer RESEND_API_KEY`, `Idempotency-Key` e corpo `{ from: NOTIFICATION_EMAIL_FROM, to: [to], subject, html, text }`. Tradução: 429 vira `rate_limited` e 5xx vira `unavailable`, ambos temporários; erro de rede é `network`, temporário; 401 ou 403 vira `unauthorized` e 422 ou outro 4xx vira `rejected`, ambos definitivos. Variáveis novas: `RESEND_API_KEY`, `NOTIFICATION_EMAIL_FROM`, `RESEND_API_URL` (padrão `https://api.resend.com`, trocado nos testes). Os links usam `BETTER_AUTH_URL`: `/projects/<projectId>/work/<taskId>`, `/settings/notifications/confirm?token=…`, `/notifications/unsubscribe?token=…`.

## 16. Fluxos principais

1. **Evento:** o serviço conclui a transição → `recorder.record(evento)` → resolve o claim (sem operadora: não grava) → `insert … on conflict (occurrence_key) do nothing` com `due_at = now + 120 s` → qualquer erro vira log `notification_record_failed`.
2. **Despacho:** a cada 5 s, o worker pega até 20 linhas `pending` com `next_attempt_at <= now` (`for update skip locked`). Para cada uma, na ordem: vencida há mais de 24 h → `discarded/expired`; operadora mudou → `discarded/operator_changed`; preferências → `discarded/disabled` ou `group_off` ou `no_address`; relevância → `discarded/resolved`. Passando por todas, monta o e-mail e envia. Sucesso → `sent`, apaga `last_failure_at`. Falha temporária com `attempts < 3` → `next_attempt_at` +1 min ou +5 min. Falha restante → `failed` e grava `last_failure_at`.
3. **Confirmação:** `saveEmail` valida e conta os envios da última hora (`kind = address_confirmation`), gera o token, grava o hash e enfileira com `due_at = now`. `confirm` compara o hash e confere conta e validade, então move `pending_email` para `email`, liga os interruptores na primeira vez e limpa o pendente.

## 17. Decisões técnicas

### DEC-01 — Fila no banco com atraso e nova checagem na hora de enviar
- **Decisão:** cada ocorrência vira uma linha com `due_at` em 2 min; o worker reavalia o estado atual antes de enviar.
- **Alternativas consideradas:** enviar direto na transição (manda e-mail para quem está na tela e acopla a etapa ao provedor); varrer periodicamente o estado dos trabalhos e comparar com o anterior (perde estados que duram menos que o intervalo e exige guardar fotos de todos os trabalhos).
- **Consequências:** novas tentativas, vencimento e deduplicação ficam simples. Cada evento precisa de uma regra "Cancela se" testável.

### DEC-02 — Registrar nos serviços que fazem a transição, depois do sucesso, sem transação compartilhada
- **Decisão:** chamada ao recorder depois que a transição foi gravada, com erro engolido.
- **Alternativas consideradas:** mesma transação (as transições usam DAOs com revisão otimista e não compartilham transação; mudar isso mexe em todos os serviços); gatilhos no Postgres (regras de negócio escondidas no banco e difíceis de testar).
- **Consequências:** se o processo cair entre a transição e o registro, aquele e-mail se perde. Aceito, porque o e-mail é aviso e não fonte de verdade.

### DEC-03 — Endereço próprio das notificações, confirmado por link
- **Decisão:** a tabela de preferências guarda o endereço; o e-mail do login (sintético) não muda.
- **Alternativas consideradas:** escopo `user:email` do GitHub (novo consentimento para todos e mudança no login); cadastro sem confirmação (aceita endereço de terceiros).
- **Consequências:** a pessoa precisa de um passo a mais; nada muda na autenticação.

### DEC-04 — Resend por `fetch`, sem o SDK
- **Decisão:** adaptador pequeno atrás da porta `EmailSender`. **Alternativa:** pacote `resend` (dependência nova por uma única chamada e mais difícil de apontar para o fake). **Consequências:** trocar de provedor é escrever outro adaptador.

### DEC-05 — Worker próprio
- **Decisão:** `cli/notificationsWorker.ts`, no molde do `issueDeletionWorker`, incluído no `dev`. **Alternativa:** laço no `tasksWorker` (acopla a outro pool; uma falha de e-mail não deve afetar sessões). **Consequências:** mais um processo para subir.

### DEC-06 — E-mail só com metadados
- **Decisão:** o conteúdo vem de `content` (projeto, número, título, URL do PR) e do catálogo; nenhum texto do agente.
- **Consequências:** o e-mail diz o que fazer, mas a pessoa precisa abrir o Flow Dev para ver os detalhes.

### DEC-07 — Tokens dos links derivados por HMAC, guardados só como hash
- **Decisão:** o token do link de confirmação é `HMAC-SHA256(BETTER_AUTH_SECRET, "confirm:" + userId + ":" + nonce)`, com `nonce` aleatório de 256 bits guardado em `refs.nonce` da entrega; o de desativação é `HMAC-SHA256(BETTER_AUTH_SECRET, "unsubscribe:" + userId)`. O banco guarda só `sha256(token)` em `pending_token_hash` e `unsubscribe_token_hash`; `confirm` e `unsubscribe` aplicam o hash ao valor recebido antes de comparar. O worker recalcula o token na hora do envio.
- **Consequências:** nenhuma coluna contém um valor aceito como token; o hash guardado, enviado como token, é recusado. Trocar `BETTER_AUTH_SECRET` invalida os links já enviados. Sem a variável, o envio fica desligado como `not_configured`. Uma confirmação cujo token deixou de ser o pendente, ou cujo `pending_expires_at` passou, é descartada (`superseded` ou `expired`) sem envio.

## 18. Segurança, privacidade e permissões

- Todo `notifications.settings.*` é `protectedProcedure` e usa só `ctx` do usuário; não existe parâmetro de usuário.
- `confirm` exige que o token pertença à conta logada; `unsubscribe` é público e só desliga o interruptor geral da dona do token, então não revela nem altera mais nada.
- A destinatária é resolvida no servidor a partir do claim; nenhum chamador escolhe para quem enviar.
- Abuso: limite de 5 confirmações por hora (REQ-006); o link de desativação não muda nada num GET (a página pede confirmação, B-06), o que protege contra pré-carregamento por clientes de e-mail.
- Os dados enviados ao Resend se limitam ao endereço e ao conteúdo de REQ-021.

## 19. Observabilidade

Log estruturado do worker por linha: `notification_sent`, `notification_discarded` (motivo), `notification_retry` e `notification_failed` (código), com `deliveryId`, `kind` e `taskId`, sem endereço. Do recorder: `notification_record_failed`. Na partida do worker: `notifications_disabled` quando faltam as variáveis.

## 20. Migração, rollout e reversão

Migration só aditiva. Sem `RESEND_API_KEY`, `NOTIFICATION_EMAIL_FROM` ou `BETTER_AUTH_SECRET` (usado nos tokens dos links, DEC-07), o recorder continua gravando, o worker descarta como `not_configured` e a página mostra REQ-020. Reversão: parar o worker e aplicar o rollback, que remove as duas tabelas; as etapas não dependem delas.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Algum ponto de transição esquecido (evento nunca sai) | Média | Médio | Uma linha da matriz por grupo de pontos, com um teste por evento no serviço |
| Regra "Cancela se" errada manda e-mail de algo resolvido | Média | Baixo | Testes de relevância por evento com Postgres real |
| EV-06/EV-07 disparam a cada turno em que a spec é reescrita | Média | Baixo | Ocorrência por versão capturada e cancelamento por mensagem nova da operadora |
| Número da migration colide com #16/#25 | Alta | Baixo | Conferir o número livre ao implementar (§14) |
| E-mail cai no spam ou o domínio não está verificado | Média | Médio | Fora do alcance do código; aviso de falha na página quando o provedor recusa |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

- **Ferramentas:** Vitest (`packages/api` `test` e `test:integration` com Postgres descartável; `apps/web` `test` para componentes) e Playwright (`apps/web/e2e`, com `e2e:prepare` e o padrão do GitHub falso).
- **Fronteiras reais:** Postgres em tudo que envolve chave única, `skip locked`, cascata e leituras de relevância; serviços reais da transição nos testes dos pontos de registro.
- **Dublês:** o Resend é o único substituído, por um `EmailSender` em memória nos testes de serviço. O `ResendEmailSender` é testado contra um servidor HTTP local que confere método, cabeçalhos e corpo e devolve 200, 429, 500, 401 ou 422. No e2e, um fake Resend (no molde de `e2e/fakeGithub`) captura os e-mails e o teste lê o link de confirmação deles.
- **Controle:** relógio injetado no despacho e na confirmação (2 min, 24 h, 1 h do limite, 1 min e 5 min entre tentativas); tokens gerados por função injetável nos testes de serviço.
- **Jornada e2e (1):** cadastrar → confirmar pelo link capturado → desligar "Falhas" → recarregar e ver a escolha mantida.
- **Sem prova automática:** entrega real pelo Resend (domínio verificado, caixa de spam, aparência nos clientes de e-mail) e o momento real em que os agentes disparam cada transição numa sessão de verdade.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | REQ-005, §7 Endereço | aceitar endereço inválido ou longo; não normalizar | regra pura | válido; sem domínio; 255 caracteres; maiúsculas e espaços normalizados |
| V-02 | US-01 cen. 1–4, REQ-001–004, REQ-006, REQ-017, B-08 | confirmar com token de outra conta ou vencido; trocar destino antes de confirmar; sem limite de envios | serviço + Postgres real, relógio controlado | salva e enfileira; confirma; 25 h expira; outra conta recusa; link antigo após novo recusa; 6º envio em 1 h recusa; destino antigo mantido; primeira confirmação liga os grupos |
| V-03 | REQ-007, §7 Ocorrência única, B-02 | e-mail duplicado; e-mail para quem não é operadora; trabalho sem claim grava linha | recorder + Postgres real | mesma ocorrência 2× = 1 linha; pergunta nova = linha nova; sem claim = nada; `due_at` = +120 s |
| V-04 | REQ-016, NFR-01 | erro no registro derruba a transição | serviço da transição real + recorder que lança | transição concluída e log `notification_record_failed` |
| V-05 | EV-01, EV-12 | pontos do planejamento não registram ou registram em falha com nova tentativa agendada | `planningWorkerOutcome` + Postgres real | rota recomendada → EV-01; falha final → EV-12; falha temporária → nada |
| V-06 | EV-02, EV-03, EV-04, EV-06, EV-07, EV-09, EV-13 | sinais de sessão, cartões e capturas sem registro; EV-09 mais de uma vez por sessão | serviços de sessão, captura, critérios e troca de rota + Postgres real | `asking` → EV-02; cartão de critérios → EV-03; cartão de troca → EV-04; fim de turno com spec capturada → EV-06, com manifesto → EV-07; fim de turno direto pós-critérios com edição → EV-09 só no 1º; `launch_failed` → EV-13; fim de turno sem captura → nada |
| V-07 | EV-05, EV-08, EV-10, EV-11, EV-14, EV-15, EV-16, §7 ações próprias | review, plano ou publicação sem registro; ação da operadora notificando | serviços de review, plano e publicação + Postgres real | ressalvas → EV-05; aprovada → EV-10; falha → EV-15; plano concluído → EV-08; pausa do sistema → EV-14; pausa da operadora → nada; PR aberto → EV-11; bloqueada → EV-16; aceitar e parar → nada |
| V-08 | REQ-009, "Cancela se" EV-01–16, B-05 | e-mail de algo já resolvido; descarte de algo pendente | regras de relevância + Postgres real | para cada EV: ainda pendente → envia; resolvido → `discarded/resolved`; trabalho apagado → linha some |
| V-09 | REQ-008, REQ-010, REQ-011, REQ-015, REQ-018, US-02 cen. 2 e 4, US-03 cen. 4, US-05 cen. 1, B-01, B-03 | envio antes de 2 min; envio sem endereço ou com grupo desligado; envio após troca de operadora; vencidas enviadas | despacho + Postgres real + sender em memória + relógio | 1 min 59 s nada; 2 min envia; grupo desligado, geral desligado ou sem endereço → descartada; claim liberado → descartada; 24 h 1 min → `expired`; worker volta após 3 h e envia as válidas |
| V-10 | REQ-012–014, US-05 cen. 3, B-04 | nova tentativa em erro definitivo; mais de 3 tentativas; aviso não aparece ou não some | despacho + Postgres real + sender roteirizado | 429, 429, ok → `sent` na 3ª, +1 min e +5 min; 3× 429 → `failed` e `last_failure_at`; 422 → `failed` na 1ª; envio bom seguinte limpa o aviso |
| V-11 | `ResendEmailSender`, §15 tradução | cabeçalho de idempotência ausente; status mal traduzido | adaptador + servidor HTTP local | corpo e cabeçalhos corretos; 200 → id; 429/500/rede temporários; 401/403/422 definitivos |
| V-12 | REQ-021, REQ-022, DEC-06, NFR-03, NFR-05 | texto do agente ou endereço vazando; link errado; sem versão texto | regra pura (modelos) | assunto por EV; link do trabalho com `BETTER_AUTH_URL`; URL do PR só em EV-11; rodapé com os dois links; HTML e texto; nenhum campo fora de `content` |
| V-13 | REQ-019, REQ-020, US-05 cen. 2, B-06, B-07, §18 | desativar sem confirmar (GET); token de outra pessoa; router aceitando outro usuário | router e páginas: procedimentos com Postgres real; componentes com Vitest | unsubscribe com token válido desliga só o geral; token inválido recusa; GET não muda nada; não configurado mostra o aviso e desabilita; confirm sem login redireciona e volta |
| V-14 | US-01, US-05 ponta a ponta | partes desconectadas (fila, worker, link, página) | UI + API + Postgres de e2e + worker + fake Resend | cadastrar → link capturado → "E-mail confirmado" → desligar "Falhas" → recarregar mantém |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes, com V-01 a V-13.
- `pnpm --dir apps/web test` verde (componentes da página).
- `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts` verde (V-14), sem `fixme` nem `skip`.
- `pnpm lint`, `pnpm typecheck` e `pnpm build` verdes.
- Migration e rollback aplicados no banco de teste; `apps/web/.env.e2e` (gerado pelo `e2e:prepare`) com as variáveis novas apontando para o fake Resend.
- Spec atualizada com o que mudou na implementação (número da migration, pontos de registro reais).

---

## Questões em aberto

Nenhuma. As respostas das três rodadas de 2026-11-29 estão registradas em §4, §7 e DEC-01 a DEC-06.

## Sugestões fora do escopo

- **Sessão "sem confirmação" por mais de 2 min virar evento de falha** — hoje a tela já mostra esse estado como falha, mas ele pode se recuperar sozinho; ficou fora para não gerar alarme falso.
- **Cabeçalho `List-Unsubscribe` (desativação com um clique no cliente de e-mail)** — melhora a entregabilidade no Gmail; é um ajuste pequeno no adaptador.
- **Botão "Enviar e-mail de teste"** na página — ajuda a diagnosticar remetente e domínio sem esperar um evento.

## Histórico

- 2026-11-29 — Criação da spec, com as decisões de três rodadas de perguntas.
- 2026-12-08 — A DEC-06 (e-mail só com metadados) e o item "Texto do agente no e-mail" da §4 foram revogados por escolha da operadora: ver a DEC-06 de [notificacoes-multicanal](../notificacoes-multicanal/spec.md) (Issue #36).
