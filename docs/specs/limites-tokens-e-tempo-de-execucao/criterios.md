# Limites da conta, tokens da sessão e tempo de execução — Issue #57

Rota: execução direta (troca confirmada em 2026-12-23). Decisões da operadora (2026-12-23): "janela" é a do terminal da sessão; os limites aparecem numa faixa no topo do trabalho e dentro do terminal; o tempo conta só os agentes trabalhando, com o total e cada etapa, na aba Publicação.

## Critérios de aceite

**Limites da conta mais explícitos** (Objetivo: consulta dos limites da conta)

- **CA-01** (faixa no topo): Com o trabalho assumido, a pessoa operadora vê, acima das abas e em qualquer aba, uma faixa com a conta em uso de cada provedor e todas as janelas de limite dela. Exemplo: "Claude Code · Pessoal: Janela de 5 h · 14% · Semana · 18%". Sem conta escolhida, a faixa mostra o "Login padrão desta máquina".
- **CA-02** (faixa aberta): Ao abrir a faixa, por mouse ou teclado, aparecem o reinício de cada janela, a hora da última leitura e um botão que leva à escolha da conta em "Contas deste trabalho", na aba Detalhes. Ao fechar, volta o formato compacto.
- **CA-03** (sem números): Quando não há percentual para mostrar, a faixa usa os textos que já existem: "Faça login para ver os limites", "Lendo os limites…", "Codex não encontrado nesta máquina", "Este login não tem limites de assinatura" ou o aviso de falha de leitura. A falha aparece junto dos números anteriores, quando existem.
- **CA-04** (atualização): Trocar a conta do trabalho atualiza a faixa sem recarregar a página. Com a página aberta, os números guardados são buscados de novo a cada 30 s.
- **CA-05** (limites no terminal): O terminal de uma sessão mostra as janelas de limite, com percentual e reinício, da conta em que a sessão nasceu, mesmo que a conta do trabalho tenha mudado depois.
- **CA-06** (quem vê): Só a pessoa operadora vê a faixa e os limites no terminal, e os de uma conta cadastrada só se for a dona dela. A API recusa ou omite esses dados para quem só lê o trabalho e para quem não é dona da conta, inclusive administradores.

**Tokens mais explícitos** (Objetivo: tokens usados na janela)

- **CA-07** (destaque no terminal): No topo do terminal da sessão, o total de tokens aparece como o número em maior destaque do bloco de consumo, com entrada, cache e saída identificados logo abaixo. O bloco continua visível enquanto a conversa rola.
- **CA-08** (sem registro e quem vê): Sem totais, continuam os textos "aguardando a primeira resposta" e "não registrado". Todos que podem abrir a sessão veem os tokens, inclusive em modo leitura.

**Tempo de execução na etapa final** (Objetivo e Restrição: tempo da execução completa em todas as etapas)

- **CA-09** (total e etapas): A aba Publicação mostra o tempo total dos agentes trabalhando e uma linha por etapa executada, na ordem das abas: Planejamento, Spec ou Execução direta, Tarefas, Revisão, QA, Teste manual, Regressão e Publicação. Etapa que não rodou não ganha linha.
- **CA-10** (sessões por etapa): Planejamento conta as análises de rota. Spec conta a sessão da rota, que vira "Execução direta" quando essa é a rota ou quando houve troca confirmada. Tarefas conta a geração e os itens do plano. Revisão, QA e Regressão contam também as próprias correções, e Revisão inclui a revisão da execução direta.
- **CA-11** (o que não conta): Ficam fora do tempo: a espera entre o fim de uma resposta e o próximo pedido; a espera por resposta a pergunta ou aprovação; a pausa por limite de uso; a sessão interrompida até ser retomada; e a análise de rota ainda na fila. Numa interrupção, o tempo para na última atividade registrada antes dela.
- **CA-12** (soma): Repetições, rodadas e retomadas somam na etapa delas. Sessões simultâneas somam integralmente. O total é a soma dos tempos exatos das etapas; por arredondamento, pode diferir da soma dos textos exibidos.
- **CA-13** (parcial): Enquanto não houver PR aberto ou enquanto algum agente estiver trabalhando, o total traz "até agora". O tempo de uma sessão em andamento cresce com a atualização da tela, sem recarregar. O que rodar depois do PR também soma.
- **CA-14** (formato): Os tempos aparecem em horas e minutos ("2 h 12 min", "45 min"). Abaixo de um minuto, aparece "menos de 1 min".
- **CA-15** (trabalhos anteriores): O tempo é calculado com os horários já gravados, sem migration, e aparece também em trabalhos feitos antes desta entrega. Se não houver nenhum registro, aparece "Tempo não registrado".
- **CA-16** (quem vê o tempo): Todos que podem abrir a aba Publicação veem o tempo, inclusive em modo leitura.

**Comportamento que não muda**

- **CA-17**: "Contas de IA", "Contas deste trabalho", a leitura dos limites a cada 2 min, a contagem de tokens e o fluxo de publicação (condições, ações, resultado e remoção do worktree) continuam como estão. Se a consulta do tempo ou dos limites falhar, o resto da tela continua funcionando.
- **CA-18** (acessibilidade): Cada janela de limite é lida por leitor de tela como texto completo, o botão da faixa informa se ela está aberta, e nenhuma informação depende só de cor.

## Testes previstos

- Componente da faixa: duas contas com várias janelas mostram provedor, nome da conta e todos os percentuais (CA-01)
- Componente da faixa: sem conta escolhida, mostra o login padrão (CA-01)
- Componente da faixa: abrir e fechar pelo teclado mostra e esconde reinício e hora da leitura, e o botão informa o estado (CA-02, CA-18)
- Componente da faixa: o botão de troca leva à aba Detalhes e põe o foco na escolha da conta (CA-02)
- Componente da faixa: um caso por estado sem números e um com falha de leitura junto dos números anteriores (CA-03)
- Componente da faixa: troca de conta e nova busca após 30 s atualizam os números; uma falha na busca não derruba a tela (CA-04, CA-17)
- Tela do trabalho: a faixa permanece ao mudar de aba e não aparece em modo leitura (CA-01, CA-06)
- API com banco real: os limites da sessão vêm da conta em que ela nasceu, depois de a conta do trabalho mudar (CA-05)
- API com banco real: leitor, administrador e operadora que não é dona da conta não recebem os limites (CA-06)
- Terminal da sessão: mostra os limites para a operadora e os omite em modo leitura (CA-05, CA-06)
- SessionTokenUsage: total em destaque com entrada, cache e saída, e os dois textos sem registro (CA-07, CA-08)
- Terminal da sessão: em modo leitura, os tokens aparecem (CA-08)
- Cálculo do tempo: pedido e fim de resposta formam um intervalo, e a espera até o próximo pedido não conta (CA-11)
- Cálculo do tempo: pergunta respondida depois de 10 min desconta os 10 min; pergunta pendente para a contagem (CA-11)
- Cálculo do tempo: limite de uso e queda do serviço param na última atividade, e a retomada volta a contar (CA-11, CA-12)
- Cálculo do tempo: duas sessões simultâneas somam integralmente, e o total é a soma exata das etapas (CA-12)
- Cálculo do tempo: sessão em andamento conta até o momento da leitura (CA-13)
- Agrupamento por etapa: cada finalidade de sessão cai na etapa certa, inclusive a troca para execução direta (CA-10)
- API com banco real: um trabalho com planejamento, sessões do Claude e do Codex e etapas sem execução devolve o total e só as etapas que rodaram, na ordem (CA-09, CA-10, CA-15)
- API com banco real: a espera na fila do planejamento não conta, e uma nova análise de rota soma (CA-11, CA-12)
- API com banco real: um leitor do trabalho recebe o tempo, e quem não tem acesso ao projeto é recusado (CA-16)
- Formato do tempo: "2 h 12 min", "45 min", "menos de 1 min" e virada de hora (CA-14)
- Aba Publicação: total e linhas, "até agora" antes do PR e com agente trabalhando, e total sem esse texto depois do PR (CA-09, CA-13)
- Aba Publicação: sem registro mostra "Tempo não registrado"; falha na consulta mantém o resto da aba (CA-15, CA-17)
- e2e publication.spec.ts: a operadora abre a aba Publicação e vê o total e as etapas executadas (CA-09)
- e2e work-accounts.spec.ts: a operadora vê a faixa em qualquer aba, abre os detalhes e chega à troca de conta (CA-01, CA-02)
- e2e session-conversation.spec.ts: o terminal mostra tokens e limites da sessão, e o bloco continua visível com a conversa rolada (CA-05, CA-07)
- Os testes atuais que cobrem diretamente os arquivos alterados continuam passando (CA-17)

## Fora do escopo

- Tokens somados por janela de limite (5 h ou semana) e ocupação da janela de contexto do modelo.
- Total de tokens por trabalho ou por etapa e custo em dinheiro.
- Aviso automático de limite próximo e botão "Atualizar agora".
- Tempo corrido do início ao fim, tempo por sessão ou por rodada e linhas "Não executada".
- Tempo da conversa que escreve a Issue.
- Tempo de execução fora da aba Publicação.
- Correção de pausas sem registro: se a máquina ficou suspensa e nenhuma interrupção foi gravada, o intervalo conta como trabalho.
- Mudança na leitura dos limites, na coleta de tokens ou no banco de dados.
