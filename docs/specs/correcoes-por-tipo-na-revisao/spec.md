# Spec: Modelo por tipo de lote nas correções da revisão

> **Status:** Aprovada · **Data:** 2026-11-28 · **Nível:** L4 ancorada (Issue #26; vários pacotes e sessões, segue para spec-to-tasks)
> **Contexto lido:** spec #9 (`revisao-automatica-da-feature`), spec #22 (`revisao-na-execucao-direta`), spec #11 (`sessoes-moldes-e-execucao-do-plano`); skill `spec-conformance` e `references/report-template.md` (commit `802f2eb`, 2026-11-27); `application/services/review/*` (`reviewStepTurn.ts`, `reviewStepOpen.ts`, `reviewStageReader.ts`, `reviewStepActions.ts`, `reviewCycleFinisher.ts`, `reviewDefaults.ts`), `schema/tasks/reviewCycles.ts`, `schemas/review.ts`, `reviewProgressReads.ts`; `ReviewStartForm.tsx`, `ReviewCycleStatus.tsx`, `ReviewRoundList.tsx`, `reviewModel.ts`, `progressHeadlines.ts`, `sessionDialogCopy.ts`; os 9 relatórios em `docs/specs/*/reviews/` que já têm a tabela de lotes.

## Resumo para revisão

- **O que muda:** ao iniciar a revisão, a operadora não escolhe mais uma "Execução" única. No lugar dela, escolhe as **Correções**: um modelo **Padrão** e, se quiser, um modelo próprio para cada **tipo** de lote (backend, frontend, test…). Quando a revisão reprova, o Flow Dev lê os lotes do relatório e corrige um lote por vez, cada um com o modelo do seu tipo. Cada tipo tem uma sessão própria, que continua de lote em lote e de rodada em rodada. A tela mostra os lotes de cada rodada com tipo, complexidade, modelo e estado.
- **Por quê:** a `spec-conformance` já divide as correções em lotes rotulados para que o lote difícil vá para um modelo forte e o mecânico para um barato. O ciclo da Issue #9 ainda manda o relatório inteiro para um modelo só.
- **Decisões principais:**
  - o Padrão reaproveita as colunas da Execução de hoje, e as escolhas por tipo ficam numa tabela nova (DEC-01);
  - os lotes saem da tabela "Prompt de correção" da versão capturada do relatório. Se ela não for legível, um lote "Relatório inteiro" corrige tudo com o Padrão (DEC-02);
  - o ciclo continua com uma única execução ativa por vez: ela aponta para a sessão do lote atual (DEC-03);
  - cada lote termina quando o `etapa.md` traz `lote: N` (DEC-04).
- **Riscos principais:** a sessão pode corrigir além do lote pedido, o que é mitigado pela instrução e pela própria revisão seguinte; um ciclo com vários tipos deixa mais sessões abertas, encerradas no fim do ciclo.
- **Como vamos verificar:** testes puros do leitor de lotes contra relatórios reais; testes do ciclo com Postgres real e o runtime roteirizado (3 lotes, 2 tipos, falha no meio, ressalvas, ciclo antigo); testes dos componentes; uma jornada e2e com dois tipos até Aprovada.
- **Pendências:** nenhuma.

---

# Parte 1 — Produto (o quê e por quê)

## 1. Contexto e problema

- A etapa **Revisão** (Issue #9, também na rota direta pela #22) alterna duas sessões: a revisão grava `reviews/review-NNN.md` com a skill `spec-conformance` e, se reprovar, a **Execução** corrige o relatório inteiro e devolve a vez. A operadora escolhe agente, modelo e esforço da Revisão e da Execução ao iniciar o ciclo. As escolhas ficam fixas até o fim.
- Desde 2026-11-27 a skill divide o "Prompt de correção" em **lotes**. Cada lote tem um número, um **tipo** (os mesmos valores das tarefas), uma **complexidade** (`low`, `medium`, `high`, `critical`), os achados que cobre e de quais lotes depende. A skill escreve que os lotes existem para que "cada lote possa ir para uma sessão e um modelo diferentes". Os 9 relatórios gravados desde então seguem o formato.
- Nas **tarefas**, a operadora já decide o modelo de cada sessão do plano, e as sessões rodam uma por vez, na ordem, com o tipo e a complexidade visíveis em cada tarefa. A Issue #26 pede o mesmo para as correções: um modelo por label, escolhido pela operadora.

## 2. Usuários e papéis

- **Operadora do trabalho:** escolhe o Padrão e os modelos por tipo, inicia, para, tenta de novo, aceita ressalvas ou pede correção. É o único papel que age, como hoje.
- **Leitores do trabalho** (membros do projeto sem a operação): veem as escolhas, os lotes e o estado, sem agir.

## 3. Objetivos

- A operadora define, uma vez por ciclo, qual modelo corrige cada tipo de lote.
- Cada lote de um relatório reprovado é corrigido pelo modelo do seu tipo, na ordem do relatório e sem quebrar as dependências.
- A operadora vê, em cada rodada, quais lotes existem, com que modelo cada um rodou e qual está em andamento.
- Um relatório sem lotes legíveis nunca trava o ciclo.

## 4. Fora de escopo

- **Lotes em paralelo:** o relatório diz quais lotes "podem rodar em paralelo", mas os lotes rodam um por vez, como as sessões do plano. Rodar em paralelo exigiria controlar conflitos de arquivos entre sessões.
- **Mudar as escolhas com o ciclo em andamento:** decidido que ficam fixas. Para mudar, a operadora para o ciclo e começa outro.
- **Escolha pela complexidade ou pela combinação tipo + complexidade:** a operadora escolheu o tipo como label.
- **Plano de correção editável** (mover lotes entre sessões, reordenar, condições): a operadora preferiu uma sessão por tipo.
- **Ler os tipos de `.compozy/config.toml`:** o repositório não tem esse arquivo; vale a lista padrão da skill (RN-01).
- **Escolha de conta por tipo:** a conta continua sendo a do trabalho para o agente escolhido (Issue #6).
- **Etapa de QA (Issue #16):** se ela entrar, a correção do QA continua com uma escolha só.

## 5. Histórias de usuário

### US-01 — Escolher os modelos das correções ao iniciar (P1)
Como operadora, quero escolher um modelo Padrão e, se quiser, um modelo por tipo de lote ao iniciar a revisão, para mandar cada tipo de correção ao modelo que faz sentido.
- **Por que P1:** é a capacidade pedida na Issue.
- **Teste independente:** iniciar um ciclo com escolhas por tipo e conferir o que ficou gravado e o que o resumo mostra.
- **Cenários de aceite:**
  1. **Dado** um trabalho sem ciclos anteriores, **quando** a operadora abre o início da revisão, **então** vê "Revisão" e "Correções · Padrão", ambos com Claude Code · Opus · Máximo, e "Escolher por tipo" fechado.
  2. **Dado** o formulário aberto, **quando** ela abre "Escolher por tipo", define backend = Claude Code · Opus · Máximo e refactor = Claude Code · Sonnet · Baixo, deixa os outros seis seguindo o padrão e inicia, **então** o resumo mostra "Correções: Padrão Claude Code · Opus · Máximo; backend Claude Code · Opus · Máximo; refactor Claude Code · Sonnet · Baixo".
  3. **Dado** que o último ciclo do trabalho teve Padrão Codex · gpt-5 · Alto e refactor Claude Code · Sonnet · Baixo, **quando** ela abre o início de um novo ciclo, **então** o Padrão vem com Codex · gpt-5 · Alto, refactor vem com a escolha própria e os outros tipos vêm seguindo o padrão.
  4. **Dado** que o Codex não está disponível, **quando** ela escolhe Codex para test e inicia, **então** o início é recusado com a mensagem de indisponibilidade nomeando o tipo "test", e nenhum ciclo é criado.

### US-02 — Corrigir lote a lote com o modelo do tipo (P1)
Como operadora, quero que cada lote do relatório reprovado seja corrigido pelo modelo do seu tipo, um por vez e na ordem, para gastar o modelo forte só onde ele é necessário.
- **Por que P1:** sem isso, a escolha da US-01 não tem efeito.
- **Teste independente:** com a revisão roteirizada gravando um relatório de 3 lotes, conferir qual sessão recebeu qual lote e em que ordem.
- **Cenários de aceite:**
  1. **Dado** o ciclo da US-01 cen. 2 e um relatório REPROVADO com lote 1 backend high, lote 2 backend medium e lote 3 refactor low dependendo do 1, **quando** a revisão termina, **então** abre-se uma sessão de correção backend com Opus para o lote 1. Ao fim dele, o lote 2 vai como mensagem para a mesma sessão. Ao fim do 2, abre-se uma sessão refactor com Sonnet para o lote 3. Ao fim do 3, começa a revisão da rodada 2.
  2. **Dado** a rodada 2 reprovada com um lote backend, **quando** a correção começa, **então** o lote vai como mensagem para a sessão backend da rodada 1, sem abrir outra.
  3. **Dado** um relatório REPROVADO gravado sem a tabela de lotes, **quando** a revisão termina, **então** um único lote "Relatório inteiro" corrige o relatório com o Padrão e a instrução de hoje.
  4. **Dado** um lote do tipo "database", fora da lista, **quando** chega a vez dele, **então** ele roda numa sessão "database" com o Padrão.

### US-03 — Acompanhar os lotes (P2)
Como operadora, quero ver os lotes de cada rodada com o modelo e o estado, para saber o que está sendo corrigido e por quem.
- **Por que P2:** a correção funciona sem isso, mas a operadora fica sem saber o que acontece.
- **Teste independente:** renderizar a etapa com um ciclo em execução no lote 2 de 3.
- **Cenários de aceite:**
  1. **Dado** a rodada 1 executando o lote 2 de 3, **quando** a operadora abre a etapa Revisão, **então** o título diz "Rodada 1 · Corrigindo lote 2 de 3 (backend) com Claude Code". A rodada 1 lista o lote 1 Concluído, o lote 2 Executando e o lote 3 Na fila, cada um com o tipo, a complexidade, os achados e o modelo.
  2. **Dado** o mesmo estado, **quando** ela abre o terminal da etapa, **então** abre a sessão backend, identificada como "Correção da revisão · backend".
  3. **Dado** o mesmo estado, **quando** ela olha a lista Em andamento, **então** o trabalho mostra o agente do lote 2.

### US-04 — Falha, nova tentativa, parada e ressalvas com lotes (P2)
Como operadora, quero que falhas, "Tentar de novo", "Parar revisão" e "Pedir correção" respeitem os lotes, para não refazer o que já foi corrigido nem deixar sessões abertas.
- **Por que P2:** sem isso os lotes funcionam no caminho feliz, mas uma falha pode refazer lotes já concluídos ou deixar sessões abertas.
- **Teste independente:** forçar o fim do turno sem etapa no lote 2 e conferir o motivo, a nova tentativa e as sessões.
- **Cenários de aceite:**
  1. **Dado** o lote 2 em execução, **quando** a sessão termina o turno sem gravar a etapa do lote 2, **então** o ciclo fica Falhou com o motivo "A sessão de correção do lote 2 (backend) terminou sem atualizar docs/specs/x/reviews/etapa.md." e o lote 2 aparece como Falhou.
  2. **Dado** essa falha, **quando** a operadora clica em "Tentar de novo", **então** só o lote 2 é refeito, na sessão backend. O lote 1 continua Concluído e o lote 3 roda depois.
  3. **Dado** um relatório APROVADO COM RESSALVAS com dois lotes (frontend low, chore low), **quando** a operadora clica em "Pedir correção", **então** os dois lotes rodam em ordem com a instrução de ressalvas, e depois vem uma nova revisão.
  4. **Dado** um ciclo com sessões backend e refactor abertas, **quando** a operadora para a revisão, **então** a revisão e as duas sessões de correção são encerradas.

## 6. Requisitos funcionais

**Escolhas (US-01)**
- **REQ-001** (US-01): o formulário de início da revisão DEVE mostrar o campo "Correções" no lugar de "Execução", com uma escolha "Padrão" de agente, modelo e esforço.
- **REQ-002** (US-01): QUANDO a operadora abrir "Escolher por tipo", o sistema DEVE listar os tipos da RN-01, cada um com "Seguir o padrão" ou uma escolha própria de agente, modelo e esforço.
- **REQ-003** (US-01): QUANDO o formulário abrir, o sistema DEVE preencher as escolhas pela RN-03.
- **REQ-004** (US-01): QUANDO a operadora iniciar a revisão, o sistema DEVE gravar no ciclo o Padrão e as escolhas próprias de cada tipo.
- **REQ-005** (US-01): SE o Padrão ou a escolha de um tipo usar um agente indisponível ou um modelo ou esforço fora do catálogo, ENTÃO o sistema DEVE recusar o início com a mensagem usada hoje para a Execução, acrescida do tipo, e sem criar o ciclo.
- **REQ-006** (US-01): SE o pedido de início trouxer um tipo fora da RN-01, o mesmo tipo duas vezes ou o campo "Execução" antigo, ENTÃO o sistema DEVE recusá-lo como entrada inválida.

**Lotes (US-02)**
- **REQ-007** (US-02): QUANDO a revisão de uma rodada terminar com REPROVADO, o sistema DEVE ler os lotes da tabela "Prompt de correção" do relatório daquela rodada, pela RN-04.
- **REQ-008** (US-02): o sistema DEVE corrigir os lotes de uma rodada um por vez, na ordem da tabela, e adiantar um lote só quando um anterior depender dele.
- **REQ-009** (US-02): o sistema DEVE corrigir cada lote com a escolha resolvida pela RN-02.
- **REQ-010** (US-02): QUANDO chegar a vez do primeiro lote de um tipo no ciclo, o sistema DEVE abrir uma sessão de correção para esse tipo com a escolha resolvida.
- **REQ-011** (US-02): QUANDO chegar a vez de um lote cujo tipo já tem sessão de correção aberta no ciclo, o sistema DEVE enviar o lote como mensagem a essa sessão, na mesma rodada ou nas seguintes.
- **REQ-012** (US-02): o sistema DEVE instruir a sessão a corrigir só o lote da vez, rodar as verificações pedidas no lote e, ao terminar, gravar no documento de etapa a etapa `review` e o número do lote.
- **REQ-013** (US-02): QUANDO a sessão terminar o turno com a etapa `review` e o número do lote da vez gravados durante o lote, o sistema DEVE marcar o lote como Concluído e iniciar o próximo da rodada.
- **REQ-014** (US-02): QUANDO o último lote da rodada for concluído, o sistema DEVE iniciar a revisão da rodada seguinte, como hoje.
- **REQ-015** (US-02): SE o relatório não tiver lotes legíveis pela RN-04, ENTÃO o sistema DEVE criar um único lote "Relatório inteiro", corrigido com o Padrão, com a instrução de hoje (corrigir todo o relatório na ordem do prompt) e terminado pela etapa `review` sem número de lote.
- **REQ-016** (US-02): SE a sessão de um tipo tiver sido encerrada antes da vez de um novo lote desse tipo, ENTÃO o sistema DEVE abrir outra sessão para o tipo com a mesma escolha.

**Acompanhamento (US-03)**
- **REQ-017** (US-03): o sistema DEVE mostrar, em cada rodada da lista, os lotes com número, tipo, complexidade, achados, escolha usada e estado (RN-07).
- **REQ-018** (US-03): ENQUANTO um lote estiver em execução, o título da etapa DEVE dizer "Rodada N · Corrigindo lote K de T (tipo) com <agente>". No "Relatório inteiro", DEVE dizer "Rodada N · Corrigindo o relatório inteiro com <agente>".
- **REQ-019** (US-03): ENQUANTO um lote estiver em execução, a lista Em andamento DEVE mostrar o agente do lote da vez.
- **REQ-020** (US-03): o resumo do ciclo DEVE mostrar "Correções" com o Padrão e cada tipo que tem escolha própria.
- **REQ-021** (US-03): o sistema DEVE identificar cada sessão de correção pelo tipo ("Correção da revisão · backend"; "Correção da revisão · padrão" no Relatório inteiro), e o terminal da etapa DEVE abrir a sessão do lote da vez.

**Falha, ressalvas e fim (US-04)**
- **REQ-022** (US-04): SE a sessão terminar o turno sem gravar a etapa `review` com o número do lote da vez, ENTÃO o sistema DEVE marcar o ciclo como Falhou, com um motivo que nomeia o lote e o tipo.
- **REQ-023** (US-04): QUANDO a operadora tentar de novo um ciclo que falhou num lote, o sistema DEVE refazer só aquele lote, na sessão do tipo (ou numa nova com a mesma escolha, se ela estiver encerrada), sem refazer os lotes Concluídos.
- **REQ-024** (US-04): QUANDO a operadora pedir correção de um relatório APROVADO COM RESSALVAS, o sistema DEVE ler e corrigir os lotes desse relatório como nas REQ-007 a REQ-016, com a instrução de ressalvas.
- **REQ-025** (US-04): QUANDO o ciclo terminar (Aprovada, ressalvas aceitas ou parada), o sistema DEVE encerrar todas as sessões de correção do ciclo, além da revisão.

**Ciclos existentes**
- **REQ-026**: ciclos iniciados antes desta mudança DEVEM continuar até o fim com a Execução escolhida como Padrão. Uma correção que já esteja em andamento na implantação DEVE terminar como um único "Relatório inteiro".

## 7. Regras de negócio

- **RN-01 — Tipos conhecidos:** `frontend`, `backend`, `docs`, `test`, `infra`, `refactor`, `chore` e `bugfix`, nessa ordem. É a lista padrão que a `spec-to-tasks` e a `spec-conformance` usam quando não há `.compozy/config.toml`.
- **RN-02 — Escolha de um lote:** é a escolha própria do tipo do lote. Se o tipo não tiver escolha própria ou estiver fora da RN-01, vale o Padrão. O "Relatório inteiro" sempre usa o Padrão.
- **RN-03 — Preenchimento do formulário:**
  - o Padrão vem do Padrão do último ciclo do trabalho; nos ciclos antigos, da Execução; sem ciclo, Claude Code · Opus · Máximo;
  - cada tipo vem com a escolha própria que teve no último ciclo; sem ela, segue o padrão.
- **RN-04 — Lotes legíveis:**
  - a tabela fica sob o título "Prompt de correção" e tem as colunas `Lote | Tipo | Complexidade | Achados | Tarefas | Depende de`;
  - cada número de lote é um inteiro ≥ 1 sem repetição;
  - o tipo, em minúsculas, tem de 1 a 32 caracteres (letras, dígitos e hífen, começando por letra);
  - a complexidade é `low`, `medium`, `high`, `critical` ou vazia ("—");
  - "Depende de" é "—" ou uma lista de números de lotes da mesma tabela, sem ciclo;
  - a tabela tem de 1 a 30 lotes. Qualquer desvio torna o relatório inteiro ilegível para lotes (REQ-015). Os achados são mostrados como texto, cortados em 200 caracteres.
- **RN-05 — Escolhas fixas:** o Padrão e as escolhas por tipo valem do início ao fim do ciclo e não são editáveis.
- **RN-06 — Permissões:** as mesmas de hoje. Só a operadora do trabalho inicia e age no ciclo; os leitores veem escolhas, lotes e estados.
- **RN-07 — Estados do lote:**

| Estado | Quando |
|---|---|
| Na fila | lote lido, ainda não chegou a vez |
| Executando | é a vez dele e o ciclo está em correção |
| Falhou | é a vez dele e o ciclo está Falhou |
| Concluído | a sessão gravou a etapa do lote (REQ-013) |
| Não executado | o ciclo terminou (parada) antes da vez dele |

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | Lotes 1 backend, 2 refactor, 3 backend | 1 na sessão backend, 2 na refactor e 3 de volta na backend como mensagem; a ordem 1, 2, 3 é mantida | REQ-008, REQ-011 |
| B-02 | Tipo escrito "Backend" | tratado como `backend` | RN-04 |
| B-03 | Lote 2 depende do lote 3 | o 3 roda antes do 2; a ordem é 1, 3, 2 | REQ-008 |
| B-04 | "Depende de" cita um lote inexistente ou forma ciclo | Relatório inteiro | RN-04, REQ-015 |
| B-05 | A sessão de correção faz uma pergunta ou pede permissão | o ciclo espera a resposta, como hoje | §9 |
| B-06 | O relatório é alterado no checkout depois da revisão | os lotes vêm da versão capturada na rodada, não do arquivo atual | REQ-007 |
| B-07 | O serviço de sessões reinicia no meio do lote 2 | ao voltar, continua esperando o lote 2; nada é refeito | REQ-013 |
| B-08 | "Pedir correção" num relatório de ressalvas com "Nenhuma correção." | Relatório inteiro com a instrução de ressalvas | REQ-015, REQ-024 |
| B-09 | A sessão grava `lote: 3` quando a vez é do lote 2 | falha do lote 2 (REQ-022) | REQ-022 |
| B-10 | A operadora encerra à mão a sessão backend entre rodadas | o próximo lote backend abre outra sessão com a mesma escolha | REQ-016 |

## 9. Comportamento que não muda

- QUANDO a revisão roda, o sistema DEVE CONTINUAR A usar uma sessão de revisão por ciclo, continuada por mensagens, com a escolha "Revisão".
- QUANDO a revisão aprova, aceita ressalvas ou reprova, o sistema DEVE CONTINUAR A seguir as transições, rodadas sem limite, ações e confirmações das specs #9 e #22, incluindo "Revisar mesmo assim", a base Issue/critérios e a regra "Não altere os critérios." na rota direta.
- QUANDO uma sessão do ciclo pergunta, pede permissão ou é interrompida, o sistema DEVE CONTINUAR A pausar ou falhar o ciclo como hoje.
- QUANDO um ciclo é iniciado, o sistema DEVE CONTINUAR A usar a conta do trabalho para cada agente e a chave de pedido para não criar ciclos repetidos.
- QUANDO a Issue é excluída, o sistema DEVE CONTINUAR A apagar o ciclo, agora com suas escolhas e lotes.
- QUANDO a publicação confere a revisão, o sistema DEVE CONTINUAR A exigir o mesmo estado final do ciclo (spec #20).

## 10. Requisitos não funcionais

- **NFR-01** (fluidez): o próximo lote DEVE começar no mesmo passo do serviço de sessões em que a etapa do lote anterior é lida, sem esperar um passo extra.
- **NFR-02** (segurança): o tipo e os achados vindos do relatório DEVEM ser tratados como texto não confiável. São validados pela RN-04 e mostrados como texto, e nunca entram em caminhos, comandos ou na instrução da sessão. A instrução só leva o número do lote e o caminho do relatório, ambos já validados.
- **NFR-03** (acessibilidade): "Escolher por tipo" DEVE abrir e fechar por teclado, anunciar se está aberto, ter foco visível e mostrar o nome do tipo como rótulo de cada linha.
- **NFR-04** (recursos): um ciclo DEVE ter no máximo uma sessão de revisão e uma sessão de correção por tipo usado (mais a do Padrão no Relatório inteiro), e nunca duas sessões de correção trabalhando ao mesmo tempo.

## 11. Premissas e dependências

- **P-01:** a mudança da skill `spec-conformance` (lotes com `type` e `complexity`) já está no repositório desde `802f2eb` e é a mesma cópia carregada nas sessões do Flow Dev. Esta Issue não depende de outra entrega.
- **P-02:** modelos reais respeitam "corrija só o lote N" na maior parte das vezes. Quando corrigem além, a revisão seguinte confere tudo o que foi tocado.
- **P-03:** a migration é a próxima livre na implementação. Hoje a main vai até 0060, e as specs #16 e #25 reservaram 0061 e 0062.

---

# Parte 2 — Técnica (como)

## 12. Visão geral da solução

O motor do ciclo (Issue #9) continua igual na revisão. A mudança fica no papel `execute`, que passa a ser uma **sequência de lotes por rodada**. Quando a revisão de uma rodada é lida, o `ReviewStepTurn` também lê a tabela de lotes da versão capturada do relatório e grava os lotes da rodada. O campo `executeSessionId` do ciclo passa a apontar para a sessão **do lote da vez**. Assim, a detecção de turno, a falha por interrupção, a pausa por pergunta e o "Tentar de novo" continuam funcionando sem saber que existem vários tipos. Ao concluir um lote, o passo marca o lote, troca `executeSessionId` para a sessão do próximo tipo (abrindo ou enviando mensagem) e reinicia `stepStartedAt`. Depois do último lote, segue a transição de hoje para a revisão.

As escolhas por tipo e a sessão de cada tipo ficam numa tabela de "labels" do ciclo. O Padrão usa as colunas `executor_*` que já existem.

```mermaid
flowchart LR
  R[Revisão reprova] --> P[Lê lotes da versão capturada]
  P -->|legível| L1[Lote 1 · sessão backend]
  P -->|ilegível| RI[Relatório inteiro · Padrão]
  L1 --> L2[Lote 2 · mesma sessão] --> L3[Lote 3 · sessão refactor]
  L3 --> R2[Revisão da rodada seguinte]
  RI --> R2
```

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| `reviewFixBatchParser` | RN-04: extrai e ordena os lotes do markdown, ou devolve "ilegível" | `application/services/review/` | Novo (puro) |
| `reviewFixChoices` | RN-01, RN-02, RN-03: tipos, resolução e padrões | `application/services/review/` | Novo (puro) |
| `ReviewFixBatches` | grava os lotes da rodada, escolhe o próximo, abre ou envia para a sessão do tipo | `application/services/review/` | Novo |
| `reviewPrompts` / `reviewCopy` | instruções por lote (inicial, continuação, ressalvas) e motivo de falha com lote | `application/services/review/` | Alterado |
| `reviewStageReader` | aceita e confere `lote:` no papel execute | idem | Alterado |
| `ReviewStepTurn`, `ReviewStepOpen`, `ReviewStepActions` | rodam o lote da vez; o retry refaz o lote; "Pedir correção" lê os lotes | idem | Alterado |
| `ReviewCycleFinisher` | encerra as sessões de todos os labels | idem | Alterado |
| `ReviewCycleService.start` / `reviewDefaults` | valida e grava Padrão + escolhas por tipo; defaults do último ciclo | idem | Alterado |
| DAOs do ciclo (contrato + Drizzle) | labels, lotes, troca do lote numa transação | `application/database/dao/`, `infra/database/dao/review/` | Alterado |
| Schema + migration | tabelas da §14 | `infra/database/schema/tasks/reviewCycles.ts`, `drizzle/` | Novo |
| `schemas/review.ts` | entrada `fixes` no lugar de `executor` | `packages/api/src/schemas/` | Alterado |
| `reviewProgressReads` | agente do lote da vez na lista Em andamento | `infra/database/dao/assigned-issues/` | Alterado |
| `ReviewStartForm` + `FixChoicesField` | Padrão e "Escolher por tipo" | `apps/web/.../assigned-work/components/` | Alterado/Novo |
| `ReviewCycleStatus`, `ReviewRoundList` + `ReviewBatchList` | Correções no resumo; lotes por rodada | idem | Alterado/Novo |
| `reviewModel`, `progressHeadlines`, `reviewCopy`, `sessionDialogCopy` | títulos e rótulos com lote e tipo | `apps/web/.../assigned-work/` | Alterado |

## 14. Modelo de dados

Migration `NNNN_review_fix_batches` (P-03), com rollback:

- **`task_review_cycles`:** nenhuma coluna nova. `executor_agent`, `executor_model` e `executor_effort` passam a significar o **Padrão**.
- **`task_review_fix_labels`:**
  - colunas: `id` uuid PK; `cycle_id` → `task_review_cycles` (cascade); `label` text; `agent`, `model` e `effort` text, com os mesmos CHECKs de `executor_*`; `chosen` boolean; `session_id` → `task_terminal_sessions` (set null); `created_at`;
  - restrições: `UNIQUE(cycle_id, label)`; `label` entre 1 e 32 caracteres;
  - as linhas `chosen = true` são as escolhas próprias gravadas no início (base da RN-03). As linhas `chosen = false` nascem quando um tipo sem escolha própria, um tipo fora da lista ou o Relatório inteiro recebe a primeira sessão. Elas copiam o Padrão;
  - o Relatório inteiro usa o label reservado `(padrão)`, que não passa no formato de tipo da RN-04.
- **`task_review_fix_batches`:**
  - colunas: `id` uuid PK; `cycle_id` (cascade); `round` int ≥ 1; `position` int ≥ 1 (ordem de execução já resolvida); `number` int null (null no Relatório inteiro); `label` text; `complexity` text null (CHECK nos 4 valores); `findings` text (≤ 200); `state` text (`pending`, `running`, `done`, `skipped`); `session_id` (set null); `started_at` e `finished_at`;
  - restrições: `UNIQUE(cycle_id, round, position)`; índice parcial único em `(cycle_id)` quando `state = 'running'`, para garantir um lote por vez (NFR-04);
  - "Falhou" não é estado gravado: é `running` com o ciclo em `failed` (RN-07). `skipped` é o "Não executado".
- **Dados existentes:** sem backfill. Os ciclos antigos não têm labels nem lotes. O Padrão vem das colunas de hoje, e uma rodada em execução sem lotes segue o caminho legado (REQ-026, §16.4).
- **Exclusão:** as duas tabelas apagam em cascata com o ciclo, que já é apagado com a Issue.

## 15. Interfaces e contratos

```ts
// schemas/review.ts — tasks.review.start
const FIX_TYPES = ["frontend", "backend", "docs", "test", "infra", "refactor", "chore", "bugfix"] as const;
const fixes = z.object({
  default: agentChoiceSchema,
  byType: z.array(z.object({ type: z.enum(FIX_TYPES), choice: agentChoiceSchema }).strict()).max(FIX_TYPES.length),
}).strict();   // refine: tipos sem repetição
reviewStartInputSchema = scope.extend({ requestKey, reviewer: agentChoiceSchema, fixes, partial, allowOpenSessions, withoutCriteria }).strict();

// tasks.review.get (saída, só o que muda)
type FixChoices = { default: AgentChoice; byType: { type: FixType; choice: AgentChoice }[] };
type ReviewBatchView = { position: number; number: number | null; label: string; complexity: string | null;
  findings: string; choice: AgentChoice; state: "pending" | "running" | "failed" | "done" | "skipped"; sessionId: string | null };
type ReviewGetView = { /* … */ defaults: { reviewer: AgentChoice; fixes: FixChoices } };
type ReviewCycleView = { /* executor sai */ fixes: FixChoices;
  step: ReviewStep & { batch: { position: number; total: number; number: number | null; label: string; agent: SessionAgent } | null };
  rounds: (ReviewRoundView & { batches: ReviewBatchView[] })[] };
```

- **Erros:** os de hoje. A indisponibilidade de agente ou modelo usa o mesmo código da Execução, com `fieldErrors.type` = tipo (REQ-005). Um tipo repetido ou desconhecido, ou o campo `executor`, cai na validação Zod (`BAD_REQUEST`, REQ-006).
- **`ReviewProgress.executor`** (lista Em andamento) passa a ser o agente do lote da vez ou, sem lote, o do Padrão.
- **DAO do worker** (assinaturas novas):
  - `saveBatches({ cycleId, round, batches })`, idempotente por `(cycle, round)`;
  - `fixLabel({ cycleId, label })` / `setLabelSession({ cycleId, label, sessionId })`;
  - `advanceBatch({ cycleId, revision, finished, next, stepStartedAt })`: numa transação com a trava de `revision`, marca o lote `done`, o próximo `running` e troca `execute_session_id`;
  - `skipPending(cycleId)` no fim do ciclo.
- **Documento de etapa** no papel execute: `etapa: review` + `lote: N`. Sem a linha `lote`, só vale para o Relatório inteiro e para a rodada legada.

## 16. Fluxos principais

1. **Início:** `start` valida o Padrão e cada escolha por tipo com `requireReviewChoices` (que já recebe uma lista). Grava o ciclo (Padrão nas colunas `executor_*`) e as linhas `chosen = true` na mesma transação. O resto não muda.
2. **Revisão reprovada:** o `ReviewStepTurn.review` lê a etapa e registra a rodada como hoje. Antes da transição, `ReviewFixBatches.plan` lê o conteúdo da versão capturada (`reportVersionId`), roda o parser e grava os lotes da rodada (ou o Relatório inteiro). A transição para `executing` coloca o primeiro lote em `running`. `ReviewFixBatches.start` resolve o label: com sessão viva, envia o lote pelo `ReviewMessenger`; sem sessão viva, abre a sessão com `ReviewStepOpen` (escolha resolvida, propósito `review_execute`) e grava `setLabelSession`. Nos dois casos, `executeSessionId` aponta para essa sessão.
3. **Fim de um lote:** o `ReviewStepTurn.execution` lê a etapa com o número esperado (o leitor compara `lote` com o `number` do lote `running`). Se houver um próximo lote, `advanceBatch` e `ReviewFixBatches.start` rodam no mesmo passo (NFR-01). Se não houver, o lote é marcado `done` e segue a transição de hoje para `reviewing`.
4. **Rodada legada:** sem lotes na rodada, o caminho atual roda sem mudança (REQ-026, §14).
5. **Falha e nova tentativa:** a falha usa o `ReviewStepFailure` atual, com o motivo de `stageNotUpdatedReason` acrescido do lote e do tipo. O `retry` no papel execute refaz o lote `running`. Se a sessão está viva, envia a mensagem de nova tentativa do lote; se foi encerrada, abre outra para o label (substitui o `session_id`) e usa a instrução inicial do lote.
6. **Ressalvas → Pedir correção:** o `fix` lê os lotes do relatório de ressalvas (passo 2) e começa pelo primeiro lote, com a instrução de ressalvas.
7. **Fim do ciclo:** o `ReviewCycleFinisher` junta as sessões registradas no ciclo, as de todos os labels e as de `activeSessionIds`, e pede o encerramento. `skipPending` marca os lotes que não rodaram.

## 17. Decisões técnicas

### DEC-01 — Padrão nas colunas atuais; escolhas por tipo numa tabela de labels
- **Decisão:** `executor_*` vira o Padrão; `task_review_fix_labels` guarda as escolhas próprias e a sessão de cada label.
- **Alternativas consideradas:** 8 grupos de colunas no ciclo (rígido, não cobre tipos fora da lista); `jsonb` de escolhas (sem CHECK nem FK para a sessão); duas tabelas, uma para escolhas e outra para sessões (duplica a chave `cycle + label`).
- **Consequências:** ciclos antigos continuam válidos sem backfill. A sessão de um tipo fora da lista ganha uma linha `chosen = false`, e os padrões do próximo ciclo leem só as `chosen = true`.

### DEC-02 — Lotes da tabela do relatório capturado, com Relatório inteiro como saída
- **Decisão:** ler a tabela "Prompt de correção" da versão capturada, com regras estritas (RN-04). Qualquer desvio leva ao Relatório inteiro com o Padrão.
- **Alternativas consideradas:** pedir à revisão um arquivo estruturado com os lotes (muda a skill e o prompt, e duplica a informação); ler o arquivo no checkout (pode ter mudado, B-06); aceitar a tabela parcialmente (adivinha dependências).
- **Consequências:** o formato da skill vira contrato. Os 9 relatórios atuais entram como fixtures. Se a skill mudar o formato, o ciclo continua funcionando como hoje, sem lotes.

### DEC-03 — Uma execução ativa por vez, apontando para a sessão do lote
- **Decisão:** manter `execute_session_id` como "a sessão da vez" e trocar o valor a cada lote.
- **Alternativas consideradas:** o motor acompanhar várias sessões de execução ao mesmo tempo (reescreve falha, retry, guardas e a recuperação da #9); uma sessão nova por lote (descartada pela operadora; perde contexto e cache).
- **Consequências:** guardas, pausa por pergunta, falha por interrupção e recuperação após queda continuam valendo. `task_review_rounds.execute_session_id` passa a guardar a sessão do último lote. A lista de lotes dá o detalhe.

### DEC-04 — `lote: N` no documento de etapa
- **Decisão:** cada lote termina com `etapa: review` + `lote: N`, conferidos contra o lote da vez.
- **Alternativas consideradas:** um documento por lote (mais arquivos, e o leitor da #9 muda mais); só `etapa: review` (um turno que termina cedo passaria por lote concluído sem prova, B-09).
- **Consequências:** o valor `review` continua sendo a única etapa do papel execute, e o Relatório inteiro e a rodada legada continuam iguais.

### DEC-05 — Lotes em sequência
- **Decisão:** um lote por vez, pela ordem da REQ-008, garantida pelo índice parcial da §14.
- **Alternativas consideradas:** paralelo quando o relatório permitir (conflito de arquivos entre sessões, um checkout só).
- **Consequências:** ciclos mais longos quando há muitos lotes independentes. Fica em Sugestões.

### DEC-06 — `fixes` substitui `executor` sem compatibilidade
- **Decisão:** a entrada `executor` sai do `start`.
- **Alternativas consideradas:** aceitar os dois por um tempo, o que não tem sentido com um único cliente no mesmo monorepo e na mesma implantação.
- **Consequências:** web e API mudam juntas; um cliente antigo recebe `BAD_REQUEST`.

## 18. Segurança, privacidade e permissões

- A autorização não muda. `start` e `request` continuam conferindo a operadora no serviço (`claim`), e `get` confere o acesso ao trabalho. As tabelas novas só são lidas pelos DAOs do ciclo, já filtrados pelo trabalho.
- O texto do relatório é tratado como não confiável (NFR-02). O parser só aceita o formato da RN-04, e a interface mostra o tipo e os achados como texto.

## 19. Observabilidade

`logReview` ganha os eventos `batch_started` e `batch_finished`, com `cycleId`, `round`, `position`, `number`, `label`, `sessionId` e `durationMs`, e `batches_unreadable`, com o motivo da RN-04 que falhou. `step_failed` passa a trazer `number` e `label`.

## 20. Migração, rollout e reversão

- **Ordem:** migration → API e worker → web, na mesma implantação. Ciclos abertos seguem pela REQ-026.
- **Reversão:**
  - rollback da migration apaga as duas tabelas;
  - se o código antigo voltar com um ciclo no meio de um lote, ele vê `execute_session_id` da sessão do lote e espera `etapa: review`. Ao fim desse lote, passa para a revisão sem fazer os lotes restantes. A revisão seguinte reprova o que faltou, o que é aceitável;
  - as escolhas por tipo se perdem, e o Padrão continua como a Execução.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| A sessão corrige além do lote pedido | Média | Baixo | Instrução explícita; a revisão seguinte confere tudo o que foi tocado (P-02) |
| A skill muda o formato da tabela | Baixa | Médio | Relatório inteiro (DEC-02); fixtures com relatórios reais |
| Muitas sessões abertas num ciclo com vários tipos | Média | Baixo | NFR-04; encerradas no fim (REQ-025) |
| Corrida entre o fim de um lote e "Parar revisão" | Baixa | Médio | `advanceBatch` sob a trava de `revision`; ação pendente tem precedência, como hoje |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

A estratégia segue a skill `software-testing`:
- **Vitest em `packages/api`:** testes unitários das regras puras (parser, resolução, prompts, leitor de etapa) e testes de integração com o Postgres descartável e o runtime roteirizado. O banco é real onde o risco é transação, índice parcial e cascata.
- **Vitest e Testing Library em `apps/web`:** formulário, resumo, lista de lotes e títulos.
- **Playwright:** uma jornada, com a skill `e2e-environment` e `FLOW_DEV_SESSION_FAKE_SCRIPT`.

Fronteiras:
- **Reais:** banco, serviços, DAOs, captura de artefato, fila de mensagens e worker.
- **Dublês:** só os runtimes de agente (roteirizados, gravando `review-NNN.md` e `etapa.md`).
- **Controle:** relógio e IDs pelos `now` e `requestKey` injetados.

Fixtures do parser: cópias dos relatórios reais `publicacao-com-commits-e-pr/reviews/review-001.md` (3 lotes, dependência), `revisao-na-execucao-direta/reviews/review-003.md` (1 lote) e um relatório anterior a `802f2eb` (sem tabela).

**Sem prova automática:** se Claude e Codex reais corrigem só o lote pedido e gravam `lote: N` corretamente (P-02). Isso fica para o teste manual da operadora.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | REQ-007, REQ-008, REQ-015 (ilegível), RN-04, B-02, B-03, B-04, NFR-02 | lote com dependência fora de ordem; tabela torta aceita; texto do relatório vazando | função pura + fixtures reais | 3 lotes com dep → ordem 1,2,3; dep para frente → 1,3,2; ciclo, dep inexistente, número repetido, tipo inválido, 31 lotes, sem tabela → ilegível; "Backend" → backend; achados cortados em 200 |
| V-02 | RN-01, RN-02, RN-03 | tipo fora da lista sem Padrão; padrões lendo linhas `chosen = false` | função pura | resolução própria/Padrão/fora da lista/Relatório inteiro; defaults sem ciclo, de ciclo antigo e de ciclo novo |
| V-03 | REQ-012, REQ-015 (instrução), REQ-024 (instrução), DEC-04, B-09 | instrução sem o número do lote; leitor aceitando lote errado | funções puras (prompts + `readStage`) | inicial, continuação e ressalvas por lote; Relatório inteiro = texto de hoje; `lote: 2` aceito, `lote: 3` e ausente recusados; sem lote aceito só no legado |
| V-04 | US-01 (cen. 2–4), REQ-004, REQ-005, REQ-006 | escolha por tipo não gravada; tipo indisponível cria ciclo; `executor` antigo aceito | serviço + Postgres + catálogo | grava Padrão + 2 próprias; Codex indisponível para test → erro com tipo e nenhum ciclo; tipo repetido, desconhecido ou `executor` → BAD_REQUEST |
| V-05 | US-02 (cen. 1, 2), REQ-009–REQ-011, REQ-013, REQ-014, B-01, NFR-01, NFR-04 | lote no modelo errado; nova sessão para tipo que já tem; dois lotes ao mesmo tempo | ciclo + Postgres + runtime roteirizado + worker | 3 lotes, 2 tipos → sessões e escolhas certas, ordem, mensagem na backend; rodada 2 reaproveita; B-01; índice parcial recusa dois `running` |
| V-06 | US-02 (cen. 3, 4), REQ-015, B-06, B-08 | relatório sem tabela trava o ciclo; lote lido do arquivo alterado | ciclo + Postgres + captura real | sem tabela → Relatório inteiro com o Padrão; tipo "database" → sessão própria com o Padrão; arquivo regravado depois da captura não muda os lotes |
| V-07 | US-04 (cen. 1, 2), REQ-016, REQ-022, REQ-023, B-07, B-10 | retry refaz lote concluído; motivo sem lote; sessão encerrada não substituída | ciclo + Postgres + runtime roteirizado | turno sem etapa no lote 2 → Falhou com motivo; retry com sessão viva e com sessão encerrada; reinício do worker no meio; sessão encerrada entre rodadas |
| V-08 | US-04 (cen. 3, 4), REQ-024, REQ-025 | ressalvas ignorando lotes; sessão de tipo fica aberta | ciclo + Postgres | Pedir correção com 2 lotes; Parar com backend e refactor abertas → todas encerradas e lotes restantes "Não executado" |
| V-09 | REQ-026, §9, §20, B-05 | ciclo antigo quebra; regressão nas suítes da #9 e da #22 | Postgres + suítes existentes | ciclo sem labels em `executing` termina como hoje; pergunta da sessão de correção pausa o ciclo; as suítes `review-cycle-*` e da rota direta passam sem mudar os oráculos (só a troca de `executor` por `fixes`) |
| V-10 | §14 (cascata), §9 (exclusão) | lotes órfãos | DAO + Postgres | excluir a Issue apaga labels e lotes |
| V-11 | US-01 (cen. 1, 3), REQ-001–REQ-003, NFR-03 | campo antigo ainda na tela; preenchimento errado; disclosure sem teclado | componentes | Padrão visível; abre/fecha por teclado com `aria-expanded`; 8 tipos com "Seguir o padrão"; prefill do último ciclo; envio com `fixes` |
| V-12 | US-03, REQ-017–REQ-021, RN-07 | lote sem estado; título sem lote; sessão sem tipo | componentes + leitura `reviewProgressReads` com Postgres | lista com Na fila/Executando/Falhou/Concluído/Não executado; título "Corrigindo lote 2 de 3 (backend)"; Relatório inteiro; resumo com Correções; rótulo "Correção da revisão · backend"; Em andamento com o agente do lote |
| V-13 | US-01 + US-02 + US-03 ponta a ponta | partes não ligadas | UI + API + banco e2e + runtime roteirizado | iniciar com refactor próprio → revisão roteirizada reprova com lote backend e lote refactor → duas sessões de correção aparecem com o tipo → rodada 2 Aprovada, lotes Concluídos |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes.
- `pnpm --dir apps/web test` verde.
- `pnpm typecheck` e `pnpm lint` verdes.
- `pnpm --dir apps/web e2e:prepare` e depois o spec Playwright da V-13 passando, sem `fixme`; os specs `direct-execution-review` e `publication` continuam passando.
- Migration registrada no journal, com rollback.
- Nenhum `[PRECISA ESCLARECER]` na spec; spec atualizada com o que mudar na implementação.

---

## Questões em aberto

Nenhuma. As decisões de produto foram respondidas pela operadora em 2026-11-28: label = tipo; escolha no início, fixa; uma sessão por tipo; Padrão + "Escolher por tipo"; o campo Execução sai; relatório sem lotes vira Relatório inteiro.

## Sugestões fora do escopo

- **Lotes em paralelo** quando o relatório marcar arquivos disjuntos. Encurta ciclos longos, mas exige worktrees separados ou controle de conflito.
- **Sugerir o modelo pela complexidade** (por exemplo, `low` → modelo rápido) no preenchimento. A skill já classifica o risco, mas a escolha final continuaria por tipo.
- **Ler os tipos de `.compozy/config.toml`** quando o projeto tiver o arquivo, para repositórios com tipos próprios.
- **Mesma escolha por tipo na correção do QA** (Issue #16), se ela passar a gerar lotes.

## Histórico

- 2026-11-28 — Criação da spec a partir da Issue #26, com as decisões da operadora.
- 2026-11-28 — Spec aprovada pela operadora, sem mudanças.
