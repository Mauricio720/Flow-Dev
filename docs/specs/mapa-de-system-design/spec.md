# Spec: Mapa de System Design alterado por chat com IA

> **Status:** Em revisão · **Data:** 2026-12-30 · **Nível:** L4 ancorada · **Origem:** Issue #83 (AM-02)
> **Contexto lido:** `docs/specs/application-map/arquitetura.md` e as tarefas AM-03 a AM-12; Issue Author (`packages/api/src/infra/issue-author/`, `controllers/taskWorkerController.ts`); motor do Skill Human (`controllers/comprehension*`, `infra/database/dao/comprehension/`); `infra/agents/`; `application/services/projects/repositoryAccessService.ts`; `apps/web/src/features/projects/project-shell/`, `apps/web/src/lib/navigation/projectRoutes.ts`, `apps/web/DESIGN.md`; documentação do React Flow.

## Resumo para revisão

- **O que muda:** o projeto ganha o menu **Mapa**, com um canvas que mostra a arquitetura em níveis, um inspetor só de leitura e um chat. A pessoa pede a mudança no chat, a IA a interpreta, e o Flow Dev confere, grava e mostra o resultado.
- **Por quê:** o System Design é a entrada do Application Map, e quem pediu quer montá-lo só pela IA.
- **Decisões principais:** mudanças salvas direto, com confirmação só para remover entidades; o que é válido entra e o que não é aparece como recusado; a IA devolve operações, e só o servidor grava (DEC-01); o pedido roda na máquina de quem pediu (DEC-02); uma conversa por pessoa e projeto.
- **Riscos principais:** a IA entender errado (lista do que foi gravado, histórico por item e retorno de removidos); a resposta dizer que fez algo que foi recusado (a lista vem do servidor, não da IA).
- **Como vamos verificar:** regras em testes estreitos, gravação e concorrência com PostgreSQL real, e duas jornadas no navegador com agente roteirizado.
- **Pendências:** nenhuma. As escolhas que não foram perguntadas estão em §11.

---

# Parte 1 — Produto

## 1. Contexto e problema

Hoje o Flow Dev não guarda a arquitetura de um projeto. Quem planeja uma mudança precisa reconstruir de memória quais partes existem e como se ligam. O mapa precisa servir de um monólito a um sistema distribuído e será a base das próximas tarefas: issues vinculadas, contexto para os agentes e leitura do código.

**Termos.** *Entidade*: uma parte do sistema, desenhada como figura. *Conexão*: o que uma entidade faz com outra. *Nível*: o canvas principal ou o interior de uma entidade. *Pedido*: uma mensagem no chat e o que resultou dela. *Revisão*: o registro numerado de uma mudança em um item.

## 2. Usuários e papéis

- **Membro que lê o projeto:** vê o mapa e o altera pelo chat.
- **Administrador:** além disso, escolhe o provedor, o modelo e o esforço do agente do mapa nas Configurações.

## 3. Objetivos

- **G1:** montar e corrigir o mapa inteiro conversando, sem edição manual da estrutura.
- **G2:** reabrir o mapa e encontrar as mesmas entidades, conexões e posições.
- **G3:** entrar em cada figura, saber onde se está e compartilhar o endereço do nível.
- **G4:** saber quem mudou cada item, quando e o que havia antes.
- **G5:** várias pessoas mudarem o mapa sem perder a mudança uma da outra.

## 4. Fora de escopo

- **Ler o código do projeto:** é a AM-05. A IA conhece só o mapa e a conversa.
- **Visões especializadas** de Frontend, Backend e Database: AM-06 e AM-11.
- **Tela geral de histórico, comparar e restaurar o mapa:** AM-12. Aqui, o histórico aparece por item.
- **Vincular ou criar issues pelo mapa:** AM-03.
- **Busca, filtros, agrupamento e metas para mapas grandes:** AM-12.
- **IA posicionar figuras:** decidido que o posicionamento é automático e ajustado pela pessoa.
- **Botão Desfazer:** decidido que a correção é um novo pedido.
- **Imagens, arquivos e ditado no chat:** não foram pedidos.

## 5. Histórias de usuário

### US-01 — Montar o mapa conversando (P1)
Como membro, quero pedir mudanças em português, para montar a arquitetura sem desenhar.
- **Por que P1:** sem isso não há mapa.
- **Teste independente:** pedir um monólito em um projeto sem mapa.
- **Cenários de aceite:**
  1. **Dado** o projeto `acme/shop` sem mapa, **quando** Ana pede "Um frontend Next.js que chama um backend em Node, que lê e grava em um banco PostgreSQL", **então** o canvas mostra 3 entidades e 3 conexões, e a resposta lista as 6 mudanças.
  2. **Dado** o mapa vazio, **quando** Ana pede dois frontends, um gateway, um serviço, um worker, uma fila e um banco com as ligações entre eles, **então** as 7 entidades e as ligações aparecem, e o gateway é do tipo backend.
  3. **Dado** dois backends chamados "API", **quando** Ana pede "renomeie a API para Pedidos", **então** a IA pergunta qual delas e nada muda.
  4. **Dado** a entidade "API" com 2 conexões, **quando** Ana pede para renomeá-la para "Pedidos", **então** o nome muda e as 2 conexões continuam nela.

### US-02 — Remover com segurança e corrigir erros (P1)
Como membro, quero conferir uma remoção antes que ela aconteça e poder voltar atrás, para não perder partes do mapa por engano.
- **Teste independente:** remover uma entidade com filhas, confirmar e pedi-la de volta.
- **Cenários de aceite:**
  1. **Dado** o "Backend" com 2 filhas e 3 conexões, **quando** Ana pede para removê-lo, **então** o chat lista os 6 itens e nada sai até ela confirmar.
  2. **Dado** essa lista, **quando** Ana cancela, **então** o mapa continua igual.
  3. **Dado** que Bruno criou outra filha depois da lista, **quando** Ana confirma, **então** nada sai e o chat mostra a lista atualizada, com 7 itens.
  4. **Dado** o "Backend" removido, **quando** Ana pede "traga o Backend de volta", **então** ele volta com as filhas e as conexões, e o histórico anterior continua no inspetor.

### US-03 — Ver, organizar e navegar (P1)
Como membro, quero ver a arquitetura, organizar as figuras e entrar em cada uma, para entender o sistema por partes.
- **Teste independente:** com um mapa pronto, mover uma figura, abrir um nível, recarregar e voltar.
- **Cenários de aceite:**
  1. **Dado** o mapa de US-01, **quando** Ana arrasta o banco e recarrega, **então** ele está na nova posição e nenhuma revisão foi criada.
  2. **Dado** o nível principal, **quando** Ana seleciona "Backend" com um clique, **então** só o inspetor muda; **quando** aciona "Abrir", **então** entra no nível dele, e o caminho mostra "System Design / Backend".
  3. **Dado** o endereço do nível "Backend", **quando** Bruno, membro do projeto, o abre, **então** vê o mesmo nível.
  4. **Dado** que o "Frontend" chama o "Serviço de pedidos", que está dentro do "Backend", **quando** Ana abre o "Backend", **então** vê o serviço ligado a uma figura esmaecida do "Frontend"; no nível principal, a ligação aparece entre "Frontend" e "Backend".
  5. **Dado** o foco no canvas, **quando** Ana usa só o teclado, **então** consegue selecionar, mover e abrir uma figura e voltar pelo caminho.

### US-04 — Consultar dados e histórico (P2)
Como membro, quero selecionar um item e ver seus dados e quem o mudou, para confiar no mapa.
- **Teste independente:** selecionar uma entidade que foi renomeada.
- **Cenários de aceite:**
  1. **Dado** a entidade "Pedidos", renomeada por Ana na revisão 8, **quando** Bruno a seleciona, **então** vê os dados dela e "Revisão 8 · Ana", com o nome antes e depois.
  2. **Dado** uma linha que representa 2 conexões de níveis internos, **quando** Bruno a seleciona, **então** o inspetor lista as 2.

### US-05 — Trabalhar ao mesmo tempo que outra pessoa (P2)
Como membro, quero que a minha mudança não apague a de outra pessoa.
- **Teste independente:** dois pedidos simultâneos, um no mesmo item e outro em itens diferentes.
- **Cenários de aceite:**
  1. **Dado** que Ana e Bruno pediram mudanças na mesma entidade, **quando** a de Ana é salva primeiro, **então** a de Bruno é recusada com o nome do item e o motivo.
  2. **Dado** que o pedido de Bruno também criava uma fila, **quando** a primeira parte é recusada, **então** a fila é criada e a resposta separa o que entrou do que não entrou.
  3. **Dado** pedidos em itens diferentes, **quando** os dois terminam, **então** as duas mudanças entram.

### US-06 — Usar o agente da própria máquina (P2)
Como membro, quero que o pedido use a minha assinatura e que uma falha seja explicada.
- **Teste independente:** fazer um pedido com o agente deslogado.
- **Cenários de aceite:**
  1. **Dado** o Claude Code deslogado na máquina de Ana, **quando** ela faz um pedido, **então** o chat diz qual agente falta e como entrar, o mapa continua visível e "Tentar de novo" fica disponível.
  2. **Dado** um administrador nas Configurações, **quando** troca o agente "System Design" para Codex, **então** o próximo pedido de qualquer pessoa do projeto usa o Codex da máquina dela.

## 6. Requisitos funcionais

**Pedido no chat**
- **REQ-001** (US-01): QUANDO a pessoa enviar uma mensagem, o sistema DEVE registrar o pedido com a mensagem, o nível aberto e o item selecionado.
- **REQ-002** (US-01): O sistema DEVE permitir, pelo chat, criar, alterar, conectar e remover entidades e criar, alterar e remover conexões, em qualquer nível do mapa.
- **REQ-003** (US-01): QUANDO a IA responder com mudanças, o sistema DEVE gravar as válidas sem pedir aprovação, exceto as de REQ-008.
- **REQ-004** (US-01, US-05): QUANDO um pedido terminar, a resposta DEVE listar separadamente o que foi gravado e o que foi recusado, com o motivo de cada recusa, a partir do que de fato foi gravado.
- **REQ-005** (US-01): SE a IA indicar que o pedido é ambíguo, ENTÃO o sistema DEVE mostrar a pergunta dela e não mudar nada.
- **REQ-006** (US-05): SE uma mudança depender de outra que foi recusada, ENTÃO o sistema DEVE recusar as duas.
- **REQ-007** (US-01): ENQUANTO um pedido da pessoa estiver em andamento, o sistema DEVE recusar outro envio dela no mesmo projeto e manter o texto digitado.

**Remoção e retorno**
- **REQ-008** (US-02): QUANDO um pedido remover uma entidade, o sistema DEVE listar a entidade, todas as descendentes e as conexões de todas elas, e só remover depois da confirmação. As demais mudanças do mesmo pedido são gravadas sem esperar.
- **REQ-009** (US-02): SE algum item da lista mudar, ou a lista ganhar ou perder itens antes da confirmação, ENTÃO o sistema DEVE não remover nada e apresentar a lista atualizada.
- **REQ-010** (US-02): QUANDO a pessoa cancelar a remoção ou enviar outra mensagem, o sistema DEVE descartar a remoção pendente e registrar isso na conversa.
- **REQ-011** (US-02): QUANDO a pessoa pedir de volta um item removido, o sistema DEVE recuperá-lo com o mesmo ID e histórico, junto com os itens que saíram na mesma remoção e ainda estão fora.
- **REQ-012** (US-02): SE o pai do item continuar removido, ou uma ponta da conexão continuar removida, ENTÃO o sistema DEVE recusar o retorno daquele item e dizer o que falta voltar.

**Conversa e agente**
- **REQ-013** (US-01): O sistema DEVE guardar uma conversa por pessoa e projeto, visível só para ela e igual em todos os níveis.
- **REQ-014** (US-01): QUANDO um pedido for processado, o sistema DEVE entregar à IA o mapa atual, o contexto de REQ-001, as últimas mensagens da conversa, as últimas mudanças do mapa com antes e depois e os itens removidos recentes.
- **REQ-015** (US-06): O sistema DEVE executar o pedido na máquina em que ele foi feito, com o login dela e com a escolha do agente "System Design" do projeto.
- **REQ-016** (US-06): SE o agente estiver ausente, deslogado, sem limite de uso ou com modelo indisponível, ENTÃO o sistema DEVE encerrar o pedido sem mudar o mapa, dizer o motivo e a saída, e oferecer "Tentar de novo".
- **REQ-017** (US-06): ENQUANTO um pedido estiver na fila ou em execução, o sistema DEVE mostrar o estado e permitir cancelá-lo; um pedido cancelado não muda o mapa.
- **REQ-018** (US-06): SE um pedido ficar na fila por mais de 2 min sem que a máquina esteja atendendo outro, ENTÃO o sistema DEVE dizer o nome da máquina que não está respondendo.

**Revisões e conflito**
- **REQ-019** (US-04): QUANDO uma entidade ou conexão for criada, alterada, removida ou recuperada, o sistema DEVE gerar uma revisão do mapa com o próximo número, autoria, data, pedido de origem e o antes e depois do item.
- **REQ-020** (US-05): SE um item mudar entre o momento em que a IA leu o mapa e a gravação, ENTÃO o sistema DEVE recusar a mudança daquele item com "outra pessoa mudou este item durante o pedido".
- **REQ-021** (US-05): SE uma conexão apontar para uma entidade inexistente, removida ou de outro projeto, ENTÃO o sistema DEVE recusá-la.

**Canvas**
- **REQ-022** (US-03): O sistema DEVE mostrar cada um dos seis tipos com figura própria, nome e tecnologia, e cada conexão com sentido, tipo e protocolo.
- **REQ-023** (US-01): QUANDO uma entidade for criada, recuperada ou mudar de pai, o sistema DEVE colocá-la em um espaço livre do nível, perto das entidades ligadas a ela, sem mover as que já existem.
- **REQ-024** (US-03): QUANDO a pessoa mover uma figura, com o ponteiro ou com as setas, o sistema DEVE salvar a posição para todos, sem gerar revisão.
- **REQ-025** (US-03): O sistema DEVE permitir aproximar, afastar, mover o canvas e enquadrar tudo.
- **REQ-026** (US-01): ENQUANTO o mapa estiver vazio, o sistema DEVE orientar a criar a primeira entidade pelo chat, com exemplos que preenchem o campo sem enviar.
- **REQ-027** (US-05): ENQUANTO o mapa estiver aberto e visível, o sistema DEVE mostrar mudanças de outras pessoas sem recarregar a página.
- **REQ-028** (US-03): O sistema NÃO DEVE oferecer no canvas nem no inspetor controles para criar, conectar, renomear, editar ou remover.

**Navegação e inspetor**
- **REQ-029** (US-03): O sistema DEVE tratar selecionar (um clique, ou Enter/Espaço com foco) e abrir (botão "Abrir" ou duplo clique) como gestos distintos.
- **REQ-030** (US-03): QUANDO uma entidade for aberta, o sistema DEVE mostrar o nível interno dela, mesmo vazio, e o chat DEVE poder criar entidades ali.
- **REQ-031** (US-03): O sistema DEVE mostrar o caminho desde "System Design" até o nível atual, com cada parte levando ao nível dela.
- **REQ-032** (US-03): O sistema DEVE dar a cada nível um endereço próprio, que não muda quando a entidade é renomeada ou movida e que funciona depois do login.
- **REQ-033** (US-03): QUANDO uma conexão ligar níveis diferentes, o sistema DEVE desenhá-la conforme a regra BR-09.
- **REQ-034** (US-04): QUANDO um item for selecionado, o inspetor DEVE mostrar todos os dados dele, as conexões (se for entidade) e as revisões, da mais nova para a mais antiga.

**Acesso**
- **REQ-035** (US-03): O sistema DEVE mostrar o menu Mapa a todo membro que lê o projeto e permitir a todos eles alterá-lo.
- **REQ-036** (US-03): SE a pessoa não tiver acesso ao projeto, ENTÃO o sistema DEVE negar leitura e alteração sem revelar conteúdo.
- **REQ-037** (US-03): ENQUANTO o repositório estiver arquivado, o sistema DEVE permitir ver o mapa e a conversa e recusar pedidos, confirmações e movimentos, com o motivo na tela.
- **REQ-038** (US-05): SE a pessoa perder o acesso, ou o repositório for arquivado, durante um pedido, ENTÃO o sistema DEVE recusar a gravação inteira.

## 7. Regras de negócio

- **BR-01 — Entidade:** ID, tipo (frontend, backend, banco, worker, fila ou serviço externo), pai (opcional), nome (1 a 80 caracteres), tecnologia (até 80), responsabilidade (até 500), estado e até 20 referências a código. Um gateway é um backend.
- **BR-02 — Estado:** planejado, identificado, inferido ou divergente. Uma entidade criada pelo chat nasce **planejada**; nasce **identificada** se a pessoa disser que ela já existe; e com outro estado só se a pessoa o pedir.
- **BR-03 — Referência a código:** caminho relativo ao repositório e, opcionalmente, um símbolo, como a pessoa informou. O sistema não confere se o arquivo existe.
- **BR-04 — Conexão:** ID, origem, destino, tipo (chama, lê, grava, publica, consome ou depende de), direção (da origem para o destino, que é o padrão, ou nos dois sentidos), protocolo (até 40 caracteres) e evidência (até 500), que diz de onde veio a informação. As pontas são duas entidades diferentes do mesmo mapa. Pode haver mais de uma conexão entre as mesmas pontas.
- **BR-05 — Hierarquia:** uma entidade pode ficar no nível principal ou dentro de qualquer outra, sem limite de profundidade, mas nunca dentro de si mesma ou de uma descendente.
- **BR-06 — ID:** não muda ao renomear, mover ou trocar de pai, e não é reutilizado.
- **BR-07 — Remoção:** o item sai do mapa, e o histórico dele fica. Remover só uma conexão não pede confirmação.
- **BR-08 — Revisão:** uma por item mudado; remover 6 itens gera 6 revisões do mesmo pedido. Uma mudança que não altera nenhum dado não gera revisão.
- **BR-09 — Conexão entre níveis:** em cada nível, uma ponta que está mais fundo é representada pela figura do nível que a contém, e uma ponta que está fora do nível aparece como figura esmaecida, que leva ao nível em que ela vive. Se as duas pontas caem na mesma figura, ou nenhuma está dentro do nível, a conexão não é desenhada. As conexões entre níveis que caem no mesmo par de figuras viram uma linha só, com a quantidade.
- **BR-10 — Limites:** 300 entidades e 600 conexões ativas por mapa; 4.000 caracteres por mensagem; 60 mudanças por pedido.
- **BR-11 — Posição:** é uma por entidade e vale para todos. Se duas pessoas moverem a mesma figura, vale a última.

**Estados do pedido:** na fila → em execução → concluído, falhou ou cancelado. Um pedido concluído pode ter uma remoção *pendente*, que passa a *confirmada* ou *descartada* e não expira sozinha.

| Ação | Membro | Admin | Sem acesso | Repositório arquivado |
|---|---|---|---|---|
| Ver mapa, inspetor e a própria conversa | sim | sim | não | sim |
| Pedir, confirmar remoção e mover figura | sim | sim | não | não |
| Ver a conversa de outra pessoa | não | não | não | não |
| Escolher o agente nas Configurações | não | sim | não | como hoje |

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | O endereço aponta para um nível removido, inexistente ou de outro projeto | "Este nível não existe mais no mapa", com link para o nível principal | REQ-032 |
| B-02 | O nível aberto é removido por outra pessoa | O mesmo aviso, sem perder o texto digitado no chat | REQ-027 |
| B-03 | A IA devolve algo fora do formato, uma referência que não recebeu ou mais de 60 mudanças | Formato inválido ou excesso: o pedido falha e nada muda. Referência desconhecida: só aquela mudança é recusada | REQ-004 |
| B-04 | A mudança passaria de um limite de BR-10 ou quebraria BR-01, BR-04 ou BR-05 | Só ela é recusada, com o limite ou a regra | REQ-004 |
| B-05 | Clique duplo em Enviar ou reenvio por queda de rede | Um pedido só | REQ-007 |
| B-06 | A pessoa sai ou recarrega durante o pedido | Ele continua, e o resultado aparece na volta | REQ-013 |
| B-07 | A máquina ou o Flow Dev é desligado durante a execução | O pedido é retomado uma vez; se cair de novo, falha como interrompido, sem gravação parcial | REQ-017 |
| B-08 | A conversa é aberta em outra máquina com um pedido em andamento | Mostra o pedido e a máquina em que ele roda | REQ-015 |
| B-09 | Salvar a posição falha | A figura volta ao último lugar salvo, com aviso | REQ-024 |
| B-10 | Chega uma atualização enquanto a pessoa arrasta | O arraste não é interrompido; a atualização entra ao soltar | REQ-027 |
| B-11 | A leitura do mapa falha | Mostra o erro com "Tentar de novo"; se já havia mapa na tela, ele continua visível | REQ-027 |
| B-12 | O texto do pedido ou de um item tenta dar instruções à IA para agir fora do mapa | Não há ferramenta para isso, e só operações do mapa são aceitas | REQ-002 |

## 9. Comportamento que não muda

- O Issue Author, o Planejamento e o Skill Human DEVEM CONTINUAR A usar as próprias configurações e filas.
- QUANDO um projeto não tiver mapa, as demais telas DEVEM CONTINUAR A funcionar como hoje.
- O retorno depois do login DEVE CONTINUAR A recusar endereços externos, com travessia ou com segmentos a mais.
- Criar issue DEVE CONTINUAR A ser só para administradores, e excluir uma issue não toca o mapa.

## 10. Requisitos não funcionais

- **NFR-01** (atualização): com a máquina livre, um pedido começa em até 3 s; a mudança gravada aparece para quem pediu em até 3 s e para os outros em até 15 s, com a página visível.
- **NFR-02** (segurança): o agente roda sem shell, arquivos, web ou ferramentas; o acesso é conferido no servidor ao pedir e de novo ao gravar.
- **NFR-03** (acessibilidade): enviar, confirmar, selecionar, mover, abrir, voltar e dar zoom funcionam pelo teclado, com foco visível e contraste WCAG 2.1 AA; o tipo da figura e o estado nunca dependem só de cor; o fim do pedido é anunciado a leitores de tela, em português.
- **NFR-04** (prazo): um pedido é encerrado depois de 5 min de execução, com o motivo.

## 11. Premissas e dependências

**Confirmado pela operadora em 2026-12-30:** salvar direto (REQ-003); posição automática com arraste (REQ-023, REQ-024); remoção em conjunto com confirmação (REQ-008); perguntar na ambiguidade e aplicar o que for válido (REQ-004, REQ-005); conversa por pessoa (REQ-013); agente da máquina de quem pediu (REQ-015); correção por novo pedido (REQ-011); figura de fora (BR-09); histórico no inspetor (REQ-034); estado inicial (BR-02); arquitetura com a edição por chat.

**Escolhas não perguntadas, para conferir na revisão:**
- **P-01:** o menu se chama "Mapa", e o nível principal, "System Design".
- **P-02:** o retorno traz tudo o que saiu na mesma remoção (REQ-011), e não só o item citado.
- **P-03:** uma nova mensagem descarta a remoção pendente (REQ-010).
- **P-04:** remover só uma conexão não pede confirmação (BR-07).
- **P-05:** os limites de BR-10 mantêm o mapa dentro do que cabe em um pedido à IA; a AM-12 os revisa.
- **P-06:** "direção" tem dois valores, e uma conexão não liga uma entidade a ela mesma (BR-04).
- **P-07:** o zoom não é salvo; abrir um nível enquadra as figuras.

**Dependência:** arquitetura da AM-01, aprovada em 2026-12-30.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

O chat repete o desenho do Skill Human: a API grava um pedido no banco com a identidade da máquina, o worker daquela máquina o assume com lease e *fence*, chama a CLI local com saída estruturada e grava o resultado. A diferença está no resultado: a IA devolve **operações** sobre apelidos (`e1`, `c1`), e um serviço do domínio as confere e aplica em uma transação, com revisões numeradas.

A web lê o mapa inteiro uma vez e calcula cada nível no cliente. O React Flow só desenha: recebe figuras e linhas já projetadas e devolve posições.

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| Regras do mapa | Validar operações, hierarquia, limites, dependências, fecho da remoção e lugar livre | `packages/api/src/application/application-map/` | Novo |
| `MapChangeService` | Aplicar operações, confirmar remoção e trazer itens de volta | `application/services/application-map/` | Novo |
| `MapQueryService`, `MapChatService` | Leitura e histórico; envio, cancelamento, nova tentativa e remoção pendente | `application/services/application-map/` | Novo |
| DAOs do mapa e da fila | Transações, bloqueio, conflito, numeração, lease | `infra/database/dao/application-map/` | Novo |
| Gateway e prompt | Montar o contexto, chamar `LocalAgentRunner` sem ferramentas e ler a saída | `infra/application-map/`, `resources/agents/system-design/` | Novo |
| `MapChatWorker` | Laço por máquina, iniciado em `cli/tasksWorker.ts` | `controllers/` | Novo |
| Controller, mapper de erros e router `applicationMap` | Fronteira tRPC, registrada em `routers/index.ts` | `controllers/`, `routers/`, `schemas/` | Novo |
| Agente `system_design` | Quarto `AgentKind`, com texto nas Configurações | `application/agents/agentTypes.ts`, `project-settings/agentSettingsCopy.ts` | Alterado |
| `features/application-map` | Canvas, figuras, inspetor, caminho, chat e projeção do nível | `apps/web/src/features/` | Novo |
| Rota e menu | `/projects/[projectId]/map` e `/map/[entityId]` | `src/app/projects/`, `ShellNav.tsx`, `projectRoutes.ts` | Novo/Alterado |

## 14. Modelo de dados

Schema em `packages/api/src/infra/database/schema/applicationMap.ts`; migration **0080**, só aditiva, com o arquivo de rollback da convenção.

| Tabela | Campos principais | Restrições |
|---|---|---|
| `project_maps` | `project_id`, `revision_number`, `layout_version` | um por projeto; criado no primeiro pedido |
| `map_entities` | `map_id`, `parent_id`, `type`, `name`, `technology`, `responsibility`, `state`, `code_refs` (jsonb), `version`, `removed_at` | `(map_id, id)` único; FK composta `(map_id, parent_id)`; checks de tipo, estado e tamanho; `parent_id <> id` |
| `map_connections` | `map_id`, `source_id`, `target_id`, `type`, `direction`, `protocol`, `evidence`, `version`, `removed_at` | FKs compostas `(map_id, source_id)` e `(map_id, target_id)`; pontas diferentes |
| `map_positions` | `view`, `entity_id`, `x`, `y` | PK `(view, entity_id)`; nesta entrega, `view = 'system_design'` |
| `map_revisions` | `map_id`, `number`, `item_kind`, `item_id`, `action`, `before`, `after` (jsonb), `author_user_id`, `request_id`, `created_at` | `(map_id, number)` único; nunca alterada |
| `map_chat_messages` | `map_id`, `user_id`, `sequence`, `role`, `content`, `request_id` | `(map_id, user_id, sequence)` único |
| `map_chat_requests` | `map_id`, `user_id`, `request_key`, `host_id`, `context`, `state`, `result`, `removal`, `removal_state`, `reason`, `provider`, `model`, `effort`, `attempts`, `fence`, `lease_until` e datas | um `queued` ou `running` por `(map_id, user_id)`; `(user_id, request_key)` único |

- `before` e `after` guardam o item completo, sem posição. É o que a AM-04 e a AM-12 usam para refazer uma revisão antiga.
- `project_agent_settings_agent_check` passa a aceitar `system_design`; sem linha salva, vale o padrão dos demais agentes. Nenhum dado existente muda.

## 15. Interfaces e contratos

**Router `applicationMap`** (todos em `protectedProcedure`, com `projectId`):

| Procedimento | Entrada | Saída |
|---|---|---|
| `view` | `known?: { revision, layout }` | `{ changed: false }` ou o mapa com entidades, conexões, posições, versões e `readOnlyReason` |
| `history` | `itemId`, `cursor?` | página de 10 revisões |
| `chat` | `cursor?` | página de 50 mensagens, pedido ativo e remoção pendente |
| `send` | `requestKey`, `message`, `levelId`, `selected` | pedido criado |
| `retry`, `cancel` | `requestId` (`retry` leva `requestKey`) | pedido |
| `confirmRemoval`, `discardRemoval` | `requestId`, `listHash` na confirmação | revisões geradas, ou a lista nova com `changed: true` |
| `movePositions` | `positions: { entityId, x, y }[]` (1 a 50) | `layout` |

Erros: `FORBIDDEN`/`NOT_FOUND` como nas demais leituras do projeto; `PRECONDITION_FAILED` para repositório arquivado; `CONFLICT` para pedido ativo ou remoção que já foi resolvida; `BAD_REQUEST` para entrada inválida.

**Saída da IA:**

`ClearableField` inclui `parentId` para mover uma entidade ao nível principal.

```ts
type MapAgentOutput = {
  kind: "changes" | "question" | "answer";
  message: string;
  operations: Operation[]; // vazia em "question" e "answer"
};
type Operation =
  | { op: "create_entity"; ref: string; parent: string | null; type: EntityType; name: string; state: EntityState | null; /* demais campos */ }
  | { op: "update_entity"; target: string; set: Partial<EntityFields>; clear: ClearableField[] }
  | { op: "create_connection"; ref: string; source: string; target: string; type: ConnectionType; /* demais campos */ }
  | { op: "update_connection"; target: string; set: Partial<ConnectionFields>; clear: ClearableField[] }
  | { op: "remove" | "restore"; target: string };
```

- `target`, `source` e `parent` usam os apelidos enviados no contexto ou o `ref` de um item criado no mesmo pedido.
- No esquema enviado à CLI, todo campo é obrigatório e aceita nulo, e nulo significa "não mexer"; apagar um valor exige `clear`. O esquema fica em até 10 níveis, limite conhecido do Codex.
- `answer` responde a uma dúvida sobre o mapa sem mudá-lo.

**Resultado do pedido:** `{ applied: { revision, action, itemKind, itemId, label }[], refused: { label, reason }[] }`, escrito pelo servidor.

## 16. Fluxos principais

**Pedido**
1. `send` confere `requireWrite`, cria o mapa se preciso, descarta a remoção pendente e grava mensagem e pedido com `machineIdentity()`.
2. O worker da máquina assume o pedido, resolve o agente `system_design` e lê o mapa com as versões.
3. O contexto leva o índice de todas as entidades e conexões; os dados completos do nível aberto, do item selecionado e das conexões deles; as últimas 20 mensagens; as últimas 30 revisões; e até 50 itens removidos.
4. A CLI responde, e a saída é validada.
5. O serviço confere `requireWrite` de novo, em nome de quem pediu, e abre a transação: bloqueia `project_maps`, confere o `fence`, valida as operações em ordem contra as versões lidas no passo 2, grava as válidas, numera as revisões, posiciona as figuras novas, calcula a remoção pendente e encerra o pedido com a mensagem.

**Confirmação de remoção:** bloqueia o mapa, recalcula o conjunto e compara com o `listHash` (IDs e versões). Igual: marca tudo como removido, com uma revisão por item. Diferente: grava e devolve a lista nova. Não chama a IA.

**Leitura:** a web consulta `view` a cada 2 s com pedido ativo e a cada 10 s sem ele, com `usePolling`. Sem mudança, a resposta não traz o mapa.

## 17. Decisões técnicas

### DEC-01 — A IA devolve operações, e o servidor as aplica
- **Decisão:** saída estruturada única, sem ferramentas, validada e gravada pelo serviço do domínio.
- **Alternativas consideradas:** *ferramentas MCP que gravam a cada chamada*: uma queda deixaria o pedido pela metade, e o endpoint atual está preso às tarefas; *a IA devolver o mapa inteiro*: apagaria mudanças de outras pessoas e tornaria impossível o conflito por item.
- **Consequências:** gravação atômica e auditável, testável sem IA. A IA não consulta mais dados no meio do pedido; por isso o contexto leva o índice completo, e existe o limite de BR-10.

### DEC-02 — Fila própria, por máquina, no worker de tarefas
- **Decisão:** `map_chat_requests` com `host_id`, um pedido por vez em cada máquina, em um laço próprio com consulta a cada 2 s.
- **Alternativas consideradas:** *`task_operations`*: exige uma tarefa e roda em qualquer máquina; *`comprehension_requests`*: exige uma experiência e uma fonte; *executar dentro da requisição HTTP*: o pedido se perderia ao fechar a página.
- **Consequências:** reaproveita o padrão de lease, `fence` e retomada do Skill Human, com até 2 tentativas em falha do provedor ou interrupção. Repete parte da estrutura da fila; extrair uma fila comum fica para quando houver um terceiro caso.

### DEC-03 — Bloqueio curto do mapa com versão por item
- **Decisão:** a transação de gravação bloqueia a linha do mapa, e o conflito é decidido pela versão de cada item.
- **Alternativas consideradas:** *versão única do mapa*: descartada na DEC-05 da arquitetura; *só versão por item, sem bloqueio*: dois pedidos simultâneos poderiam criar um ciclo de pais ou repetir o número da revisão.
- **Consequências:** gravações do mesmo mapa entram em fila por milissegundos; a IA roda fora do bloqueio.

### DEC-04 — Endereço do nível pelo ID da entidade
- **Decisão:** `/map/<id da entidade>`, com o caminho calculado pelos pais. A troca de nível usa `history.pushState`, como já faz `useTaskNavigation`, sem remontar o chat.
- **Alternativas consideradas:** *um segmento por nível*: o endereço quebraria ao mover uma entidade e exigiria ampliar a expressão de retorno do login; *nome no endereço*: quebraria ao renomear.
- **Consequências:** `map` entra na lista de menus de `SAFE_RETURN_PATTERN` sem mudar o limite de segmentos.

### DEC-05 — React Flow só para desenhar
- **Decisão:** `@xyflow/react` 13 (escolha da DEC-07 da arquitetura), com `nodesConnectable={false}` e `deleteKeyCode={null}`, figuras e textos de acessibilidade próprios em `ariaLabelConfig`, e conversão em um único módulo. O mapa salvo não usa o formato dela.
- **Consequências:** foco com Tab, seleção com Enter ou Espaço e movimento com as setas já vêm prontos; abrir pelo teclado é um botão nosso. Sem desligar a tecla de apagar, Backspace tiraria a figura da tela sem mudar o mapa.

### DEC-06 — Projeção dos níveis no cliente
- **Decisão:** uma função pura recebe o mapa e o nível e devolve figuras, figuras de fora e linhas (BR-09).
- **Alternativas consideradas:** *consulta por nível no servidor*: mais idas ao banco e mais regras em SQL, sem ganho dentro dos limites de BR-10.
- **Consequências:** trocar de nível é imediato. A AM-12 precisará carregar por partes.

## 18. Interface

- **Layout:** canvas ao centro e chat à direita (360 px) a partir de `lg`; o inspetor é um painel de 320 px entre os dois a partir de `xl`, para a pessoa ver o item enquanto conversa. Abaixo disso, Inspetor e Chat viram abas do mesmo painel, e abaixo de `lg` o painel é uma gaveta. O caminho fica acima do canvas.
- **Figuras:** formas e ícones por tipo sobre os neutros; as cores de label, lane, etapa e sentido têm uso reservado no `DESIGN.md`. A figura de fora é tracejada e traz "Fora deste nível". Um componente novo "Mapa" entra no `DESIGN.md`.
- **Chat:** mostra o contexto que será enviado ("Nível: Backend · Selecionado: Pedidos"), as listas "Gravado" e "Não gravado" e o cartão de remoção com **Remover N itens** e **Cancelar**. Clicar em um item gravado o seleciona no canvas.

## 19. Segurança, privacidade e permissões

- A autorização fica nos serviços: `requireRead` para ler e `requireWrite` para pedir, confirmar, mover e gravar. `ReadAccessGate` limita as conferências das consultas repetidas e passa a devolver também se o repositório está arquivado.
- As consultas de conversa filtram pela pessoa da sessão, nunca por um ID vindo do cliente. Itens são sempre buscados com o `map_id` do projeto autorizado.
- O mapa e a conversa vão ao prompt como dados, não como instruções. O texto da IA é exibido sem HTML.
- O conteúdo do mapa e da conversa é enviado ao provedor da assinatura escolhida, como nos demais agentes.

## 20. Observabilidade

O worker registra uma linha por pedido: ID, projeto, provedor, modelo, duração, resultado, operações recebidas, gravadas e recusadas por motivo e bytes do contexto. Nenhum texto da conversa ou do mapa vai ao log.

## 21. Migração, rollout e reversão

A 0080 é aplicada antes do código novo, pelo fluxo normal da `main`. Sem flag: um projeto sem mapa mostra o estado vazio. O rollback remove as tabelas e as escolhas do agente `system_design` e devolve a constraint antiga; **os mapas criados são perdidos**, então ele depende do backup.

## 22. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| A IA interpreta errado e grava | Média | Médio | REQ-004, REQ-008, REQ-011 e REQ-034 |
| A mensagem da IA afirma algo que foi recusado | Média | Médio | Listas escritas pelo servidor, acima do texto; instrução para descrever a intenção, não o resultado |
| Conflitos frequentes, porque a IA leva segundos entre ler e gravar | Baixa | Médio | Conflito só por item, com o nome na recusa |
| O esquema de operações é recusado por uma das CLIs | Média | Alto | Esquema único e raso; teste de profundidade e de campos obrigatórios |
| Teste de migration antiga quebra com a nova tabela | Média | Baixo | Rodar os testes de migration da tabela `project_agent_settings` junto com o da 0080 |

---

# Parte 3 — Verificação

## 23. Estratégia de testes

- **Real:** regras do mapa, serviços, router, PostgreSQL de teste (transações, FKs e concorrência) e o navegador nas jornadas. **Dublê:** a CLI do agente (`fakeCli.mjs`), por custo e variação; o GitHub falso já existente; o relógio, para lease e prazos.
- **Concorrência:** duas gravações simultâneas contra o banco real, sem esperas fixas.
- **Ponta a ponta:** duas jornadas (V-13 e V-14). As regras ficam nos testes estreitos.
- **Sem prova automática:** a qualidade da interpretação de pedidos por Claude Code e Codex reais, inclusive perguntar na ambiguidade e não marcar "identificado" por suposição; a aceitação do esquema pelas CLIs reais; o uso em duas máquinas reais.

## 24. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | REQ-002, REQ-006, REQ-012, BR-01–07, BR-10, B-03, B-04 | ciclo de pais aceito; conexão criada sem a ponta; limite ignorado | regras puras | cada operação válida e inválida; dependente de recusada; 300ª e 301ª entidade; estado padrão; `clear` e nulo |
| V-02 | US-01 cen. 1, 2 e 4, REQ-001–004, REQ-019, BR-06, BR-08 | ID trocado ao renomear; revisão sem antes ou com número repetido | serviço e Postgres | monólito; distribuído; renomear mantém conexões; mudança sem efeito não gera revisão |
| V-03 | US-05, REQ-020, REQ-021, REQ-038 | segunda gravação apaga a primeira; item válido perdido; ponta de outro projeto aceita | serviço e Postgres, duas transações simultâneas | mesmo item; itens diferentes; parcial; ponta de outro mapa recusada pelo serviço e pela FK; acesso perdido ou arquivado antes de gravar |
| V-04 | US-02, REQ-008–012, REQ-019, BR-07 | remove sem confirmar; lista velha aceita; retorno com ID novo ou incompleto | serviço e Postgres | lista com descendentes; confirmar, cancelar e nova mensagem; filha criada no meio; retorno do grupo; pai ainda removido; remover só a conexão |
| V-05 | REQ-007, REQ-013, REQ-017, B-05, B-06, B-07, NFR-04 | pedido duplicado; resultado de cancelado gravado; pedido preso | DAO da fila e Postgres; relógio controlado | mesma chave; segundo envio; cancelar em execução; lease vencido e retomado uma vez; segunda queda; prazo |
| V-06 | US-06, REQ-015, REQ-016, REQ-018, B-08, NFR-01 (início), NFR-02 | pedido atendido por outra máquina; falha sem motivo; agente com ferramentas | worker e Postgres; CLI falsa | duas identidades de máquina; ausente, deslogado, limite, modelo indisponível; argumentos sem ferramentas; troca de agente vale no próximo |
| V-07 | REQ-005, REQ-014, B-03, B-12 | pergunta com mudança aplicada; contexto sem removidos; formato recusado pelo Codex | prompt, leitura da saída e esquema; CLI falsa | três `kind`; operações em `question`; contexto com nível e seleção; esquema com até 10 níveis e campos obrigatórios |
| V-08 | REQ-035–037, tabela de permissões | leitura ou escrita sem acesso; conversa de outra pessoa exposta | router e Postgres; GitHub falso | membro, admin, sem acesso e arquivado em cada procedimento |
| V-09 | REQ-023, REQ-024, BR-11 | figura nova sobre outra; mover gera revisão | regra pura, serviço e Postgres | nível vazio, com vizinho e cheio; existentes não se movem; última posição vale; retorno e troca de pai |
| V-10 | US-03 cen. 4, REQ-033, BR-09, US-04 cen. 2 | ligação some ou aparece no nível errado | função pura | mesma figura; dois níveis abaixo; ponta fora; várias no mesmo par; pai e filha |
| V-11 | US-03 cen. 2, US-04 cen. 1, REQ-022, REQ-025, REQ-028–031, REQ-034, B-01, B-02, B-09, B-10, NFR-03 | clique abre o nível; Backspace apaga; arraste interrompido | componentes com cliente tRPC dublado | seis figuras; selecionar e abrir; caminho; inspetor de entidade, conexão e linha agrupada; histórico; nível removido; falha ao mover |
| V-12 | US-01 cen. 3, US-02 cen. 1–2, REQ-004, REQ-007, REQ-010, REQ-016, REQ-018, REQ-026, REQ-027, REQ-037, B-11, NFR-01 (tela) | recusa escondida; texto perdido; ação oferecida no arquivado | componentes com cliente tRPC dublado e relógio controlado | vazio; em andamento; gravado e não gravado; remoção pendente; falha com nova tentativa; só leitura; intervalos de consulta |
| V-13 | US-01, US-02 e US-05 ponta a ponta | tela, fila, agente e banco não ligados | Playwright, banco e CLI falsa | mapa vazio → pedir o distribuído → 7 figuras → remover com confirmação → trazer de volta → recarregar igual |
| V-14 | US-03 ponta a ponta, REQ-032 | posição ou endereço não sobrevive ao recarregar | Playwright e banco com mapa semeado | mover, abrir e voltar só pelo teclado; recarregar o nível; outro membro abre o mesmo endereço |
| V-15 | §9, REQ-032, migration 0080 | menus ou agentes atuais afetados; retorno do login aberto demais | Postgres e função pura | 0080 e rollback com configurações existentes; `/map` e `/map/<id>` aceitos; externo, travessia e segmento a mais recusados; quatro agentes nas Configurações |

## 25. Definição de pronto

- V-01 a V-15 implementados e passando, sem teste pulado.
- `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erro; `pnpm build`, porque há rotas novas.
- Durante o trabalho, só os testes da feature: `vitest run <arquivos>` em cada pacote (integração com `--config vitest.integration.config.ts`) e, no fim, os dois e2e em um só comando, depois de `pnpm --dir apps/web e2e:prepare`. A suíte completa fica para a Regressão.
- Migration 0080 registrada no journal, com rollback testado.
- `PRODUCT.md` e `DESIGN.md` atualizados com o Mapa.

---

## Questões em aberto

Nenhuma. As premissas P-01 a P-07 (§11) valem como escritas, salvo ajuste na revisão.

## Sugestões fora do escopo

- **Rever as tarefas seguintes que supõem edição manual da estrutura:** AM-03 (declarar entidade pelo seletor de alvos), AM-04 (ligar skills pelo inspetor) e AM-12 (conflito entre edição manual e proposta). Vale ajustar os textos antes de criar essas issues.
- **Botão Desfazer na última resposta:** reverte sem gastar a assinatura.
- **Imagens no chat:** enviar a foto de um diagrama e pedir que vire mapa.

## Histórico

- 2026-12-30 — Criação da spec, com as decisões da operadora listadas em §11.
