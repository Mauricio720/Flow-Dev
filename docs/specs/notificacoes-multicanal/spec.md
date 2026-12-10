# Spec: Notificações em três canais (e-mail, no app e Telegram) com resposta às perguntas pelo Telegram

> **Status:** Em revisão · **Data:** 2026-12-08 · **Nível:** L4 spec ancorada (Issue #36)
> **Contexto lido:** Issue #36 e #35; spec `notificacoes-por-email` (Issue #32, na `main`); `application/services/notifications/*` (catálogo, recorder, despacho, relevância); `infra/database/schema/notifications.ts` e `dao/notifications/drizzleNotificationRelevanceDao.ts`; `cli/notificationsWorker.ts`; `sessionRequestBroker.ts`, `sessionRequestController.ts`, `questionAnswerValidation.ts`, `answerDispatch.ts`, `application/terminal/sessionInteraction.ts`; `sessionExit.ts`, `usageLimitNote.ts`; `review/reviewNotification.ts`, `qaStepTurn.ts`, spec `etapa-de-qa`; `features/notifications/*`, `ShellHeader.tsx`, `features/issues/assigned-work/activeRefresh.ts`; `e2e/fakeResend`, `e2e/notifications.spec.ts`; documentação da Bot API do Telegram.

## Resumo para revisão

- **O que muda:** além do e-mail, a operadora vê as notificações num **sino no cabeçalho** (30 dias de histórico) e pode **conectar o Telegram**, onde recebe os mesmos avisos e **responde às perguntas do agente**. E-mail e Telegram passam a levar o texto do agente. Entram cinco eventos: QA aprovado, QA com ressalvas, QA falhou, limite de uso e sessão interrompida. As preferências viram uma grade canal × grupo.
- **Por quê:** hoje o único aviso é um e-mail sem conteúdo, e para responder a uma pergunta é preciso abrir o Flow Dev. O trabalho fica parado enquanto a operadora está longe da tela.
- **Decisões principais:** DEC-01 um registro por evento que se divide em três destinos no momento do registro; DEC-02 histórico do app numa tabela própria; DEC-03 Telegram por *long polling* dentro do worker de notificações; DEC-04 a resposta pelo Telegram passa pelo mesmo controlador da tela; DEC-05 preferências numa tabela por canal, pronta para o WhatsApp (#35); DEC-06 o texto do agente é copiado no registro e cortado em 3.000 caracteres (revoga a DEC-06 da spec de e-mail).
- **Riscos principais:** (1) responder a pergunta errada ou como outra pessoa: a resposta fica presa à mensagem e passa pelas mesmas checagens de dono e de pedido aberto da tela (REQ-020 a REQ-025); (2) texto do agente fora do app: escolha explícita da operadora, com perguntas secretas sempre fora do Telegram (REQ-026); (3) dois processos usando o mesmo bot (worktrees): conflito detectado e registrado no log, sem derrubar o envio (B-10).
- **Como vamos verificar:** regras puras das mensagens; recorder, despacho e laço do Telegram com Postgres real, Telegram falso e o controlador real de respostas; componentes do sino e da grade; duas jornadas e2e (sino; conexão do Telegram).
- **Pendências:** nenhuma.

---

# Parte 1 — Produto

## 1. Contexto e problema

A spec `notificacoes-por-email` entregou 16 eventos (EV-01 a EV-16) em três grupos (Esperando você, Etapa concluída, Falhas), enviados por e-mail à operadora 2 min depois da transição se ainda não resolvidos, só com metadados e um link. Com isso:
- quem está no Flow Dev não vê nenhum aviso dentro do app;
- quem está fora dele precisa abrir o app para saber o que o agente perguntou e para responder;
- a etapa de QA chegou à `main` depois e não gera aviso nenhum (uma falha do QA hoje chega como "a review falhou");
- uma sessão que parou por limite de uso da conta ou que caiu só aparece para quem abre a tela.

## 2. Usuários e papéis

- **Pessoa operadora** (dona do claim do trabalho): é a única que recebe as notificações do trabalho, em qualquer canal, e a única que pode responder às perguntas dele, na tela ou pelo Telegram.
- **Qualquer pessoa logada:** vê o próprio sino, conecta o próprio Telegram e ajusta as próprias preferências. Não vê nem altera as de outra pessoa.
- **Quem escreve no bot sem estar conectado:** só recebe instruções. Não vê nada de nenhum trabalho.

## 3. Objetivos

1. Ver dentro do Flow Dev, sem procurar trabalho por trabalho, o que espera por mim, o que terminou e o que falhou.
2. Responder a uma pergunta do agente pelo Telegram, sem abrir o Flow Dev, e o trabalho seguir.
3. Entender pelo e-mail ou pelo Telegram o que aconteceu, com o texto do agente, sem abrir o app.
4. Saber quando o QA termina, quando a conta bate o limite de uso e quando uma sessão cai.
5. Escolher, por canal, quais grupos recebo.

## 4. Fora de escopo

- **WhatsApp (#35):** fica para a Issue própria. Esta spec só deixa o canal como peça trocável (DEC-05).
- **Responder pelo Telegram a qualquer coisa além das perguntas do agente:** pedidos de permissão, cartão de critérios, cartão de troca de rota, aprovação do planejamento e decisão sobre ressalvas chegam como aviso, e a decisão continua sendo tomada na tela. Decidir isso pelo celular, sem ver o contexto, é arriscado.
- **Aviso flutuante (toast) e atualização instantânea do sino:** foi decidido usar só o sino com contador, atualizado periodicamente.
- **Notificação push do navegador, Slack e outros canais.**
- **Atraso configurável pela pessoa:** foi decidido usar valores fixos (REQ-005).
- **Aviso por tarefa do plano concluída:** não foi escolhido (gera muito volume).
- **Notificar outras pessoas além da operadora.**
- **Responder perguntas secretas pelo Telegram** (REQ-026).

## 5. Histórias de usuário

### US-01 — Ver as notificações no app (P1)
Como operadora, quero um sino com as notificações dos meus trabalhos, para saber o que espera por mim sem abrir trabalho por trabalho.
- **Teste independente:** provocar uma pergunta do agente e ver o contador do sino subir, abrir o painel e chegar ao trabalho pelo item.
- **Cenários de aceite:**
  1. **Dado** Ana como operadora do #41 "Exportar relatório", **quando** o agente faz uma pergunta, **então** em até 20 s o sino mostra "1" e o painel lista "#41 Exportar relatório: o agente fez uma pergunta", com o projeto e "agora".
  2. **Dado** esse item não lido, **quando** Ana clica nele, **então** vai para a tela do #41 e o contador volta a "0".
  3. **Dado** o item não lido, **quando** Ana responde à pergunta pelo Telegram, **então** em até 20 s o item aparece como "Resolvido", conta como lido e o contador volta a "0".
  4. **Dado** um item de "Etapa concluída" de 31 dias atrás, **quando** Ana abre o painel, **então** ele não aparece mais.

### US-02 — Conectar o Telegram (P1)
Como operadora, quero conectar meu Telegram ao Flow Dev, para receber os avisos lá.
- **Teste independente:** na página Notificações, conectar e ver "Conectado como @ana".
- **Cenários de aceite:**
  1. **Dado** Ana sem Telegram, **quando** clica "Conectar Telegram", **então** recebe um link do bot válido por 15 min. Ao abri-lo e tocar "Iniciar", o bot responde "Pronto! Este Telegram está conectado à conta de Ana no Flow Dev" e a página passa a mostrar "Conectado como @ana" com a coluna Telegram ligada.
  2. **Dado** um link gerado há 16 min, **quando** Ana toca "Iniciar", **então** o bot responde "Este link expirou. Gere outro na página Notificações do Flow Dev" e nada é conectado.
  3. **Dado** Ana conectada, **quando** clica "Desconectar" ou manda `/parar` ao bot, **então** o vínculo é desfeito e nenhuma mensagem nova vai para aquele chat.
  4. **Dado** o Telegram de Ana conectado à conta dela, **quando** Bruno abre um link gerado na conta dele nesse mesmo Telegram, **então** o bot responde "Este Telegram já está conectado a outra conta do Flow Dev. Mande /parar para desconectá-lo antes".

### US-03 — Responder a uma pergunta pelo Telegram (P1)
Como operadora, quero responder às perguntas do agente pelo Telegram, para o trabalho seguir sem eu abrir o Flow Dev.
- **Teste independente:** o agente pergunta, a mensagem chega com os botões, um toque responde e a sessão continua.
- **Cenários de aceite:**
  1. **Dado** o agente do #41 pergunta "Qual formato?" com as opções "CSV" e "XLSX", **quando** passam 2 min sem resposta na tela, **então** Ana recebe no Telegram o título do trabalho, a pergunta, as opções com descrição e os botões "CSV", "XLSX" e "Outra resposta".
  2. **Dado** essa mensagem, **quando** Ana toca "CSV", **então** a pergunta é respondida como se fosse pela tela, a mensagem passa a mostrar "✅ Respondida: CSV" sem botões e a sessão sai de "perguntando".
  3. **Dado** essa mensagem, **quando** Ana toca "Outra resposta" e responde "Parquet" à mensagem do bot, **então** a resposta "Parquet" é enviada como texto livre.
  4. **Dado** Ana respondeu na tela depois de a mensagem chegar, **quando** ela toca "XLSX" no Telegram, **então** recebe "Esta pergunta já foi respondida" e a mensagem mostra "✅ Respondida no Flow Dev".

### US-04 — Entender o que aconteceu pelo e-mail ou pelo Telegram (P2)
Como operadora, quero que o aviso traga o que o agente disse, para decidir se preciso agir agora.
- **Cenários de aceite:**
  1. **Dado** a review do #41 termina com ressalvas, **quando** passam 2 min, **então** o e-mail e o Telegram trazem "a review terminou com ressalvas", o início do relatório (até 3.000 caracteres, com "… continua no Flow Dev" se for cortado) e o link do trabalho.
  2. **Dado** a publicação do #41 bloqueada com o motivo "branch protegida", **então** o aviso traz esse motivo.
  3. **Dado** uma pergunta secreta, **então** o Telegram recebe o texto da pergunta sem botões e com "Pergunta sigilosa: responda no Flow Dev".

### US-05 — Saber de QA, limite de uso e sessão interrompida (P2)
- **Cenários de aceite:**
  1. **Dado** o QA do #41 aprovado, **quando** passam 2 min, **então** Ana recebe "o QA aprovou o trabalho".
  2. **Dado** a sessão de execução do #41 parou com "Limite de uso da conta Pessoal atingido. Libera às 20:30", **quando** passam 2 min, **então** Ana recebe "a conta de IA atingiu o limite de uso" com esse texto, e não recebe também "a sessão foi interrompida".
  3. **Dado** a sessão caiu sem limite de uso, **quando** Ana clica "Continuar" em 1 min, **então** nem o e-mail nem o Telegram são enviados, e o item do app (grupo Falhas) continua não lido até ela clicar.
  4. **Dado** Ana parou a sessão ela mesma, **então** nada é registrado.

### US-06 — Escolher canais e grupos (P2)
- **Cenários de aceite:**
  1. **Dado** Ana com e-mail confirmado e Telegram conectado, **quando** desliga "Etapa concluída" na coluna Telegram, **então** esses eventos continuam chegando por e-mail e no app, mas não pelo Telegram.
  2. **Dado** Ana desliga a coluna App, **então** nenhum item novo entra no sino, e os antigos continuam no histórico.
  3. **Dado** Ana tinha "Falhas" desligado no e-mail antes desta entrega, **quando** abre a página, **então** a coluna E-mail mostra "Falhas" desligado e as colunas App e Telegram aparecem com tudo ligado.

## 6. Requisitos funcionais

**Catálogo e registro**
- **REQ-001** (US-05): O sistema DEVE tratar os eventos EV-17 a EV-21 da §7 como parte do catálogo, com as mesmas regras de ocorrência única, destinatária e "Cancela se" dos eventos atuais.
- **REQ-002** (US-05): QUANDO um ciclo de QA terminar com veredito, ressalvas ou falha, o sistema DEVE registrar EV-17, EV-18 ou EV-19, e não EV-10, EV-05 ou EV-15.
- **REQ-003** (US-05): QUANDO uma sessão terminar por limite de uso da conta, ao abrir ou durante o trabalho, o sistema DEVE registrar EV-20, e não EV-13 nem EV-21.
- **REQ-004** (US-01–05): QUANDO um evento for registrado, o sistema DEVE criar, para a operadora, um item no app e uma entrega por e-mail e outra pelo Telegram, cada um uma única vez por ocorrência.
- **REQ-005** (US-01–05): O item do app DEVE aparecer no registro; as entregas por e-mail e Telegram DEVEM seguir, cada uma por si, o atraso de 2 min, o descarte, as novas tentativas e o vencimento da spec de e-mail (REQ-008 a REQ-016 de lá).
- **REQ-006** (US-04): QUANDO um evento for registrado, o sistema DEVE guardar junto dele o texto do agente indicado na coluna "Texto do agente" da §7, como estava naquele momento.

**No app**
- **REQ-007** (US-01): ENQUANTO a pessoa estiver logada, o cabeçalho DEVE mostrar o sino com o número de itens não lidos, atualizado a cada 15 s, e "9+" acima de 9.
- **REQ-008** (US-01): QUANDO a pessoa abrir o sino, o sistema DEVE listar os itens dos últimos 30 dias, do mais novo para o mais antigo, 20 por vez, com "Carregar mais", mostrando o assunto, o projeto, o momento relativo e a marca de não lido ou de "Resolvido".
- **REQ-009** (US-01): QUANDO a pessoa clicar num item, o sistema DEVE marcá-lo como lido e abrir a tela do trabalho.
- **REQ-010** (US-01): QUANDO a pessoa clicar "Marcar todas como lidas", o sistema DEVE marcar como lidos todos os itens dela.
- **REQ-011** (US-01): QUANDO a condição "Cancela se" de um item do grupo Esperando você ocorrer, o sistema DEVE marcá-lo como resolvido e lido em até 20 s.
- **REQ-012** (US-01): O sistema DEVE apagar os itens com mais de 30 dias.
- **REQ-013** (US-01): SE a pessoa não tiver itens, ENTÃO o painel DEVE mostrar "Nada por aqui. Avisaremos quando um trabalho precisar de você."

**Conexão do Telegram**
- **REQ-014** (US-02): QUANDO a pessoa clicar "Conectar Telegram", o sistema DEVE gerar um link do bot com um código de uso único válido por 15 min, que invalida o código anterior dela.
- **REQ-015** (US-02): QUANDO o bot receber `/start` com um código válido num chat privado sem vínculo, o sistema DEVE vincular esse chat à conta dona do código, invalidar o código, ligar a coluna Telegram com os três grupos e confirmar no chat.
- **REQ-016** (US-02): SE o código estiver expirado, já usado ou não existir, ENTÃO o bot DEVE responder "Este link expirou. Gere outro na página Notificações do Flow Dev" sem vincular.
- **REQ-017** (US-02): SE o chat já estiver vinculado a outra conta, ENTÃO o bot DEVE recusar com a mensagem de US-02 cen. 4. SE a conta já tiver outro chat vinculado, ENTÃO o vínculo novo DEVE substituir o anterior.
- **REQ-018** (US-02): QUANDO a pessoa clicar "Desconectar" ou o chat vinculado mandar `/parar`, o sistema DEVE desfazer o vínculo e descartar as entregas pendentes do Telegram dela.
- **REQ-019** (US-02): SE o bot receber outra mensagem de um chat privado sem vínculo, ENTÃO DEVE responder só com a instrução de conectar pela página Notificações; mensagens de grupos são ignoradas.

**Resposta pelo Telegram**
- **REQ-020** (US-03): QUANDO uma entrega de EV-02 for de um pedido do tipo pergunta, o sistema DEVE enviar uma mensagem por pergunta, com título do trabalho, cabeçalho, texto, opções com descrição, um botão por opção e "Outra resposta" se a pergunta aceitar texto livre; na escolha múltipla, os botões marcam e desmarcam e há "Confirmar".
- **REQ-021** (US-03): QUANDO todas as perguntas do pedido tiverem resposta no Telegram, o sistema DEVE enviá-las ao agente com as mesmas validações e checagens da tela, tendo como autora a conta vinculada ao chat.
- **REQ-022** (US-03): SE a resposta for recusada porque o pedido já foi respondido, foi encerrado, a sessão não está ativa ou a conta não é mais a operadora, ENTÃO o bot DEVE responder "Esta pergunta já foi respondida", "Esta pergunta foi encerrada", "A sessão não está mais ativa" ou "Você não é mais a operadora deste trabalho", e não alterar nada.
- **REQ-023** (US-03): O sistema DEVE aceitar texto livre só como resposta (*reply*) à mensagem da pergunta ou ao pedido "Escreva sua resposta" do bot. SE chegar um texto solto de um chat vinculado, ENTÃO o bot DEVE responder "Para responder, toque num botão ou responda à mensagem da pergunta."
- **REQ-024** (US-03): QUANDO um pedido enviado ao Telegram deixar de estar pendente, o sistema DEVE editar as mensagens dele em até 20 s, removendo os botões e mostrando "✅ Respondida: <resposta>", "✅ Respondida no Flow Dev" ou "Encerrada".
- **REQ-025** (US-03): SE a resposta for recusada pela validação (texto acima do limite, combinação inválida), ENTÃO o bot DEVE explicar o motivo e manter a pergunta aberta.
- **REQ-026** (US-04): SE o pedido tiver alguma pergunta secreta, ENTÃO o sistema DEVE enviar o texto das perguntas sem botões e com "Pergunta sigilosa: responda no Flow Dev", e recusar qualquer resposta a esse pedido vinda do Telegram.
- **REQ-027** (US-04): SE a mensagem de uma pergunta passar do limite do Telegram, ENTÃO o sistema DEVE enviar o texto cortado, sem botões, com "Pergunta longa demais para o Telegram: responda no Flow Dev".

**Conteúdo das mensagens**
- **REQ-028** (US-04): O e-mail e a mensagem do Telegram de cada evento DEVEM conter os campos atuais do e-mail (REQ-021 da spec de e-mail) e o texto do agente do evento, cortado em 3.000 caracteres com "… continua no Flow Dev".
- **REQ-029** (US-04): Os avisos de pedidos de permissão (EV-02 de pedido que não é pergunta) DEVEM trazer o título do pedido e "Decida no Flow Dev", sem botões.
- **REQ-030** (US-04): A mensagem do Telegram DEVE trazer o endereço do trabalho por extenso no texto.

**Preferências**
- **REQ-031** (US-06): A página Notificações DEVE mostrar uma grade com as colunas E-mail, App e Telegram, as linhas Esperando você, Etapa concluída e Falhas, e um interruptor geral por coluna.
- **REQ-032** (US-06): QUANDO a pessoa mudar um interruptor, o sistema DEVE salvar a escolha e aplicá-la ao que ainda não foi enviado ou criado naquele canal.
- **REQ-033** (US-06): ENQUANTO o e-mail não estiver confirmado ou o Telegram não estiver conectado, a coluna correspondente DEVE aparecer desabilitada com o motivo ("Confirme seu e-mail", "Conecte o Telegram").
- **REQ-034** (US-06): ENQUANTO o servidor não tiver o bot configurado, a página DEVE mostrar "O Telegram não está configurado neste servidor" e esconder "Conectar Telegram".
- **REQ-035** (US-06): SE as tentativas de envio pelo Telegram falharem de vez (ou o bot estiver bloqueado pela pessoa), ENTÃO a página DEVE mostrar "A última mensagem do Telegram não foi entregue em <data>", da mesma forma que o aviso atual do e-mail.

## 7. Regras de negócio

**Catálogo.** EV-01 a EV-16 continuam como estão na spec de e-mail. Os eventos novos:

| Código | Grupo | Quando registra | Cancela se, na hora de enviar | Assunto (após "Flow Dev · #N Título: ") |
|---|---|---|---|---|
| EV-17 | Etapa concluída | O ciclo de QA termina aprovado | O ciclo deixou de estar aprovado ou uma publicação começou | o QA aprovou o trabalho |
| EV-18 | Esperando você | O ciclo de QA termina com ressalvas | O ciclo saiu de "ressalvas" | o QA terminou com ressalvas |
| EV-19 | Falhas | O ciclo de QA entra em falha | O ciclo foi retomado ou encerrado | o QA falhou |
| EV-20 | Falhas | Uma sessão do trabalho termina por limite de uso da conta, ao abrir ou durante o trabalho | Uma sessão mais nova do trabalho foi aberta ou essa sessão foi continuada | a conta de IA atingiu o limite de uso |
| EV-21 | Falhas | Uma sessão do trabalho fica interrompida sem ter sido parada pela operadora (queda do agente ou do worker), fora de limite de uso | Uma sessão mais nova do trabalho foi aberta ou essa sessão foi continuada | a sessão foi interrompida |

**Texto do agente por evento** (REQ-006, REQ-028). Eventos que não aparecem na tabela não levam texto do agente: EV-06, EV-07, EV-08, EV-09, EV-11 (este já leva o endereço do PR) e EV-21.

| Evento | Texto |
|---|---|
| EV-01 | Rota recomendada e motivos do planejamento |
| EV-02 | Pergunta: cabeçalho, texto, opções com descrição e prévia. Permissão: título do pedido |
| EV-03 | Critérios de aceite propostos |
| EV-04 | Motivos da troca de rota |
| EV-05, EV-10, EV-17, EV-18 | Início do relatório da rodada |
| EV-12, EV-13, EV-14, EV-15, EV-16, EV-19 | Motivo da falha, da pausa ou do bloqueio |
| EV-20 | O aviso de limite com o horário de liberação, quando conhecido |

**Canais, destino e momento**

| Canal | Quando aparece | Destino | Pode falhar? |
|---|---|---|---|
| App | No registro | A operadora, se a coluna App e o grupo estiverem ligados naquele momento | Não: se não puder gravar, vira log (NFR-01) |
| E-mail | 2 min depois, com nova checagem | Endereço confirmado, lido na hora do envio | Sim: 3 tentativas |
| Telegram | 2 min depois, com nova checagem | Chat vinculado, lido na hora do envio | Sim: 3 tentativas |

- A ausência de preferência do App vale como tudo ligado. A do Telegram vale como desligado até a conexão (REQ-015).
- A entrega de EV-02 de um pedido do tipo pergunta é cancelada no Telegram quando **esse pedido** deixa de estar pendente. No e-mail, continua valendo a regra atual (a sessão saiu de "perguntando").
- **Resposta pelo Telegram:** só vale vinda do chat vinculado à conta que é a operadora no momento da resposta; vale a primeira gravada (tela ou Telegram). Num pedido com várias perguntas, as respostas parciais ficam guardadas e podem ser trocadas até o pedido completar; só então chegam ao agente.
- **Código de conexão:** um por conta; um novo invalida o anterior.
- **Desativar pelo rodapé do e-mail** continua desligando só a coluna E-mail.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | A pergunta é respondida na tela durante os 2 min | Nada vai ao Telegram; o item do app vira "Resolvido" | §7, REQ-011 |
| B-02 | Tela e Telegram respondem ao mesmo tempo, ou a sessão termina, ou o claim é liberado com a mensagem já enviada | Vale a primeira resposta gravada; o toque tardio recebe a frase de REQ-022 e a mensagem é editada (REQ-024) | REQ-022, REQ-024 |
| B-03 | O chat é desconectado depois que a mensagem chegou | O toque recebe "Este chat não está conectado ao Flow Dev"; nada muda | REQ-018 |
| B-04 | O agente faz duas perguntas seguidas na mesma sessão | Cada pedido gera suas mensagens; os botões e os *replies* apontam para a pergunta certa | REQ-020, REQ-023 |
| B-05 | O bot é adicionado a um grupo | Mensagens do grupo ignoradas; não há vínculo de grupo | REQ-019 |
| B-06 | A pessoa bloqueou o bot | O envio falha de vez; aparece o aviso de falha | REQ-035 |
| B-07 | O worker fica parado 3 h | Ao voltar, processa as mensagens recebidas na ordem; respostas a pedidos já resolvidos recebem "já respondida"; as entregas seguem B-03 da spec de e-mail | REQ-022 |
| B-08 | O mesmo toque chega duas vezes (reenvio do Telegram) | Uma só resposta; o segundo recebe "já respondida" ou nada muda | §7 Resposta |
| B-09 | O trabalho é apagado | Itens do app, entregas e mensagens pendentes somem com ele | REQ-012 |
| B-10 | Outro processo usa o mesmo bot (outra worktree com o mesmo token) | O Telegram recusa a leitura; o worker registra `telegram_polling_conflict`, espera 30 s e tenta de novo; o envio continua | §19 |
| B-11 | A coluna App é desligada com itens não lidos | Os itens continuam; o contador continua contando-os | REQ-032 |

## 9. Comportamento que não muda

- QUANDO a operadora responder a uma pergunta na tela, o sistema DEVE CONTINUAR A aceitar, validar e entregar a resposta como hoje.
- QUANDO uma pergunta secreta for respondida na tela, o sistema DEVE CONTINUAR A entregá-la pelo caminho sigiloso atual, sem gravá-la em notificação nenhuma.
- QUANDO qualquer etapa mudar de estado, o sistema DEVE CONTINUAR A concluir a transição, com ou sem canal configurado.
- QUANDO a pessoa cadastrar, confirmar ou trocar o e-mail ou usar o link de desativação, o sistema DEVE CONTINUAR A seguir a spec de e-mail.
- QUANDO EV-01 a EV-16 ocorrerem, o sistema DEVE CONTINUAR A registrá-los nos mesmos pontos e com as mesmas regras "Cancela se" (exceto EV-02 no Telegram, §7).

## 10. Requisitos não funcionais

- **NFR-01** (confiabilidade): nenhum canal pode falhar a transição. Erros ao gravar o item do app ou as entregas viram só log, como hoje.
- **NFR-02** (prazo): com o worker rodando, um toque no Telegram chega ao agente em até 10 s depois de o Telegram entregá-lo ao bot, e a mensagem do Telegram sai entre 2 min e 2 min 15 s depois do evento.
- **NFR-03** (privacidade): o texto do agente, as respostas e o identificador do chat nunca aparecem em logs. Perguntas secretas nunca recebem resposta pelo Telegram. Outra pessoa nunca vê itens do sino que não são dela.
- **NFR-04** (segurança): o código de conexão tem ao menos 192 bits aleatórios, fica guardado só como hash e vale uma vez. O token do bot só é lido de variável de ambiente.
- **NFR-05** (acessibilidade): o sino tem rótulo com o número ("Notificações, 3 não lidas"), o painel funciona pelo teclado e fecha com Esc, e cada célula da grade tem rótulo com canal e grupo.
- **NFR-06** (carga): o contador do sino responde em até 200 ms no p95 com 1.000 itens da pessoa.

## 11. Premissas e dependências

- Um único bot do Telegram por servidor, criado pela pessoa que instala o Flow Dev, configurado por variável de ambiente.
- O endereço público do Flow Dev (`BETTER_AUTH_URL`) pode ser `localhost`: por isso o link vai no texto da mensagem, e não num botão (DEC-08).
- A Issue #35 acrescentará o WhatsApp como mais uma coluna e mais um adaptador, sem mudar o catálogo.
- A `0062` continua reservada pela Issue #25; a migration desta spec é a `0065`, com o número confirmado ao implementar.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

O recorder passa a dividir cada evento em um item de `notification_inbox` e uma entrega por canal externo em `notification_deliveries`, guardando o texto do agente (DEC-01, DEC-02, DEC-06). O worker de notificações ganha a leitura do bot, a sincronização das perguntas resolvidas e a manutenção do sino (DEC-03). A resposta pelo Telegram vira `QuestionAnswerInput` e passa pelo `SessionRequestController` (DEC-04). Passos na §16.

## 13. Componentes e responsabilidades

Caminhos relativos a `packages/api/src/application/services/notifications/` (`notif/`) e `apps/web/src/features/notifications/` (`web/`), salvo indicação.

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| Catálogo e recorder | EV-17–21, texto por evento; item do app + uma entrega por canal (REQ-001, REQ-004–006) | `notif/notificationCatalog.ts`, `workNotificationRecorder.ts`, `notificationFanOut.ts` | Alterado/Novo |
| Pontos de registro | EV-17/18 em `qaStepTurn.ts` e EV-19 em `qaStepTurn.ts` e `reviewStepFailure.ts` (`reviewNotification.ts` escolhe pelo `cycle.kind`); EV-20/21 em `sessionExit.ts` e `orphanRecovery.ts`; EV-20 ao abrir em `drizzleTerminalSessionDao.markLaunchFailed`; `detail` em `notifyingPlanningWorkerDao.ts` (EV-01, 12), `sessionRequestBroker.ts` (EV-02), `criteriaService.ts` (EV-03), `routeSwitchService.ts` (EV-04), `reviewStepTurn.ts` (EV-05, 10), `planRunPauser.ts` (EV-14), `reviewStepTurnFailure.ts` (EV-15) e `publicationLaunch.ts`/`publicationFinisher.ts` (EV-16) | `services/review`, `services/terminal`, demais | Alterado |
| Relevância e despacho | EV-17–21, relevância por pedido no Telegram; canal → adaptador, preferências por canal, vínculo | `notif/notificationRelevance*.ts`, `notificationDispatch*.ts`, `drizzleNotificationRelevanceDao.ts` | Alterado |
| `ChannelSender` + adaptadores | `EmailSender` atual; `TelegramSender` sobre `TelegramBotClient` (`sendMessage`, `editMessageText`, `answerCallbackQuery`, `getUpdates`) | `application/notifications/`, `infra/notifications/telegram*.ts` | Novo |
| Mensagens | E-mail com texto do agente; Telegram (aviso, pergunta, edição) | `notif/notificationEmailEvent.ts`, `notif/telegramMessage*.ts` | Alterado/Novo |
| Telegram: atualizações, respostas, sincronização, vínculo | `/start`, `/parar`, toques, *replies*, offset; rascunho e chamada ao controlador; edição de resolvidos; código de conexão | `notif/telegram*.ts` | Novo |
| Caixa do app | Lista, contagem, lida, resolução, limpeza | `notif/inbox*.ts` + DAO | Novo |
| Worker e router | Três laços novos; `inbox.*`, `telegram.*`, `settings.updateChannel` | `cli/notificationsWorker.ts`, `routers/notifications.ts` | Alterado |
| Web | Sino no `ShellHeader.tsx`; grade e seção Telegram na página | `web/components/NotificationBell*.tsx`, `web/components/*` | Novo/Alterado |
| Telegram falso | Servidor HTTP para e2e e integração | `apps/web/e2e/fakeTelegram/` | Novo |

## 14. Modelo de dados

Migration `0065_notification_channels` com rollback (número confirmado na implementação; registrada em `drizzle/meta/_journal.json` e em `packages/api/test/databaseMigrations.ts`).

- **`user_notification_channels`**: `user_id` → `users` (cascade), `channel` text check in (`email`, `app`, `telegram`), `enabled`, `notify_waiting`, `notify_completed`, `notify_failures` boolean default true, `last_failure_at` timestamptz null, `updated_at`; PK (`user_id`, `channel`). **Dados existentes:** cada linha de `user_notification_settings` gera a linha `email` com os interruptores e o `last_failure_at` atuais. As colunas antigas deixam de ser lidas e ficam para uma migration futura.
- **`notification_deliveries`**: nova coluna `channel` text not null default `'email'`, check in (`email`, `telegram`). A unicidade passa de (`occurrence_key`) para (`channel`, `occurrence_key`). As linhas existentes ficam com `email`.
- **`notification_inbox`**: `id` uuid PK; `user_id` (cascade); `task_id` (cascade); `project_id`; `kind`; `occurrence_key`; `refs` jsonb; `content` jsonb (sem o texto do agente, que aparece na tela do trabalho); `created_at`; `read_at` null; `resolved_at` null. Unique (`user_id`, `occurrence_key`). Índices: (`user_id`, `created_at` desc) e o parcial (`user_id`) where `read_at is null`.
- **`user_telegram_links`**: `user_id` PK (cascade); `chat_id` bigint unique; `display_name` text; `linked_at`.
- **`telegram_link_codes`**: `user_id` PK (cascade); `code_hash` unique; `expires_at`; `created_at`.
- **`telegram_question_messages`**: `id` uuid PK (vai nos botões); `request_id` → `task_terminal_requests` (cascade); `question_key` text; `user_id`; `chat_id` bigint; `message_id` bigint; `prompt_message_id` bigint null; `draft` jsonb (`{ labels, other? }`); `state` check in (`open`, `answered`, `closed`); `created_at`. Unique (`chat_id`, `message_id`) e (`request_id`, `question_key`, `chat_id`).
- **`telegram_poll_state`**: uma linha com `offset` bigint e `updated_at`.

## 15. Interfaces e contratos

```ts
type NotificationChannel = "email" | "app" | "telegram";
type NotificationDetail =
  | { kind: "text"; text: string }
  | { kind: "question"; requestId: string; questions: Question[] }
  | { kind: "permission"; requestId: string; title: string };
type WorkNotificationEvent = { /* atual */ detail?: NotificationDetail };

interface ChannelSender { send(message: ChannelMessage): Promise<{ providerId: string }> }
type ChannelSendFailure = { code: "rate_limited" | "unavailable" | "network" | "rejected" | "unauthorized" | "blocked"; transient: boolean; retryAfterSeconds?: number };

notifications.settings.get()   → atual + channels: Record<"email"|"app"|"telegram", { enabled; groups; available; lastFailureAt }>, telegram: { configured; linked; displayName }
notifications.settings.updateChannel({ channel, enabled?, groups? }) → mesma forma   // substitui settings.update
notifications.telegram.createLink() → { url; expiresAt } | PRECONDITION_FAILED telegram_not_configured
notifications.telegram.unlink()     → mesma forma de settings.get
notifications.inbox.unreadCount()   → { count }
notifications.inbox.list({ cursor? }) → { items: { id; code; subject; projectName; issueNumber; issueTitle; workPath; createdAt; readAt; resolvedAt }[]; nextCursor }
notifications.inbox.markRead({ id }) | notifications.inbox.markAllRead() → { count }
```

**Telegram:** `fetch` para `{TELEGRAM_API_URL}/bot{TELEGRAM_BOT_TOKEN}/<método>`. Variáveis novas: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` (usada no link `https://t.me/<username>?start=<código>`) e `TELEGRAM_API_URL` (padrão `https://api.telegram.org`, trocada nos testes).

Tradução dos erros (`ok: false`): 429 é `rate_limited` com `parameters.retry_after`; 5xx e rede são temporários; 403 é `blocked`, 401 é `unauthorized` e outro 400 é `rejected`, todos definitivos; 409 no `getUpdates` é o conflito de B-10.

Dados dos botões (até 64 bytes): `a:<messageRowId>:<índice>`, `o:<messageRowId>` (outra resposta) e `c:<messageRowId>` (confirmar). Texto de até 4.096 caracteres.

## 16. Fluxos principais

1. **Registro:** `record(evento com detail)` resolve a operadora (sem claim, nada). Grava o item do app (se a coluna App e o grupo permitirem) e as entregas `email` e `telegram` com `due_at = +120 s`, a chave atual `<código>:<tarefa>:<ocorrência>` (única por canal) e `content.detail` cortado. Erro vira `notification_record_failed`.
2. **Despacho do Telegram:** checagens atuais por canal, mais o vínculo (senão `no_address`) e a relevância por pedido em EV-02 de pergunta. Uma pergunta gera uma mensagem e uma linha em `telegram_question_messages` por pergunta do pedido; secreta ou longa demais gera só o aviso. O sucesso exige todas as mensagens enviadas; a nova tentativa envia só as que faltam.
3. **Toque:** `getUpdates(offset, timeout=25)`; para cada `callback_query`, acha a linha pelo id, confere `from.id`/chat contra o vínculo atual da conta da linha (senão B-03), atualiza o rascunho e chama `answerCallbackQuery`. Com o pedido completo, chama `answerQuestion(actor = conta vinculada)` e traduz o resultado (REQ-022, REQ-024, REQ-025). O offset é gravado após cada atualização.
4. **A cada 5 s, junto do despacho:** edita mensagens `open` cujo pedido não está `pending`; resolve até 100 itens de Esperando você pela relevância; apaga até 500 itens com mais de 30 dias.

## 17. Decisões técnicas

### DEC-01 — Divisão em canais no registro, uma linha por canal
- **Decisão:** o recorder grava, de uma vez, o item do app e uma entrega por canal externo.
- **Alternativas consideradas:** uma entrega que o despacho divide entre os canais (as novas tentativas, a falha e o envio passam a ser por canal dentro da mesma linha, e o estado fica confuso); um worker por canal (mais processos para o mesmo laço).
- **Consequências:** cada canal tenta de novo e falha sozinho. O WhatsApp vira mais um valor de `channel` e mais um adaptador.

### DEC-02 — Histórico do app em tabela própria
- **Decisão:** `notification_inbox`, separada da fila.
- **Alternativa:** `notification_deliveries` com canal `app` (a fila tem semântica de envio único e de descarte; o histórico precisa de lida, resolvida, 30 dias e paginação).
- **Consequências:** consultas simples para o sino. A relevância passa a ser chamada para itens que não são entregas, por meio de um adaptador de forma.

### DEC-03 — *Long polling* no worker de notificações
- **Decisão:** um laço `getUpdates` dentro do `notifications:worker`.
- **Alternativas consideradas:** webhook (exige HTTPS público, e o Flow Dev roda local); um processo novo (o worker de notificações já existe e não toca nas sessões).
- **Consequências:** um processo por bot (B-10). As atualizações são guardadas pelo Telegram por 24 h enquanto o worker está parado.

### DEC-04 — A resposta pelo Telegram usa o controlador da tela
- **Decisão:** converter o rascunho em `QuestionAnswerInput` e chamar `SessionRequestController.answerQuestion` com a conta vinculada.
- **Alternativa:** gravar a resposta direto no DAO (duplica as checagens de dono, pedido aberto, sessão ativa e validação).
- **Consequências:** a regra de quem pode responder fica num lugar só. A recusa de pergunta secreta (REQ-026) é checada antes, no serviço do Telegram.

### DEC-05 — Preferências numa tabela por canal
- **Decisão:** `user_notification_channels` com uma linha por canal, migrando os interruptores do e-mail.
- **Alternativa:** mais colunas em `user_notification_settings` (4 colunas a cada canal novo).
- **Consequências:** o rollback descarta as escolhas feitas depois da entrega e volta às colunas antigas.

### DEC-06 — Texto do agente copiado no registro e cortado em 3.000 caracteres
- **Decisão:** o ponto de registro passa o texto; o recorder corta e guarda em `content.detail`. Revoga a DEC-06 da spec de e-mail, por escolha da operadora.
- **Alternativa:** ler o texto na hora do envio (o relatório pode ter sido refeito, e são mais leituras por canal).
- **Consequências:** o aviso mostra o texto como estava no evento.

### DEC-07 — Bot API por `fetch`, sem SDK
- **Decisão:** um cliente pequeno, no molde do `ResendEmailSender`.
- **Alternativa:** `node-telegram-bot-api` ou `grammy` (dependência para cinco chamadas, e mais difícil de apontar para o servidor falso).

### DEC-08 — O link do trabalho vai no texto, sem botão de URL
- **Decisão:** o endereço vai por extenso na mensagem.
- **Alternativa:** botão de URL (o Telegram recusa `localhost`).

### DEC-09 — Sino por consulta periódica de 15 s
- **Decisão:** o mesmo padrão de `activeRefresh.ts`.
- **Alternativa:** SSE ou WebSocket (não existem no app; seriam infraestrutura nova para um contador).

### DEC-10 — Uma mensagem por pergunta, com rascunho até completar o pedido
- **Decisão:** cada pergunta do pedido (até 4) tem a sua mensagem e os seus botões; o envio ao agente acontece quando todas estão respondidas.
- **Alternativa:** uma mensagem com todas as perguntas (botões ambíguos e limite de 4.096 caracteres).

## 18. Segurança, privacidade e permissões

- A autoria da resposta é a conta do vínculo; quem pode responder é decidido por `SessionControlAuthorization.requireOwn`, como na tela.
- O `chat.type` precisa ser `private`, e `from.id` precisa ser igual ao `chat_id` vinculado.
- O código de conexão fica guardado como `sha256`, vale uma vez e dura 15 min. Os procedimentos `inbox.*` e `telegram.*` são `protectedProcedure` e usam só o `ctx` do usuário.
- Os dados enviados ao Telegram e ao Resend são os de REQ-028, nunca as respostas secretas.
- O token do bot nunca é logado. A URL com o token é montada só no cliente HTTP.

## 19. Observabilidade

Logs sem conteúdo, endereço nem `chat_id`: os quatro atuais do despacho, agora com `channel`; `telegram_update_ignored` (motivo), `telegram_answer_submitted`, `telegram_answer_refused` (código), `telegram_linked`, `telegram_unlinked`, `telegram_polling_conflict` e, na partida sem as variáveis, `telegram_disabled`.

## 20. Migração, rollout e reversão

Migration só aditiva, com cópia das preferências do e-mail. Sem as variáveis do Telegram, as entregas `telegram` são descartadas como `not_configured`, o laço de leitura não sobe e a página mostra REQ-034; o app funciona sem configuração. Reversão: parar o worker e aplicar o rollback, que remove as entregas `telegram`, as tabelas novas e a coluna `channel` e restaura a unicidade antiga. A spec de e-mail ganha uma linha no Histórico apontando para a DEC-06 desta.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Duas worktrees com o mesmo token disputam o `getUpdates` | Alta | Médio | B-10; `.env.e2e` aponta para o Telegram falso; nota no `.env.example` |
| Resposta parcial perdida se o worker cair no meio do pedido | Baixa | Baixo | O rascunho fica no banco; o próximo toque recompõe |
| A relevância por pedido diverge da regra do e-mail (EV-02) | Média | Baixo | Teste de relevância por canal (V-04) |
| A falha do ciclo QA continua saindo como EV-15 | Média | Médio | V-03 com ciclo `qa` real |
| Itens do app crescem sem limite | Baixa | Baixo | Limpeza de 30 dias e índice por pessoa |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

- **Ferramentas:** Vitest (`packages/api` `test` e `test:integration`, com Postgres descartável; `apps/web` `test`) e Playwright (`apps/web/e2e`, com `e2e:prepare`).
- **Fronteiras reais:**
  - Postgres em tudo que envolve unicidade por canal, cascata, rascunho, offset e relevância;
  - `SessionRequestController` real, com sessões e pedidos reais no banco, nos testes de resposta pelo Telegram;
  - serviços reais nos pontos de registro novos.
- **Dublês:** o Telegram e o Resend. O `TelegramBotClient` é testado contra um servidor HTTP local que confere método, caminho e corpo e devolve 200, 429 com `retry_after`, 403, 409 e 500. O mesmo servidor falso (`e2e/fakeTelegram`) injeta atualizações (`/start`, toques, *replies*) e guarda as mensagens enviadas e editadas, para o e2e e os testes de integração do laço.
- **Controle:** relógio injetado (2 min, 15 min do código, 30 dias, 24 h), geração do código por função injetável e uma volta do laço por chamada, sem espera.
- **Jornadas e2e (2):**
  1. A sessão roteirizada faz uma pergunta → o sino mostra 1 → abrir o item leva ao trabalho → responder na tela → o item aparece "Resolvido".
  2. Conectar o Telegram: clicar "Conectar" → o falso entrega `/start <código>` → a página mostra "Conectado como …" → desligar "Etapa concluída" na coluna Telegram → recarregar mantém a escolha.
- **Sem prova automática:** a aparência real das mensagens e dos botões nos apps do Telegram, o comportamento do Telegram real com o bot bloqueado ou com a fila de 24 h, e a entrega real pelo Resend com o texto do agente.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | REQ-004, REQ-005, REQ-006, NFR-01, US-06 cen. 2 | canal faltando; texto não cortado; App desligado ainda cria item; erro derruba a transição | recorder + Postgres | evento → 1 item + 2 entregas com `due_at` +120 s; mesma ocorrência 2× → sem duplicar por canal; texto de 3.500 → 3.000 + sufixo; App desligado → sem item; DAO que lança → log |
| V-02 | REQ-001, REQ-003, §7 EV-20/21, US-05 cen. 2 e 4 | limite registrado como queda; parada da operadora notificando | `sessionExit`, `orphanRecovery` + Postgres | crash com limite → EV-20; launch com limite → EV-20 e sem EV-13; crash sem limite → EV-21; worker reiniciado → EV-21; parada pela operadora → nada |
| V-03 | REQ-002, §7 EV-17/18/19, US-05 cen. 1 | QA saindo como review | `qaStepTurn` e falha do ciclo `qa` + Postgres | aprovado → EV-17; ressalvas → EV-18; falha → EV-19; ciclo de review segue com EV-05/10/15 |
| V-04 | Cancela se EV-17–21, EV-02 por pedido no Telegram, B-01, US-05 cen. 3 | aviso de algo resolvido | relevância + Postgres | cada EV pendente/resolvido; pergunta respondida → Telegram descarta e e-mail segue a regra da sessão; sessão continuada → EV-21 descartado |
| V-05 | REQ-007–013, US-01, B-09, B-11, NFR-05, NFR-06 | outra pessoa vê itens; contador errado; resolvido não vira lido; Falhas virando lida sozinha; limpeza apaga demais | serviço da caixa + router + Postgres; componentes do sino com Vitest | lista paginada em ordem; `markRead` de item alheio recusa; `markAllRead`; resolução marca só Esperando você; 31 dias apagado, 29 fica; 1.000 itens → contagem pelo índice; sino mostra "9+", rótulo acessível, Esc fecha, painel vazio com a frase de REQ-013 |
| V-06 | REQ-014–019, US-02, B-05, NFR-04 | código reaproveitado; chat de grupo vincula; outra conta rouba o chat | serviço de vínculo + handler + Postgres | código válido vincula e liga a coluna; 16 min expira; 2º uso recusa; código novo invalida o antigo; chat de outra conta recusa; conta com chat troca; grupo ignorado; `/parar` desvincula e descarta pendentes; texto solto sem vínculo → instrução |
| V-07 | REQ-020, REQ-026, REQ-027, REQ-028–030, US-04, NFR-03 | secreta com botões; texto acima de 4.096; link ausente; prévia quebrando o limite | regra pura (mensagens) | uma pergunta → botões e "Outra resposta"; múltipla → marcar e "Confirmar"; sem texto livre → sem "Outra"; secreta → sem botões; longa → aviso; permissão → título; EV-05 com relatório cortado; e-mail com o texto do agente em HTML escapado e em texto simples |
| V-08 | REQ-021, REQ-022, REQ-023, REQ-025, NFR-02, US-03 cen. 2–4, B-02, B-03, B-04, B-08 | resposta em nome de quem não é operadora; pergunta errada; envio antes de completar; toque repetido respondendo 2× | laço de atualizações + `SessionRequestController` real + Postgres + Telegram falso | toque → pedido `answered` com autora; 2 perguntas → só envia ao completar; *reply* → `other`; texto solto → instrução; pedido respondido na tela → "já respondida"; cancelado → "encerrada"; claim liberado → "não é mais a operadora"; desvinculado → recusa; toque duplicado → uma resposta; texto longo demais → motivo e pergunta aberta |
| V-09 | REQ-024, US-03 cen. 4 | mensagem com botões depois de resolvida | sincronização + Postgres + Telegram falso | respondida pelo Telegram → "✅ Respondida: CSV"; na tela → "Respondida no Flow Dev"; cancelada → "Encerrada"; edição só uma vez |
| V-10 | REQ-005 (Telegram), REQ-035, B-06, B-07 | 403 tentando de novo; offset perdido reprocessando tudo; envio parcial duplicando mensagens | despacho + laço + Postgres + Telegram falso | 429 com `retry_after` → nova tentativa; 3× 500 → falha e aviso; 403 → falha na 1ª; offset gravado a cada atualização; nova tentativa envia só as perguntas que faltavam |
| V-11 | `TelegramBotClient`, §15, B-10 | erro mal traduzido; conflito derrubando o worker | adaptador + servidor HTTP local | corpo e caminho corretos; 200; 429/5xx/rede temporários; 401/403/400 definitivos; 409 → `telegram_polling_conflict` e espera |
| V-12 | REQ-031–035, US-06 cen. 1 e 3, migração da §14 | preferência antiga perdida; coluna disponível sem e-mail ou Telegram | migration + serviço + router + componentes | backfill copia os interruptores do e-mail; `updateChannel` por canal; despacho respeita a coluna; não configurado → aviso; colunas desabilitadas com motivo; aviso de falha do Telegram |
| V-13 | §9 Comportamento que não muda | resposta pela tela ou secreta quebrada; e-mail antigo mudando além do texto | suítes atuais de `sessionRequestController`, `notificationDispatcher` e `notifications.spec.ts`, ajustadas só onde a spec muda | continuam verdes |
| V-14 | US-01 ponta a ponta | sino desconectado do registro e da resolução | UI + API + Postgres de e2e + worker de sessões e de notificações | jornada 1 da §22 |
| V-15 | US-02 e US-06 ponta a ponta | link, laço e página desconectados | UI + API + Postgres de e2e + worker + Telegram falso | jornada 2 da §22 |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes, com V-01 a V-13.
- `pnpm --dir apps/web test` verde (sino, grade, seção Telegram).
- `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts e2e/notification-bell.spec.ts e2e/telegram-link.spec.ts` verdes (V-14, V-15 e a jornada atual do e-mail), sem `fixme` nem `skip`.
- `pnpm lint`, `pnpm typecheck` e `pnpm build` verdes.
- Migration e rollback aplicados no banco de teste; `.env.e2e` com as variáveis do Telegram apontando para o falso; `.env.example` com as variáveis novas.
- Spec de e-mail com a linha no Histórico (DEC-06 revogada); esta spec atualizada com o número real da migration e os pontos de registro reais.

---

## Questões em aberto

Nenhuma. As respostas das quatro rodadas de 2026-12-08 estão em §4, §7, REQ-005, REQ-011, REQ-014–REQ-027 e DEC-05/DEC-06.

## Sugestões fora do escopo

- **Comando `/pendentes` no bot**, listando as perguntas em aberto dos trabalhos da operadora. Ajuda depois de um período sem olhar.
- **Botão "Enviar mensagem de teste"** na seção Telegram, para conferir o vínculo sem esperar um evento.
- **Remover as colunas antigas de preferências** de `user_notification_settings` numa migration futura, depois que esta estiver estável.

## Histórico

- 2026-12-08 — Criação da spec, com as decisões de quatro rodadas de perguntas.
- 2026-12-08 — Implementação: §13 e §14 atualizadas com os pontos de registro e a migration reais. A resolução do §16 passo 4 também preenche `resolved_at` nos itens de Falhas, sem marcá-los como lidos, como V-05d exige; só Esperando você vira lido (REQ-011).
- 2026-12-10 — Revogação parcial do §4 pela spec `alertas-e-formatacao-das-notificacoes` (Issue #43): a notificação nativa do navegador, com alguma aba do Flow Dev aberta, substitui o item "Notificação push do navegador". O push com o navegador fechado (service worker) continua fora de escopo.
