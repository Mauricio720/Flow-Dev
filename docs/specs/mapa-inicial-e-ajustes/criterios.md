# Critérios: mapa inicial do projeto, mini diálogo de ajustes e issue pelo mapa

Origem: Issue #88, execução direta. As decisões foram respondidas pela operadora em 2026-12-31. Os itens marcados com (dedução) vieram das regras atuais do mapa e foram apresentados a ela antes da troca de rota.

## Critérios de aceite

### Mapa: leitura do projeto atual e mapa inicial

- **CA-01** (Mapa, "fazer a leitura do projeto atual"): com o mapa sem entidades ativas, a tela mostra o botão "Montar mapa do projeto". Com ao menos uma entidade ativa, o botão não aparece, e o servidor recusa o pedido de leitura.
- **CA-02** (Mapa, "fazer a leitura do projeto atual"): a leitura usa só a branch padrão do repositório no GitHub, em um único commit, com o acesso de quem pediu. O agente só consulta arquivos do repositório do projeto: não executa código, não altera nada e não recebe arquivos ou pastas iniciados por ponto, como `.env`. Valores com formato de segredo são mascarados antes de chegar a ele.
- **CA-03** (Mapa, "montar um mapa inicial de acordo com o projeto"): ao terminar, as partes do sistema, as ligações entre elas e um nível interno com os módulos principais são gravados direto, sem prévia. Itens abaixo do primeiro nível interno são recusados.
- **CA-04** (Mapa, "de acordo com o projeto") (dedução): uma entidade com referência a um arquivo que existe no commit lido entra como "Identificado", com a referência no inspetor. Sem referência confirmada, entra como "Inferido".
- **CA-05** (Mapa, "montar um mapa inicial"): a leitura segue as regras dos pedidos do mapa: roda na máquina de quem pediu, com o agente "System Design" das Configurações, mostra o andamento, pode ser cancelada, explica a falha e oferece "Tentar de novo". O que entrou e o que foi recusado aparece na resposta e no histórico.
- **CA-06** (Mapa, "montar um mapa inicial") (dedução): a leitura aceita mais de 60 mudanças e respeita os limites de 300 entidades e 600 conexões. Os outros pedidos continuam limitados a 60 mudanças.
- **CA-07** (Mapa, "mapa inicial") (dedução): se o mapa ganhar uma entidade enquanto a leitura roda, nada da leitura é gravado, e a tela diz o motivo.
- **CA-08** (Mapa, "a função de mapa vazio continua existindo"): o mapa vazio continua a oferecer os exemplos e o pedido em texto. Se o repositório não tiver código de aplicação, a leitura termina com um aviso e o mapa continua vazio.

### Chat e ajustes

- **CA-09** (Chat, "precisa estar minimizado"): ao abrir o Mapa, o chat está minimizado em qualquer largura de tela, e o espaço dele fica com o canvas. A pessoa pode abri-lo e minimizá-lo, pelo ponteiro ou pelo teclado, e encontra nele a conversa completa.
- **CA-10** (Ajustes, "mini diálogo para ajustes"): o botão "Ajustar" abre um mini diálogo que mostra o nível e o item selecionado e recebe o texto. "Ajustar o mapa" envia o pedido com esse contexto, com as mesmas regras do chat atual.
- **CA-11** (Ajustes, "mini diálogo para ajustes"): andamento, itens gravados e recusados, pergunta da IA, falha com nova tentativa e confirmação de remoção aparecem no próprio mini diálogo, com o chat ainda minimizado. O mesmo pedido fica no histórico do chat.
- **CA-12** (Ajustes, "mini diálogo para ajustes"): fechar o mini diálogo não apaga o texto ainda não enviado nem cancela um pedido em andamento. Ele abre com o foco no campo, fecha com Esc e devolve o foco ao botão.

### Criar issue

- **CA-13** (Ajustes, "opção de criar a issue"): "Criar issue" aparece no mini diálogo só para administradores (dedução). Essa ação não envia pedido ao mapa.
- **CA-14** (Issue, "aí sim abre um chat igual ao da issue"): a conversa da issue abre em um painel sobre o mapa, sem sair da tela nem mudar o endereço, com anexos, ditado, rascunho editável, prévia e publicação. A lista de tarefas anteriores e o painel de fontes não aparecem.
- **CA-15** (Issue, "opção de criar a issue"): o campo da conversa vem preenchido com o ajuste, o nível, o item selecionado e as referências a código dele. Nenhuma tarefa é criada até a pessoa enviar, e ela pode editar o texto antes.
- **CA-16** (Issue, "chat igual ao da issue"): depois do envio, a tarefa aparece também na tela de Issues. Fechar o painel antes de enviar não cria nada; fechar depois não perde a tarefa.

### Acesso e comportamento atual

- **CA-17** (Restrições) (dedução): qualquer membro que lê o projeto pode montar o mapa inicial e pedir ajustes. Sem acesso, o servidor nega. Com o repositório arquivado, a leitura e o ajuste são recusados com o motivo na tela.
- **CA-18** (Restrições): a tela de Issues, os pedidos pelo chat do mapa, a navegação entre níveis e o inspetor continuam a funcionar como antes.

## Testes previstos

Unitários e de integração em `packages/api`, com PostgreSQL de teste, GitHub falso e CLI de agente falsa:

- Pedido de leitura aceito com o mapa vazio, inclusive quando todos os itens foram removidos, e recusado com entidade ativa: CA-01
- Leitura presa a um commit da branch padrão, só com ferramentas de consulta ao repositório do projeto e com a credencial de quem pediu: CA-02
- Caminhos iniciados por ponto recusados e valores com formato de segredo mascarados: CA-02
- Gravação do nível principal, das ligações e de um nível interno, com recusa do segundo nível interno: CA-03
- Estado "Identificado" só com referência a arquivo existente no commit, e "Inferido" nos demais casos: CA-04
- Leitura na máquina do pedido, cancelada, com falha e repetida com o mesmo tipo de pedido: CA-05
- Leitura com mais de 60 mudanças aceita, limites de 300 e 600 mantidos e pedido comum com 61 mudanças recusado: CA-06
- Entidade criada durante a leitura faz a gravação inteira ser recusada, com duas transações reais: CA-07
- Repositório sem código de aplicação termina sem mudanças e com aviso: CA-08
- Permissões da leitura para membro, pessoa sem acesso e repositório arquivado: CA-17

Componentes em `apps/web`, com cliente tRPC dublado:

- Botão de montar presente no mapa vazio, ausente com entidades e indisponível no arquivado: CA-01, CA-17
- Andamento, cancelamento, falha e resultado da leitura na tela: CA-05, CA-07
- Mapa vazio com exemplos e pedido em texto, e aviso de repositório sem código: CA-08
- Chat minimizado ao abrir nas três faixas de largura, aberto e minimizado pelo teclado: CA-09
- Mini diálogo com nível e item selecionado, envio do ajuste e contexto enviado: CA-10
- Gravado, recusado, pergunta, falha e remoção no mini diálogo com o chat minimizado: CA-11
- Texto e pedido mantidos ao fechar o mini diálogo, foco inicial, Esc e retorno do foco: CA-12
- "Criar issue" visível para administrador e ausente para membro, sem envio ao mapa: CA-13
- Painel da issue com os recursos da conversa, sem histórico nem fontes e sem mudar o endereço: CA-14
- Mensagem preenchida com ajuste, nível, item e referências, editável e sem criar tarefa antes do envio: CA-15, CA-16
- Testes atuais do mapa e da conversa de Issues ligados aos arquivos alterados: CA-18

Playwright, em uma única rodada no fim, com agente e GitHub falsos:

- Mapa vazio, "Montar mapa do projeto", figuras na tela, abrir uma figura com conteúdo e recarregar: CA-01, CA-03
- Mini diálogo com ajuste gravado e, depois, "Criar issue" até o envio da mensagem no painel: CA-09, CA-10, CA-11, CA-14, CA-15, CA-16
- Specs atuais do mapa, adaptados ao chat minimizado, e o spec atual da conversa de Issues, se o código dela mudar: CA-18

Sem prova automática: a qualidade do mapa montado por Claude Code e Codex reais em um repositório real.

## Fora do escopo

- Triagem de projeto novo, com escolhas sugeridas a partir de um prompt inicial ou de um documento de requisitos: será uma feature futura.
- Transferência do módulo de issue para o mapa: prevista na Issue para depois.
- Gravar o vínculo entre issue e entidade, listar issues no inspetor e exigir alvo nas issues: AM-03.
- Atualizar ou completar pelo código um mapa que já tem itens, e revisar propostas item a item: AM-05 e AM-12.
- Ler a pasta local, outra branch ou código sem push.
- Lista de tarefas anteriores e painel de fontes no painel da issue.
