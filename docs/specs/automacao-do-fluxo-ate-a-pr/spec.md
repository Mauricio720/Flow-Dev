# Spec: Automação do fluxo até a publicação da PR

> **Status:** Em revisão · **Data:** 2026-12-26 · **Nível:** L4 spec ancorada (migration, API, serviço de sessões e tela em várias sessões; segue para spec-to-tasks) · **Origem:** Issue #68 (rota PRD, complexidade Alta)
> **Contexto lido:** specs de [execução do plano](../sessoes-moldes-e-execucao-do-plano/spec.md), [revisão](../revisao-automatica-da-feature/spec.md), [revisão na execução direta](../revisao-simples-na-execucao-direta/spec.md), [QA](../etapa-de-qa/spec.md), [Regressão](../etapa-de-regressao/spec.md), [publicação](../publicacao-com-commits-e-pr/spec.md) e [trabalho por máquina](../trabalho-por-maquina/spec.md); `packages/api/src/application/services/{plan-run,review,execution-review,publication,notifications,machines,terminal}`; `packages/api/src/infra/sessionWorkerComposition.ts`; `apps/web/src/features/issues/assigned-work`.

## Resumo para revisão

- **O que muda:** a operadora configura uma vez a Revisão, o QA, a Regressão e a publicação e liga a **automação**. O Flow Dev conduz o trabalho sozinho até abrir a PR. Vale para trabalhos com divisão de tarefas e para a Execução direta, a partir da aprovação dos critérios.
- **Por quê:** hoje cada etapa espera um clique, e o trabalho fica parado entre uma e outra.
- **Decisões principais:** DEC-01 a automação é um passo novo do serviço de sessões que aciona os serviços das etapas, sem substituí-los; DEC-02 o limite de rodadas é aplicado dentro de cada etapa; DEC-03 a configuração fica num registro por automação; DEC-04 os avisos intermediários são retidos na gravação.
- **Riscos principais:** a PR abre antes do teste manual (mitigação: a worktree é mantida); gasto de conta sem ninguém olhando (mitigação: limite de rodadas, uma só nova tentativa e pausa).
- **Como vamos verificar:** regra de decisão pura; percurso completo com Postgres real e agente roteirizado nas duas rotas; componentes; duas jornadas Playwright.
- **Pendências:** nenhuma pergunta; cinco escolhas minhas para confirmar em §11.

---

# Parte 1 — Produto

## 1. Contexto e problema

Depois da divisão de tarefas, a operadora define os modelos de cada sessão e clica em "Executar o plano". As sessões seguem sozinhas, mas o trabalho para ao fim de cada etapa: ela volta para iniciar a Revisão, aceitar o resultado, iniciar o QA, iniciar a Regressão, decidir sobre quebras e publicar. Até uma revisão **Aprovada** exige "Aceitar revisão" antes de liberar a publicação.

Na Execução direta, a sessão propõe critérios de aceite, a operadora aprova num cartão, e a implementação e a revisão da execução seguem sozinhas. Dali até a PR, os cliques são os mesmos.

## 2. Usuários e papéis

- **Operadora** (tem a posse do trabalho): configura, liga, pausa, retoma, altera e cancela a automação; responde perguntas e decide o que a automação não decide.
- **Leitor do trabalho:** vê a configuração, o andamento e os motivos de pausa, sem ações.

## 3. Objetivos

- O-1: ir da divisão de tarefas, ou dos critérios aprovados, até a PR aberta sem nenhum clique, quando nada impede.
- O-2: definir num só lugar os modelos, o limite de rodadas, o tratamento das ressalvas, o QA, a Regressão e a publicação.
- O-3: quando algo impede, parar num ponto seguro, dizer o motivo e avisar.
- O-4: poder intervir a qualquer momento sem perder o que já foi feito.

## 4. Fora de escopo

- **Aprovar planejamento, spec, tarefas ou critérios de aceite sozinha:** essas aprovações continuam com a operadora.
- **Responder às perguntas dos agentes:** decisão da operadora; a automação espera.
- **Merge, rascunho ou acompanhamento da PR no GitHub:** o fluxo pedido termina na PR aberta.
- **Publicar sem Regressão:** ela continua obrigatória.
- **Executar etapas em paralelo:** a ordem atual evita dois agentes no mesmo código.
- **Trabalhos diretos do fluxo antigo**, cuja última sessão de execução não tem revisor gravado: basta abrir uma sessão nova.
- **Retomar sozinha quando a conta de IA voltar a ter limite:** ver Sugestões.

## 5. Histórias de usuário

### US-01 — Configurar e ligar depois da divisão de tarefas (P1)
Como operadora, quero definir tudo o que vem depois das tarefas num só formulário, para não voltar à tela a cada etapa.
- **Por que P1:** é o pedido da Issue.
- **Teste independente:** com o plano pronto, preencher o formulário e ligar inicia a primeira sessão do plano.
- **Cenários de aceite:**
  1. **Dado** o trabalho da Issue #42 com 4 tarefas distribuídas em 2 sessões do plano, **quando** Ana abre "Automatizar até a PR", **então** vê os modelos das 2 sessões, os campos de Revisão, QA desligado, Regressão, Publicação com a base `main`, o máximo de 3 rodadas e "Aceitar ressalvas sozinha" desligado.
  2. **Dado** esse formulário, **quando** ela liga o QA e confirma, **então** a Sessão 1 começa e a faixa mostra "Automação em andamento · Execução".
  3. **Dado** a tarefa 04 fora de qualquer sessão, **quando** ela confirma, **então** vê "Distribua todas as tarefas nas sessões do plano. Falta: 04." e nada começa.
  4. **Dado** um modelo de QA que saiu do catálogo, **quando** ela confirma, **então** o erro aparece no campo do QA e nada começa.

### US-02 — Chegar à PR sem cliques (P1)
Como operadora, quero que cada etapa comece quando a anterior terminar bem, para encontrar a PR aberta.
- **Por que P1:** é o objetivo declarado.
- **Teste independente:** com todas as etapas aprovando de primeira, o trabalho sai da execução e chega à PR sem ação.
- **Cenários de aceite:**
  1. **Dado** a automação ligada com QA, **quando** cada etapa aprova, **então** elas acontecem na ordem Execução, Revisão, QA, Regressão e Publicação, e a faixa termina em "PR aberta" com o link.
  2. **Dado** a automação sem QA, **quando** a Revisão é aprovada, **então** ela é aceita pela automação e a Regressão começa.
  3. **Dado** 1 quebra da feature na rodada 1 da Regressão, **quando** a rodada termina, **então** a correção começa sozinha e a rodada 2 roda em seguida.
  4. **Dado** a configuração com base `development` e Codex, **quando** a Regressão é aprovada, **então** a publicação começa com essa base e esse agente, sem confirmação.

### US-03 — Ser chamada só quando preciso (P1)
Como operadora, quero que a automação pare com o motivo quando algo não estiver bom, para que nada ruim vire PR.
- **Por que P1:** sem isso, o fluxo automático não é confiável.
- **Teste independente:** provocar cada causa de pausa e conferir o motivo, o aviso e como o fluxo segue.
- **Cenários de aceite:**
  1. **Dado** "Aceitar ressalvas sozinha" desligado, **quando** a Revisão termina com ressalvas depois da correção automática, **então** a automação pausa com "A Revisão terminou com ressalvas", envia um aviso, e segue sozinha quando Ana aceita.
  2. **Dado** a mesma situação com a opção ligada, **então** as ressalvas são aceitas, o registro diz "Ressalvas da Revisão aceitas pela automação", e a etapa seguinte começa.
  3. **Dado** o máximo de 3 rodadas, **quando** a rodada 3 do QA reprova, **então** nenhuma correção nova começa e a automação pausa com "O QA chegou ao limite de 3 rodadas sem aprovação".
  4. **Dado** a sessão da Regressão que cai na rodada 1, **então** a automação tenta de novo uma vez; se cair outra vez, pausa com o motivo.
  5. **Dado** um agente que faz uma pergunta durante a Revisão, **então** a faixa mostra "Aguardando sua resposta", o aviso de pergunta chega, e o fluxo segue depois da resposta, sem "Retomar".
  6. **Dado** o push recusado duas vezes, **então** a automação pausa com o motivo do relatório de publicação.

### US-04 — Pausar, alterar, retomar e cancelar (P1)
Como operadora, quero controlar a automação em andamento, para mudar de ideia sem perder trabalho.
- **Por que P1:** uma automação que não pode ser contida é um risco.
- **Teste independente:** pausar durante a Revisão, trocar o modelo da Regressão, retomar e conferir a troca.
- **Cenários de aceite:**
  1. **Dado** a Revisão na rodada 1, **quando** Ana clica em "Pausar", **então** a Revisão segue até o resultado dela, e nenhuma outra etapa começa.
  2. **Dado** a Execução na Sessão 1 de 2, **quando** ela pausa, **então** a Sessão 1 termina e a Sessão 2 não começa.
  3. **Dado** a Revisão em andamento, **quando** ela muda o modelo da Regressão e desliga o QA, **então** a mudança vale quando essas etapas chegarem, e os campos da Revisão aparecem bloqueados.
  4. **Dado** a Regressão em andamento, **quando** ela cancela e confirma, **então** a Regressão continua como etapa manual, e a automação não faz mais nada.
  5. **Dado** duas abas abertas, **quando** ela retoma numa e altera a configuração na outra com dados antigos, **então** a segunda recebe "A automação mudou. Veja o estado atual.".

### US-05 — Automatizar a Execução direta (P1)
Como operadora, quero ligar a automação ao aprovar os critérios, para que a execução direta também vá até a PR.
- **Por que P1:** a operadora incluiu essa rota no escopo.
- **Teste independente:** aprovar os critérios com automação e ver o trabalho chegar à PR.
- **Cenários de aceite:**
  1. **Dado** o cartão de critérios pendente, **quando** Ana usa "Aprovar e automatizar" e confirma o formulário, **então** os critérios ficam aprovados, a implementação começa, e a faixa mostra "Automação em andamento · Execução". O formulário não tem campos de Revisão e mostra o revisor escolhido na abertura da sessão.
  2. **Dado** o máximo de 3 rodadas e critérios ainda pendentes na rodada 3, **então** o cartão mostra "Limite de 3 rodadas atingido" com "Aceitar pendências" e "Orientar correção", e a automação pausa.
  3. **Dado** a revisão da execução aprovada e o QA desligado, **então** a Regressão começa sozinha.
  4. **Dado** o cartão pendente, **quando** Ana usa "Aprovar critérios", **então** tudo segue como hoje, sem automação.

### US-06 — Ligar com o trabalho já em andamento (P2)
Como operadora, quero ligar a automação em qualquer ponto antes da PR, para aproveitá-la nos trabalhos atuais.
- **Teste independente:** com as tarefas concluídas e sem Revisão, ligar inicia a Revisão.
- **Cenários de aceite:**
  1. **Dado** todas as tarefas concluídas e a Revisão aceita, **quando** Ana liga com QA, **então** o QA é a primeira etapa a começar.
  2. **Dado** uma Revisão iniciada à mão e em andamento, **quando** ela liga, **então** a automação assume essa Revisão, sem iniciar outra.
  3. **Dado** um trabalho com PR já aberta pelo Flow Dev, **então** a opção não aparece.

### US-07 — Testar depois da PR (P2)
Como operadora, quero manter a pasta do trabalho depois da PR automática, para testar e corrigir.
- **Teste independente:** depois da PR aberta pela automação, a worktree existe e "Publicar de novo" está disponível.
- **Cenários de aceite:**
  1. **Dado** a PR #57 aberta pela automação, **então** a worktree continua no disco, e a etapa Publicação oferece "Remover worktree".
  2. **Dado** uma correção feita depois disso, com Regressão nova aprovada, **quando** Ana usa "Publicar de novo", **então** a mesma PR é atualizada e a worktree continua.

## 6. Requisitos funcionais

**Configurar e ligar**
- **REQ-001** (US-01, US-06): ENQUANTO o trabalho puder ser automatizado (BR-01) e não tiver automação ativa, a tela DEVE oferecer "Automatizar até a PR" à operadora, em qualquer aba do trabalho.
- **REQ-002** (US-01): O formulário DEVE reunir, por etapa, os campos de BR-02, preenchidos com a última automação do trabalho ou, na falta dela, com os valores que cada etapa já sugere.
- **REQ-003** (US-01): O formulário DEVE mostrar os modelos de cada sessão do plano, só para leitura, com um atalho para o plano.
- **REQ-004** (US-01): SE a configuração ou o trabalho não atender a BR-01 ou BR-02, ENTÃO o sistema DEVE recusar com a mensagem no campo ou no topo do formulário, sem iniciar nem aprovar nada.
- **REQ-005** (US-01): QUANDO a operadora confirmar, o sistema DEVE registrar a automação e começar pela primeira etapa não cumprida (BR-03).
- **REQ-006** (US-01): SE duas solicitações para ligar chegarem ao mesmo trabalho, ENTÃO o sistema DEVE criar uma só automação.
- **REQ-007** (US-05): ENQUANTO os critérios de aceite estiverem pendentes na Execução direta, o cartão DEVE oferecer "Aprovar e automatizar" ao lado das ações atuais.
- **REQ-008** (US-05): QUANDO a operadora confirmar por esse cartão, o sistema DEVE aprovar a versão exibida dos critérios e ligar a automação.

**Conduzir**
- **REQ-009** (US-02): QUANDO uma etapa for cumprida e nenhum agente estiver trabalhando no trabalho, o sistema DEVE iniciar a próxima etapa configurada em até 10 s.
- **REQ-010** (US-02): QUANDO a Revisão terminar Aprovada, o sistema DEVE aceitá-la em nome da automação.
- **REQ-011** (US-02): QUANDO a Regressão encontrar quebra da feature antes do limite de rodadas, o sistema DEVE pedir a correção.
- **REQ-012** (US-02): QUANDO a Regressão for aprovada, o sistema DEVE publicar com o agente, o modelo, o esforço e a base configurados, sem confirmação.
- **REQ-013** (US-02): QUANDO a PR abrir, o sistema DEVE concluir a automação e mostrar o link.
- **REQ-014** (US-03): ONDE "Aceitar ressalvas sozinha" estiver ligado, QUANDO a Revisão ou o QA terminar com ressalvas e não houver mais correção automática a fazer, o sistema DEVE aceitá-las.
- **REQ-015** (US-02, US-03): O sistema DEVE registrar cada aceite, correção pedida e nova tentativa feitos pela automação, com etapa, rodada e horário, e mostrá-los como feitos por ela.

**Parar com motivo**
- **REQ-016** (US-03, US-05): ENQUANTO houver automação ativa, SE uma rodada de Revisão, QA, Regressão ou revisão da execução não aprovar e tiver número igual ou maior que o limite, ENTÃO o sistema NÃO DEVE começar outra correção.
- **REQ-017** (US-03): SE uma etapa falhar, ENTÃO o sistema DEVE tentar de novo uma vez, exceto nas falhas por limite de uso da conta ou de rodadas.
- **REQ-018** (US-03): SE ocorrer uma causa de BR-04, ENTÃO o sistema DEVE pausar a automação com o motivo.
- **REQ-019** (US-03): ENQUANTO um agente esperar resposta ou permissão, o sistema DEVE mostrar "Aguardando sua resposta" com o atalho para a conversa e continuar sozinho depois dela.
- **REQ-020** (US-03): QUANDO a operadora resolver na própria etapa a causa de uma pausa feita pelo sistema, a automação DEVE voltar a andar sem "Retomar".

**Controlar**
- **REQ-021** (US-04): QUANDO a operadora pausar, o sistema DEVE deixar a etapa atual ir até o resultado dela, sem aceitar, pedir correção, tentar de novo nem iniciar outra etapa. Na Execução com plano, a sessão atual termina e a seguinte não começa.
- **REQ-022** (US-04): QUANDO a operadora retomar, o sistema DEVE continuar da primeira etapa não cumprida, com direito a uma nova tentativa automática.
- **REQ-023** (US-04): ENQUANTO a automação estiver ativa, a operadora DEVE poder alterar a configuração das etapas não iniciadas, sem pausar.
- **REQ-024** (US-04): SE a alteração tocar uma etapa iniciada ou cumprida, ENTÃO o sistema DEVE recusar com "Esta etapa já começou.". O limite de rodadas e o aceite de ressalvas alterados valem a partir da próxima etapa.
- **REQ-025** (US-04): QUANDO a operadora confirmar o cancelamento, o sistema DEVE encerrar a automação sem interromper a etapa em andamento, que passa a seguir as regras manuais.
- **REQ-026** (US-04): SE o pedido vier de uma tela desatualizada, ENTÃO o sistema DEVE recusar com "A automação mudou. Veja o estado atual.".
- **REQ-027** (US-04): ENQUANTO a automação estiver em andamento, o sistema DEVE recusar o início manual de etapas com "A automação está conduzindo este trabalho. Pause ou cancele para agir à mão." Parar a etapa atual continua permitido.

**Acompanhar**
- **REQ-028** (US-02, US-03): ENQUANTO existir automação, a tela DEVE mostrar uma faixa fixa com o estado, a etapa, a rodada e o motivo da pausa, atualizada sozinha.
- **REQ-029** (US-03): QUANDO a automação pausar por decisão do sistema, o sistema DEVE enviar um aviso com o motivo pelos canais da operadora.
- **REQ-030** (US-02): ENQUANTO a automação estiver em andamento, o sistema DEVE enviar sobre o trabalho só os avisos de pergunta, de pausa da automação e de PR aberta.

**Depois da PR**
- **REQ-031** (US-07): QUANDO a automação abrir a PR, o sistema DEVE manter a worktree e o trabalho local abertos até a operadora usar "Remover worktree", inclusive depois de "Publicar de novo".

**Permissões**
- **REQ-032**: SE quem ligar, aprovar e automatizar, pausar, retomar, alterar ou cancelar não for a operadora do trabalho na máquina dona dele, ENTÃO o sistema DEVE recusar sem efeito.

## 7. Regras de negócio

**BR-01 — Quando dá para automatizar.** Planejamento aprovado, trabalho local aberto e na máquina atual, serviço de sessões no ar, nenhuma PR aberta pelo Flow Dev e, conforme a rota:
- **PRD e Tech Spec:** tarefas legíveis e, se alguma não estiver concluída, todas as não concluídas em sessões do plano, sem sessão vazia e sem mudança não salva no plano;
- **Execução direta:** critérios aprovados (ou aprovados no mesmo ato) e a última sessão de execução com revisor gravado.

**BR-02 — Configuração.**

| Campo | Valores | Padrão na primeira vez |
|---|---|---|
| Revisão: revisor, correções padrão e por tipo (só PRD e Tech Spec) | catálogo de agentes | sugestão atual da Revisão |
| QA | ligado ou desligado; quem testa e quem corrige | desligado |
| Regressão: quem roda e quem corrige | sempre ligada | sugestão atual da Regressão |
| Publicação: agente e base | base validada como na publicação | sugestão atual da Publicação |
| Máximo de rodadas por etapa | 1 a 10, um valor para todas, contado em cada uma | 3 |
| Aceitar ressalvas sozinha (Revisão e QA) | sim ou não | não |

Quebras da Regressão e critérios pendentes ou bloqueados da Execução direta nunca são aceitos pela automação.

**BR-03 — Ordem e etapa cumprida.**

| Ordem | Etapa | Cumprida quando |
|---|---|---|
| 1 | Execução | PRD e Tech Spec: todas as tarefas concluídas e nenhuma sessão do plano rodando. Direta: revisão da execução aprovada ou com pendências aceitas |
| 2 | Revisão (só PRD e Tech Spec) | último ciclo aceito e não parcial |
| 3 | QA (se ligado) | último ciclo aprovado ou aceito, iniciado depois do fim da etapa anterior |
| 4 | Regressão | último ciclo aprovado ou aceito, válido para o código atual |
| 5 | Publicação | PR aberta |

Uma etapa que já está aberta quando a automação liga ou retoma é assumida por ela, com a rodada em que estiver.

**BR-04 — Causas de pausa e como o trabalho segue.**

| ID | Causa | Motivo exibido | Como segue |
|---|---|---|---|
| P-1 | a operadora pausou | Pausada por <nome> | Retomar |
| P-2 | ressalvas sem aceite automático | <Etapa> terminou com ressalvas | aceitar ou pedir correção na etapa |
| P-3 | limite de rodadas | <Etapa> chegou ao limite de N rodadas sem aprovação | Revisão e QA: Retomar ou "Tentar de novo" dão mais uma rodada. Regressão: corrigir ou aceitar. Direta: aceitar pendências ou orientar |
| P-4 | critério bloqueado na Execução direta | A revisão da execução encontrou bloqueio | decidir no cartão |
| P-5 | falha repetida | motivo da etapa | Retomar ou "Tentar de novo" na etapa |
| P-6 | limite de uso da conta, sem outra conta disponível | motivo da etapa, com o horário de liberação quando houver | igual a P-5 |
| P-7 | a operadora parou a etapa ou encerrou a sessão dela | Você parou <etapa> | Retomar inicia a etapa de novo |
| P-8 | sessão do plano terminou com tarefa aberta ou com uma pergunta em texto | motivo da execução do plano | responder no terminal da sessão ou Retomar |
| P-9 | posse, planejamento, tarefas, máquina ou modelo deixaram de valer | motivo específico | Retomar depois de resolver |

Em P-2, P-3 (Regressão e direta) e P-4, a faixa mostra o atalho para a etapa no lugar de "Retomar".

**BR-05 — Estados da automação.**

| Estado | Ativa | Sai para |
|---|---|---|
| Em andamento | sim | Pausada, Concluída, Cancelada |
| Pausada | sim | Em andamento (Retomar ou REQ-020), Concluída (PR aberta à mão), Cancelada |
| Concluída, Cancelada | não | — (ligar de novo cria outra) |

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | O serviço de sessões reinicia no meio | A automação continua de onde estava, sem repetir etapa nem abrir segunda PR | REQ-009 |
| B-02 | As instruções de teste manual estão sendo geradas quando uma etapa termina | A próxima etapa espera a geração acabar | REQ-009 |
| B-03 | O código muda depois da Regressão aprovada e antes de publicar | A Regressão roda de novo, uma vez; se mudar outra vez, pausa por P-5 | REQ-012 |
| B-04 | A operadora perde a posse do trabalho | Pausa por P-9; quem assumir pode retomar e passa a ser responsável por ela | REQ-032 |
| B-05 | O trabalho vai mudar de máquina com a automação em andamento | A troca é recusada como já ocorre com etapas ativas; pausada, ela acompanha o trabalho e é retomada na máquina nova | REQ-032 |
| B-06 | A troca automática de conta abre outra sessão no meio da etapa | A etapa continua, sem contar como falha | REQ-017 |
| B-07 | O limite configurado é 1 | Nenhuma correção acontece, nem a automática das ressalvas. Reprovação pausa por P-3; ressalvas são aceitas ou pausam por P-2, conforme a opção | REQ-014, REQ-016 |
| B-08 | A automação é ligada com a Revisão na rodada 5 e limite 3 | A rodada em curso termina; se não aprovar, vale o mesmo que em B-07 | REQ-016 |
| B-09 | A operadora desliga o QA e ele já está aberto | Recusa por REQ-024 | REQ-024 |
| B-10 | A Issue é excluída do Flow Dev | A automação é apagada com o trabalho | — |

## 9. Comportamento que não muda

- QUANDO o trabalho não tiver automação ativa, cada etapa DEVE CONTINUAR A começar só com o clique da operadora, com as regras, ações e avisos de hoje, e a revisão da execução direta DEVE CONTINUAR sem limite de rodadas.
- QUANDO a PR for aberta num trabalho que a automação não publicou, a worktree DEVE CONTINUAR A ser removida.
- As exigências para publicar DEVEM CONTINUAR valendo também para a automação.
- A correção automática das primeiras ressalvas DEVE CONTINUAR a existir, sujeita ao limite de rodadas quando houver automação.
- As sessões abertas pelo Flow Dev DEVEM CONTINUAR no modo de permissão atual; uma sessão direta aberta em modo restrito continua pedindo permissão.

## 10. Requisitos não funcionais

- **NFR-01** (consistência): depois de queda em qualquer ponto, no máximo uma etapa e uma publicação por passo da automação.
- **NFR-02** (resposta): ligar, pausar, retomar, alterar e cancelar respondem em até 2 s; a faixa reflete uma mudança de estado em até 5 s.
- **NFR-03** (segurança): registros e logs da automação não contêm conteúdo de relatório, prompt, nome de conta nem credencial.
- **NFR-04** (acessibilidade): formulário e faixa operáveis por teclado, foco devolvido ao botão de origem, estado em texto e em região `aria-live="polite"`.

## 11. Premissas e dependências

Escolhas desta spec que não foram perguntadas; confirme na revisão:
- **PR-01:** a automação volta a andar sozinha quando a operadora resolve a causa na etapa (REQ-020), como a execução do plano já faz.
- **PR-02:** um só campo de limite serve para todas as etapas.
- **PR-03:** o aviso de instruções de teste manual prontas também é retido durante a automação; as instruções ficam na aba.
- **PR-04:** a PR abre pronta para revisão, não como rascunho, e fecha a Issue, como hoje.
- **PR-05:** pausar vale para a etapa inteira, incluindo as rodadas dela.

Dependências: `git` e `gh` autenticados na máquina, como na publicação atual. Migration livre: 0078.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

A automação é um registro por trabalho e um passo novo do serviço de sessões. A cada volta, o passo lê a situação do trabalho nas tabelas das etapas, passa-a a uma função pura que decide (`wait`, `start`, `request`, `pause` ou `complete`) e aplica a decisão pelos **mesmos serviços** que a tela usa. Os motores das etapas continuam donos das rodadas e só ganham o limite.

```mermaid
flowchart LR
  T[Tela] -->|tRPC tasks.automation| S[AutomationService]
  S --> D[(task_automations)]
  W[AutomationStep] --> D
  W -->|situação| E[(tabelas das etapas)]
  W -->|start / request| X[Serviços: plano, revisão, QA, Regressão, publicação]
  X --> E
  M[Motores das etapas] -->|limite de rodadas| D
```

## 13. Componentes e responsabilidades

Caminhos: S = `packages/api/src/application/services`, I = `packages/api/src/infra`, W = `apps/web/src/features/issues/assigned-work`.

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| Regra de decisão | BR-03 a BR-05: situação + configuração → decisão | `S/automation/automationDecision.ts` | Novo |
| Leitor da situação | Montar a situação das duas rotas numa forma única | `S/automation/automationSituation.ts` + DAO | Novo |
| Passo da automação | Guardas, decisão, aplicação e registro | `S/automation/automationStep.ts`, `I/automationStepComposition.ts` | Novo |
| Serviço e controller | Ligar, pausar, retomar, alterar, cancelar e ler | `S/automation/automationService.ts`, `controllers/automationController.ts`, `routers/automation.ts`, `schemas/automation.ts` | Novo |
| Limite de rodadas | Consultado ao registrar uma rodada não aprovada | `S/review/{reviewStepTurn,qaStepTurn,caveatsAutoFix,reviewStepRetry}.ts`, `S/execution-review/executionReviewRoundRecord.ts` | Alterado |
| Motivo da pausa do plano | Gravar o código que hoje só vai para o log | `S/plan-run/planRunPauser.ts` | Alterado |
| Recusa de início manual | REQ-027, nos controllers de plano, Revisão, QA, Regressão e publicação | `controllers/*` | Alterado |
| Avisos | EV-29 e retenção | `S/notifications/{notificationCatalog,workNotificationRecorder}.ts`, relevância | Alterado |
| Worktree depois da PR | REQ-031 | `S/publication/publicationWorktreeCleanup.ts` | Alterado |
| Troca de máquina | B-05 | `I/database/dao/machines/{transferBlockersReader,transferStages}.ts` | Alterado |
| Faixa e formulário | REQ-001 a REQ-003, REQ-028; ações manuais escondidas em andamento | `W/components/Automation*.tsx`, `W/automation*.ts`, `W/hooks/useAutomation.ts`, `StageTabs` | Novo |
| Cartão de critérios | "Aprovar e automatizar"; limite atingido no cartão da revisão | `W/components/{CriteriaCard,ExecutionReviewCard}.tsx` | Alterado |
| Documentos | Registrar as exceções nas specs de publicação, Regressão e revisão direta; `PRODUCT.md` | `docs/specs/*`, `apps/web/PRODUCT.md` | Alterado |

O formulário reaproveita `StartFormDialog`, `AgentChoiceField` e `FixChoicesField`.

## 14. Modelo de dados

Migration `0078_task_automations` e rollback.

**`task_automations`**

| Campo | Tipo e regra |
|---|---|
| `id`, `task_id`, `project_id` | uuid; `task_id` com cascata |
| `host_id`, `started_by` | máquina e operadora responsáveis; atualizados ao retomar |
| `state` | `running`, `paused`, `completed`, `cancelled` |
| `stage` | `execution`, `review`, `qa`, `regression`, `publication` |
| `config` | jsonb validado por zod (§15) |
| `stage_rules` | jsonb `{ roundLimit, acceptCaveats }`, copiado de `config` quando a etapa começa ou é assumida |
| `stage_retries` | inteiro; zera ao trocar de etapa ou retomar |
| `sequence` | inteiro; cresce a cada início ou pedido, e compõe a chave de idempotência |
| `pause_code`, `pause_reason`, `paused_by` | nulos fora de `paused`; `paused_by` só em P-1 |
| `publication_id` | publicação aberta pela automação |
| `revision`, `request_key`, `created_at`, `updated_at`, `ended_at` | como nas tabelas de ciclo |

Índices: único parcial em `task_id` para `running` e `paused`; único em `(started_by, request_key)`; `(host_id, state)`.

**`task_automation_events`**: `automation_id` (cascata), `kind` (`accepted`, `fix_requested`, `retried`, `paused`, `resumed`, `config_changed`), `stage`, `round`, `detail` (até 500 caracteres), `actor_id` nulo quando foi a automação, `created_at`. Atende REQ-015.

**Colunas novas:** `task_review_cycles.failure_code` (nulo ou `round_limit`) e `task_session_plan_runs.pause_code` (nulo ou um `PlanRunPauseCode`).

Nenhuma linha existente muda.

## 15. Interfaces e contratos

```ts
type AutomationConfig = {
  roundLimit: number;
  acceptCaveats: boolean;
  review: { reviewer: AgentChoice; fixes: FixChoices } | null;
  qa: { qa: AgentChoice; executor: AgentChoice } | null;
  regression: { runner: AgentChoice; executor: AgentChoice };
  publication: { choice: AgentChoice; baseBranch: string };
};
```

`review` é nulo só na Execução direta; `qa` nulo significa sem QA.

**`tasks.automation`** (todas as entradas têm `projectId` e `taskId`):

```ts
get() => {
  eligibility: { available: boolean; reason: string | null };
  requiresCriteriaApproval: boolean;
  route: "plan" | "direct";
  defaults: AutomationConfig;
  automation: null | {
    id; revision; state; stage; round: number | null; config: AutomationConfig;
    lockedStages: AutomationStage[]; needsAnswer: boolean; sessionId: string | null;
    pause: { code; reason; by: string | null; decideAt: AutomationStage | null } | null;
    prUrl: string | null; events: AutomationEventView[];
  };
}
start({ requestKey, config, criteria?: { criteriaId, artifactVersion } }) => AutomationView
pause({ revision }) / resume({ revision }) / cancel({ revision }) => AutomationView
update({ revision, config }) => AutomationView
```

`eligibility` diz se o trabalho pode ser automatizado, contando a aprovação dos critérios no mesmo ato. `requiresCriteriaApproval` é verdadeiro quando essa aprovação é a única forma de ligar: a tela então oferece só "Aprovar e automatizar", no cartão (REQ-001, REQ-007, BR-01).

Erros novos: `automation_unavailable` (com o motivo de BR-01), `automation_active`, `automation_changed`, `automation_stage_started`, `automation_config_invalid` (com o campo), `automation_running` (recusa de REQ-027). Os de catálogo e de base continuam os atuais, com o campo da etapa.

**Porta do limite:** `roundLimitFor(taskId): Promise<number | null>` devolve `stage_rules.roundLimit` da automação `running` ou `paused`, e nulo nos demais casos.

**Aviso novo:** EV-29, grupo "aguardando você", "a automação pausou", com o motivo no detalhe. Uma ocorrência por pausa; deixa de ser relevante quando a automação sai de `paused`.

## 16. Fluxos principais

**Ligar**
1. O controller exige a operadora na máquina dona (`requireOperate`).
2. O serviço confere BR-01, o catálogo de todos os agentes, as ferramentas e a base, sem gravar.
3. Com `criteria`, aprova os critérios pelo serviço atual, com chave derivada de `requestKey`.
4. Grava a automação como `running`. Se só este passo falhar, os critérios ficam aprovados e a tela oferece "Automatizar até a PR".

**Cada volta do passo**
1. Lista as automações `running`, e as `paused` pelo sistema, da máquina atual.
2. Confere posse, planejamento e máquina. Falha: P-9.
3. Se há agente trabalhando ou pedido pendente, espera.
4. Lê a situação e decide.
5. Para `start` ou `request`, incrementa `sequence` com a revisão esperada e só então chama o serviço, com a chave derivada de `id` e `sequence`. Depois de uma queda, a repetição com a mesma chave devolve o que já existe (NFR-01).
6. Nas pausadas pelo sistema, só verifica REQ-020: a etapa que causou a pausa voltou a andar ou foi cumprida.

O serviço de início recebe a confirmação de sessões abertas, porque o passo 3 já garante que nenhuma está trabalhando.

**Limite numa reprovação da Revisão ou do QA:** a rodada é gravada com o veredito, e o ciclo vai para `failed` com `step_role = execute` e `failure_code = round_limit`. "Tentar de novo" segue então o mesmo caminho da reprovação comum, inclusive os lotes de correção por tipo, e zera o código. Na revisão da execução, o veredito `pending` no limite leva a `blocked`, cujas ações já são as de P-3.

**Nova tentativa (REQ-017)**

| Etapa | Ação |
|---|---|
| Execução com plano | `launch_failed` ou `launch_refused`: retomar a execução do plano. Sessão `interrupted`: enviar uma mensagem de continuação, que a reabre. Sessão que terminou com tarefa aberta: nenhuma, porque ela já recebe dois pedidos automáticos |
| Execução direta | sessão `interrupted`: mensagem de continuação |
| Revisão, QA, Regressão | ação `retry` do ciclo |
| Publicação | nova publicação com os mesmos campos |

Limite de uso é reconhecido pela nota de limite da sessão da etapa, que o motor já lê (`usageLimitNote`).

## 17. Decisões técnicas

### DEC-01 — Um passo que aciona os serviços das etapas
- **Decisão:** `AutomationStep` no serviço de sessões, no molde de `PlanRunStep`, chamando `PlanRunService`, `ReviewCycleService`, `QaCycleService`, `RegressionCycleService` e `PublicationService`.
- **Alternativas consideradas:** encadear cada motor ao seguinte — espalharia ordem e pausa por cinco lugares; conduzir pela tela — pararia com o navegador fechado; uma fila externa — dependência nova sem ganho, já que o serviço percorre passos a cada volta.
- **Consequências:** as travas atuais valem sem cópia. O passo precisa vir depois dos motores na lista, para ver o resultado na mesma volta.

### DEC-02 — Limite aplicado no motor
- **Decisão:** o motor consulta o limite antes de começar uma correção.
- **Alternativas consideradas:** o passo parar o ciclo depois da reprovação — a correção já teria começado na mesma volta; coluna de limite em cada ciclo — não alcançaria ciclos assumidos no meio (BR-03).
- **Consequências:** três motores passam a depender de uma porta pequena, que devolve nulo sem automação.

### DEC-03 — Configuração em jsonb, regras da etapa copiadas
- **Decisão:** `config` é um documento validado na entrada, e `stage_rules` guarda o que vale para a etapa em curso.
- **Alternativas consideradas:** colunas por agente e etapa — mais de 20 colunas, sem consulta por elas; ler sempre `config` — uma edição mudaria a etapa em andamento, contra REQ-024.
- **Consequências:** o banco não valida o conteúdo; o esquema zod valida na escrita e na leitura.

### DEC-04 — Retenção de avisos no gravador
- **Decisão:** com automação `running`, o gravador aceita só EV-02, EV-11 e EV-29. Se a consulta falhar, grava como hoje.
- **Alternativas consideradas:** condicionar cada ponto que gera aviso — mais de 15 lugares e fácil de esquecer; filtrar no envio — o sino já teria o item.
- **Consequências:** um evento novo nasce retido durante a automação.

### DEC-05 — Eventos da automação em tabela
- **Decisão:** `task_automation_events` guarda as decisões tomadas sem a operadora.
- **Alternativas consideradas:** só o log — não aparece na tela; marcar cada ciclo — a informação ficaria espalhada, e `ended_by` precisa continuar apontando para uma pessoa.
- **Consequências:** o ciclo aceito guarda a operadora responsável, e a tela usa o evento para dizer "aceita pela automação".

## 18. Segurança, privacidade e permissões

- Os procedimentos usam a autorização presa à máquina (`createMachineBoundAuthorization`), com ação própria no log. `get` exige leitura do projeto.
- O passo não tem o usuário na requisição. Ele confere no banco, antes de cada decisão, que `started_by` ainda é a operadora e que a máquina é a dona, como os ciclos já fazem.
- Push e PR usam o `git` e o `gh` da máquina.

## 19. Observabilidade

Logs estruturados `automation.started`, `stage_started`, `requested`, `retried`, `paused`, `resumed`, `updated`, `cancelled` e `completed`, com `automationId`, `taskId`, etapa, rodada, código e duração.

## 20. Migração, rollout e reversão

1. Aplicar a 0078. Ela só acrescenta, e o código atual roda com ela aplicada.
2. Reiniciar o serviço de sessões, que não recarrega sozinho, e a aplicação.

**Reversão:** voltar o código e aplicar o rollback, que remove as tabelas e as colunas. As etapas em andamento continuam como manuais. Um ciclo parado por limite de rodadas continua `failed`, com "Tentar de novo".

## 21. Riscos técnicos

| Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|
| A PR abre com problema que só o teste manual pegaria | Média | Médio | Nada é mesclado; a worktree fica (REQ-031) |
| Dupla ação entre o passo e a operadora | Média | Médio | Revisão esperada, chave por `sequence` e REQ-027 |
| "Tentar de novo" após o limite corrige sem os lotes por tipo | Média | Médio | Caminho único com a reprovação comum; V-04 |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

- **Real:** regra de decisão, serviços, motores, tabelas, constraints e git local. **Dublê:** o agente e o GitHub, por custo e variação; o relógio, para prazos.
- **Concorrência e queda:** duas chamadas simultâneas contra o banco real; queda simulada entre gravar `sequence` e chamar o serviço, seguida de nova volta.
- **Ponta a ponta:** duas jornadas curtas; o percurso completo fica na integração (V-03, V-08).
- **Sem prova automática:** qualidade das decisões de agentes reais em sequência; push e PR no GitHub real; limite de uso real; troca entre duas máquinas reais.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | BR-03–05, REQ-009–012, REQ-014, REQ-017–018, REQ-020–022, B-03, B-06, US-06 cen. 1–2 | etapa pulada ou repetida; ressalva aceita com a opção desligada; quebra aceita | função pura | cada etapa cumprida leva à próxima, com e sem QA; ciclo aberto é assumido; P-1 a P-9; segunda falha pausa; retomar devolve a tentativa |
| V-02 | US-01, REQ-002, REQ-004–006, REQ-032, BR-01–02 | automação criada com configuração inválida; duas ativas | serviço, controller e Postgres | liga; tarefa 04 sem sessão; modelo fora do catálogo; base inválida; limites 0, 1, 10 e 11; dois pedidos simultâneos; leitor e outra máquina recusados |
| V-03 | US-02, REQ-009–013, REQ-015, B-02 | partes não ligadas; publicação com a base errada; aceite sem registro | serviço de sessões, motores e Postgres; agente roteirizado | plano → PR com QA; sem QA; quebra corrigida na rodada 2; base e agente configurados; espera das instruções de teste manual; eventos gravados |
| V-04 | US-03 cen. 1–3, REQ-014, REQ-016, REQ-020, P-2, P-3, B-07, B-08 | correção começa na rodada do limite; nova rodada perde os lotes por tipo | motores e Postgres; agente roteirizado | Revisão, QA e Regressão no limite; limite 1; ciclo assumido na rodada 5; "Tentar de novo" cria os lotes; ressalvas aceitas pela operadora destravam; opção ligada aceita |
| V-05 | US-03 cen. 4–6, REQ-017–019, P-5–P-8 | tentativa infinita; limite de uso tratado como falha comum; pergunta tratada como pausa | motores e Postgres; agente roteirizado que cai, pergunta ou esgota | queda uma e duas vezes em cada etapa; limite de uso pausa direto; pergunta e resposta; publicação bloqueada duas vezes; etapa parada pela operadora |
| V-06 | US-04, REQ-021–027, B-09 | pausa interrompe o agente; edição muda a etapa em curso; cancelar para a etapa | serviço, serviço de sessões e Postgres | pausa na Revisão e entre sessões do plano; edição da Regressão vale depois; etapa iniciada recusada; cancelar mantém o ciclo; revisão antiga recusada; início manual recusado em andamento e aceito em pausa |
| V-07 | B-01, NFR-01 | segundo ciclo ou segunda PR depois de queda | serviço de sessões e Postgres | queda antes e depois de chamar o serviço, na Revisão e na Publicação |
| V-08 | US-05, REQ-007–008, REQ-016, P-3, P-4 | critérios aprovados com configuração inválida; limite ignorado na rota direta | serviços, motor da revisão da execução e Postgres | aprovar e automatizar → PR; configuração inválida não aprova; limite leva a bloqueio; orientar e aceitar destravam; aprovar comum não cria automação |
| V-09 | REQ-029–030, P-1, PR-03 | aviso "inicie a review" durante a automação; pausa sem aviso | gravador, relevância e Postgres | percurso aprovado gera só EV-11; pergunta gera EV-02; pausa do sistema gera um EV-29; pausa da operadora não gera; sem automação, tudo como hoje |
| V-10 | US-07, REQ-031, §9 (worktree) | worktree apagada depois da PR automática, ou mantida na manual | git real em repositório temporário e Postgres | PR pela automação mantém; "Publicar de novo" mantém; PR manual remove; remoção pela operadora funciona |
| V-11 | B-04, B-05, B-10, P-9 | automação andando em duas máquinas ou sem dona | serviços e Postgres, duas identidades de máquina | posse perdida pausa; nova operadora retoma; troca recusada em andamento e aceita em pausa; exclusão apaga |
| V-12 | REQ-001–003, REQ-007, REQ-023, REQ-027–028, US-04 cen. 5, US-05 cen. 1–2, US-06 cen. 3, NFR-04 | campo editável de etapa iniciada; ação oferecida ao leitor; motivo invisível | componentes com cliente tRPC dublado | formulário nas duas rotas; erros no campo; faixa em cada estado; atalho no lugar de Retomar; teclado e foco; leitor sem ações |
| V-13 | §9, migration | etapa manual alterada pela mudança | suítes atuais das etapas e Postgres | sem automação, limite nulo e fluxos atuais iguais; 0078 e rollback com dados existentes |
| V-14 | US-01, US-02, US-03 cen. 1, US-06 cen. 1 ponta a ponta | tela, serviço e agente não conectados | Playwright, banco e agente roteirizado | tarefas concluídas → configurar → Revisão com ressalvas pausa → aceitar → Regressão → "PR aberta" com link |
| V-15 | US-05 cen. 1 ponta a ponta | cartão não liga a automação | Playwright, banco e agente roteirizado | "Aprovar e automatizar" → faixa em Execução → revisão aprovada → Regressão iniciada |

NFR-02 e NFR-03 são conferidos em V-06 (resposta) e V-03 (conteúdo de logs e eventos).

## 24. Definição de pronto

- V-01 a V-15 implementados e passando, sem teste pulado.
- `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `lint` dos pacotes alterados sem erro.
- Durante o trabalho, só os testes da feature: `vitest run <arquivos>` em cada pacote (integração com `--config vitest.integration.config.ts`) e, no fim, os e2e num só comando, depois de `pnpm --dir apps/web e2e:prepare`. A suíte completa fica para a Regressão.
- Migration 0078 registrada no journal e com rollback testado.
- Specs de publicação, Regressão e revisão direta com a exceção registrada, e `PRODUCT.md` atualizado.

---

## Questões em aberto

Nenhuma. As escolhas não perguntadas estão em §11 (PR-01 a PR-05).

## Sugestões fora do escopo

- **Retomar sozinha quando a conta liberar:** evita que uma pausa por limite de uso dure a noite toda.
- **Modelo de configuração por projeto:** ligar com um clique, sem conferir o formulário a cada trabalho.
- **Estado da automação na lista "Em andamento":** ver de longe quais trabalhos estão pausados.
- **Ressalvas aceitas no corpo da PR:** quem revisa a PR saberia o que a automação aceitou.

## Histórico

- 2026-12-26 — Criação da spec. Decisões da operadora: ressalvas configuráveis com pausa por padrão; limite configurável com padrão 3; Regressão sempre roda e corrige; inclui a Execução direta, ligada no cartão dos critérios e com o mesmo limite; perguntas esperam resposta; uma nova tentativa em falhas; edição das etapas não iniciadas; publicação sem confirmação; pausa ao fim da etapa; só avisos importantes; ligar em qualquer ponto antes da PR; worktree mantida.
