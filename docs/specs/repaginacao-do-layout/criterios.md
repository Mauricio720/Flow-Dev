# Critérios — Issue #70: repaginação do layout do Flow Dev

Rota: Execução direta. Decisões da operadora (2026-12-26): todas as telas entram; a sessão ocupa a tela cheia, com a conversa ao lado do documento; o Skill Human ganha destaque na sessão, nas etapas e na página do projeto; os limites aparecem em barras também no menu lateral; a paleta atual é ampliada; a pergunta pendente fica no pé da conversa; uma PR, em fases ordenadas. "Impecable" é a skill de design `impeccable`, usada na implementação.

Termos: *documento* é um arquivo `.md` do trabalho capturado pelo Flow Dev. *Experiência* é a explicação do Skill Human para um documento. *Tela larga* tem 1024 px ou mais; *tela estreita*, menos. *Tamanhos de aceite*: 390×844, 768×1024, 1280×720 e 1440×900.

## Critérios de aceite

### Parte 1 — Cores e base (Issue: "CORES", "pode usar mais CORES")

- **CA-01** — A paleta mantém todas as cores atuais e ganha uma cor por etapa do trabalho, cores de estado (certo, atenção e erro) e a escala das barras de limite, nos temas claro e escuro. O `DESIGN.md` descreve cada cor nova e onde ela pode ser usada.
- **CA-02** — Cada cor nova de texto tem contraste de pelo menos 4,5:1 sobre os fundos em que é usada, nos dois temas. Etapa e estado têm sempre texto, ícone ou forma junto da cor.

### Parte 2 — Sessão (Issue: "Fluxo e responsividade" e "Documentos")

- **CA-03** — "Ver terminal" e o início de uma sessão abrem a sessão ocupando a janela toda. A troca entre sessões, o consumo, os anexos, os controles, Esc, o botão de fechar e a volta do foco ao botão de origem continuam funcionando como hoje.
- **CA-04** — Em tela larga, com pelo menos um documento, a conversa ocupa cerca de 40% da largura e o documento, cerca de 60%. Cada lado rola sozinho. Sem documento, a conversa usa a área inteira, com o texto em largura confortável de leitura.
- **CA-05** — Em tela estreita, com pelo menos um documento, há as abas "Conversa" e "Documento", operáveis por teclado, e uma aparece por vez. Com pergunta pendente e a aba Documento aberta, a aba Conversa mostra um aviso em texto. Trocar de aba não perde respostas nem mensagem em preenchimento.
- **CA-06** — O lado do documento lista todos os documentos do trabalho, do mais recente para o mais antigo, e abre qualquer um deles. Spec, conjunto de tarefas, tarefa e relatórios de Revisão e de QA oferecem "Experiência | Texto"; os demais abrem em texto. Vale também para quem só lê e para sessões do terminal externo.
- **CA-07** — Com a sessão aberta, um documento capturado aparece sem recarregar a página. Enquanto a pessoa não escolhe um documento, o mais recente abre sozinho. Depois da escolha, o documento aberto não é trocado, e os que chegam ou mudam recebem o selo "Novo" até serem abertos.

### Parte 3 — Perguntas no chat (Issue: "responder tranquilo em qualquer tela")

- **CA-08** — A pergunta pendente que a pessoa pode responder fica fixa no pé da conversa, fora da rolagem das mensagens. Quando as opções não cabem, elas rolam dentro do cartão, e "Enviar respostas" fica sempre visível nos quatro tamanhos de aceite.
- **CA-09** — Com pergunta pendente, o campo de mensagem recolhe para uma linha e abre com um toque ou pelo teclado, sem perder o texto digitado. Sem pergunta pendente, ele volta ao tamanho normal.
- **CA-10** — Depois de respondida, a pergunta aparece como resumo na conversa. As abas por pergunta, o avanço automático, "Outra", o envio único e o erro que mantém as respostas continuam como hoje. A aprovação de ferramenta pendente segue a mesma posição fixa, com as mesmas ações.

### Parte 4 — Skill Human (Issue: "FOCAR e PRIORIZAR")

- **CA-11** — Na sessão e nas etapas Spec, Tarefas, Revisão e QA, a experiência pronta abre primeiro e usa toda a largura da área do documento. O estado da geração, o veredito, os achados e os bugs continuam visíveis como hoje.
- **CA-12** — A experiência se adapta à largura do painel em que está, e não só à da janela: dentro da sessão em 1280×720, seções, mapas, tabelas e telas não ficam cortados nem criam rolagem horizontal na página.
- **CA-13** — A página Skill Human do projeto usa a largura toda. Em tela larga, a lista fica ao lado do conteúdo aberto, com o item atual marcado; em tela estreita, a lista e o conteúdo aparecem um de cada vez, com o caminho de volta. Os endereços, os grupos, os estados e as ações Gerar, Atualizar, Tentar de novo e Cancelar não mudam.

### Parte 5 — Limites dos modelos (Issue: "Modelos e limites")

- **CA-14** — Cada janela de limite aparece como barra do percentual usado, com o nome, a porcentagem e, quando existe, o horário de reinício escritos: na sessão, na faixa do trabalho, em "Contas deste trabalho", em Contas de IA e no menu lateral. A faixa recolhida do trabalho pode omitir o reinício.
- **CA-15** — A barra usa a cor normal até 69%, a de atenção de 70% a 89% e a crítica a partir de 90%, com a faixa também indicada em texto ou ícone. Leitores de tela recebem o nome, a porcentagem e o reinício.
- **CA-16** — O menu lateral mostra, em todas as telas do projeto, as barras do Claude e do Codex para o login padrão da máquina e para as contas da pessoa conectada, com link para Contas de IA. Em tela estreita, o bloco fica no menu que abre. Se houver muitas contas, o bloco rola sem esconder os menus.
- **CA-17** — Lendo, falha de leitura, login necessário, Codex não instalado e sem limite de assinatura continuam explicados em texto, sem barra vazia ou enganosa. Uma leitura antiga com falha mostra as barras e o aviso.

### Parte 6 — Etapas, listas e demais telas (Issue: "ordem de visualização", "fluxo de forma completa")

- **CA-18** — Cada etapa do trabalho usa a sua cor na aba e na barra da etapa. A lista de etapas e a barra continuam fixas no topo e ocupam no máximo 35% da altura em 1280×720 e 390×844.
- **CA-19** — Em Trabalho atribuído e na visão geral do projeto, o que pede ação da pessoa aparece antes do restante.
- **CA-20** — Catálogo, criação e configurações de projeto, chat de criação de Issue, notificações, Contas de IA, acessos e login recebem a nova hierarquia de blocos, larguras e cores. Todos os botões, campos, textos e links atuais continuam existindo e funcionando igual.

### Parte 7 — Qualquer tela (Restrições da Issue)

- **CA-21** — Nos quatro tamanhos de aceite, nos temas claro e escuro, as telas principais (sessão, trabalho, Trabalho atribuído, Skill Human, visão geral, criação de Issue, Contas de IA e catálogo) não têm rolagem horizontal da página nem conteúdo cortado, e a ação principal fica visível ao abrir.
- **CA-22** — As demais telas não têm rolagem horizontal da página nos quatro tamanhos. Movimento novo some com a preferência de movimento reduzido, e o foco do teclado continua visível.
- **CA-23** — Nenhuma regra, permissão, estado, procedimento de API, tabela ou texto enviado aos agentes muda.

## Testes previstos

- `apps/web/src/app/themeContrast.test.ts` — cada par novo de texto e fundo tem ao menos 4,5:1 nos dois temas → CA-01, CA-02
- `apps/web/src/features/issues/assigned-work/components/SessionDialog.test.tsx` — abrir, trocar de sessão, fechar por botão e Esc e devolver o foco → CA-03
- `apps/web/src/features/issues/assigned-work/components/SessionWorkspace.test.tsx` — com documento há os dois painéis; sem documento, só a conversa → CA-04
- `apps/web/src/features/issues/assigned-work/components/SessionWorkspace.test.tsx` — abas por clique e teclado, aviso de pergunta pendente e respostas mantidas ao trocar → CA-05
- `apps/web/src/features/issues/assigned-work/sessionDocumentsModel.test.ts` — ordem por data e tipo certo para spec, conjunto, tarefa, relatório e outros `.md` → CA-06
- `apps/web/src/features/issues/assigned-work/components/SessionDocuments.test.tsx` — o mais recente abre sozinho; depois da escolha, o novo recebe o selo e não troca a leitura; o selo some ao abrir → CA-07
- `apps/web/src/features/issues/assigned-work/components/SessionDocuments.test.tsx` — leitora e sessão do terminal externo veem os documentos → CA-06
- `apps/web/src/features/issues/assigned-work/components/SessionConversation.test.tsx` — pergunta e aprovação pendentes ficam fora da lista de mensagens e voltam como resumo → CA-08, CA-10
- `apps/web/src/features/issues/assigned-work/components/SessionComposer.test.tsx` — recolhe com pergunta pendente, abre sem perder o texto e volta ao normal → CA-09
- `apps/web/src/features/issues/assigned-work/components/QuestionRequestCard.test.tsx` — abas, avanço, "Outra", envio e erro continuam iguais → CA-10
- `apps/web/src/features/issues/assigned-work/components/DocumentReading.test.tsx` — a experiência pronta abre primeiro e o estado da geração continua visível → CA-11
- `apps/web/src/features/skill-human/components/SkillHumanItem.test.tsx` — lista ao lado com o item atual marcado, volta e ações atuais → CA-13
- `apps/web/src/features/skill-human/components/SkillHumanList.test.tsx` — grupos, estados e links continuam iguais → CA-13
- `apps/web/src/components/shared/UsageLimitBar.test.tsx` — faixas em 69%, 70%, 89% e 90%, 0% e 100%, nome acessível e reinício → CA-14, CA-15
- `apps/web/src/features/agent-accounts/components/UsageLimitsPanel.test.tsx` — barras em Contas de IA e textos dos estados sem leitura → CA-14, CA-17
- `apps/web/src/features/issues/assigned-work/components/AccountLimitsStrip.test.tsx` — barras na faixa recolhida e aberta → CA-14
- `apps/web/src/features/issues/assigned-work/components/SessionConsumption.test.tsx` — barras na sessão → CA-14
- `apps/web/src/features/issues/assigned-work/components/WorkAccountLimitsSummary.test.tsx` — barras em "Contas deste trabalho" e aviso de falha → CA-14, CA-17
- `apps/web/src/features/projects/project-shell/components/SidebarLimits.test.tsx` — login padrão, contas da pessoa, estados sem leitura e link → CA-16, CA-17
- `apps/web/src/features/issues/assigned-work/components/StageBar.test.tsx` — a etapa é identificada por texto junto da cor → CA-02, CA-18
- `apps/web/src/features/issues/assigned-work/components/index.test.tsx` — ordem dos blocos em Trabalho atribuído → CA-19
- `apps/web/src/features/**` — os testes atuais dos componentes alterados nas demais telas continuam passando com os mesmos nomes de botões, campos e links → CA-20, CA-23
- `apps/web/e2e/session-workspace.spec.ts` — nos quatro tamanhos, o documento capturado aparece com a sessão aberta, a pergunta é respondida com "Enviar respostas" visível e a página não rola na horizontal → CA-04, CA-05, CA-07, CA-08, CA-12
- `apps/web/e2e/layout-screens.spec.ts` — telas principais nos quatro tamanhos e nos dois temas, e as demais nos quatro tamanhos: sem rolagem horizontal; ação principal visível nas principais → CA-21, CA-22
- `apps/web/e2e/session-conversation.spec.ts` — a jornada atual da sessão continua funcionando na tela cheia → CA-03, CA-10
- `apps/web/e2e/work-stage-layout.spec.ts` — faixa fixa de até 35% → CA-18
- `apps/web/e2e/work-documents.spec.ts` — experiência primeiro nas etapas → CA-11
- `apps/web/e2e/skill-human.spec.ts` — jornada do Skill Human com a lista ao lado → CA-13
- `apps/web/e2e/ai-accounts.spec.ts` e `work-accounts.spec.ts` — limites em barras nas duas telas → CA-14

Sem prova automática: se o resultado agrada, se a distribuição facilita a leitura e se as cores ajudam no uso real.

## Fora do escopo

- Regras, permissões, estados, banco, API, workers e textos enviados aos agentes.
- Capturar documentos antes do momento atual (fim do turno, do comando ou da sessão) ou mostrar o arquivo sendo escrito letra a letra.
- Mudar como o Skill Human gera a experiência, os tipos de módulo ou o limite de ilustrações.
- Gerar experiência para documentos que hoje só têm texto, como o plano de QA e os bugs.
- Novos dados de limite, histórico de uso, alertas ou troca de conta pelo menu lateral.
- Botão para escolher o tema: ele continua seguindo o sistema.
- Guardar entre visitas o documento aberto, o selo "Novo" ou respostas não enviadas.
- E-mails, mensagens do Telegram e a página de desenvolvimento `/dev`.
