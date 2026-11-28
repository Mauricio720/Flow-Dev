# Spec: Critérios aprovados, revisão e escolha de modelo na execução direta

> **Status:** Em revisão · **Data:** 2026-11-27 · **Nível:** L3 spec-first (Issue #22)
> **Contexto lido:** specs #9 (`revisao-automatica-da-feature`), #14 (`troca-para-execucao-direta`) e #20 (`publicacao-com-commits-e-pr`); `terminalPromptCopy.ts`, `routeSwitchBlock.ts`, `application/services/review/*`, `drizzle/0053` e `0055`, `sessionPurpose.ts`, `sessionAgentCatalog.ts`, `agentSdkQueryOptions.ts`, `codexThreadOptions.ts`; tipos do SDK do Claude 0.3.330 (`setModel`, `applyFlagSettings`) e `TurnStartParams` do Codex; `LaunchChoiceSection.tsx`, `RouteSwitchCard.tsx`, `useReviewTab.ts`; skills spec-conformance e direct-executor.

## Resumo para revisão

- **O que muda:**
  - Na rota Execução direta, antes de codar, a sessão grava `criterios.md` com os critérios de aceite e os testes previstos e para. A operadora aprova ou pede ajuste num cartão da conversa, e só depois a sessão implementa.
  - A etapa **Revisão** passa a valer na rota direta, com o mesmo ciclo da Issue #9. A revisão confere a implementação contra a Issue, os critérios aprovados e as regras do projeto.
  - A publicação da rota direta passa a exigir uma revisão aprovada.
  - No cartão de troca PRD/Tech Spec → Execução direta, a operadora escolhe o modelo e o esforço com que a mesma sessão continua.
- **Por quê:** a rota direta acaba quando a sessão para, sem revisão e sem um "pronto" que alguém possa conferir.
- **Decisões principais:**
  - os critérios usam o mesmo mecanismo da troca de rota: um bloco no texto da IA e um cartão do Flow Dev (DEC-01);
  - a aprovação fica presa à versão capturada do arquivo (DEC-02);
  - a revisão reaproveita o ciclo, e um campo "base" diz contra o que ela revisa (DEC-03);
  - a troca de modelo é aplicada à sessão viva (DEC-04).
- **Riscos principais:**
  - a IA pode ignorar a instrução e implementar sem parar (mitigação: o "pronto" da revisão passa a depender dos critérios aprovados, e sem eles só há "Revisar mesmo assim");
  - trocar o modelo descarta o cache do prompt anterior.
- **Como vamos verificar:** testes das regras puras (bloco, estados, base da revisão e prompts), testes de serviço com Postgres real e runtime roteirizado, testes dos componentes e uma jornada e2e (critérios → aprovação → revisão aprovada).
- **Pendências:** nenhuma. A spec #20 precisa de um ajuste na US-02 (§11, D-02).

---

# Parte 1 — Produto

## 1. Contexto e problema

Depois do planejamento, a rota Execução direta abre uma sessão que implementa direto. A outra forma de chegar a ela é a troca: uma sessão PRD ou Tech Spec conclui que o trabalho é simples, e a operadora confirma no cartão. Nos dois caminhos falta o mesmo:

- **Sem revisão:** a etapa Revisão existe só para PRD e Tech Spec, porque confere a spec e as tarefas, que a rota direta não tem.
- **Sem base de teste:** ninguém escreve o que conta como pronto. A sessão decide sozinha o que testar e quando terminou.
- **Modelo fixo na troca:** a sessão trocada segue com o modelo e o esforço escolhidos para escrever a spec, que podem não servir para implementar. Quando a rota direta é aberta pelo diálogo de abertura, a operadora já escolhe agente, modelo e esforço, e isso não muda.

## 2. Usuários e papéis

- **Pessoa operadora** (dona do trabalho e da sessão): aprova ou ajusta os critérios, escolhe o modelo e o esforço na troca e conduz a revisão.
- **Membro com leitura do projeto:** vê os cartões e a etapa, sem ações.

## 3. Objetivos

- Toda implementação da rota direta começa de critérios de aceite aprovados pela operadora.
- A rota direta tem a mesma etapa Revisão das outras rotas, com os critérios como contrato.
- Na troca de rota, o modelo e o esforço da implementação podem ser escolhidos antes de ela começar.

## 4. Fora de escopo

- **Trocar de agente (Claude Code ↔ Codex) na troca de rota:** a mesma sessão não muda de agente. Quem quiser outro agente abre uma sessão nova da rota.
- **Rever critérios já aprovados:** valem até um novo planejamento. Isso evita que a base da revisão mude no meio do caminho.
- **Mudar a skill spec-conformance, a escala de vereditos ou o ciclo de revisão** (estados, rodadas, ações): reaproveitamos tudo isso como está.
- **Validar o conteúdo dos critérios:** o Flow Dev confere o caminho e se o arquivo existe. A qualidade dos critérios é julgada pela operadora no cartão.
- **Escolher modelo ou esforço no meio de uma sessão fora da troca de rota.**

## 5. Histórias de usuário

### US-01 — Aprovar os critérios antes da implementação (P1)
Como pessoa operadora, quero aprovar o que conta como pronto antes de a sessão direta codar, para que a implementação e a revisão tenham um contrato.
- **Por que P1:** pedido central da Issue: uma base para testar a rota direta.
- **Teste independente:** numa sessão direta, o bloco de critérios mostra o cartão, e "Aprovar critérios" manda a sessão implementar.
- **Cenários de aceite:**
  1. **Dado** o trabalho da Issue #42 com rota aprovada Execução direta, **quando** a operadora inicia a sessão, **então** a sessão grava `docs/specs/login-sem-senha/criterios.md`, para, e a conversa mostra o cartão "Critérios de aceite" com o conteúdo, "Aprovar critérios" e "Pedir ajuste".
  2. **Dado** esse cartão, **quando** ela clica "Pedir ajuste", escreve "inclua o caso de e-mail inválido" e envia, **então** o cartão mostra "Ajuste pedido por Ana em 27/11 14:05", e a sessão recebe o texto, grava o arquivo de novo e mostra um cartão novo.
  3. **Dado** o cartão novo, **quando** ela aprova, **então** o cartão mostra "Aprovados por Ana em 27/11 14:10", e a sessão implementa.
  4. **Dado** que a sessão terminou antes da decisão, **então** o cartão mostra "Proposta expirada: a sessão terminou antes da decisão." e não tem ações.

### US-02 — Escolher modelo e esforço na troca de rota (P1)
Como pessoa operadora, quero escolher o modelo e o esforço ao confirmar a troca para execução direta, para implementar com um modelo diferente do que escreveu a spec.
- **Por que P1:** é uma restrição da Issue.
- **Teste independente:** confirmar com Sonnet · Alto faz o próximo turno da mesma sessão rodar com Sonnet · Alto.
- **Cenários de aceite:**
  1. **Dado** uma sessão Claude Code · Opus · Máximo com o cartão de troca pendente, **quando** a operadora o abre, **então** vê Modelo = Opus e Esforço = Máximo já marcados e o agente fixo em "Claude Code".
  2. **Dado** esse cartão, **quando** ela escolhe Sonnet · Alto e clica "Trocar", **então** a mesma sessão continua com Sonnet · Alto, e o histórico de sessões mostra "PRD → Execução direta · Opus · Máximo → Sonnet · Alto".
  3. **Dado** uma sessão Codex cujo modelo escolhido saiu do catálogo, **quando** ela confirma, **então** recebe "O modelo X não está mais disponível no Codex. Troque o modelo da sessão." e a proposta continua pendente.
  4. **Dado** a troca confirmada, **então** a sessão grava os critérios e para no cartão da US-01 antes de implementar.

### US-03 — Revisar a execução direta (P1)
Como pessoa operadora, quero rodar a revisão automática na rota direta, para que ela tenha pelo menos uma revisão antes de publicar.
- **Por que P1:** é uma restrição da Issue.
- **Teste independente:** com critérios aprovados, "Iniciar revisão" abre a sessão de revisão com o prompt da rota direta.
- **Cenários de aceite:**
  1. **Dado** uma rota direta com critérios aprovados e a sessão aguardando mensagem, **quando** a operadora abre a aba Revisão, **então** vê "Revisa contra: Issue #42 e critérios em docs/specs/login-sem-senha/criterios.md", Revisão e Execução com a escolha lembrada e "Iniciar revisão" habilitado.
  2. **Dado** que ela iniciou, **quando** a revisão grava `etapa: execute`, **então** o ciclo segue como nas outras rotas (Executando, rodada 2…), até Aprovada.
  3. **Dado** a revisão aprovada, **então** a Publicação da rota direta fica liberada; antes disso, fica bloqueada com "Publique depois de uma revisão aprovada".

### US-04 — Revisar um trabalho direto sem critérios (P2)
Como pessoa operadora, quero revisar um trabalho direto feito antes desta mudança, para não precisar refazê-lo só para gravar critérios.
- **Por que P2:** atende só aos trabalhos já existentes e a sessões que não pararam nos critérios.
- **Teste independente:** sem critérios aprovados, "Revisar mesmo assim" abre um ciclo com base "Issue".
- **Cenários de aceite:**
  1. **Dado** uma rota direta sem critérios aprovados e com uma sessão, **quando** ela abre a aba Revisão, **então** vê "Sem critérios aprovados neste trabalho.", "Iniciar revisão" desabilitado e "Revisar mesmo assim".
  2. **Dado** esse estado, **quando** ela confirma "Revisar mesmo assim", **então** o ciclo abre, e o relatório fica em `docs/specs/issue-42/reviews/`, marcado como sem critérios.
  3. **Dado** uma rota direta sem nenhuma sessão, **então** a aba Revisão não aparece.

## 6. Requisitos funcionais

**Critérios de aceite**
- **REQ-001** (US-01): QUANDO uma sessão da rota direta for aberta e o trabalho não tiver critérios aprovados, o sistema DEVE abrir a sessão com a instrução de gravar os critérios e parar (§7.5).
- **REQ-002** (US-01): QUANDO uma sessão da rota direta for aberta e o trabalho já tiver critérios aprovados, o sistema DEVE abrir a sessão com a instrução de implementar cumprindo esses critérios, sem gravar outros.
- **REQ-003** (US-01): QUANDO a IA terminar uma mensagem com um bloco de critérios válido e a RN-03 for cumprida, o sistema DEVE capturar a versão atual do arquivo e mostrar na conversa o cartão com essa versão.
- **REQ-004** (US-01): SE o bloco vier fora do formato, se o arquivo não existir ou se a RN-03 não for cumprida, ENTÃO o sistema DEVE descartar a proposta sem mostrar cartão e mandar à sessão a mensagem com o motivo (§7.5).
- **REQ-005** (US-01): SE a sessão repetir o bloco enquanto houver um cartão pendente nela, ENTÃO o sistema DEVE manter só o cartão pendente, sem mandar mensagem.
- **REQ-006** (US-01): QUANDO a dona da sessão aprovar, o sistema DEVE registrar quem aprovou, quando e qual versão, e mandar à sessão a mensagem de aprovação na mesma transação.
- **REQ-007** (US-01): QUANDO a dona pedir ajuste com um texto de 1 a 2.000 caracteres, o sistema DEVE registrar o pedido com o texto e mandar à sessão a mensagem de ajuste na mesma transação.
- **REQ-008** (US-01): SE a versão decidida não for a última capturada do arquivo naquela sessão, ENTÃO o sistema DEVE recusar com "Os critérios mudaram. Confira a versão nova." sem mudar o cartão.
- **REQ-009** (US-01): SE uma proposta já decidida receber outra decisão, ENTÃO o sistema DEVE recusar com "Esses critérios já foram decididos.". A mesma decisão repetida com a mesma chave de requisição DEVE devolver o resultado original.
- **REQ-010** (US-01): ENQUANTO a sessão estiver encerrada ou tiver falhado ao abrir, o sistema DEVE mostrar a proposta pendente como expirada, sem ações.
- **REQ-011** (US-01): SE quem decidir não for a dona da sessão com permissão de operar o trabalho, ENTÃO o sistema DEVE recusar com o erro de controle de sessão que já existe.

**Troca de rota com modelo e esforço**
- **REQ-012** (US-02): ENQUANTO o cartão de troca estiver pendente e puder ser decidido, a tela DEVE mostrar Modelo e Esforço com as opções do agente da sessão e o valor atual dela marcado.
- **REQ-013** (US-02): QUANDO a troca for confirmada com modelo e esforço, o sistema DEVE validá-los no catálogo do agente da sessão, gravá-los como a escolha da sessão e aplicá-los a partir do turno que leva a mensagem de confirmação, inclusive quando a sessão interrompida for retomada.
- **REQ-014** (US-02): SE a escolha for inválida ou o modelo tiver saído do catálogo, ENTÃO o sistema DEVE recusar com a mensagem de escolha que já existe e manter a proposta pendente.
- **REQ-015** (US-02): O histórico de sessões DEVE mostrar a escolha anterior e a nova na sessão trocada quando forem diferentes.
- **REQ-016** (US-02): QUANDO a troca for confirmada, o sistema DEVE mandar à sessão a instrução de gravar os critérios e parar (REQ-001), e não a de implementar direto.

**Revisão**
- **REQ-017** (US-03): ENQUANTO a rota efetiva for Execução direta e o trabalho tiver pelo menos uma sessão da rota, o sistema DEVE mostrar a aba Revisão.
- **REQ-018** (US-03): QUANDO a revisão for iniciada numa rota direta com critérios aprovados, o sistema DEVE criar o ciclo com base "critérios", na pasta dos critérios, e abrir a revisão com o prompt da rota direta (§7.5).
- **REQ-019** (US-04): SE não houver critérios aprovados, ENTÃO o sistema DEVE recusar o início, a menos que a operadora confirme "Revisar mesmo assim". Nesse caso, o ciclo nasce com base "Issue" na pasta `docs/specs/issue-<N>/`.
- **REQ-020** (US-03): ENQUANTO a rota for direta, o ciclo DEVE seguir os estados, ações e transições da revisão automática, sem a contagem de tarefas, e a execução DEVE receber a instrução de não alterar os critérios.
- **REQ-021** (US-03): A Publicação da rota direta DEVE ser liberada pela mesma regra das rotas PRD e Tech Spec: último ciclo Aprovada ou com Ressalvas aceitas.

## 7. Regras de negócio

### 7.1 Critérios

- **RN-01 — Arquivo:** `docs/specs/<pasta>/criterios.md`, em que `<pasta>` é um único segmento `[a-z0-9-]{1,60}` escolhido pela IA. A instrução pede três seções:
  - "Critérios de aceite": CA-01, CA-02…, cada um verificável e ligado a uma parte da Issue;
  - "Testes previstos": um teste por linha, com o CA que cobre;
  - "Fora do escopo".
- **RN-02 — Estados da proposta:**

  | Estado | Como chega | Ações |
  |---|---|---|
  | Pendente | proposta aceita | Aprovar critérios · Pedir ajuste |
  | Aprovada | "Aprovar critérios" | nenhuma (final) |
  | Ajuste pedido | "Pedir ajuste" | nenhuma (final; a sessão propõe de novo) |
  | Expirada | pendente com a sessão encerrada ou com falha ao abrir (estado calculado) | nenhuma |

  Há no máximo uma proposta pendente por sessão e uma aprovada por decisão de planejamento.
- **RN-03 — Quando o sistema aceita a proposta:** todas as condições abaixo valem:
  - a sessão é da rota e está ativa;
  - a rota efetiva é Execução direta, porque foi aprovada assim ou porque a troca foi confirmada nesta sessão;
  - não existe critério aprovado para a decisão vigente;
  - o arquivo existe e segue a RN-01.
- **RN-04 — Validade:** os critérios aprovados valem para todas as sessões da rota até um novo planejamento. Depois do replan, o trabalho volta a não ter critérios.
- **RN-05 — Permissão:** só a dona da sessão, com permissão de operar o trabalho, decide. É a regra da troca de rota (RN-06 da spec #14).

### 7.2 Revisão na rota direta

- **RN-06 — Base da revisão:** ela é gravada no ciclo e nunca muda nele.

  | Rota efetiva | Situação | Base | Pasta |
  |---|---|---|---|
  | PRD ou Tech Spec | conjunto de tarefas (como hoje) | tarefas | pasta do `_tasks.md` |
  | Execução direta | critérios aprovados | critérios | pasta dos critérios |
  | Execução direta | sem critérios, com "Revisar mesmo assim" | Issue | `docs/specs/issue-<N>/` |

- **RN-07 — Início na rota direta:** "Iniciar revisão" fica habilitado com critérios aprovados. Sem eles, só "Revisar mesmo assim", com confirmação. As demais checagens de início continuam como estão: ciclo ativo, sessões abertas (com a confirmação da Q-01 da spec #9), escolhas válidas e serviço rodando.
- **RN-08 — Publicação:** na rota direta, a regra é a mesma das outras rotas (REQ-021). Isso substitui a US-02 da spec #20.

### 7.3 Escolha na troca

- **RN-09:** o agente não muda. Modelo e esforço vêm do catálogo desse agente, com o valor atual da sessão marcado. Confirmar sem mexer mantém a escolha. A nova escolha vale para o resto da sessão, inclusive nas retomadas.

### 7.4 Textos exatos

| Situação | Texto |
|---|---|
| Cartão | Título "Critérios de aceite"; botões "Aprovar critérios" e "Pedir ajuste"; campo "O que ajustar" e "Enviar ajuste" |
| Estados do cartão | "Aprovados por {nome} em {dd/MM HH:mm}" · "Ajuste pedido por {nome} em {dd/MM HH:mm}: {texto}" · "Proposta expirada: a sessão terminou antes da decisão." |
| Recusas | "Os critérios mudaram. Confira a versão nova." · "Esses critérios já foram decididos." · "Escreva o que ajustar." |
| Aba Revisão | "Revisa contra: Issue #{N} e critérios em {caminho}" · "Revisa contra: Issue #{N}, sem critérios" · "Sem critérios aprovados neste trabalho." |
| Confirmação | "Não há critérios aprovados. A revisão confere só a Issue e as regras do projeto, e o relatório sai marcado como sem critérios. Revisar mesmo assim?" |
| Histórico | "PRD → Execução direta · {modelo} · {esforço} → {modelo} · {esforço}" |

### 7.5 Prompts e mensagens

O texto final fica para a implementação, mas cada mensagem tem de cumprir o que segue.
- **Abertura sem critérios (REQ-001) e confirmação da troca (REQ-016):** começa com `/flow-dev:direct-executor`. Pede para gravar o arquivo da RN-01 antes de qualquer outra mudança e terminar a mensagem com o bloco `flow-dev-criterios` (linha `arquivo: <caminho>`). Pede para aguardar a resposta do Flow Dev e não implementar antes dela. Na troca, pede para usar as respostas já dadas como decisões.
- **Abertura com critérios (REQ-002) e aprovação (REQ-006):** começa com `/flow-dev:direct-executor`. Manda implementar cumprindo os critérios em `{caminho}` e os testes previstos, sem alterá-los. Repete a frase que existe hoje sobre verificações, commit, push e PR.
- **Ajuste (REQ-007):** manda ajustar `{caminho}` conforme o texto da operadora, gravar o arquivo de novo e terminar com o bloco, sem implementar.
- **Descartes (REQ-004):** "A proposta de critérios não foi aceita: {motivo}." Motivos:
  - "o bloco veio fora do formato";
  - "não encontrei {caminho}";
  - "os critérios deste trabalho já foram aprovados em {caminho}; implemente com eles";
  - "a rota desta sessão não é Execução direta".
- **Revisão com base critérios:** `/flow-dev:spec-conformance` sobre as mudanças do trabalho (commits da branch do trabalho e mudanças não commitadas). Usa como contrato a Issue (o mesmo texto do prompt da rota) e os critérios em `{caminho}`, além das regras do projeto. Relatório em `{pasta}/reviews/` e o documento de etapa como hoje, sem a linha do `_tasks.md`.
- **Revisão com base Issue:** igual, sem critérios, e pede para marcar o relatório como "sem critérios".
- **Execução do ciclo:** acrescenta "Não altere os critérios." às mensagens que já existem.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | Sessão interrompida com o cartão de critérios pendente | A decisão é aceita, e a mensagem retoma a sessão pelo caminho de retomada que já existe | REQ-006, REQ-013 |
| B-02 | Duas abas decidem ao mesmo tempo | A primeira vale; a outra recebe a recusa da REQ-009 | REQ-009 |
| B-03 | A sessão implementa sem parar nos critérios | Nada a bloqueia em tempo real. A revisão só abre por "Revisar mesmo assim" (base Issue) | RN-07 |
| B-04 | A sessão regrava `criterios.md` depois de aprovado | A versão aprovada continua sendo a base, porque o ciclo lê a versão registrada | DEC-02 |
| B-05 | Uma sessão nova da rota direta propõe critérios quando já há aprovados | É descartada com o motivo "já foram aprovados" | REQ-004, RN-03 |
| B-06 | Replan depois da aprovação | Os critérios antigos deixam de valer, e a próxima sessão grava outros | RN-04 |
| B-07 | Bloco de critérios no texto da Issue ou numa resposta da operadora | Ignorado: só o texto principal da IA na sessão é lido | NFR-02 |
| B-08 | Issue excluída | As propostas são apagadas junto com o trabalho | §14 |
| B-09 | Ciclo com base Issue e, depois, critérios aprovados | O ciclo continua com base Issue. Um ciclo novo usa os critérios | RN-06 |

## 9. Comportamento que não muda

- QUANDO a rota for PRD ou Tech Spec sem troca, o sistema DEVE CONTINUAR A seguir spec, tarefas, plano e revisão com base tarefas, com os mesmos prompts e checagens.
- QUANDO o diálogo de abertura da rota direta for usado, o sistema DEVE CONTINUAR A permitir escolher agente, modelo e esforço, lembrando a última escolha.
- QUANDO o cartão de troca for recusado, o sistema DEVE CONTINUAR A mandar a mensagem de seguir com a spec, sem mudar o modelo.
- QUANDO o ciclo de revisão rodar, o sistema DEVE CONTINUAR A usar os mesmos estados, ações, documento de etapa, limites e textos da spec #9.
- QUANDO a sessão fizer perguntas ou pedir permissões, o sistema DEVE CONTINUAR A mostrar os cartões de sempre.

## 10. Requisitos não funcionais

- **NFR-01** (latência): o cartão aparece no mesmo ciclo de leitura da conversa que traz a mensagem da IA. A decisão, o registro e a mensagem à sessão são gravados numa única transação.
- **NFR-02** (segurança): só o clique da dona aprova os critérios. O bloco só é reconhecido no texto principal da IA na sessão, nunca em mensagens da operadora, saídas de ferramentas ou subagentes. O caminho é validado pela RN-01 e nunca sai do checkout.
- **NFR-03** (acessibilidade): os botões têm nome acessível igual ao texto visível e ficam com `aria-busy` durante o envio. O campo de ajuste tem rótulo, e as mudanças de estado são anunciadas numa região `polite`, como no cartão de troca.
- **NFR-04** (limites): o cartão mostra o conteúdo da versão capturada até o limite de artefato que já existe, e o texto de ajuste tem de 1 a 2.000 caracteres.

## 11. Premissas e dependências

- **P-01:** a mensagem que começa com `/flow-dev:direct-executor` ativa a skill no Claude e no Codex (P-02 da spec #14, confirmada).
- **P-02:** a IA escreve o arquivo antes da mensagem final. Por isso ele já existe quando o bloco é detectado.
- **P-03:** `setModel` e `applyFlagSettings({ effortLevel })` do SDK do Claude e o `model`/`effort` do `turn/start` do Codex valem para os turnos seguintes da mesma sessão. Isso vem dos tipos das bibliotecas e não foi provado com agente real.
- **D-01:** migration nova. As 0058 (Issue #11) e 0059 (Issue #20) estão reservadas, então esta deve ser a **0060**. Confira no merge.
- **D-02:** a spec #20 (Publicação, ainda não implementada) deve trocar a US-02 pela RN-08 antes de virar tarefas.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

Os critérios repetem o desenho da troca de rota (DEC-01, DEC-02): prompt → bloco no texto da IA → proposta presa à versão capturada → cartão → decisão com mensagem na mesma transação. A troca de rota ganha a escolha de modelo e esforço, aplicada à sessão viva (DEC-04). A revisão ganha a base gravada no ciclo (DEC-03). Os fluxos estão na §16.

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| Prompts | Instruções da §7.5; abertura escolhe pela existência de critérios | `terminalPromptCopy.ts`, `terminalPromptBuilder.ts`, `review/reviewCopy.ts`, `reviewPrompts.ts` | Alterado |
| Parser do bloco | `flow-dev-criterios` e o caminho da RN-01 | `application/services/terminal/criteriaBlock.ts` | Novo |
| Regras | RN-02, RN-03, RN-06, funções puras | `application/services/tasks/criteriaRules.ts`, `review/reviewBasis.ts` | Novo |
| `CriteriaService` | `propose`, `decide` | `application/services/terminal/criteriaService.ts` | Novo |
| `CriteriaDao` | Contrato e implementação Drizzle; decisão + mensagem numa transação | `application/database/dao/`, `infra/database/dao/terminal/` | Novo |
| Recorder | Chama os dois detectores, sem quebrar a gravação se falharem | `sessionRecorder.ts` | Alterado |
| Troca de rota | `choice` na decisão; gravar a escolha na sessão | `routeSwitchService.ts`, `routeSwitchDao.ts`, schema Zod | Alterado |
| Runtimes | Aplicar a escolha nova antes do turno (Claude e Codex) | `infra/terminal/agentSdkSession*.ts`, `codex/codexTurnDispatch.ts`, `messageDelivery.ts` | Alterado |
| Revisão | Base, pasta, checagens e prompts por base; `get` com base e critérios | `review/reviewCycleService.ts`, `reviewStartChecks.ts`, `reviewStageLoader.ts`, `reviewStepGuards.ts` | Alterado |
| Tela | Cartão de critérios; Modelo/Esforço no cartão de troca; aba Revisão na rota direta; histórico | `features/issues/assigned-work/` | Novo/Alterado |
| Exclusão | Apagar as propostas com o trabalho | `drizzleIssueDeletionDao.ts` | Alterado |

## 14. Modelo de dados

Migration 0060 (D-01), sem backfill:

- **`task_acceptance_criteria`** (nova): tem o mesmo formato de `task_route_switches`:
  - `id`, `task_id`, `planning_decision_id`, `session_id`, `path`;
  - `artifact_id` e `artifact_version`, a versão capturada;
  - `status` (`pending|approved|adjust_requested`) e `adjustment` (texto, só em `adjust_requested`, de 1 a 2.000 caracteres);
  - `decided_by_user_id`, `decided_at`, `decision_request_key` e `proposed_at`.
  - Um CHECK amarra os campos de decisão ao status, como na 0055.
  - Índices únicos: um pendente por `session_id` e um aprovado por `planning_decision_id`, mais o índice `(task_id, proposed_at)`.
- **`task_route_switches`:** colunas novas `previous_model`, `previous_effort`, `chosen_model` e `chosen_effort`, todas nulas nas linhas que já existem e preenchidas na confirmação.
- **`task_review_cycles`:** colunas novas:
  - `basis`, NOT NULL DEFAULT `'tasks'`, com CHECK `IN ('tasks','criteria','issue')`;
  - `criteria_id`, nula, FK para `task_acceptance_criteria`;
  - um CHECK `(basis = 'criteria') = (criteria_id IS NOT NULL)`.

  `tasks_folder` passa a significar "pasta da revisão" e não muda de nome. As linhas que já existem ficam com `tasks`.
- **Sessão:** a confirmação atualiza `model`/`effort` em `task_terminal_sessions`, e a retomada já lê essas colunas.

## 15. Interfaces e contratos

```ts
// tasks.session.decideCriteria — mutation (só a dona da sessão)
input: { projectId; taskId; sessionId; criteriaId: uuid; artifactVersion: number;
         decision: "approve" | "adjust"; adjustment?: string /* 1..2000, obrigatório em adjust */;
         requestKey: uuid }
output: CriteriaView // { id, path, version, markdown, state, decidedBy, decidedAt, adjustment }
errors: FORBIDDEN (controle de sessão) · CONFLICT "Esses critérios já foram decididos."
        · CONFLICT "Os critérios mudaram. Confira a versão nova." · BAD_REQUEST "Escreva o que ajustar."

// tasks.session.decideRouteSwitch — input ganha:
choice?: { model: string; effort: string } // só em "confirm"; agente = o da sessão
errors novos: os de escolha já existentes (choice_invalid, model_unavailable)

// timeline: item { kind: "acceptance_criteria", ...CriteriaView }
// tasks.review.get: + basis: "tasks"|"criteria"|"issue"|null; criteria: { path; approvedBy; approvedAt } | null
// tasks.review.start: + withoutCriteria: boolean // "Revisar mesmo assim"; erro novo review_criteria_missing
```

## 16. Fluxos principais

1. **Proposta:**
   - o texto da IA chega ao `SessionRecorder.text`, que o grava sem o bloco;
   - o `CriteriaService.propose` valida a RN-03;
   - a captura do caminho roda na hora, com o caminho como candidato extra;
   - sem versão, a proposta é descartada (REQ-004); com versão, é gravada como pendente.
2. **Decisão:** a mutation checa a permissão (RN-05) e, numa transação, confere status, versão e chave, grava a decisão e insere a mensagem `user` na fila da sessão.
3. **Troca com escolha:**
   - o `decide("confirm", choice)` valida no catálogo e, numa transação, grava a troca com a escolha anterior e a nova, atualiza a sessão e enfileira a mensagem da REQ-016;
   - na entrega, o runtime vivo aplica a escolha antes do turno;
   - se a sessão estiver interrompida, a retomada já abre com ela.
4. **Início da revisão:** o `start` resolve a rota efetiva. Para PRD e Tech Spec, segue o caminho de hoje. Para a rota direta, aplica a RN-07, grava a base e a pasta (RN-06) e usa os prompts da base.

## 17. Decisões técnicas

### DEC-01 — Critérios por bloco no texto e cartão do Flow Dev
- **Decisão:** usar o mesmo mecanismo da troca de rota: bloco `flow-dev-criterios`, proposta gravada e cartão próprio.
- **Alternativas consideradas:**
  - pergunta da própria sessão (AskUserQuestion): o Flow Dev não saberia que aquilo é uma aprovação, e o Codex não tem esse cartão;
  - resposta livre no chat: recusada pela operadora.
- **Consequências:** o parser, as regras e o DAO ficam parecidos com os da troca. Dois blocos diferentes podem chegar na mesma mensagem, e cada detector trata o seu.

### DEC-02 — Aprovação presa à versão capturada
- **Decisão:** capturar o arquivo no momento da proposta e gravar `artifact_id` e `artifact_version`. A decisão manda a versão vista, e a revisão lê essa versão.
- **Alternativas consideradas:** ler o arquivo do checkout na hora da revisão: uma regravação depois da aprovação mudaria o contrato sem ninguém ver (B-04).
- **Consequências:** a captura passa a rodar também na detecção, além do fim do turno, e a captura não depende de skill ativa para esse caminho.

### DEC-03 — Revisão reaproveitada, com `basis` no ciclo
- **Decisão:** um só ciclo de revisão. A base gravada escolhe as checagens de início, o texto dos prompts e o que é lido em cada passo. A rota direta não tem conjunto de tarefas, então as guardas de "conjunto legível" valem só para a base tarefas.
- **Alternativas consideradas:**
  - ciclo próprio para a rota direta: duplicaria estados, passos e tela;
  - inventar um `_tasks.md` sintético: mentiria para a spec-conformance e para a aba Tarefas.
- **Consequências:** os testes do ciclo ganham a dimensão base, mas a máquina de estados não muda.

### DEC-04 — Trocar o modelo na sessão viva
- **Decisão:** a escolha fica gravada na sessão. Antes de entregar a mensagem de confirmação, o runtime aplica a escolha: no Claude, `setModel` e `applyFlagSettings({ effortLevel })`; no Codex, `model` e `effort` passam a vir da escolha atual em cada `turn/start`.
- **Alternativas consideradas:**
  - fechar e retomar a sessão com a escolha nova: é mais lento e cria uma interrupção visível;
  - abrir uma sessão nova: perde o contexto, a operadora recusou.
- **Consequências:** o cache do prompt do modelo anterior se perde no turno seguinte. Se o runtime recusar a troca, a entrega falha com o motivo e a sessão segue o caminho de falha de entrega que já existe.

## 18. Segurança, privacidade e permissões

A autorização da decisão fica no serviço, com a regra de controle de sessão. O caminho dos critérios é validado pela RN-01 antes da captura, sem `..` e dentro do checkout. O bloco só é lido no texto principal da IA (NFR-02). Os critérios não guardam dados pessoais além do nome de quem decidiu, que já aparece nos outros registros.

## 19. Observabilidade

Linhas no log de sessão, no padrão do `planLog`:
- `criteria.proposed`, `criteria.discarded` (com o motivo), `criteria.decided`;
- `route_switch.choice_applied`, com sessão, modelo e esforço.

## 20. Migração, rollout e reversão

A migration 0060 só acrescenta tabela e colunas, com padrões que preservam as linhas existentes. Os ciclos ficam com `tasks`, e as trocas antigas ficam sem escolha. Para reverter, o rollback apaga a tabela e as colunas. Os ciclos com base `criteria` ou `issue` criados no meio do caminho seriam lidos como tarefas e falhariam na guarda de conjunto, então convém pará-los antes. Os trabalhos diretos que já existem entram pela US-04.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| A IA implementa sem parar nos critérios | Média | Médio | O início da revisão sem critérios exige confirmação (RN-07), e o relatório sai marcado |
| A troca de modelo do runtime não vale para os turnos seguintes | Baixa | Médio | Teste do adaptador com o runtime falso conferindo a chamada; P-03 fica no teste manual |
| A captura na detecção corre com a escrita do arquivo | Baixa | Baixo | P-02; sem versão, a proposta é descartada com "não encontrei" e a IA tenta de novo |
| A spec #20 é implementada sem o ajuste da D-02 | Média | Alto | D-02 registrada aqui; ajustar a US-02 antes das tarefas da #20 |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

A estratégia segue a skill `software-testing`:
- **Vitest em `packages/api`:** testes unitários das regras puras e testes de integração com o Postgres descartável, onde estão os riscos de transação, unicidade e CHECK.
- **Vitest e Testing Library em `apps/web`:** os componentes.
- **Playwright:** uma jornada, com o ambiente da skill `e2e-environment` e o runtime roteirizado (`FLOW_DEV_SESSION_FAKE_SCRIPT`).

Fronteiras:
- **Reais:** banco, serviços, DAOs, captura de artefato e fila de mensagens.
- **Dublês:** só os runtimes de agente (roteirizado). Os adaptadores Claude e Codex são testados contra os dublês que já existem para o SDK e o app-server, conferindo a chamada de troca.
- **Controle:** relógio e IDs pelos `now`/`requestKey` injetados.

**Sem prova automática:** se Claude e Codex reais param nos critérios, se escrevem critérios úteis e se a troca de modelo no meio da sessão vale de fato (P-03). Isso fica para o teste manual da operadora.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | REQ-004 (formato), RN-01, NFR-02 | bloco com `..`, pasta inválida ou dois blocos aceitos | função pura | válido; fora do formato; caminho fora de `docs/specs/<pasta>/`; dois blocos; texto limpo sem o bloco |
| V-02 | RN-02, RN-03, REQ-010 | proposta aceita em rota PRD, com critérios já aprovados ou com sessão encerrada; expirada com ações | função pura | cada condição da RN-03; estado calculado expirado |
| V-03 | REQ-001, REQ-002, REQ-016, §7.5 | sessão direta implementa sem a instrução de parar; troca manda implementar direto | construtor de prompt | abertura sem critérios; com critérios; mensagem de confirmação da troca; ajuste; aprovação |
| V-04 | US-01 (1–3), REQ-003, REQ-005, REQ-006, REQ-007, B-01 | cartão sem versão; mensagem fora da transação; repetição cria outro cartão | serviço + Postgres + captura real + runtime roteirizado | propõe → captura v1; repete pendente; ajuste → v2; aprova v2 e a fila recebe a mensagem; aprovação com sessão interrompida retoma |
| V-05 | REQ-004, B-05, B-06 | descarte sem mensagem; aprovação dupla por decisão | serviço + Postgres | arquivo ausente; já aprovado; rota não direta; replan zera |
| V-06 | REQ-008, REQ-009, REQ-011, B-02 | versão antiga aprovada; duas decisões valem | serviço + Postgres | versão velha → CONFLICT; segunda decisão → CONFLICT; mesma chave → mesmo resultado; não dona → FORBIDDEN; corrida de duas decisões |
| V-07 | US-02 (1–3), REQ-013, REQ-014, REQ-015 | escolha não gravada na sessão; modelo fora do catálogo aceito; retomada volta ao modelo antigo | serviço + Postgres + catálogo real | confirma com Sonnet · Alto → sessão e troca gravadas; Codex fora do catálogo → erro e pendente; retomada usa a escolha nova |
| V-08 | DEC-04, REQ-013 | runtime vivo segue no modelo antigo | adaptador + dublê do SDK/app-server | Claude chama `setModel` e `applyFlagSettings` antes do turno; Codex manda `model`/`effort` novos no `turn/start` |
| V-09 | US-03 (1–2), REQ-017, REQ-018, REQ-020, RN-06, B-04 | ciclo direto exige `_tasks.md`; prompt de tarefas na rota direta; revisão lê o arquivo regravado | serviço do ciclo + Postgres + runtime roteirizado | início com critérios → base critérios na pasta deles; prompt sem `_tasks.md`; rodada reprovada → execução recebe "Não altere os critérios."; aprovada |
| V-10 | US-04, REQ-019, B-09 | revisão sem critérios inicia sem confirmação | serviço + Postgres | sem critérios → `review_criteria_missing`; `withoutCriteria` → base Issue em `docs/specs/issue-42/`; critérios aprovados depois não mudam o ciclo |
| V-11 | §9 (PRD/Tech Spec, recusa da troca, ciclo) | regressão nas rotas com tarefas | suítes existentes do ciclo e da troca | as suítes da spec #9 e da #14 passam sem mudar os oráculos; linhas legadas com `basis = 'tasks'` |
| V-12 | US-01 (4), US-02 (1), US-04 (1, 3), §7.4, NFR-03 | cartão sem ações erradas; Modelo/Esforço sem valor atual; aba Revisão sumida ou sobrando | componentes (Testing Library) | estados do cartão; ajuste vazio bloqueia; Modelo/Esforço no cartão de troca; aba Revisão com base e "Revisar mesmo assim"; sem sessão, sem aba |
| V-13 | REQ-021, RN-08, US-03 (3) | publicação direta liberada sem revisão | regra pura da elegibilidade (entra com a #20) | direta sem ciclo → bloqueada; Aprovada → liberada |
| V-14 | US-01 + US-03 ponta a ponta | partes não ligadas na tela | UI + API + banco e2e + runtime roteirizado | rota direta → cartão de critérios → aprovar → sessão implementa → Iniciar revisão → Aprovada |
| V-15 | B-08 | propostas órfãs depois da exclusão | DAO + Postgres | excluir a Issue apaga os critérios |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes.
- `pnpm --dir apps/web test` verde.
- `pnpm typecheck` e `pnpm lint` verdes.
- `pnpm --dir apps/web e2e:prepare` e depois o spec Playwright da V-14 passando, sem `fixme`.
- Migration 0060 registrada, com rollback.
- Nenhum `[PRECISA ESCLARECER]` na spec; spec atualizada com o que mudar na implementação; D-02 aplicada na spec #20.

---

## Questões em aberto

Nenhuma.

## Sugestões fora do escopo

- **Lembrar a escolha da troca como "última escolha da rota":** a próxima abertura da rota direta já viria com o modelo usado para implementar.
- **Revisar critérios aprovados com nova aprovação:** útil se a implementação revelar um caso que faltou, sem precisar de replan.

## Histórico

- 2026-11-27 — Criação da spec a partir da Issue #22. Decisões da operadora (cartões):
  - critérios de aceite com aprovação, em cartão da conversa, em `docs/specs/<pasta>/`;
  - revisão pelo ciclo atual, iniciada à mão e exigida para publicar;
  - modelo e esforço no cartão da troca, na mesma sessão;
  - critérios também depois da troca;
  - trabalhos sem critérios revisados por "Revisar mesmo assim".
