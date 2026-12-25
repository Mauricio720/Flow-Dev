# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Desenvolvedores do próprio time. Chegam com uma intenção ainda crua (uma feature, um bug, um ajuste) e querem transformá-la numa GitHub Issue bem escrita sem sair do fluxo de trabalho nem redigir tudo à mão.

## Product Purpose

Flow Dev é um console onde o dev conversa com o agente **Issue Author**, que roda com a assinatura do Claude Code ou do Codex desta máquina e é configurável por projeto. O agente entende a intenção, consulta contexto do projeto e do GitHub quando precisa, pede clarificação quando falta informação e produz um **draft de Issue** com os campos canônicos: Título, Contexto, Objetivo, Restrições, Contexto relevante com fontes, Considerações de produto e Referências. O dev revisa, edita e aprova; só então o backend publica a Issue no GitHub. Sucesso: issue publicada com contexto correto, em poucas trocas, sem retrabalho.

## Positioning

A issue nasce fundamentada no código e no histórico reais: o agente lê arquivos do projeto e issues existentes antes de escrever, e nada é publicado sem aprovação explícita do dev.

## Operating Context

Fluxo: (1) dev descreve a intenção → (2) UI envia ao backend → (3) backend chama o Issue Author → (4) agente usa tools de contexto: Projeto (`searchProject`, `readProjectFile`), GitHub (`searchGitHubIssues`, `getGitHubIssue`), outros contextos no futuro → (5) agente responde ou pede clarificação → (6) ou gera um draft da Issue → (7) dev revisa/edita e aprova "Criar Issue" → (8) backend publica no GitHub e mantém o vínculo.

## Capabilities and Constraints

- Entrada apenas via GitHub OAuth. Entrar não libera repositórios: ler código e publicar issues exige a autorização de repositório da própria pessoa, feita à parte.
- Monorepo pnpm: `apps/web` (Next.js 16, React 19, Tailwind 4) e `packages/api` (tRPC).
- O workspace de issues usa as tarefas persistidas pela API: histórico compartilhado do projeto, conversa, revisões do draft, atividade de consulta e resultado da publicação. A tarefa nasce na primeira mensagem aceita; só a pessoa autora envia mensagens, dita, edita e publica, e os demais membros leem.
- Ditado: o áudio é capturado no navegador, transcrito por um serviço externo (Groq) e vira texto editável; nada é enviado sem o Enviar manual e o áudio não é guardado.
- Interface em português (pt-BR).
- A aprovação do planejamento não inicia trabalho automaticamente. Depois dela, a pessoa operadora escolhe onde o trabalho roda: com worktree (o Flow Dev cria a branch `flow/issue-<número>` e uma pasta só do trabalho ao lado do clone, a partir do commit atual da pasta configurada) ou sem worktree (na própria pasta configurada). A escolha é obrigatória antes da primeira sessão, fica fixa depois que ela abre e vale para todas as sessões do trabalho; o Flow Dev só remove um worktree depois da publicação (ver abaixo). Quando a pessoa operadora inicia uma execução local, o Flow Dev abre uma sessão do Claude Code ou do Codex nessa pasta, conforme a escolha de agente, modelo e esforço. A tarefa guarda a conversa e os eventos, mostra perguntas e aprovações e permite retomar sessões interrompidas com a próxima mensagem. O serviço captura artefatos ao encerrar; a interface mostra o histórico e respeita as permissões de quem abriu e de quem opera a tarefa. Quando uma revisão ou um QA termina com ressalvas que a execução consegue corrigir, o Flow Dev pede essa correção sozinho, uma vez por ciclo; se as ressalvas voltarem, a pessoa operadora decide entre aceitar e corrigir. Decisões de produto e verificações que só uma pessoa faz ficam em "O que depende de você" e não impedem a aprovação. Quando o último ciclo de revisão termina Aprovada ou com ressalvas aceitas, em qualquer rota, a etapa **Publicação** é liberada: a pessoa operadora confere a branch `flow/issue-<número>`, a base do PR (a branch de origem registrada, editável) e a referência à Issue (`Closes` ou `Refs`, esta quando a revisão foi parcial), escolhe agente, modelo e esforço e clica em Publicar. O Flow Dev abre uma sessão que roda a skill `flow-pull-request` (commits, push e PR); a tela mostra o link do PR e marca o trabalho como Publicado, ou mostra o motivo do bloqueio com Tentar de novo. Depois de Publicado, Publicar de novo leva novos commits ao mesmo PR, e Remover worktree apaga a pasta e a branch local, sem forçar e só sem mudanças pendentes nem commits fora do origin; isso encerra o trabalho local, que deixa de aceitar sessões, revisões e publicações. O Flow Dev não faz merge nem acompanha o estado do PR.
- Com a spec capturada, a etapa **Tarefas** gera as tarefas pela skill spec-to-tasks, no agente, no modelo e no esforço que a pessoa operadora escolher (o valor inicial é Claude Code · Opus · Máximo), e mostra cada tarefa com estado, dependências, mini-tarefas e versões. O **plano de execução** agrupa as tarefas em sessões, cada uma com a sua escolha de agente, modelo e esforço, e só a pessoa operadora o salva e inicia cada sessão. Uma sessão libera quando as dependências estão concluídas; antes disso há "Iniciar mesmo assim", com confirmação. O Codex fica disponível quando o CLI está instalado, atualizado e autenticado nesta máquina.
- **Contas de IA:** cada pessoa cadastra, na página pessoal "Contas de IA" (`/settings/ai-accounts`, ligada pelo cabeçalho), quantas contas de assinatura do Claude Code e do Codex quiser, faz login em cada uma pelo CLI com o comando que o Flow Dev mostra e verifica o estado (Aguardando login, Logada, Deslogada, Falha na verificação). As contas são pessoais e ficam nesta máquina. Na tela do trabalho, só a pessoa operadora escolhe, na seção "Contas deste trabalho", uma conta por provedor ou o "Login padrão desta máquina". Toda sessão aberta no trabalho (rota, Gerar tarefas, itens do plano e revisão automática) roda na conta escolhida, e o diálogo de abertura, o cartão do plano e o histórico mostram qual. Trocar a conta vale só para as sessões novas; uma sessão aberta é retomada sempre na conta em que nasceu. Se a conta estiver deslogada ou sem limite de uso, a sessão para com o aviso, sem trocar de conta sozinha. O Issue Author e o Planejamento continuam no login padrão.
- **Consumo das assinaturas:** o serviço de sessões lê a cada 2 min, pelos próprios CLIs e sem gastar tokens, os limites de cada conta logada desta máquina e do login padrão. "Contas de IA" mostra, por conta e no cartão "Login padrão desta máquina", cada janela de limite com o percentual usado e o reinício, o uso adicional (créditos e limite de gasto) e a hora da leitura; a falha de leitura aparece junto dos números anteriores. Os limites de uma conta cadastrada só aparecem para a dona dela. No topo do trabalho, em qualquer aba, a pessoa operadora vê uma faixa com as janelas das contas em uso; ao abrir, a faixa mostra os reinícios, a hora da leitura e o acesso à troca de conta. Em "Contas deste trabalho", ela vê o resumo das janelas da conta escolhida. O diálogo de cada sessão mantém no topo, fora da rolagem, os limites da conta em que a sessão nasceu (só para a pessoa operadora) e os tokens gastos (total, entrada, cache e saída), atualizados a cada resposta, para todos que veem a sessão; sem registro, mostra "aguardando a primeira resposta" ou "não registrado". Não há custo em dinheiro, total por trabalho nem aviso automático de limite próximo.
- **Tempo de execução:** a aba Publicação mostra, para todos que a abrem, o tempo total em que os agentes trabalharam e uma linha por etapa que rodou, do Planejamento à Publicação. Esperas pela pessoa, pausas por limite de uso e interrupções não contam; repetições, retomadas e sessões simultâneas somam. O total traz "até agora" enquanto não há PR aberto ou algum agente está trabalhando. O tempo sai dos horários já gravados e vale também para trabalhos anteriores.
- **Skill Human:** menu do projeto, visível a todo membro, que lista o que orienta os agentes na pasta local da própria pessoa nesta máquina (sem pasta válida, mostra o motivo e o link para Configurações): Instruções (`CLAUDE.md`, `AGENTS.md`, `.claude/CLAUDE.md`), Rules (`.claude/rules/`, `.agents/rules/`) e Skills (`SKILL.md` em `.claude/skills/` e `.agents/skills/`). Uma instrução é lida junto com as de mesmo nome das pastas acima e abaixo dela e com o que cada uma importa. Abrir um item mostra a fonte e as relações; só o clique em **Gerar** cria a experiência, no agente, modelo e esforço do agente "Skill Human" das Configurações e no login padrão da máquina.
  - A geração tem duas etapas, e a tela diz qual está em andamento: **"Lendo a fonte"** (as afirmações são extraídas e conferidas contra o texto) e **"Montando a explicação"** (um plano com modelo mental, erro típico e perguntas, e os módulos que as respondem).
  - A explicação é composta para cada documento, em seções, com onze representações: texto, tabela, mapa, jornada, simulação, comparação, código anotado, storyboard, casos, gráfico e ilustração. A pessoa muda condições, seleciona nós, passos, aspectos e casos; nada é executado e nenhum controle chama a IA.
  - Cada elemento abre as evidências com o trecho na fonte. "Tudo o que a fonte diz" lista as afirmações, e "Limites da leitura", o que foi descartado, o que não foi coberto e o que não foi lido. Afirmações sem trecho são descartadas, e a geração falha quando mais de 20% delas caem.
  - Se a explicação não passa na conferência, a pessoa vê a leitura parcial (ou a experiência que já existia), o motivo e Tentar de novo, que reaproveita a leitura. Experiências geradas antes abrem na tela nova, com "Gerada na versão anterior".
  - As ilustrações usam a assinatura do Codex, ficam prontas depois do texto e são mantidas quando não mudam. A experiência é reaproveitada por quem tem a mesma fonte; quando a fonte muda, a anterior continua visível com "A fonte mudou". Limites: 200 KB por fonte, 20 referências de um nível, nada fora da pasta do projeto, um pedido de texto e um de imagem por máquina de cada vez; valores com formato de segredo conhecido viram `[segredo removido]`, sem garantia para todos os casos. O Skill Human não edita arquivos, não executa a skill e não gera sozinho.
  - Spec, tarefa, revisão e QA usam o mesmo motor, mas ainda não têm entrada no produto: existem só como exemplos, na página de desenvolvimento `/dev/comprehension` (fora de produção).

## Brand Commitments

Nome exibido: **Flow Dev**.

## Evidence on Hand

Nenhum cliente, métrica ou depoimento real. Não inventar números, logos de clientes ou claims comerciais. O workspace mostra somente o que a API registrou: nenhuma conversa, consulta, tempo ou número de issue é simulado.

## Product Principles

1. Nada vai ao GitHub sem aprovação explícita do dev.
2. Mostrar de onde o agente tirou o contexto (quais tools, quais arquivos/issues).
3. Perguntar antes de supor: clarificação é parte do fluxo, não falha.
4. O draft é editável e é a fonte da verdade até a publicação.
5. A publicação encerra a primeira etapa, não a tarefa: a mesma tarefa segue para o **planejamento**. O agente de planejamento analisa o snapshot da Issue publicada (e só consulta o repositório vinculado quando isso pode mudar a rota) e recomenda uma rota (Execução direta, Tech Spec ou PRD) com complexidade, motivos e pendências. A pessoa autora pode salvar outra rota e aprova exatamente a rota salva; essa aprovação não inicia atividade seguinte nem escreve no GitHub. Se a Issue mudar depois da aprovação, a pessoa operadora pode pedir um novo planejamento ou iniciar separadamente uma sessão de execução local.
