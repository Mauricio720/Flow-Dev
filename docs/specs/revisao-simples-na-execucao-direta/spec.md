# Spec: Revisão simples na execução direta e QA opcional

> **Status:** Em revisão · **Data:** 2026-12-16 · **Nível:** L3 spec-first (Issue #50)
> **Contexto lido:** spec #22 (`revisao-na-execucao-direta`), #16 (`etapa-de-qa`), #41 (`instrucoes-de-teste-manual`), #14 (`troca-para-execucao-direta`); `directPromptCopy.ts`, `criteriaRules.ts`, `directExecutionFinishStep.ts`, `drizzleDirectExecutionFinishDao.ts`, `directExecutionApprovalCondition.ts`, `reviewBasis.ts`, `reviewDirectCopy.ts`, `reviewProfile.ts`, `reviewCycleStep.ts`, `publicationRules.ts`, `qaStartChecks.ts`, `qaCycleService.ts`, `drizzleManualTestTriggerDao.ts`, `notificationCatalog.ts`, `captureNotificationPoints.ts`, `schema/tasks/acceptanceCriteria.ts`, `schema/tasks/terminal.ts`; na web `OperatorStages.tsx`, `reviewModel.ts`, `useQaStageTab.tsx`, `CriteriaCard.tsx`, `RouteSwitchCard.tsx`, `LaunchChoiceSection.tsx`.

## Resumo para revisão

- **O que muda:**
  - Na rota Execução direta, a revisão passa a fazer parte da própria execução. Quando a implementação termina, o Flow Dev pede sozinho uma revisão curta, que compara o trabalho só com os critérios aprovados (`criterios.md`, o plano da execução direta).
  - Se algum critério ficar pendente, a execução corrige e a revisão confere de novo, sem limite de rodadas, até tudo ser cumprido ou o revisor marcar um bloqueio.
  - Quem revisa é escolhido antes da execução, na abertura da sessão ou na troca de rota: o mesmo modelo, ou outro agente e modelo, numa sessão própria.
  - A etapa Revisão completa sai da rota direta.
  - A Publicação fica liberada com a revisão da execução aprovada ou com as pendências aceitas pela operadora.
  - A QA continua opcional: só roda se a operadora iniciar.
- **Por quê:** a rota direta hoje passa pelo mesmo ciclo de Revisão das rotas com spec: duas sessões, spec-conformance, rodadas e um "Aceitar" manual. Isso é pesado demais para uma mudança que o planejamento classificou como direta.
- **Decisões principais:**
  - DEC-01: um registro "revisão da execução" por sessão de execução, separado dos ciclos de review.
  - DEC-02: um passo novo do worker conduz o laço e substitui o encerramento automático no fluxo novo.
  - DEC-03: o relatório é o arquivo `revisao.md` mais um bloco no fim da mensagem, no mesmo mecanismo dos critérios.
  - DEC-04: o corte entre o fluxo antigo e o novo é feito pela sessão de execução.
- **Riscos principais:**
  - O laço sem limite pode gastar tokens se o revisor e a execução discordarem sempre. Mitigação: o estado "bloqueada", o encerramento da sessão pela operadora, que já existe, e a sugestão S-1.
  - No modo "mesmo modelo", quem revisa é quem implementou. Mitigação: a operadora pode escolher outro modelo.
- **Como vamos verificar:**
  - regras puras do laço e do relatório;
  - serviços com Postgres real e runtime roteirizado;
  - componentes do cartão e do campo de revisor;
  - uma jornada e2e: critérios → implementação → pendência → correção → aprovada → Publicação liberada.
- **Pendências:** nenhuma.

---

# Parte 1 — Produto

## 1. Contexto e problema

Hoje a rota Execução direta segue cinco passos:
1. A sessão grava os critérios de aceite, que a operadora aprova num cartão.
2. A sessão implementa e é encerrada sozinha.
3. A operadora abre a aba Revisão e inicia o ciclo completo: uma sessão revisa com a spec-conformance (Issue, critérios e regras do projeto), outra corrige, rodada após rodada.
4. A revisão aprovada ainda precisa de "Aceitar" para liberar a Publicação.
5. A QA aparece depois da revisão aprovada.

A Issue #50 pede outra coisa:
- a revisão acontece logo na execução;
- a revisão é simples e confere só o plano da execução direta;
- a QA é opcional.

A operadora não quer interferir na execução. O laço precisa andar sozinho e só pedir a ela o que o código não resolve.

## 2. Usuários e papéis

- **Pessoa operadora** (dona do trabalho e da sessão de execução): escolhe o revisor na abertura ou na troca de rota e decide os bloqueios. Também publica e, se quiser, roda a QA.
- **Membro com leitura do projeto:** vê os cartões, o relatório e as etapas, sem ações.

## 3. Objetivos

- A rota direta termina com uma revisão da execução, sem a operadora iniciar nada.
- As pendências encontradas pela revisão são corrigidas sem intervenção. A operadora só é chamada quando algo está bloqueado.
- A operadora escolhe antes da execução se a revisão é feita pelo mesmo modelo ou por outro.
- A rota direta publica sem passar pela etapa Revisão completa e sem precisar da QA.

## 4. Fora de escopo

- **Mudar as rotas PRD e Tech Spec:** a etapa Revisão, a QA e a Publicação dessas rotas ficam como estão.
- **Conferir regras do projeto, estilo ou arquitetura na revisão da execução:** a Issue pede uma comparação só com o plano. O projeto continua verificado pelos comandos que a própria execução roda (direct-executor).
- **Limite de rodadas na revisão da execução:** a operadora escolheu corrigir sem limite. Ver S-1.
- **Trocar o revisor depois que a sessão de execução abriu:** a escolha vale para aquela sessão. Para mudar, abre-se uma sessão nova.
- **Rodar a revisão da execução de novo depois de uma QA com correção:** a QA continua como hoje (§9).
- **Migrar ciclos de review antigos da rota direta** para o formato novo.

## 5. Histórias de usuário

### US-01 — Revisão automática ao fim da execução (P1)
Como operadora, quero que a execução direta termine revisada contra os critérios aprovados, sem eu iniciar nada, para não passar pelo ciclo de Revisão completa.
- **Por que P1:** é o centro da Issue.
- **Teste independente:** com o revisor "Mesmo modelo da execução", o fim do turno de implementação leva a sessão a revisar e gravar o relatório. O cartão mostra o veredito.
- **Cenários de aceite:**
  1. **Dado** a Issue #42 na rota direta com `docs/specs/login-sem-senha/criterios.md` (CA-01 a CA-04) aprovado e o revisor "Mesmo modelo da execução", **quando** a sessão termina o turno de implementação sem pergunta pendente, **então** recebe sozinha o pedido de revisão, grava `docs/specs/login-sem-senha/revisao.md`, e a conversa mostra o cartão "Revisão da execução · rodada 1 · Aprovada · 4 de 4 critérios cumpridos".
  2. **Dado** o cartão aprovado, **então** a sessão de execução é encerrada, e o cartão tem "Ver relatório", que mostra o conteúdo do `revisao.md`.
  3. **Dado** que a sessão terminou o turno ainda antes da aprovação dos critérios (cartão de critérios pendente), **então** nenhuma revisão é pedida.

### US-02 — Revisor com outro agente e modelo (P1)
Como operadora, quero escolher antes da execução que outro agente e modelo revisem, para ter uma conferência independente.
- **Por que P1:** é uma decisão desta Issue: configurável antes da execução e automática.
- **Teste independente:** abrir a sessão direta com o revisor "Codex · gpt-5 · Alto" faz o Flow Dev abrir uma sessão de revisão do Codex quando a implementação termina.
- **Cenários de aceite:**
  1. **Dado** o diálogo de abertura de uma sessão da rota direta, **então** o campo "Revisão da execução" aparece com "Mesmo modelo da execução" marcado. Ao escolher "Outro modelo", aparecem Agente, Modelo e Esforço.
  2. **Dado** a sessão aberta com Claude Code · Sonnet e o revisor Codex · gpt-5 · Alto, **quando** a implementação termina, **então** uma sessão "Revisão da execução" do Codex abre sozinha, aparece no histórico de sessões do trabalho e grava o relatório.
  3. **Dado** o cartão de troca PRD → Execução direta pendente, **então** ele mostra o mesmo campo "Revisão da execução". A escolha confirmada vale para a sessão trocada.
  4. **Dado** que o modelo escolhido para o revisor saiu do catálogo, **quando** a operadora abre a sessão, **então** recebe "O modelo X não está mais disponível no Codex. Troque o modelo da revisão." e a sessão não abre.

### US-03 — Corrigir até cumprir; decidir só o bloqueio (P1)
Como operadora, quero que as pendências sejam corrigidas sozinhas e que eu só decida o que não pode ser resolvido com código.
- **Por que P1:** é a regra escolhida para o resultado da revisão (corrigir sem limite).
- **Teste independente:** um relatório "pendente" leva a uma mensagem de correção para a sessão de execução e a uma nova rodada de revisão. Um relatório "bloqueada" para o laço e mostra as ações no cartão.
- **Cenários de aceite:**
  1. **Dado** a rodada 1 com CA-03 pendente, **então** o cartão mostra "rodada 1 · Pendente · Corrigindo". A sessão de execução recebe o pedido de correção e, ao terminar o turno, a revisão confere de novo na rodada 2.
  2. **Dado** a rodada 2 com CA-04 bloqueado ("o ambiente não tem a variável SMTP_HOST"), **então** o cartão mostra "rodada 2 · Bloqueada", o motivo, "Aceitar pendências" e "Orientar correção". A aba da execução fica "Aguardando você", e o aviso "a revisão da execução encontrou bloqueio" é enviado.
  3. **Dado** esse cartão, **quando** a operadora clica "Orientar correção" e envia "use o dublê de e-mail dos testes", **então** a sessão de execução recebe o texto, corrige, e a revisão confere de novo na rodada 3.
  4. **Dado** esse cartão, **quando** ela clica "Aceitar pendências", **então** o cartão mostra "Pendências aceitas por Ana em 16/12 14:05", e as sessões da execução e da revisão são encerradas.

### US-04 — Publicar sem a etapa Revisão completa (P1)
Como operadora, quero publicar a rota direta assim que a revisão da execução aprovar ou eu aceitar as pendências.
- **Por que P1:** sem isso, a rota direta não publica, porque a Publicação exige hoje uma revisão aceita.
- **Teste independente:** num trabalho direto novo, a aba Revisão não aparece. A Publicação fica bloqueada durante a revisão da execução e é liberada quando ela é aprovada.
- **Cenários de aceite:**
  1. **Dado** um trabalho direto novo com a revisão da execução na rodada 1, **então** a Publicação mostra "Publique depois da revisão da execução aprovada ou das pendências aceitas.", e a aba Revisão não existe.
  2. **Dado** a revisão da execução aprovada, **então** a Publicação fica liberada sem nenhum "Aceitar". O aviso "a revisão da execução aprovou, você pode publicar" é enviado.
  3. **Dado** as pendências aceitas, **então** a Publicação fica liberada, e nenhum aviso de aprovação é enviado.

### US-05 — QA opcional e teste manual depois da revisão (P2)
Como operadora, quero rodar a QA só quando eu quiser e receber as instruções de teste manual já com as correções da revisão.
- **Por que P2:** a QA já não bloqueia a publicação. Aqui ela só muda de gatilho e deixa de chamar atenção.
- **Teste independente:** com a revisão da execução aprovada, a aba QA aparece sem "Aguardando você", e as instruções de teste manual são geradas.
- **Cenários de aceite:**
  1. **Dado** a revisão da execução aprovada, **então** a aba QA aparece com "Iniciar QA", sem o estado "Aguardando você", e a Publicação está liberada sem QA.
  2. **Dado** a revisão da execução ainda corrigindo, **então** a aba QA não aparece, e as instruções de teste manual não são geradas.
  3. **Dado** a revisão aprovada ou as pendências aceitas, **então** a geração das instruções de teste manual começa, uma vez.

### US-06 — Trabalhos antigos seguem o fluxo antigo (P2)
Como operadora, quero terminar os trabalhos diretos que já estavam em andamento sem refazer nada.
- **Por que P2:** atende só à transição.
- **Teste independente:** num trabalho cuja sessão de execução foi aberta antes da mudança, a aba Revisão, "Revisar mesmo assim" e a regra de publicação atual continuam valendo.
- **Cenários de aceite:**
  1. **Dado** um trabalho direto cuja última sessão de execução foi aberta antes da mudança, sem ciclo de review, **então** a aba Revisão aparece com "Iniciar revisão" ou "Revisar mesmo assim", como hoje.
  2. **Dado** o mesmo trabalho, **quando** a operadora abre uma sessão de execução nova, **então** essa sessão segue o fluxo novo, e a aba Revisão some.

## 6. Requisitos funcionais

**Escolha do revisor**
- **REQ-001** (US-02): ENQUANTO o diálogo de abertura for de uma sessão da rota efetiva Execução direta, a tela DEVE mostrar o campo "Revisão da execução" com "Mesmo modelo da execução" (padrão) e "Outro modelo", que mostra Agente, Modelo e Esforço com as opções do catálogo.
- **REQ-002** (US-02): ENQUANTO o cartão de troca para Execução direta estiver pendente e puder ser decidido, a tela DEVE mostrar o mesmo campo "Revisão da execução", com "Mesmo modelo da execução" marcado.
- **REQ-003** (US-02): QUANDO a sessão de execução direta for aberta ou a troca for confirmada, o sistema DEVE gravar a escolha do revisor ligada a essa sessão, na mesma transação.
- **REQ-004** (US-02): SE o agente, o modelo ou o esforço do revisor não estiverem no catálogo, ENTÃO o sistema DEVE recusar a abertura ou a troca com a mensagem de escolha que já existe, trocando "da sessão" por "da revisão", e não gravar nada.

**Laço da revisão**
- **REQ-005** (US-01): QUANDO a sessão de execução do fluxo novo terminar um turno depois de os critérios serem aprovados, sem pergunta pendente e sem mensagem na fila, ENQUANTO a revisão da execução estiver em "implementando" ou "corrigindo", o sistema DEVE iniciar uma rodada de revisão.
- **REQ-006** (US-01): ONDE o revisor for "Mesmo modelo da execução", o sistema DEVE mandar o pedido de revisão (§7.4) à própria sessão de execução.
- **REQ-007** (US-02): ONDE o revisor for "Outro modelo", o sistema DEVE mandar o pedido de revisão a uma sessão "Revisão da execução" com o agente, o modelo e o esforço escolhidos. A sessão é aberta na primeira rodada e reaproveitada nas seguintes enquanto estiver aberta.
- **REQ-008** (US-01): QUANDO o revisor terminar a mensagem com um bloco de revisão válido (§7.3), o sistema DEVE capturar a versão do relatório, registrar a rodada com o veredito e mostrar o cartão "Revisão da execução" na conversa da sessão de execução.
- **REQ-009** (US-01): SE o bloco vier fora do formato, se o relatório não for uma versão nova ou se o veredito não for legível, ENTÃO o sistema DEVE mandar ao revisor a mensagem com o motivo (§7.4), sem registrar a rodada.
- **REQ-010** (US-01): QUANDO o veredito for "aprovada", o sistema DEVE marcar a revisão como aprovada e encerrar a sessão de execução e a sessão de revisão.
- **REQ-011** (US-03): QUANDO o veredito for "pendente", o sistema DEVE mandar à sessão de execução o pedido de correção (§7.4) e marcar a revisão como "corrigindo", sem limite de rodadas.
  - **Exceção (2026-12-26, [automação do fluxo até a PR](../automacao-do-fluxo-ate-a-pr/spec.md)):** com a automação em andamento ou pausada, vale o limite de rodadas dela: uma rodada pendente no limite deixa a revisão bloqueada, o cartão mostra "Limite de N rodadas atingido" e a operadora aceita as pendências ou orienta a correção. Sem automação, continua sem limite.
- **REQ-012** (US-03): QUANDO o veredito for "bloqueada", o sistema DEVE marcar a revisão como bloqueada e mostrar no cartão o motivo de cada critério bloqueado, "Aceitar pendências" e "Orientar correção".
- **REQ-013** (US-03): QUANDO a dona aceitar as pendências, o sistema DEVE registrar quem aceitou e quando, marcar a revisão como aceita e encerrar as duas sessões.
- **REQ-014** (US-03): QUANDO a dona orientar a correção com um texto de 1 a 2.000 caracteres, o sistema DEVE mandar o texto à sessão de execução junto com o pedido de correção e marcar a revisão como "corrigindo", na mesma transação.
- **REQ-015** (US-03): SE a revisão já tiver saído de "bloqueada", ENTÃO o sistema DEVE recusar uma nova decisão com "Essa revisão já foi decidida.". A mesma decisão repetida com a mesma chave de requisição DEVE devolver o resultado original.
- **REQ-016** (US-03): SE quem decidir não for a dona da sessão de execução com permissão de operar o trabalho, ENTÃO o sistema DEVE recusar com o erro de controle de sessão que já existe.
- **REQ-017** (US-03): ENQUANTO a revisão estiver bloqueada, a aba onde está a execução DEVE mostrar "Aguardando você".

**Etapas, publicação, QA e teste manual**
- **REQ-018** (US-04): ENQUANTO a última sessão de execução do trabalho for do fluxo novo, o sistema DEVE esconder a aba Revisão e recusar o início de um ciclo de review com "A rota direta revisa na própria execução.".
- **REQ-019** (US-04): ENQUANTO a última sessão de execução for do fluxo novo, a Publicação DEVE estar liberada só com a revisão dessa sessão aprovada ou aceita. Antes disso, DEVE mostrar "Publique depois da revisão da execução aprovada ou das pendências aceitas.".
- **REQ-020** (US-05): ENQUANTO a última sessão de execução for do fluxo novo, a aba QA DEVE aparecer só com a revisão da execução aprovada ou aceita, e o início da QA DEVE exigir essa mesma condição.
- **REQ-021** (US-05): ENQUANTO a rota direta do fluxo novo não tiver ciclo de QA, a aba QA NÃO DEVE mostrar "Aguardando você".
- **REQ-022** (US-05): QUANDO a revisão da execução do fluxo novo ficar aprovada ou aceita, o sistema DEVE pedir a geração das instruções de teste manual uma vez para essa sessão.

**Avisos**
- **REQ-023** (US-04): QUANDO a revisão da execução ficar aprovada, o sistema DEVE registrar o aviso "a revisão da execução aprovou, você pode publicar" (grupo concluídos).
- **REQ-024** (US-03): QUANDO a revisão da execução ficar bloqueada, o sistema DEVE registrar o aviso "a revisão da execução encontrou bloqueio" (grupo aguardando você), uma vez por rodada.
- **REQ-025** (US-01): QUANDO uma sessão do fluxo novo terminar a implementação, o sistema NÃO DEVE registrar o aviso "a execução direta terminou, você pode iniciar a review".

**Transição**
- **REQ-026** (US-06): ENQUANTO a última sessão de execução do trabalho não tiver escolha de revisor gravada, o sistema DEVE manter o comportamento atual: encerramento automático, aba Revisão, regra de publicação, gatilho da QA, gatilho do teste manual e o aviso da execução direta.

## 7. Regras de negócio

### 7.1 Estados da revisão da execução

| De → Para | Quem | Condição |
|---|---|---|
| (nova) → implementando | sistema | sessão de execução aberta ou troca confirmada (REQ-003) |
| implementando ou corrigindo → revisando | sistema | REQ-005 |
| revisando → aprovada | sistema | veredito "aprovada" |
| revisando → corrigindo | sistema | veredito "pendente" |
| revisando → bloqueada | sistema | veredito "bloqueada" |
| bloqueada → corrigindo | dona | "Orientar correção" |
| bloqueada → aceita | dona | "Aceitar pendências" |

"Aprovada" e "aceita" são finais. Uma sessão de execução tem no máximo uma revisão.

### 7.2 Veredito do relatório

O relatório lista cada critério do `criterios.md` aprovado como **cumprido**, **pendente** (dá para corrigir com código) ou **bloqueado** (exige decisão, ambiente ou mudança de critério). Para cada critério, ele traz a evidência (arquivo, teste ou comando) ou o motivo. O veredito sai assim:
- **bloqueada** se houver pelo menos um bloqueado;
- **pendente** se houver pelo menos um pendente e nenhum bloqueado;
- **aprovada** se todos estiverem cumpridos.

O Flow Dev lê o veredito da linha `veredito:` e as contagens das linhas da tabela. Se a linha contradiz as contagens, vale a regra acima.

Formato que o Flow Dev lê: a linha `veredito: aprovada|pendente|bloqueada` e a tabela `| Critério | Situação | Evidência ou motivo |`, com uma linha por `CA-NN` e situação `cumprido|pendente|bloqueado`.

### 7.3 Bloco e relatório

- O caminho é `docs/specs/<pasta>/revisao.md`, na mesma pasta do `criterios.md` aprovado.
- O bloco no fim da mensagem tem a cerca `flow-dev-revisao-da-execucao` e a linha `arquivo: <caminho>`.
- Cada rodada grava uma versão nova do mesmo arquivo.

### 7.4 Mensagens do Flow Dev às sessões

- **Pedido de revisão:** compare as mudanças deste trabalho (commits da branch e mudanças não commitadas) só com os critérios aprovados `<caminho>` (versão N, conteúdo anexado). Não confira regras do projeto, não corrija nada, não altere os critérios. Grave o relatório no formato de §7.2 e termine com o bloco de §7.3. Da rodada 2 em diante, acrescenta: "Confira as correções da rodada anterior em `<revisao.md>`."
- **Pedido de correção:** a revisão da rodada N marcou pendências em `<revisao.md>`. Corrija os critérios pendentes sem alterar os critérios nem o relatório, rode as verificações e resuma o que mudou. Com orientação da operadora, o texto dela vem antes, marcado como "Orientação da operadora".
- **Motivo de recusa (REQ-009):** "O relatório não foi aceito: <motivo>. Corrija e termine a mensagem com o bloco de novo." Os motivos são: formato do bloco, caminho fora da pasta dos critérios, arquivo inexistente, versão repetida e veredito ilegível.

### 7.5 Permissões

| Ação | Dona da sessão (opera o trabalho) | Membro com leitura |
|---|---|---|
| Escolher o revisor (abertura e troca) | sim | não |
| Ver o cartão e o relatório | sim | sim |
| Aceitar pendências / Orientar correção | sim | não |

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | O revisor ("outro modelo") falha ao abrir, bate o limite de uso ou é interrompido | Segue o comportamento atual das sessões: interrompida, com o motivo e a hora de liberação, retomada sozinha e "Continuar" com outro modelo. A revisão fica em "revisando" até um relatório válido. | §9 |
| B-02 | A sessão de execução é encerrada pela operadora antes de a revisão terminar | A revisão para no estado em que está, sem novas rodadas. A Publicação continua bloqueada. Uma sessão de execução nova começa uma revisão nova. | REQ-019 |
| B-03 | A operadora manda uma mensagem à sessão de execução enquanto a revisão está "revisando" | A mensagem é entregue como hoje. O fim desse turno não inicia outra rodada (REQ-005 exige "implementando" ou "corrigindo"). | REQ-005 |
| B-04 | A sessão de revisão do outro modelo foi encerrada entre rodadas | A rodada seguinte abre uma sessão de revisão nova com a mesma escolha. | REQ-007 |
| B-05 | No modo "mesmo modelo", a sessão faz uma pergunta em vez de revisar | Vale a pergunta pendente, como hoje. A rodada continua "revisando" até chegar o bloco. | REQ-009 |
| B-06 | Um trabalho tem ciclo de review antigo e uma sessão de execução nova | A sessão nova manda (REQ-018/019). O ciclo antigo continua no banco, sem aba. | REQ-026 |
| B-07 | Dois cliques em "Aceitar pendências" | Com a mesma chave, o segundo devolve o resultado original. Com outra chave, a resposta é "Essa revisão já foi decidida.". | REQ-015 |
| B-08 | O texto de "Orientar correção" está vazio ou passa de 2.000 caracteres | O botão de envio fica desabilitado. Se o pedido chegar mesmo assim, o servidor recusa com a validação de entrada atual. | REQ-014 |
| B-09 | O revisor ("mesmo modelo" ou "outro modelo") termina o turno em "revisando" sem pergunta pendente, sem mensagem na fila e sem o bloco da revisão depois do último pedido | O Flow Dev manda uma única vez, por turno, o motivo de recusa de "formato do bloco" (§7.4) e registra `execution_review.report_refused`. A rodada continua "revisando". Pergunta pendente (B-05) continua esperando. | REQ-009 |
| B-10 | No modo "outro modelo", a sessão de revisão da rodada atual terminou (encerrada) com a revisão "revisando", ou a abertura da sessão da rodada falhou | O próximo ciclo abre uma sessão nova com a mesma escolha e o pedido da rodada atual, como em B-04. Sessão só interrompida continua esperando (B-01). | REQ-007 |

## 9. Comportamento que não muda

- QUANDO a rota for PRD ou Tech Spec, o sistema DEVE CONTINUAR A usar a etapa Revisão, a regra de publicação com a revisão aceita, a QA depois da revisão e os avisos atuais.
- QUANDO uma sessão da rota direta abrir, o sistema DEVE CONTINUAR A pedir os critérios e a esperar a aprovação deles antes de implementar.
- QUANDO uma QA com correção terminar, o sistema DEVE CONTINUAR A pedir a geração das instruções de teste manual de novo.
- QUANDO uma sessão falhar, for interrompida ou bater o limite de uso, o sistema DEVE CONTINUAR A seguir as regras atuais de retomada e de aviso (EV-13, EV-20, EV-21).
- QUANDO a troca de rota for confirmada, o sistema DEVE CONTINUAR A aplicar o modelo e o esforço escolhidos para a própria sessão.
- QUANDO um trabalho tiver só sessões de execução abertas antes da mudança, o sistema DEVE CONTINUAR A tratá-lo como hoje (REQ-026).

## 10. Requisitos não funcionais

- **NFR-01** (latência do laço): o pedido de revisão, o de correção e o encerramento saem no máximo um ciclo do worker de sessões depois do evento que os dispara.
- **NFR-02** (custo): no modo "mesmo modelo", a revisão não abre sessão nova.
- **NFR-03** (autorização): as ações do cartão são autorizadas no servidor, junto dos dados, com a mesma checagem das decisões de critérios.

## 11. Premissas e dependências

- **P-01:** o "plano de execução direta" da Issue é o `criterios.md` aprovado (critérios, testes previstos e fora do escopo). A rota direta não tem outro artefato de plano.
- **P-02:** a regra do turno terminado depois da aprovação dos critérios é a mesma do encerramento automático de hoje. Ela basta para saber que a implementação acabou.
- **P-03:** a conta do revisor de outro agente segue a mesma regra de conta por trabalho das sessões automáticas de revisão (Issue #6).
- **P-04:** a migration nova é a 0070 (a última é a 0069).

---

# Parte 2 — Técnica

## 12. Visão geral da solução

O fluxo novo é marcado por um registro de revisão da execução, criado junto com a sessão de execução e guardando a escolha do revisor (DEC-01, DEC-04).

Um passo novo do worker, `ExecutionReviewStep`, roda ao lado do `DirectExecutionFinishStep`. O passo antigo passa a ignorar as sessões que têm esse registro. A cada ciclo, o passo novo:
- encontra as sessões de execução que terminaram um turno elegível (a condição de hoje, REQ-005) e manda o pedido de revisão à mesma sessão ou à sessão do revisor;
- lê os blocos de revisão que chegaram, valida o relatório e registra a rodada;
- avança o estado: manda o pedido de correção ou encerra as sessões (DEC-02).

O cartão segue o molde do cartão de critérios: bloco no texto, captura da versão do arquivo e ações autorizadas (DEC-03).

As regras de publicação, de QA, de teste manual, das abas e de avisos ganham um ramo "fluxo novo", decidido pela última sessão de execução do trabalho.

```mermaid
flowchart LR
  A[Critérios aprovados] --> B[Implementando]
  B -->|turno termina| C[Revisando]
  C -->|aprovada| D[Aprovada: encerra sessões, teste manual, EV-23]
  C -->|pendente| E[Corrigindo]
  E -->|turno termina| C
  C -->|bloqueada| F[Bloqueada: EV-24]
  F -->|Orientar correção| E
  F -->|Aceitar pendências| G[Aceita: encerra sessões, teste manual]
```

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| `executionReviewRules` | estados, transições e veredito (§7.1, §7.2), funções puras | `packages/api/src/application/services/execution-review/` | Novo |
| `executionReviewBlock` / `executionReviewReport` | ler o bloco e o relatório (§7.3) | idem | Novo |
| `executionReviewPrompts` | mensagens de §7.4 | idem | Novo |
| `ExecutionReviewStep` | o laço no worker (REQ-005 a REQ-012) | idem | Novo |
| `ExecutionReviewService` | ações da dona: aceitar e orientar (REQ-013 a REQ-016) | idem | Novo |
| `ExecutionReviewDao` + Drizzle | registro, rodadas e sessões elegíveis | `application/database/dao/`, `infra/database/dao/execution-review/` | Novo |
| `DrizzleDirectExecutionFinishDao` | ignorar sessões com registro de revisão | `infra/database/dao/terminal/` | Alterado |
| Abertura da sessão / `routeSwitchService` | gravar a escolha do revisor (REQ-003/004) | `application/services/terminal/` | Alterado |
| `publicationRules` / `PublicationStageLoader` | motivo `execution_review_pending` (REQ-019) | `application/services/publication/` | Alterado |
| `qaStartChecks` / `qaCycleService` | condição da QA no fluxo novo (REQ-020) | `application/services/review/` | Alterado |
| Início do ciclo de review | recusar no fluxo novo (REQ-018) | `reviewCycleService.ts` | Alterado |
| `drizzleManualTestTriggerDao` | gatilho do fluxo novo (REQ-022) | `infra/database/dao/` | Alterado |
| Catálogo e pontos de aviso | EV-23, EV-24, EV-09 fora do fluxo novo | `application/services/notifications/` | Alterado |
| Router tRPC `tasks.executionReview` | leitura e ações | `packages/api` routers | Novo |
| `ExecutionReviewCard` | cartão na conversa | `apps/web/.../assigned-work/components/` | Novo |
| `ReviewerChoiceField` | campo "Revisão da execução" | idem, usado em `TerminalLaunchDialog` e `RouteSwitchCard` | Novo |
| `OperatorStages`, `reviewModel` | abas no fluxo novo (REQ-017/018/020/021) | `apps/web/.../assigned-work/` | Alterado |
| `useExecutionFlow`, `executionReviewModel` | decide o fluxo novo e o estado da aba de execução | `apps/web/.../assigned-work/hooks/` e `apps/web/.../assigned-work/` | Novo |

## 14. Modelo de dados

Migration **0070** (`execution_reviews`):

- **`task_execution_reviews`**: uma linha por sessão de execução do fluxo novo.
  - `id`, `task_id`;
  - `execution_session_id` (único, FK sessões, cascade);
  - `reviewer_mode` (`same`|`other`); `reviewer_agent`, `reviewer_model`, `reviewer_effort`, nulos quando `same` (CHECK);
  - `reviewer_session_id` (FK sessões, nulo até a primeira rodada no modo `other`);
  - `state` (`implementing`|`reviewing`|`fixing`|`blocked`|`approved`|`accepted`), `round` (≥ 0);
  - `decided_by_user_id`, `decided_at`, `decision_request_key`, `guidance` (1–2.000 caracteres, só em orientação);
  - `created_at`, `updated_at`.
  - CHECK de decisão no mesmo molde de `task_acceptance_criteria`.
- **`task_execution_review_rounds`**: `id`, `review_id` (FK cascade), `round`, `criteria_id` (FK critérios aprovados), `report_artifact_id`, `report_version`, `verdict` (`approved`|`pending`|`blocked`), `fulfilled`, `pending`, `blocked` (contagens ≥ 0), `recorded_at`. Índice único em (`review_id`, `round`).
- **`task_terminal_sessions.purpose`**: ganha `execution_review` no CHECK e em `SESSION_PURPOSES`.

Dados existentes: nenhuma linha é criada para sessões antigas. A ausência do registro é o que marca o fluxo antigo (DEC-04).

## 15. Interfaces e contratos

```ts
// packages/api/src/schemas/terminal.ts — abertura da rota e troca
const reviewerChoice = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("same") }).strict(),
  z.object({ mode: z.literal("other"), choice: agentChoiceSchema }).strict(),
]);
// route: { kind: "route", choice?, reviewer?: reviewerChoice }  (padrão { mode: "same" })
// routeSwitch.decide: { ..., reviewer?: reviewerChoice }

// tasks.executionReview.get({ projectId, taskId }) →
type ExecutionReviewView = {
  sessionId: string; state: "implementing" | "reviewing" | "fixing" | "blocked" | "approved" | "accepted";
  reviewer: { mode: "same" } | { mode: "other"; agent: string; model: string; effort: string | null };
  rounds: { round: number; verdict: "approved" | "pending" | "blocked"; fulfilled: number; pending: number; blocked: number; reportArtifactId: string; reportVersion: number; blockedReasons: { id: string; reason: string }[] }[];
  decision: { kind: "accepted" | "guided"; by: string; at: string } | null;
  actions: ("accept" | "guide")[];
} | null;  // null = fluxo antigo

// tasks.executionReview.accept({ projectId, taskId, sessionId, requestKey })
// tasks.executionReview.guide({ projectId, taskId, sessionId, requestKey, guidance: string(1..2000) })
// Erros: FORBIDDEN (controle de sessão), CONFLICT "Essa revisão já foi decidida.", NOT_FOUND.
```

Publicação: `PublicationBlockReason` ganha `execution_review_pending`. Início de ciclo de review: novo `TaskError("review_direct_in_execution")`. Avisos: `EV-23` e `EV-24` no catálogo.

## 16. Fluxos principais

**Rodada (modo `other`):**
1. O passo encontra a revisão em `implementing` ou `fixing` e a sessão de execução elegível (REQ-005).
2. Na mesma transação, muda para `reviewing`, soma 1 à rodada e enfileira o pedido de revisão para `reviewer_session_id`. Se essa sessão não existir ou estiver encerrada, abre uma sessão `execution_review` com a escolha gravada e o pedido como prompt inicial.
3. O texto do revisor chega com o bloco. O passo valida o caminho e o arquivo, captura a versão e calcula o veredito (§7.2). Em uma transação, grava a rodada, muda o estado e enfileira a correção ou pede o encerramento das duas sessões.
4. O aviso EV-23 ou EV-24 é gravado pelo registrador atual, com a ocorrência `<review_id>:<round>`.

**Decisão da dona:** o router valida a entrada → `ExecutionReviewService` confere o controle de sessão e o estado `blocked` → em uma transação, grava a decisão e enfileira a orientação (ou pede o encerramento). A chave de requisição torna a decisão idempotente.

## 17. Decisões técnicas

### DEC-01 — Registro próprio, sem ciclo de review
- **Decisão:** duas tabelas novas (revisão e rodadas) ligadas à sessão de execução.
- **Alternativas consideradas:**
  - reaproveitar `task_review_cycles` com uma rodada: herdaria `etapa.md`, lotes, `CaveatsAutoFix`, o "Aceitar" obrigatório e o índice de um ciclo não final por trabalho, que conflita com a QA. É o acoplamento que a Issue quer tirar;
  - só a mensagem final: a tela e a Publicação não teriam estado para ler.
- **Consequências:** o motor da Revisão completa continua intocado. O laço novo é pequeno, mas repete algumas ideias do motor (rodada, captura do relatório).

### DEC-02 — Passo de worker próprio
- **Decisão:** `ExecutionReviewStep` roda no tick do worker de sessões. O `DirectExecutionFinishStep` ignora as sessões do fluxo novo.
- **Alternativas consideradas:**
  - pôr o laço no `ReviewCycleStep`: misturaria dois contratos de estado;
  - instrução única "implemente, revise e corrija" no prompt: não daria ao Flow Dev o estado para a Publicação, nem o modo "outro modelo".
- **Consequências:** o laço fica testável como regra pura mais um DAO, e o encerramento antigo continua servindo aos trabalhos antigos.

### DEC-03 — Relatório em arquivo e bloco no texto
- **Decisão:** `revisao.md` ao lado de `criterios.md`, sinalizado por um bloco com cerca própria, lido pelo mesmo caminho do bloco de critérios (captura de artefato e `SessionRecorder.text`).
- **Alternativas consideradas:** `etapa.md` da Revisão, que é o formato do motor recusado na DEC-01; veredito só no bloco, que deixaria o relatório e o estado divergirem.
- **Consequências:** o histórico de rodadas são as versões do arquivo. O veredito é recalculado das linhas (§7.2), e a IA não consegue aprovar com pendências.

### DEC-04 — Corte pela sessão de execução
- **Decisão:** o fluxo novo vale quando a última sessão de execução (`purpose = route` na rota efetiva direta) tem registro em `task_execution_reviews`.
- **Alternativas consideradas:** corte só pelos trabalhos com ciclo de review, que deixaria execuções antigas sem ciclo sem forma de publicar (recusado pela operadora); data de corte global, que é frágil com sessões abertas perto do deploy.
- **Consequências:** nenhuma migração de dados, e o rollback é seguro (§20).

## 18. Segurança, privacidade e permissões

As ações `accept` e `guide` usam a mesma checagem de controle de sessão das decisões de critérios (REQ-016), no serviço. A leitura segue o acesso ao trabalho que já existe. A orientação da operadora vai como mensagem `user` da sessão, sem expor dados novos. O revisor tem a instrução de não alterar arquivos, sem bloqueio técnico (risco em §21).

## 19. Observabilidade

O passo registra `execution_review.round_started`, `round_recorded` (com o veredito e as contagens), `report_refused` (com o motivo), `blocked`, `approved`, `accepted` e `guided`, no `SessionLog`, com `taskId`, `sessionId`, `reviewId` e `round`.

## 20. Migração, rollout e reversão

- A 0070 só cria tabelas e amplia um CHECK. Deploy: migration, depois API, worker e web juntos.
- **Rollback:** reverter o código deixa as tabelas sem uso. As sessões do fluxo novo voltam ao fluxo antigo, com encerramento automático, aba Revisão e publicação pela revisão aceita, porque nada antigo foi apagado. O rollback da migration só pode rodar sem sessões `execution_review` abertas.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Laço infinito (o revisor nunca aprova, a execução nunca cumpre) | média | custo de tokens | estado "bloqueada", a operadora pode encerrar a sessão (B-02); S-1 |
| O revisor altera código apesar da instrução | baixa | correções sem passar pela execução | instrução explícita; a rodada seguinte confere de novo |
| Um turno que termina com pergunta em texto vira "implementação concluída" | média | revisão cedo; a pendência volta como correção | é a mesma premissa do encerramento de hoje (P-02) |
| Merge com mudanças de outras Issues nas regras de publicação e de QA | média | regressão nas rotas com spec | testes de "não muda" (V-10) |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

Base: skill `software-testing`. Vitest na API e na web, Postgres descartável da `test:integration` e Playwright com o runtime roteirizado (`FLOW_DEV_SESSION_FAKE_SCRIPT`) e o GitHub falso (`e2e-environment`).

- **Regras puras** (transições, veredito, bloco, relatório, prompts): oráculo tirado de §7, sem dublês.
- **DAO e serviços** com Postgres real: o risco está nos CHECKs, no índice único, na transação "rodada + estado + mensagem" e na condição de sessão elegível.
- **Worker:** `ExecutionReviewStep` com o banco real e o runtime roteirizado no lugar do agente.
- **Web:** componentes com o cliente tRPC dublê, só a renderização e as ações.
- **E2E:** uma jornada crítica (V-12).
- **Sem prova automática:** se um agente real segue o formato do relatório e marca "bloqueado" com critério, e se o revisor real deixa de alterar código.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | §7.1, §7.2, REQ-010–012 | transição proibida aceita; veredito "aprovada" com pendência; laço que para sozinho | regra pura | todas as transições válidas e inválidas; veredito por contagem; linha contraditória |
| V-02 | §7.3, REQ-008/009, B-05 | bloco fora da pasta aceito; versão repetida registrada | regra pura + captura com Postgres real | bloco válido; caminho errado; arquivo inexistente; versão igual; veredito ilegível |
| V-03 | §7.4, REQ-006/007/011/014 | pedido sem o caminho/versão dos critérios; correção sem a orientação | regra pura | revisão rodada 1 e 2+; correção com e sem orientação |
| V-04 | REQ-001–004, US-02 (cen. 1, 3, 4) | escolha não gravada ou gravada fora da transação; modelo fora do catálogo aceito | serviço de abertura e troca + Postgres real | `same` padrão; `other` válido; modelo removido recusa sem gravar; troca grava |
| V-05 | REQ-005, B-03, US-01 (cen. 3) | revisão pedida antes dos critérios ou durante "revisando" | DAO de elegíveis + Postgres real | antes da aprovação; com pergunta pendente; com mensagem na fila; em "revisando" |
| V-06 | US-01 (cen. 1–2), US-03 (cen. 1), REQ-006, REQ-010, REQ-011, NFR-01, NFR-02, B-02 | modo `same` abre sessão; aprovada não encerra; pedido atrasado um tick; laço segue com a execução encerrada | `ExecutionReviewStep` + Postgres + runtime roteirizado | pendente → correção → aprovada, cada passo no tick seguinte ao evento; encerra a execução; sem sessão nova; execução encerrada pela operadora para o laço |
| V-07 | US-02 (cen. 2), REQ-007, B-01, B-04 | revisor não aberto; sessão nova a cada rodada; falha trava o laço | idem | abre na rodada 1; reaproveita na 2; reabre se encerrada; interrupção mantém "revisando" |
| V-08 | US-03 (cen. 2–4), REQ-012–017, B-07, B-08, NFR-03 | leitora decide; decisão dupla; orientação fora da transação | `ExecutionReviewService` + router + Postgres real | aceitar; orientar; repetir com a mesma chave; outra chave CONFLICT; FORBIDDEN; texto vazio e 2.001 |
| V-09 | US-04, US-05, REQ-018–022 | fluxo novo publica sem revisão; QA liberada cedo; teste manual gerado na correção | regras de publicação e QA + DAO de gatilho + Postgres real | bloqueio e liberação por estado; início de review recusado; QA só com aprovada/aceita; gatilho uma vez |
| V-10 | REQ-026, §9, US-06, B-06 | trabalho antigo perde a aba Revisão ou o encerramento automático; PRD/Tech Spec afetados | mesmos testes de V-09 + `DirectExecutionFinishDao` | sessão antiga encerra como hoje; publicação antiga exige aceite; sessão nova num trabalho antigo; rota Tech Spec intacta |
| V-11 | REQ-023–025 | EV-09 no fluxo novo; EV-24 repetido na mesma rodada | registrador de avisos + Postgres real | aprovada → EV-23; bloqueada → EV-24 uma vez por rodada; sem EV-09 |
| V-12 | US-01, US-03 (cen. 1), US-04 (cen. 2) ponta a ponta | as partes não se conectam na tela | Playwright + API + banco e2e + runtime roteirizado | abre com outro modelo → critérios aprovados → rodada 1 pendente → correção → rodada 2 aprovada → cartão "Aprovada" → Publicação liberada, sem aba Revisão |
| V-13 | REQ-001/002/017/021, US-03 (cen. 2), US-05 (cen. 1) | campo ausente na troca; cartão sem ações; aba QA "Aguardando você" | componentes web com cliente dublê | campo no diálogo e no cartão de troca; cartão em cada estado; leitora sem ações; abas por estado |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes.
- `pnpm --dir apps/web test`, `pnpm typecheck` e `pnpm lint` verdes.
- `pnpm --dir apps/web e2e:prepare` seguido do spec da V-12. O `direct-execution-review.spec.ts` atual é reescrito para a jornada nova.
- `pnpm build` verde, porque mudam telas e o worker.
- A migration 0070 está registrada no journal e aplicada pela suíte de integração.
- Nenhum `[PRECISA ESCLARECER]` na spec, e a spec atualizada com o que mudar na implementação.

---

## Questões em aberto

Nenhuma.

## Sugestões fora do escopo

- **S-1:** um teto opcional de rodadas, ou a detecção de "mesmas pendências duas vezes", para virar "bloqueada" sozinho. Limita o custo do laço sem limite.
- **S-2:** atualizar `flow-dev-spec-execution-compozy.md:39`, que ainda descreve Review → QA para todas as rotas.
- **S-3:** rodar a revisão da execução de novo depois de uma QA com correção, para a Publicação refletir as correções da QA.

## Histórico

- 2026-12-16: spec criada a partir da Issue #50, com as decisões da operadora tomadas em 4 rodadas de perguntas.
- 2026-12-17: revisão 001, lote 2: acrescentados B-09 (turno do revisor sem bloco e sem pergunta é recusado por formato, uma vez por turno) e B-10 (sessão de revisão encerrada no meio da rodada, ou abertura que falhou, reabre com a mesma escolha), decididos pela operadora.
- 2026-12-17: revisão 001, lote 3: §7.2 passa a fixar o formato do relatório que o Flow Dev lê (`veredito:` e tabela `Critério | Situação | Evidência ou motivo`); §13 troca as abas alteradas por `OperatorStages` e `reviewModel` e acrescenta `useExecutionFlow` e `executionReviewModel` como novos.
