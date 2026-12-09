# Spec: Repaginação das etapas do trabalho atribuído

> **Status:** Em revisão · **Data:** 2026-12-09 · **Nível:** L4 ancorada (várias sessões; depois, spec-to-tasks)
> **Issue:** #38 · **Rota aprovada:** PRD · Complexidade Alta
> **Contexto lido:** `apps/web/src/features/issues/assigned-work/components/{WorkDetail,WorkHeader,OperatorStages,StageTabs,StageTabList,PlanningStage,PlanningActions,SpecStage,TasksStage,TaskSetBody,ExecutionPlanEditor,PlanRunBar,PlanSaveBar,ReviewStage,ReviewActions,ReviewStartForm,QaStage,QaControls,QaActions,QaStartForm,PublicationStage,PublicationForm,WorktreeRemoval}.tsx`, `stageTabs.ts`, `sessionStageModel.ts`, `reviewModel.ts`, `qaModel.ts`, `publicationModel.ts`, `planRunModel.ts`, `apps/web/DESIGN.md` (Abas de etapa, Planejamento, Plano de execução), `apps/web/e2e/*.spec.ts`, `playwright.config.ts` (Desktop Chrome, 1280×720)

## Resumo para revisão

- **O que muda:** a tela do trabalho ganha um cabeçalho compacto, e o que fica acima das etapas hoje (fonte, reivindicação, contas e excluir) vai para uma aba "Detalhes", a última da lista. Cada etapa passa a abrir com uma **barra da etapa** fixa: o estado em uma frase, a próxima ação e todas as ações da etapa juntas. Os formulários de início (revisão, QA, publicação e nova tentativa de QA) abrem em dialog a partir dessa barra. Planejamento, Tarefas, Revisão e QA ganham sub-abas.
- **Por quê:** hoje as etapas começam abaixo da dobra e as ações ficam espalhadas. A aba Tarefas tem cerca de 12 botões em 6 lugares diferentes, e nada diz em um único ponto o que está acontecendo.
- **Decisões principais:** DEC-01 (barra única alimentada por cada etapa), DEC-02 (formulários de início em dialog), DEC-03 (sub-abas que seguem o fluxo), DEC-04 (Detalhes como aba), DEC-05 (salvar o plano pela barra), DEC-06 (aceite medido por e2e na viewport).
- **Riscos principais:** cerca de 10 specs e2e e dezenas de testes de componente usam a estrutura atual (mitigação: manter os rótulos dos botões, REQ-040). A barra fixa pode ocupar tela demais no celular (mitigação: NFR-01 com limite medido).
- **Como vamos verificar:** testes de componente por etapa (estado → frase e ações da barra), testes de unidade da escolha de sub-aba e e2e com `toBeInViewport` em 1280×720 e 390×844 para a ação principal de cada etapa.
- **Pendências:** nenhuma bloqueante. S-1 e S-2 estão em Sugestões fora do escopo.

---

# Parte 1 — Produto (o quê e por quê)

## 1. Contexto e problema

O detalhe de um trabalho atribuído mostra uma etapa por vez em abas: Planejamento · Spec · Tarefas · Revisão · QA · Publicação (DESIGN.md, "Abas de etapa"). Acima das abas, a tela empilha o link de volta, o título, a fonte da Issue, o painel de reivindicação e permissões, o botão de excluir, dois avisos possíveis e a seção "Contas deste trabalho". Em 1280×720, a lista de etapas fica no limite da dobra ou abaixo dela.

Dentro de cada etapa, não existe um lugar fixo para o estado e as ações. No Planejamento, a "Próxima ação" fica no topo, e "Iniciar sessão" e "Refazer planejamento" ficam no fim, depois da decisão. Na aba Tarefas, os controles do plano (executar, atalhos, iniciar por cartão, salvar) ficam abaixo da tabela de tarefas e do visualizador. Em Revisão, QA e Publicação, o formulário de início fica no meio do conteúdo.

A Issue pede uma repaginada de **todas** as etapas, com atenção especial à execução: ações agrupadas e estado claro.

## 2. Usuários e papéis

| Papel | O que precisa |
|---|---|
| Pessoa operadora (reivindicou o trabalho e pode operar) | Saber em um olhar o que está acontecendo na etapa e agir sem procurar o botão nem rolar a tela |
| Leitora (membro do projeto sem operar) | Acompanhar o mesmo estado, no mesmo lugar, sem controles operacionais |

Permissões não mudam: quem pode agir em cada etapa continua sendo decidido pelas regras atuais (poder operar, reivindicação, permissões do planejamento e trabalho local encerrado).

## 3. Objetivos

- O-1: ao abrir um trabalho, a lista de etapas, o estado da etapa aberta e a ação principal dela aparecem sem rolar a tela, em desktop e no celular.
- O-2: cada etapa reúne as ações dela num único grupo, a barra da etapa. As exceções são ações que pertencem a um item (um cartão de sessão do plano, uma rodada, uma tarefa).
- O-3: conteúdo longo (decisão e linha do tempo, tarefas e plano, andamento e rodadas, plano de QA e relatórios) fica dividido em sub-abas, em vez de empilhado.
- O-4: o padrão é o mesmo em todas as etapas, para quem opera e para quem lê.

## 4. Fora de escopo

- **Regras, permissões, estados e contratos das etapas.** A mudança é só de tela; nenhuma procedure, tabela ou estado novo.
- **O dialog do terminal (`SessionDialog`).** Já é um dialog com abas por sessão. A Issue reclama das telas das etapas, não da conversa.
- **Uma aba própria de Execução.** Foi considerada e recusada pela pessoa operadora: a execução do plano fica numa sub-aba de Tarefas, e a execução direta continua em Planejamento.
- **A fila "Trabalho atribuído" e a lista "Em andamento".** São outras telas e não mostram etapas.
- **Novos textos de ação.** Os rótulos atuais dos botões são mantidos (REQ-040); só muda onde eles ficam.

## 5. Histórias de usuário

### US-01 — Ver o estado e a ação da vez sem rolar (P1)
Como pessoa operadora, quero abrir um trabalho e ver logo de cara a etapa da vez, o que está acontecendo nela e o botão que devo apertar, para agir sem procurar.
- **Por que P1:** é o problema central da Issue.
- **Teste independente:** abrir trabalhos em estados diferentes e conferir que a barra e a ação principal estão na viewport.
- **Cenários de aceite:**
  1. **Dado** um trabalho com o planejamento em revisão, **quando** a operadora abre a página em 1280×720, **então** a aba Planejamento está aberta e a barra mostra "Revisar a rota e aprovar o planejamento" (frase atual da próxima ação), com "Aprovar planejamento" e "Alterar rota" visíveis sem rolar.
  2. **Dado** o mesmo trabalho em 390×844, **quando** a página abre, **então** a barra e "Aprovar planejamento" também estão visíveis sem rolar.
  3. **Dado** a aba Tarefas com 12 tarefas e um plano de 4 sessões, **quando** a operadora rola até o fim do plano, **então** a lista de etapas e a barra continuam visíveis no topo.
  4. **Dado** uma revisão cuja sessão pergunta algo à operadora, **quando** a aba Revisão abre, **então** a barra diz que a sessão aguarda resposta e "Ver terminal" é o botão principal.

### US-02 — Operar a execução do plano num só lugar (P1)
Como pessoa operadora, quero controlar a execução do plano (executar, pausar, retomar e salvar) pela barra da etapa Tarefas, e ver o plano separado da lista de tarefas, para entender o que está rodando.
- **Por que P1:** a Issue cita as telas de execução como as piores.
- **Teste independente:** um conjunto de tarefas legível, com plano salvo e execução em curso.
- **Cenários de aceite:**
  1. **Dado** um plano salvo e pronto, **quando** a aba Tarefas abre, **então** a sub-aba "Plano de execução" está selecionada e a barra mostra "Executar o plano".
  2. **Dado** o plano executando a Sessão 2, **quando** a aba abre, **então** a barra diz "Executando · Sessão 2" e oferece "Pausar".
  3. **Dado** que a operadora mudou o agente da Sessão 3 sem salvar, **quando** olha a barra, **então** ela mostra "Alterações não salvas", com "Salvar" e "Recarregar o plano", e "Executar o plano" fica oculto até salvar.
  4. **Dado** que as tarefas ainda estão sendo geradas e não há conjunto, **quando** a aba Tarefas abre, **então** a sub-aba "Tarefas" está selecionada e a barra mostra "Nenhuma tarefa gerada ainda." com "Ver terminal".

### US-03 — Planejamento e execução direta com barra e sub-abas (P1)
Como pessoa operadora, quero que o Planejamento mostre na barra a ação da vez (analisar, aprovar, escolher onde trabalhar, iniciar sessão), com a decisão e a linha do tempo em sub-abas, para seguir a execução direta sem rolar.
- **Teste independente:** planejamento nos estados Aguardando, Em revisão, Falhou e Aprovado, com e sem escolha de worktree.
- **Cenários de aceite:**
  1. **Dado** um planejamento aprovado sem escolha de worktree, **quando** a aba abre, **então** a barra diz "Escolha onde trabalhar antes de iniciar", "Iniciar sessão" aparece desabilitado e a sub-aba "Decisão" mostra "Onde trabalhar".
  2. **Dado** um planejamento aprovado com worktree escolhido e uma sessão da rota encerrada, **quando** a aba abre, **então** a barra mostra o estado da sessão, "Iniciar sessão", "Ver terminal · Encerrada" e "Refazer planejamento".
  3. **Dado** a análise falhou, **quando** a aba abre, **então** a barra mostra a falha e "Tentar novamente".
  4. **Dado** um trabalho sem nenhuma ação aceita, **quando** a página abre, **então** o aviso "Trabalho ainda não iniciado" aparece como frase da barra do Planejamento, e não como bloco separado acima das abas.

### US-04 — Revisão e QA com barra, sub-abas e início em dialog (P2)
Como pessoa operadora, quero iniciar, aceitar, pedir correção, tentar de novo ou parar a revisão e o QA pela barra, e ler rodadas e relatórios numa sub-aba própria, para não misturar decisão com leitura.
- **Cenários de aceite:**
  1. **Dado** uma revisão ainda não iniciada, **quando** a operadora clica em "Iniciar revisão" na barra, **então** abre um dialog com revisor, correções e o aviso de tarefas faltando. Confirmar inicia a revisão e o dialog do terminal abre, como hoje.
  2. **Dado** uma revisão com ressalvas na rodada 2, **quando** a aba abre, **então** a barra mostra a frase das ressalvas com "Aceitar ressalvas" e "Pedir correção", e a sub-aba "Rodadas" lista as duas rodadas com os relatórios.
  3. **Dado** um QA que falhou, **quando** a operadora clica em "Tentar de novo", **então** abre um dialog com os campos de agente da nova tentativa, e confirmar envia a ação.
  4. **Dado** que a operadora clicou em "Parar revisão", **quando** a confirmação aparece e ela cancela, **então** nada é enviado.

### US-05 — Spec e Publicação com barra (P2)
Como pessoa operadora, quero que Spec e Publicação sigam o mesmo padrão, com Gerar tarefas, Publicar e Remover worktree na barra.
- **Cenários de aceite:**
  1. **Dado** uma spec capturada e nenhum conjunto de tarefas, **quando** a aba Spec abre, **então** a barra mostra o horário da captura com "Gerar tarefas" e "Ver terminal".
  2. **Dado** uma revisão aceita e nada publicado, **quando** a aba Publicação abre, **então** a barra mostra "Publicar". O clique abre um dialog com a branch, a base, a referência e o agente, e o envio funciona como hoje.
  3. **Dado** um PR aberto, **quando** a aba abre, **então** a barra mostra o link do PR, "Publicar de novo" e "Remover worktree". Com mudanças pendentes, "Remover worktree" fica desabilitado e a barra mostra o motivo.

### US-06 — Detalhes do trabalho numa aba (P2)
Como pessoa operadora, quero que a fonte da Issue, a reivindicação e permissões, as contas do trabalho e a exclusão fiquem numa aba "Detalhes", para que não empurrem as etapas para baixo.
- **Cenários de aceite:**
  1. **Dado** qualquer trabalho, **quando** a página abre, **então** o cabeçalho tem uma faixa só: `#N`, título e o selo da reivindicação ("Reivindicada · você"). "Detalhes" é a última aba da lista e nunca abre sozinha.
  2. **Dado** que a operadora abre "Detalhes", **então** vê a fonte (origem, revisão, data, hash e link), a reivindicação e permissões, "Contas deste trabalho" com os seletores funcionando e "Excluir".
  3. **Dado** que a Issue mudou no GitHub depois do snapshot, **quando** a página abre, **então** o aviso da fonte alterada continua acima das abas, numa linha.

### US-07 — Leitora vê o mesmo layout sem controles (P2)
Como leitora, quero ver a mesma barra, com o estado da etapa, sem botões de ação, para acompanhar sem confusão.
- **Cenários de aceite:**
  1. **Dado** uma leitora numa revisão em andamento, **quando** a aba abre, **então** a barra mostra a frase de estado e "Ver terminal", e nenhum botão operacional.
  2. **Dado** uma leitora, **quando** a página abre, **então** o selo do cabeçalho diz "Somente leitura".

## 6. Requisitos funcionais

**Cabeçalho e Detalhes**
- **REQ-001** (US-06): A página do trabalho DEVE mostrar, acima das abas, apenas o link de volta e uma faixa com `#N`, o título e o selo da reivindicação (RN-05).
- **REQ-002** (US-06): A lista de abas DEVE terminar com a aba "Detalhes", que contém a fonte da Issue, a reivindicação e permissões, "Contas deste trabalho" e a ação de excluir, com o comportamento atual de cada uma.
- **REQ-003** (US-06): A aba "Detalhes" NÃO DEVE ser escolhida como aba inicial nem pelo acompanhamento do fluxo.
- **REQ-004** (US-06): ENQUANTO a fonte da Issue tiver mudado depois do snapshot, a página DEVE mostrar o aviso numa linha entre o cabeçalho e as abas.
- **REQ-005** (US-03): ENQUANTO nenhuma ação tiver sido aceita para o trabalho, a barra do Planejamento DEVE mostrar "Trabalho ainda não iniciado" e a explicação atual. O bloco separado deixa de existir.

**Barra da etapa**
- **REQ-010** (US-01): Cada etapa DEVE abrir com uma barra contendo a frase de estado, uma linha opcional de detalhe, a ação principal e as ações secundárias definidas em RN-01 para o estado corrente.
- **REQ-011** (US-01): A lista de etapas e a barra da etapa aberta DEVEM permanecer visíveis no topo durante a rolagem da página.
- **REQ-012** (US-01): QUANDO uma ação da barra falhar ou o envio ficar incerto, a barra DEVE mostrar a mensagem (`role="alert"` ou `status`, como hoje) e as ações de recuperação existentes ("Revisar a rota salva", "Verificar envio", "Reenviar a mesma ação").
- **REQ-013** (US-01): ENQUANTO a sessão ligada à etapa aguardar resposta da operadora, a barra DEVE dizer que a sessão aguarda resposta e mostrar "Ver terminal" como ação principal.
- **REQ-014** (US-01): Ações que exigem confirmação hoje (parar revisão ou QA, remover worktree, refazer o planejamento, gerar tarefas de novo, iniciar sessão do plano mesmo assim) DEVEM continuar exigindo a mesma confirmação, aberta a partir do botão da barra ou do item.
- **REQ-015** (US-01): A barra NÃO DEVE mostrar uma ação indisponível no estado corrente. Uma ação visível, mas bloqueada, DEVE aparecer desabilitada, com o motivo em texto ligado por `aria-describedby`. Isso vale para "Iniciar sessão" sem worktree, "Remover worktree" bloqueado, "Publicar" bloqueado e "Iniciar revisão" com bloqueio.

**Formulários de início em dialog**
- **REQ-020** (US-04, US-05): QUANDO a operadora acionar "Iniciar revisão", "Iniciar QA", "Publicar", "Tentar de novo" ou "Publicar de novo" (publicação), ou "Tentar de novo" (QA), o sistema DEVE abrir um dialog com os campos e avisos que hoje ficam no painel, além das confirmações internas (sessões abertas, revisão parcial, sem critérios).
- **REQ-021** (US-04): QUANDO o início for aceito, o sistema DEVE fechar o dialog do formulário e abrir o dialog do terminal da nova sessão, como hoje.
- **REQ-022** (US-04): SE o início for recusado, ENTÃO o dialog DEVE continuar aberto, com os valores escolhidos e a mensagem de erro.
- **REQ-023** (US-04): QUANDO o dialog fechar sem envio, o foco DEVE voltar ao botão da barra que o abriu.

**Sub-abas**
- **REQ-030** (US-03): O Planejamento DEVE ter as sub-abas "Decisão" (decisão, troca de rota, seletor "Alterar rota", "Onde trabalhar") e "Linha do tempo" (o trilho de paradas atual).
- **REQ-031** (US-02): Tarefas DEVE ter as sub-abas "Tarefas" (cabeçalho do conjunto com "Visão geral", a tabela, os avisos do conjunto e o visualizador) e "Plano de execução" (o plano inteiro: avisos de plano desatualizado e de troca de pasta, atalhos Montar, cartões, "Nova sessão" e "Sem sessão").
- **REQ-032** (US-04): Revisão DEVE ter as sub-abas "Andamento" (revisor, correções, base da revisão e partes da rodada corrente) e "Rodadas" (lista de rodadas e visualizador dos relatórios).
- **REQ-033** (US-04): QA DEVE ter as sub-abas "Plano de QA" e "Rodadas" (lista de rodadas e relatório da rodada escolhida).
- **REQ-034** (US-02, US-03, US-04): QUANDO uma etapa com sub-abas abrir, o sistema DEVE selecionar a sub-aba definida em RN-02 para o estado corrente.
- **REQ-035** (US-02): A escolha manual de uma sub-aba DEVE valer até a sub-aba indicada por RN-02 mudar. A partir daí, a tela segue o fluxo, como já acontece nas abas de etapa.
- **REQ-036** (US-01): As sub-abas DEVEM ser um `tablist` com nome acessível próprio, trocáveis por clique e pelas setas esquerda e direita.
- **REQ-037** (US-01): ENQUANTO uma sub-aba não tiver conteúdo (por exemplo, Rodadas sem rodada, ou Plano de execução sem conjunto legível), ela DEVE aparecer desabilitada ou mostrar o estado vazio com a frase de RN-03, sem erro.

**Rótulos, plano e leitura**
- **REQ-040** (todas): Os rótulos visíveis e os nomes acessíveis dos botões, campos, regiões e abas de etapa atuais DEVEM ser mantidos. Novos são só os nomes de sub-aba, "Detalhes" e as frases de RN-01 marcadas como novas.
- **REQ-041** (US-02): ENQUANTO o plano tiver alterações não salvas, a barra de Tarefas DEVE mostrar "Alterações não salvas", "Salvar" e "Recarregar o plano". A barra de salvar que hoje gruda no pé do plano deixa de existir.
- **REQ-042** (US-02): As ações de cada sessão do plano (agente, conta, tarefas, ordem, remover e iniciar) DEVEM continuar no cartão da sessão.
- **REQ-043** (US-07): ENQUANTO quem vê não puder operar, a barra DEVE mostrar a frase de estado da leitora (RN-01, coluna "Leitora") e só ações de leitura ("Ver terminal", "Abrir conversa", link do PR).

## 7. Regras de negócio

**RN-01 — Conteúdo da barra por etapa e estado.** A frase reaproveita os textos e modelos atuais. "(nova)" marca frase sem equivalente hoje. As ações listam rótulos atuais; P = principal, S = secundária. A leitora vê a mesma frase (com a variante de leitora, quando já existe) e só ações de leitura.

| Etapa | Estado | Frase de estado | P | S |
|---|---|---|---|---|
| Planejamento | Aguardando, pode iniciar | "Trabalho ainda não iniciado" (REQ-005) ou "Aguardando planejamento" + explicação | Analisar próxima etapa | — |
| Planejamento | Aguardando, sem poder iniciar | "Aguardando planejamento" + motivo | — | — |
| Planejamento | Analisando | estado da operação ("Planejamento em análise") | — | — |
| Planejamento | Falhou | "Análise falhou" + motivo | Tentar novamente | — |
| Planejamento | Em revisão | "Revisar a rota e aprovar o planejamento" (frase atual da próxima ação) | Aprovar planejamento | Alterar rota (abre o seletor na sub-aba Decisão) |
| Planejamento | Aprovado, sem worktree | "Escolha onde trabalhar antes de iniciar" (nova) | Iniciar sessão (desabilitado, REQ-015) | — |
| Planejamento | Aprovado, com worktree | estado da sessão da rota ou "Aprovado" | Iniciar sessão | Ver terminal · estado; Refazer planejamento |
| Spec | qualquer | "Spec capturada" + horário em mono (nova) | Gerar tarefas (sem conjunto) | Ver terminal |
| Tarefas | sem conjunto | "Nenhuma tarefa gerada ainda." | Gerar tarefas | Ver terminal |
| Tarefas | conjunto ilegível | aviso atual do conjunto | — | Gerar tarefas de novo; Ver terminal |
| Tarefas | conjunto legível, plano sem execução | resumo do conjunto (tarefas · concluídas · mini) | Executar o plano (quando liberado) | Gerar tarefas de novo; Ver terminal |
| Tarefas | plano executando, pausado ou concluído | texto da execução ("Executando · Sessão 2", "Pausada: …", "Plano concluído") | Pausar ou Retomar | Gerar tarefas de novo; Ver terminal |
| Tarefas | alterações não salvas | "Alterações não salvas" | Salvar | Recarregar o plano |
| Revisão | sem ciclo ou ciclo final | frase atual da revisão | Iniciar revisão (dialog) | Ver terminal |
| Revisão | revisando ou executando | frase atual (rodada, agente) | — | Parar revisão; Ver terminal |
| Revisão | ressalvas, aprovada, falhou | frase atual | Aceitar ressalvas / Aceitar revisão / Tentar de novo | Pedir correção / Encerrar revisão; Ver terminal |
| QA | sem ciclo ou ciclo final | frase atual do QA + aviso do portão | Iniciar QA (dialog) | Ver terminal |
| QA | revisando ou executando | frase atual | — | Parar QA; Ver terminal |
| QA | ressalvas ou falhou | frase atual | Aceitar ressalvas / Tentar de novo (dialog) | Pedir correção / Encerrar QA; Ver terminal |
| Publicação | nada publicado ou bloqueado | frase atual + motivo do bloqueio | Publicar / Tentar de novo (dialog) | — |
| Publicação | publicando | "Publicando…" (frase atual) | — | Abrir conversa |
| Publicação | PR aberto | frase atual + link do PR | Publicar de novo (dialog) | Remover worktree |
| Publicação | worktree removido | frase atual + quem removeu | — | link do último PR |

Em qualquer linha, quando vale REQ-013, "Ver terminal" vira a ação principal e a frase passa a "Sessão aguardando sua resposta" (nova; para a leitora, "Aguardando a pessoa operadora"). Enquanto um pedido da revisão ou do QA está sendo aplicado, a barra mostra a frase atual de "aplicando" e nenhuma ação.

**RN-02 — Sub-aba inicial.**

| Etapa | Sub-aba inicial |
|---|---|
| Planejamento | "Decisão", sempre |
| Tarefas | "Plano de execução" quando há conjunto legível e um plano salvo com pelo menos uma sessão; senão "Tarefas" |
| Revisão | "Rodadas" quando o ciclo é final e tem pelo menos uma rodada com relatório; senão "Andamento" |
| QA | "Rodadas" quando há uma rodada com relatório e veredito (a mesma regra da rodada padrão de hoje); senão "Plano de QA" |

**RN-03 — Estados vazios das sub-abas.** "Linha do tempo" sempre tem ao menos uma parada. "Plano de execução" sem conjunto legível fica desabilitada. "Rodadas" sem rodada mostra "Nenhuma rodada ainda." (nova). "Plano de QA" usa os textos atuais ("Carregando o plano…" e o aviso de plano reaproveitado).

**RN-04 — Ordem das abas.** Planejamento · Spec · Tarefas · Revisão · QA · Publicação · Detalhes. As regras de quando cada aba de etapa aparece não mudam. "Detalhes" aparece sempre, sem parada de estado, com a legenda "Fonte, permissões e contas" (nova).

**RN-05 — Selo da reivindicação no cabeçalho.** Reivindicada e você opera: "Reivindicada · você". Reivindicada por outra pessoa: "Reivindicada · outra pessoa do projeto". Quem não pode operar recebe "Somente leitura" ao lado. Nos demais estados, o rótulo atual (`CLAIM_STATE_LABEL`). A explicação longa fica em Detalhes.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | Só a etapa Planejamento existe | A lista mostra Planejamento e Detalhes; não existe mais o caso "uma etapa sem lista" | RN-04 |
| B-02 | A operadora está em "Rodadas" e uma nova rodada começa (o ciclo deixa de ser final) | A sub-aba indicada muda para "Andamento" e a tela segue o fluxo | REQ-035 |
| B-03 | Dialog de início aberto enquanto o polling muda o estado (outra aba iniciou a revisão) | O envio é recusado pelo servidor como hoje, e o dialog mostra o erro (REQ-022). O dialog não fecha sozinho no meio da edição | REQ-022 |
| B-04 | Alterações não salvas no plano e a operadora troca de sub-aba ou de etapa | As alterações continuam na memória da página, e a barra de Tarefas mantém "Alterações não salvas" ao voltar | REQ-041 |
| B-05 | Barra com 3 ações e frase longa no celular | As ações quebram para uma segunda linha dentro da barra, sem rolagem horizontal, dentro do limite de NFR-01 | NFR-01 |
| B-06 | Trabalho local encerrado (worktree removido) | Todas as barras ficam em modo leitura, como hoje (`operate` falso) | REQ-043 |
| B-07 | A tela abre por link direto com falha de acesso | O aviso de acesso atual continua no lugar do conteúdo, sem abas | — |

## 9. Comportamento que não muda

- QUANDO a página abrir, o sistema DEVE CONTINUAR A escolher a etapa inicial pela regra atual (QA aberto, revisão aberta, etapa da sessão ativa, Tarefas com conjunto, Spec, Planejamento) e a seguir o fluxo quando ela muda.
- QUANDO uma sessão for iniciada por qualquer botão, o sistema DEVE CONTINUAR A abrir o dialog do terminal dessa sessão.
- O sistema DEVE CONTINUAR A marcar a aba com "aguardando você" e a parada âmbar nas mesmas condições.
- O sistema DEVE CONTINUAR A aplicar as mesmas permissões, confirmações, polling e mensagens de erro de cada ação.
- QUANDO a pessoa operadora escolher a conta do trabalho (agora em Detalhes), o sistema DEVE CONTINUAR A aplicá-la só às sessões novas.
- O sistema DEVE CONTINUAR A permitir arrastar tarefas e sessões no plano, e a selecionar tarefas pelo dialog de tarefas da sessão.

## 10. Requisitos não funcionais

- **NFR-01** (layout): em 1280×720 e em 390×844, com a página no topo, a lista de etapas, a frase da barra e a ação principal da etapa aberta DEVEM estar inteiramente na viewport. A área fixa (lista de etapas + barra) DEVE ocupar no máximo 35% da altura da viewport nas duas medidas.
- **NFR-02** (acessibilidade): a barra é uma `region` com nome "Estado e ações da etapa" (nova). A frase de estado fica numa região `aria-live="polite"`. Os dialogs usam o padrão de foco atual (`useDialogFocus`): foco no título ao abrir, Esc fecha, foco volta ao gatilho. As sub-abas seguem REQ-036.
- **NFR-03** (movimento): nenhuma animação nova além das existentes (`row-strike`, pulso), todas desligadas com `prefers-reduced-motion`.

## 11. Premissas e dependências

- P-1: os textos de estado atuais (frases da revisão, do QA, da publicação e da execução do plano) são bons o bastante para a barra. Só entram frases novas onde marcado em RN-01.
- P-2: "Ver terminal" de cada etapa continua apontando para a mesma sessão de hoje (rota, geração, passo da revisão, sessão do QA, publicação).
- P-3: a viewport de desktop do e2e é a padrão do projeto (Desktop Chrome, 1280×720). A de celular é 390×844.
- P-4: o DESIGN.md é atualizado junto (Abas de etapa, Planejamento, Plano de execução, nova Barra da etapa, Sub-abas e Detalhes). A regra "com uma única etapa não há lista" é revogada (B-01).

---

# Parte 2 — Técnica (como)

## 12. Visão geral da solução

Hoje cada hook de aba (`useTasksTab`, `useReviewTab`, `useQaStageTab`, `usePublicationTab` e o lead montado em `OperatorStages`) devolve um `StageTab { id, label, state, panel }`, e `StageTabs` desenha a lista fixa e o painel. A solução estende esse contrato com a barra: cada etapa passa a devolver também o conteúdo da barra, e `StageTabs` desenha, dentro da mesma faixa fixa, a lista e a barra da aba ativa. Com isso, cada etapa decide o próprio conteúdo (frase, detalhe, ações), e o layout, a fixação e a acessibilidade ficam num componente só.

Para a barra controlar o que hoje vive no fundo do painel, parte do estado sobe para o hook da aba. O caso principal é o plano de execução: `useExecutionPlan` e `usePlanRun` saem de `ExecutionPlanEditor`/`PlanRunSection` para `useTasksTab`, e o editor recebe o estado por props. Revisão, QA e Publicação já compartilham o estado da etapa entre o hook da aba e o painel (`stage` em `useReviewTab`, `useQaTab`, `usePublicationStage`). Os formulários de início passam a ser filhos de um dialog genérico de formulário. As sub-abas reusam o mecanismo de "escolha manual até o fluxo mudar" de `StageTabs`, extraído para um hook.

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| `StageTab` (tipo) | Ganha `bar: StageBarContent` (frase, detalhe, mensagem, ações principal e secundárias como nós) e, opcionalmente, `subTabs` | `stageTabs.ts` (separar em `stageBarContract.ts` se passar de 100 linhas) | Alterado |
| `StageTabs` + `StageBar` | Faixa fixa com a lista e a barra da aba ativa; painel abaixo | `components/StageTabs.tsx`, `components/StageBar.tsx` | Alterado / Novo |
| `StageSubTabs` + `useFlowPick` | `tablist` secundário; escolha manual válida até a chave do fluxo mudar (lógica extraída de `StageTabs`) | `components/StageSubTabs.tsx`, `hooks/useFlowPick.ts` | Novo |
| Modelos de barra por etapa | Funções puras estado → frase, detalhe e quais ações (RN-01) | `planningBarModel.ts`, `tasksBarModel.ts`, `reviewBarModel.ts`, `qaBarModel.ts`, `publicationBarModel.ts` | Novo |
| `subTabModel.ts` | Funções puras de RN-02 | novo | Novo |
| `StartFormDialog` | Dialog de formulário (título, corpo, foco, Esc), com `ReviewStartForm`, `QaStartForm`, `QaRetryFields` e `PublicationForm` no corpo | `components/StartFormDialog.tsx` | Novo |
| `WorkHeader` / `ClaimBadge` | Faixa compacta (REQ-001, RN-05) | `components/WorkHeader.tsx`, `components/ClaimBadge.tsx` | Alterado / Novo |
| `WorkDetailsTab` | Aba Detalhes com `SourceSummary`, `ClaimPanel`, `WorkAccountsSection` e `IssueDeletionAction` | `components/WorkDetailsTab.tsx`, `hooks/useDetailsTab.tsx` | Novo |
| `WorkDetail` | Remove `NotStartedNote`, `ClaimPanel`, `SourceSummary` e `WorkAccountsSection` do topo | `components/WorkDetail.tsx` | Alterado |
| `PlanningStage`, `PlanningActions` | Corpo nas sub-abas Decisão e Linha do tempo; ações vão para a barra | componentes atuais | Alterado |
| `TasksStage`, `TaskSetBody`, `ExecutionPlanEditor`, `PlanRunBar`, `PlanSaveBar` | Sub-abas Tarefas e Plano; execução e salvar vão para a barra; `PlanRunBar` e `PlanSaveBar` são removidos ou viram ações da barra | componentes atuais | Alterado |
| `ReviewStage`, `ReviewActions`, `QaStage`, `QaControls`, `QaActions`, `PublicationStage`, `WorktreeRemoval` | Ações na barra; painel só com conteúdo; início em dialog | componentes atuais | Alterado |
| `DESIGN.md` | Seções atualizadas (P-4) | `apps/web/DESIGN.md` | Alterado |

Todos os arquivos seguem as regras do repositório: no máximo 100 linhas por arquivo, 30 por função e 3 parâmetros, e textos em `*Copy.ts`.

## 14. Modelo de dados

Não se aplica: nenhuma tabela, coluna ou migration. As escolhas de sub-aba vivem só no estado da página (RN-02 e REQ-035).

## 15. Interfaces e contratos

Nenhuma procedure tRPC muda. O único contrato novo é interno ao frontend:

```ts
type StageBarContent = {
  headline: string;
  detail?: ReactNode;
  message?: ReactNode;
  primary?: ReactNode;
  secondary?: ReactNode;
};
type StageSubTab = { id: string; label: string; disabled?: boolean; panel: ReactNode };
type StageTab = { id: string; label: string; state: StageTabState | null; panel: ReactNode; bar: StageBarContent; subTabs?: { items: StageSubTab[]; flowId: string; label: string } };
```

`state: null` só existe na aba Detalhes (sem parada). `flowId` é a sub-aba indicada por RN-02. A escolha manual vale enquanto `flowId` não muda.

## 16. Fluxos principais

1. **Abrir o trabalho:** `OperatorStages` monta as abas (incluindo Detalhes), e cada hook devolve `bar` e `subTabs`. `StageTabs` escolhe a etapa inicial (regra atual) e desenha a faixa fixa (lista + `StageBar`) e o painel. Um painel com sub-abas usa `StageSubTabs` com `useFlowPick(flowId)`.
2. **Iniciar a revisão:** botão "Iniciar revisão" na barra → `StartFormDialog` com `ReviewStartForm` → `flow.start()` (inalterado) → aceito: fecha o form e `useStartedReviewDialog` abre o terminal; recusado: mensagem no dialog.
3. **Editar e executar o plano:** `useTasksTab` mantém `useExecutionPlan` e `usePlanRun`. O editor na sub-aba altera `plan`, e a barra lê `dirty`: mostra Salvar e Recarregar ou, limpo, Executar, Pausar e Retomar (regras de `canRunPlan` e `runStatusText` inalteradas).

## 17. Decisões técnicas

### DEC-01 — Barra única alimentada por cada etapa
- **Decisão:** estender `StageTab` com `bar` e desenhar a barra em `StageTabs`, dentro da mesma faixa fixa da lista. A frase e a escolha das ações vêm de modelos puros por etapa.
- **Alternativas consideradas:** cada painel desenha o próprio cabeçalho. Foi recusada porque repete o layout seis vezes, não garante o padrão (O-4) e não permite fixar a barra junto da lista. A outra alternativa, uma barra genérica que lê o estado de todas as etapas, centralizaria regras de seis domínios num só arquivo.
- **Consequências:** o estado que a barra precisa sobe para o hook da aba (DEC-05). Os modelos puros ganham testes de unidade baratos.

### DEC-02 — Formulários de início em dialog
- **Decisão:** decidida pela pessoa operadora. Um `StartFormDialog` com o padrão de foco de `TerminalLaunchDialog` (`useDialogFocus`) envolve os formulários atuais sem reescrever as regras (`useReviewStartFlow`, `useQaStartFlow` e o envio da publicação). As confirmações internas (`ReviewConfirm`, `QaConfirm`) continuam ancoradas no botão de envio dentro do dialog.
- **Alternativas consideradas:** formulário inline sob a barra. Foi recusado pela pessoa operadora: o botão de envio fica longe da barra.
- **Consequências:** um dialog sobre a página, e o terminal abre depois que ele fecha (REQ-021). Os specs e2e que preenchem esses formulários passam a abrir o dialog antes.

### DEC-03 — Sub-abas que seguem o fluxo
- **Decisão:** um `tablist` secundário, visualmente mais leve que o das etapas (sem parada de estado), não fixo, com a mesma mecânica de escolha manual de `StageTabs`, extraída para `useFlowPick`.
- **Alternativas consideradas:** "Sempre a primeira" ou "lembrar a última" foram recusadas pela pessoa operadora. Seções recolhíveis (`details`) foram descartadas: não separam leitura de ação e ainda exigem rolagem.
- **Consequências:** uma regra pura por etapa (RN-02) e testes de unidade diretos.

### DEC-04 — Detalhes como última aba
- **Decisão:** decidida pela pessoa operadora. Detalhes entra na mesma lista, com `state: null` e a legenda de RN-04.
- **Alternativas consideradas:** um painel recolhível acima das abas, que continuaria ocupando altura, ou manter o topo atual, que não resolve O-1.
- **Consequências:** a lista sempre tem pelo menos duas abas (B-01). "Contas deste trabalho" sai da primeira dobra; o dialog de início já mostra a conta usada, então a informação continua visível no momento de iniciar.

### DEC-05 — Estado do plano no hook da aba
- **Decisão:** `useExecutionPlan` e `usePlanRun` sobem para `useTasksTab`, e o estado é passado por props ao editor e à barra. `PlanSaveBar` e `PlanRunBar` deixam de existir como blocos.
- **Alternativas consideradas:** um contexto React só para o plano. Foi recusado por adicionar uma camada sem necessidade, já que o padrão de `stage` compartilhado já existe em Revisão e QA.
- **Consequências:** as alterações não salvas sobrevivem à troca de sub-aba (B-04). Hoje o editor monta e desmonta com o painel, e isso muda.

### DEC-06 — Aceite medido por e2e na viewport
- **Decisão:** decidida pela pessoa operadora. Os specs e2e de cada etapa verificam, logo depois de abrir a página, `toBeInViewport()` da frase da barra e da ação principal. Um spec novo de layout cobre 390×844 com `test.use({ viewport })` e mede a altura da faixa fixa (NFR-01).
- **Alternativas consideradas:** só desktop, ou só critério estrutural. As duas foram recusadas pela pessoa operadora.
- **Consequências:** os seeds de e2e precisam deixar cada etapa no estado de RN-01 que o caso cobre. Os seeds atuais de `task-plan`, `plan-run`, `direct-execution-review`, `review-fix-batches`, `qa-cycle` e `publication` já chegam a esses estados.

## 18. Segurança, privacidade e permissões

Nenhuma mudança. A autorização continua no servidor (procedures atuais). A interface só decide o que mostrar a partir dos mesmos sinais (`operate`, `reader`, permissões do planejamento). Esconder um botão nunca foi, nem passa a ser, a proteção.

## 19. Observabilidade

Não se aplica: mudança só de apresentação, sem novos eventos.

## 20. Migração, rollout e reversão

Não há dados. A entrega é por tarefas, e cada uma deixa a tela funcional. Ordem sugerida: contrato da barra + `StageTabs` → cabeçalho e Detalhes → Planejamento → Tarefas e plano → Revisão → QA → Spec e Publicação → DESIGN.md e e2e de layout. Reverter é reverter os commits.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Specs e2e e testes de componente quebram em massa por mudança de estrutura | Alta | Médio | REQ-040 mantém rótulos e nomes acessíveis. Cada tarefa atualiza os testes da etapa que toca e roda os specs e2e afetados |
| A faixa fixa ocupa altura demais no celular | Média | Alto | NFR-01 com medição no spec de layout; ações quebram em linha (B-05) |
| Subir o estado do plano causa re-render ou perda do rascunho | Média | Médio | Teste de componente: editar, trocar de sub-aba e voltar mantém `dirty` |
| Confirmação dentro do dialog com foco preso no lugar errado | Média | Médio | Testes de componente de foco (REQ-023, NFR-02) com os confirms atuais |
| Arquivos passam de 100 linhas (`OperatorStages`, `stageTabs.ts`) | Alta | Baixo | Separar modelos de barra e contrato (seção 13) |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

Segue a skill `software-testing` (`references/escolha-e-desenho.md`). Ferramentas existentes: Vitest + Testing Library (jsdom) para modelos e componentes em `apps/web`, e Playwright (`apps/web/e2e`, preparado por `pnpm --dir apps/web e2e:prepare`, porta 3100, GitHub falso, worker de sessões).

- **Fronteiras:** a mudança é só de interface. Os modelos de barra e de sub-aba (RN-01, RN-02) são funções puras, testadas sem dublês com estados montados à mão a partir dos contratos atuais (`ReviewCycleView`, `QaCycleView`, `PublicationStageView`, `PlanView`, `PlanningDetail`). Os componentes de etapa rodam com os clientes HTTP dublados, como os testes atuais (`*Stage.test.tsx`). O que importa ali é o que aparece na barra, o que fica no painel e o que dispara cada botão.
- **E2E:** layout e viewport só podem ser provados num navegador real. Os specs e2e por etapa recebem uma asserção de viewport (DEC-06) e mantêm as jornadas atuais. Um spec novo, `work-stage-layout.spec.ts`, cobre 390×844 e a altura da faixa fixa.
- **Controle de variação:** horários em fixtures fixos; polling desligado ou controlado como nos testes atuais.
- **Sem prova automática:** o julgamento visual de "ficou claro" (hierarquia, densidade e tom das frases), a ser olhado no teste manual da pessoa operadora depois de todas as tarefas.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | RN-01 (Planejamento), REQ-005, REQ-010, REQ-013, REQ-015, US-03 cen. 1–4 | frase ou ação errada por estado; "Iniciar sessão" habilitado sem worktree; aviso "não iniciado" ainda como bloco | `planningBarModel` puro + `PlanningStage`/`OperatorStages` com clientes dublados | aguardando (pode/não pode), analisando, falhou → Tentar novamente, revisão → Aprovar + Alterar rota, aprovado sem worktree (desabilitado + motivo), aprovado com sessão (Ver terminal · Encerrada, Refazer planejamento), sessão perguntando → Ver terminal principal |
| V-02 | RN-01 (Tarefas), REQ-041, REQ-042, B-04, US-02 cen. 1–4 | Executar visível com rascunho sujo; Salvar ainda no pé; rascunho perdido ao trocar de sub-aba; Iniciar saiu do cartão | `tasksBarModel` puro + `TasksStage` com clientes dublados | sem conjunto, ilegível, legível pronto → Executar o plano, executando → "Executando · Sessão 2" + Pausar, pausado → Retomar, sujo → Salvar + Recarregar e Executar oculto, troca de sub-aba mantém sujo, Iniciar no cartão |
| V-03 | RN-01 (Revisão), REQ-012, REQ-014, US-04 cen. 2 e 4 | ação de estado errado na barra; Parar sem confirmação; erro de ação sumido | `reviewBarModel` puro + `ReviewStage` com cliente dublado | sem ciclo, revisando → Parar (confirma, cancelar não envia), ressalvas → Aceitar ressalvas + Pedir correção, aprovada → Aceitar revisão, falhou → Tentar de novo + Encerrar, aplicando → sem ações, erro do servidor na barra |
| V-04 | RN-01 (QA), US-04 cen. 3 | Tentar de novo sem campos de agente; Iniciar QA ignorando o portão | `qaBarModel` puro + `QaStage` | sem ciclo + portão fechado (desabilitado + nota), falhou → Tentar de novo abre dialog com campos, ressalvas → Aceitar/Pedir correção, revisando → Parar QA |
| V-05 | RN-01 (Spec, Publicação), US-05 cen. 1–3, B-06 | Remover worktree habilitado com pendências; Publicar fora do dialog; barra operável com o worktree removido | `publicationBarModel` puro + `SpecStage`/`PublicationStage` | spec com horário + Gerar tarefas, nada publicado → Publicar, bloqueado → motivo, publicando → Abrir conversa, PR aberto → link + Publicar de novo + Remover (bloqueado com motivo), removido → só leitura |
| V-06 | REQ-020–023, DEC-02, NFR-02 (dialog) | dialog fecha na recusa; foco não volta; confirmação interna perdida; terminal não abre após aceite | `StartFormDialog` + formulários reais, clientes dublados | revisão parcial → confirmação no dialog, recusa mantém valores e erro, Esc devolve foco ao gatilho, aceite fecha e chama `show` do terminal; idem QA e publicação |
| V-07 | RN-02, REQ-034, REQ-035, REQ-037, RN-03, B-02 | sub-aba inicial errada; escolha manual que nunca cede ao fluxo ou cede cedo demais; sub-aba vazia com erro | `subTabModel` puro + `useFlowPick` com `renderHook` | tabela RN-02 linha a linha; escolha manual mantida com o mesmo `flowId` e trocada quando ele muda; Plano desabilitado sem conjunto; Rodadas vazia com texto |
| V-08 | REQ-030–033, REQ-036 | conteúdo na sub-aba errada; setas não trocam | componentes de etapa com clientes dublados | cada sub-aba contém o que REQ-030–033 lista; ArrowRight/ArrowLeft trocam e movem o foco |
| V-09 | REQ-001–004, RN-04, RN-05, B-01, US-06 cen. 1–3, US-07 cen. 2 | topo ainda com os blocos antigos; Detalhes abrindo sozinha; contas sem funcionar em Detalhes; selo errado | `WorkDetail` com clientes dublados (como `WorkDetail.test.tsx`) | selo operadora, outra pessoa e somente leitura; Detalhes por último e nunca inicial; seletor de conta salva em Detalhes; aviso de fonte alterada numa linha; só Planejamento → lista com Planejamento + Detalhes |
| V-10 | REQ-043, US-07 cen. 1 | leitora vê botão operacional na barra | modelos de barra + `OperatorStages` com `reader` | em cada etapa, leitora vê frase (variante de leitora) e só Ver terminal, Abrir conversa ou link |
| V-11 | REQ-011, NFR-01, US-01 cen. 1–3, DEC-06 | barra e ação principal abaixo da dobra; faixa não fixa; faixa alta demais no celular | Playwright: UI + API + banco e2e reais, GitHub falso | novo `work-stage-layout.spec.ts`: planejamento em revisão em 1280×720 e 390×844 (`toBeInViewport` da frase e de Aprovar; altura da faixa ≤ 35%); Tarefas com plano longo rolada até o fim mantém lista e barra visíveis |
| V-12 | US-02, US-03, US-04, US-05 ponta a ponta; seção 9 | jornadas atuais quebradas pela nova estrutura; ação principal fora da viewport em cada etapa | Playwright, specs existentes | `task-plan`/`plan-run` (Executar pela barra, Iniciar no cartão), `direct-execution-review`/`review-fix-batches` (Iniciar revisão pelo dialog), `qa-cycle` (Iniciar QA pelo dialog), `publication` (Publicar pelo dialog), `worktree-choice`, `route-switch`, `work-accounts` (contas em Detalhes): cada um ganha `toBeInViewport` da ação principal ao abrir |
| V-13 | Seção 9 (etapa inicial, "aguardando você", terminal ao iniciar) | regressão na escolha da etapa ou na marcação âmbar | testes atuais de `OperatorStages*`, `sessionStageModel` e `StageTabs`, sem alteração de oráculo | suíte atual verde, com as asserções de estrutura atualizadas só onde REQ-001–004 mudam o topo |

## 24. Definição de pronto

- `pnpm --dir apps/web exec vitest run` dos arquivos tocados em cada tarefa, e `pnpm --dir apps/web test` completo uma vez no fim.
- `pnpm --dir apps/web typecheck` e `pnpm lint`.
- `pnpm --dir apps/web e2e:prepare` e depois os specs de V-11 e V-12 (`pnpm --dir apps/web test:e2e <spec>`), sem `test.skip` nem `fixme` novos.
- `pnpm build`, porque a mudança altera fluxos visíveis cobertos por specs.
- `apps/web/DESIGN.md` atualizado (P-4) e esta spec ajustada com o que mudar durante a implementação.
- Nenhum marcador de esclarecimento pendente restante.

---

## Questões em aberto

Nenhuma bloqueante. As decisões de produto foram tomadas pela pessoa operadora em 2026-12-09 (topo compacto com Detalhes, barra fixa com formulários em dialog, sub-abas em Tarefas, Planejamento, Revisão e QA, sub-aba que segue o fluxo, e aceite por viewport em desktop e celular).

## Sugestões fora do escopo

- **S-1:** atalho na barra de Tarefas para "Ir para a sessão em execução", que rola até o cartão da sessão corrente no plano. Ajudaria em planos com muitas sessões, mas é capacidade nova.
- **S-2:** mostrar no cabeçalho compacto um resumo das contas em uso ("Claude: conta X"), para quem sente falta delas na primeira dobra depois de irem para Detalhes.

## Histórico

- 2026-12-09 — Criação da spec (Issue #38), com as decisões das duas rodadas de perguntas registradas em DEC-02, DEC-03, DEC-04 e DEC-06.
