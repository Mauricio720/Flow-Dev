---
name: Flow Dev
description: Console onde a conversa com o Issue Author é um branch de git, desenhado como mapa de trilhos.
colors:
  ground: "#eceef1"
  surface: "#f5f6f8"
  raised: "#ffffff"
  ink: "#14161b"
  ink-2: "#454a55"
  ink-3: "#5f6571"
  line: "#d1d5db"
  grid: "#dfe2e7"
  lane-project: "#2446d8"
  lane-project-ink: "#1f3cbf"
  lane-project-wash: "#e2e7fb"
  lane-github: "#d24e17"
  lane-github-ink: "#a83c0e"
  lane-github-wash: "#f9e5da"
  lane-clarify: "#b77a06"
  lane-clarify-ink: "#7f5400"
  lane-clarify-wash: "#f6ebd1"
  lane-merge: "#12805a"
  lane-merge-ink: "#0c6546"
  lane-merge-wash: "#dcefe6"
  label-frontend-ink: "#5b2fc4"
  label-frontend-wash: "#ece5fc"
  label-backend-ink: "#0a6170"
  label-backend-wash: "#d9eff2"
  label-infra-ink: "#a61e55"
  label-infra-wash: "#fbe1eb"
  label-docs-ink: "#55610a"
  label-docs-wash: "#eef1d0"
  sense-structure: "#2f7fc4"
  sense-structure-ink: "#1a5688"
  sense-structure-wash: "#e0edf8"
  sense-decision: "#8a55c9"
  sense-decision-ink: "#643399"
  sense-decision-wash: "#efe6f9"
  sense-behavior: "#138a9c"
  sense-behavior-ink: "#0b5c69"
  sense-behavior-wash: "#d8f0f3"
  sense-attention: "#b3790f"
  sense-attention-ink: "#7a5104"
  sense-attention-wash: "#f8edd3"
  sense-constraint: "#d0504a"
  sense-constraint-ink: "#a02f2a"
  sense-constraint-wash: "#fbe4e2"
  stage-planning: "#4f5bd5"
  stage-planning-ink: "#3a44ad"
  stage-planning-wash: "#e7e9fb"
  stage-spec: "#8b4fd0"
  stage-spec-ink: "#6733a3"
  stage-spec-wash: "#f0e7fa"
  stage-tasks: "#1686a8"
  stage-tasks-ink: "#0e5a73"
  stage-tasks-wash: "#dbeff5"
  stage-review: "#c2690c"
  stage-review-ink: "#8a4706"
  stage-review-wash: "#faead8"
  stage-qa: "#c23a83"
  stage-qa-ink: "#93245f"
  stage-qa-wash: "#fae3ef"
  stage-manual-test: "#12887a"
  stage-manual-test-ink: "#0a5e54"
  stage-manual-test-wash: "#d9f1ec"
  stage-regression: "#7d7a12"
  stage-regression-ink: "#585606"
  stage-regression-wash: "#f0efcf"
  state-ok: "#2b8a3e"
  state-ok-ink: "#1f6a2e"
  state-ok-wash: "#e0f2e1"
  state-attention: "#b56f00"
  state-attention-ink: "#7d4e00"
  state-attention-wash: "#fbedd0"
  state-error: "#d13438"
  state-error-ink: "#a8232a"
  state-error-wash: "#fce4e4"
  limit-track: "#e4e7eb"
  limit-normal: "#2a8577"
typography:
  display:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.035em"
    fontFeature: "\"ss01\", \"cv11\""
  headline:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.375
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.43
  caption:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.33
  mono:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  full: "9999px"
spacing:
  cell: "24px"
  gutter: "72px"
  gutter-compact: "52px"
  rail: "256px"
  sources: "288px"
  thread: "960px"
  topbar: "48px"
  tool-row: "36px"
components:
  button-publish:
    backgroundColor: "{colors.lane-merge}"
    textColor: "{colors.ground}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-primary:
    backgroundColor: "{colors.lane-project}"
    textColor: "{colors.ground}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-ghost:
    textColor: "{colors.ink-3}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "36px"
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
  composer:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "14px 16px 12px"
  chip-suggestion:
    backgroundColor: "{colors.lane-clarify-wash}"
    textColor: "{colors.lane-clarify-ink}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
  chip-label:
    textColor: "{colors.ink-2}"
    typography: "{typography.mono}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  ref-tag-project:
    backgroundColor: "{colors.lane-project-wash}"
    textColor: "{colors.lane-project-ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.sm}"
    padding: "4px 8px"
  ref-tag-github:
    backgroundColor: "{colors.lane-github-wash}"
    textColor: "{colors.lane-github-ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.sm}"
    padding: "4px 8px"
  draft-block:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px 20px"
---

# Design System: Flow Dev

## Overview

Este documento registra as decisões visuais em vigor e não é regra absoluta. Quando a pessoa operadora pede uma mudança, a mudança vence e o texto é atualizado junto. Legibilidade, conteúdo à vista, respiro e cor com significado pesam mais que a fidelidade a uma regra antiga.

**Creative North Star: "O Mapa de Trilhos do Branch"**

A conversa com o Issue Author é desenhada como um grafo de commits lido como mapa de metrô. Um trilho principal em tinta desce pela calha esquerda; cada consulta de tool se ramifica a 45° numa lane da cor da sua fonte, marca uma parada por chamada e volta ao trilho; o draft é o nó de merge; publicar estende o trilho em verde até o nó `origin #N`. O chão é cinza-papel frio, com uma grade de 24px que o próprio usuário liga e desliga, porque a grade é o sistema de coordenadas em que as lanes encaixam. Na execução local, a conversa preserva esse chão neutro e usa cartões apenas para perguntas que bloqueiam o Claude e aprovações de ferramentas.

A densidade é de ferramenta, não de marketing: linhas de altura fixa, colunas fixas, texto solto ao lado de nós, sem balões. Na conversa de planejamento, só o draft (o merge, a única coisa que vai ao GitHub) e o composer (o HEAD tracejado, o ponto onde o próximo commit nasce) ganham caixa. Na sessão local, perguntas e aprovações são cartões de ação raised com borda da lane correspondente; mensagens e eventos permanecem como texto solto. A cor é informação: lanes de fonte, etapas do trabalho e estados, cada um com três degraus (traço, tinta de texto, wash), e o resto da interface é neutra.

Ainda em aberto, fora do sistema: letreiro de sinalização além da Geist, leader lines do painel de contexto até as lanes e coordenadas na grade. Até serem construídos, nenhuma superfície deve inventá-los.

Claro e escuro são dois mundos completos derivados das mesmas custom properties; a escuridão não inverte a hierarquia, só troca o papel pelo quadro-negro.

**Key Characteristics:**
- Trilho principal em tinta, lanes octilineares (verticais e 45°) por fonte.
- Grade de 24px visível como estado, alternável pelo botão "Grade" e persistida por visitante.
- Nós no trilho e texto solto no lugar de balões e cards de chat.
- Linhas de tool em altura e colunas fixas (tool · alvo · resultado · ms).
- Mono só para evidência: código, caminhos, refs, branches, tools, tempos.
- Verde é publicação: aparece no draft, na aprovação e no trilho depois do push.

## Colors

Neutros frios de papel e tinta. As cores sinalizam fonte (lanes), etapa (`stage-*`), estado (`state-*`), provedor de IA (`provider-*`) ou uso de limite (`limit-*`), nunca decoração. O `provider-*-wash` é o fundo dos cartões de limite do menu do projeto: tom quente para Claude Code, azul-violeta para Codex; o nome do provedor continua escrito no cartão.

### Primary
- **Azul Projeto** (lane-project): lane das tools de projeto (`searchProject`, `readProjectFile`), e também o azul de interação do sistema: anel de foco, cursor, borda de foco do composer e dos campos, seleção de texto (wash). Texto usa `lane-project-ink`; preenchimentos usam `lane-project-wash`.

### Secondary
- **Laranja GitHub** (lane-github): lane das tools de GitHub (`searchGitHubIssues`, `getGitHubIssue`), refs `#N` no draft e contagem na coluna de fontes.

### Tertiary
- **Âmbar Clarificação** (lane-clarify): o nó de pergunta, o selo "pergunta", as respostas sugeridas acima do composer e o status "aguardando você" no trilho de sessões.
- **Verde Merge** (lane-merge): borda do bloco de draft, botão "Criar Issue", cápsula de merge, trilho após a publicação, nó `origin`, status "draft pronto".

### Neutral
- **Chão Cinza-Papel** (ground): fundo da página e da thread; também o recorte interno dos nós vazados.
- **Superfície** (surface): colunas laterais (sessões, contexto), rodapé do draft, fundo dos campos em edição, painel do mapa no login.
- **Elevado** (raised): o que se destaca do chão: draft, composer, item ativo do trilho de sessões, botão secundário.
- **Tinta** (ink): texto principal, trilho principal, nó do agente, botão primário.
- **Tinta 2** (ink-2): prosa do agente, alvos de tool, texto de apoio. **Tinta 3** (ink-3): metadados, horários, rótulos de campo, placeholders.
- **Linha** (line): divisões de coluna, bordas de campos e botões secundários, separadores das linhas de tool. **Grade** (grid): apenas o padrão de 24px.

### Etapas do trabalho
Sete trios `stage-*` (traço, `-ink`, `-wash`), um por etapa: **Planejamento** (índigo), **Spec** (violeta), **Tarefas** (ciano), **Revisão** (cobre), **QA** (magenta), **Teste manual** (turquesa) e **Regressão** (oliva). Publicação continua no verde merge; Detalhes fica neutro. Aparecem só na aba da etapa (traço de 2px na base, borda e tinta quando selecionada) e na barra da etapa (borda e chip com o nome).

### Estados
- **Certo** (state-ok): concluído, pronto, etapa feita. É mais amarelado que o verde merge e nunca pinta botão.
- **Atenção** (state-attention): aviso que não bloqueia e limite de 70% a 89%.
- **Erro** (state-error): falha, recusa e limite a partir de 90%. `destructive` aponta para `state-error-ink`.

### Barras de limite
`limit-track` é o fundo; `limit-normal`, `limit-attention` e `limit-critical` são o preenchimento. Os dois últimos reaproveitam os tons de estado. Não valem para outro tipo de progresso.

### Labels de área
Quatro pares `-ink` / `-wash` que só existem nos chips de label de uma tarefa. Os hues ficam fora das quatro lanes para não serem lidos como fonte ou etapa do fluxo.
- **Violeta Frontend** (label-frontend), **Petróleo Backend** (label-backend), **Rosa Infra** (label-infra), **Oliva Docs** (label-docs). A label `generica` não tem hue: fica em tinta 2 sobre wash de tinta.
- No GitHub, as mesmas áreas usam os tons cheios do catálogo (`TASK_LABEL_COLOR` em `packages/api/src/schemas/taskLabels.ts`), porque lá a pílula é pintada pelo próprio GitHub.

### Named Rules
**The Label Hue Is the Area Rule.** Os hues de label identificam a área técnica de uma tarefa e só aparecem no chip da própria label, no draft, na prévia, no histórico e no seletor do editor. Texto usa o `-ink`, fundo usa o `-wash`; nenhum outro elemento usa esses tons.

**The Lane Is the Source Rule.** Cada hue de lane identifica uma fonte ou etapa do fluxo e só aparece onde essa fonte aparece. Traço usa o tom de lane, texto usa o `-ink`, preenchimento usa o `-wash`; nunca texto no tom de traço sobre wash.

**The Green Is Publication Rule.** O verde merge é reservado para draft, aprovação e publicação. Sucesso genérico usa `state-ok`, sempre com texto ou ícone, e nunca em botão.

**The Stage Hue Is the Stage Rule.** Cor `stage-*` identifica uma etapa e só aparece na aba e na barra dela, com o nome escrito. Não indica estado: concluída, aguardando e falhou têm a parada e o texto do estado.

**The State Never Stands Alone Rule.** Cor `state-*` e a faixa da barra de limite vêm sempre com texto ou ícone. Texto usa o `-ink`; fundo usa o `-wash`.

**The One Voice of Neutrals Rule.** Fora das lanes, etapas e estados, a interface é tinta sobre papel. Hierarquia vem de ink / ink-2 / ink-3 e de peso, não de cor nova.

**The Sense Hue Is Meaning Rule.** As cinco cores `sense-*` dizem o que um elemento significa dentro da experiência de compreensão: estrutura, decisão, comportamento, atenção e restrição. Cada uma tem traço (linhas e bordas), tinta (texto) e wash (preenchimento), nos dois temas, e vem sempre com ícone ou texto, nunca sozinha. Fonte usa os neutros. Não valem fora da experiência e não substituem lanes nem labels; "Certo" usa comportamento e "Errado" usa restrição, e o verde de publicação não aparece ali.

## Typography

**Display Font:** Geist (com ui-sans-serif, system-ui)
**Label/Mono Font:** Geist Mono (com ui-monospace)

**Character:** Uma sans técnica e neutra com `ss01` e `cv11` ligados, fechada em tracking negativo nos títulos grandes; a mono é o carimbo de evidência, não a voz da interface.

### Hierarchy
- **Display** (600, 2.5rem subindo para 3rem em sm+, 1.05, -0.035em): só o título do login.
- **Headline** (600, 1.875rem subindo para 2.25rem em sm+, 1.25, -0.03em): o título do estado vazio ("O que você quer mudar?").
- **Title** (600, 17px, 1.375): título da issue no draft. Cabeçalhos de bloco usam 15px 600.
- **Body** (400, 15px, 1.625): mensagens, campos do draft, composer. Máximo de 65ch na thread e no draft.
- **Label** (500, 14px): nomes nas bylines, botões, cabeçalhos de grupo. Rótulos de campo e de seção usam 14px ou 12px em ink-3, em caixa normal, sem tracking.
- **Caption** (400, 12px): status, dicas de teclado, metadados.
- **Mono** (400, 13px; 12px para horários e ms; 11px dentro do mapa SVG): tools, caminhos, repositório, branches, labels, refs, tempos. Números com `tabular-nums`.

### Named Rules
**The Mono Is Evidence Rule.** Geist Mono só para o que é literal no repositório ou medido: código, caminhos, nomes de tool, refs `#N`, branches, horários e milissegundos. Prosa, rótulos e botões ficam em Geist.

**The Sentence Case Rule.** Rótulos de seção ("Intenções", "Como ler o trilho", "Comece por um exemplo") são texto pequeno em ink-3 e caixa de frase. Nada de caixa-alta espaçada.

## Layout

A unidade é a célula de 24px. O trilho principal fica no centro da primeira célula (x = 12px), a lane Projeto na segunda (36px) e a lane GitHub na terceira (60px): a calha de lanes tem três células, 72px. Em telas pequenas a calha encolhe para 52px e as lanes para 26px e 40px. Lanes saem do trilho em escalonamento de 14px, as mais externas primeiro, para que diagonais paralelas nunca compartilhem segmento.

Workspace: barra superior de 48px; trilho de sessões de 256px à esquerda a partir de lg (gaveta modal abaixo disso); thread central de até 960px (40 células) centralizada sobre a grade; coluna "Contexto consultado" de 288px à direita a partir de xl. O composer fica grudado no pé da thread com um degradê de 1.5rem para o chão; antes da primeira mensagem, título e composer ficam juntos no meio da altura. A barra superior traz o título da tarefa em tinta e o estado dela com nó e texto.

Sessão: em 1024px ou mais, com documento, a conversa fica com 40% e o documento com 60%, cada um com rolagem própria; abaixo disso viram as abas "Conversa" e "Documento". Sem documento, a conversa ocupa a área.

Páginas: até 1440px na visão geral e em Trabalho atribuído (nesse, "Em andamento" ao lado da fila Ready a partir de xl); até 1280px em catálogo, criação, configurações, notificações, Contas de IA e acessos, com duas colunas em telas largas. O que pede ação da pessoa vem primeiro na ordem do documento, não só na visual.

Conteúdo dentro de um painel responde à largura do painel (container queries), não à da janela.

Linhas de tool têm 36px (52px no compacto, onde o alvo desce para a segunda linha) com colunas fixas de 9.5rem · flexível · 7rem · 3.25rem. Campos do draft usam rótulo em coluna de 7.5rem e conteúdo flexível, divididos por linha fina.

Login: grade de duas colunas iguais a partir de lg, mapa do fluxo sobre superfície com grade e painel de entrada com mínimo de 480px e conteúdo de até 520px. A entrada fica num bloco raised (erro, botão e o que é solicitado), seguida das duas permissões no wash da lane de origem. No celular o painel vem primeiro e o mapa é redesenhado de cima para baixo (FlowMapVertical) em vez de encolhido.

### Named Rules
**The Cell Rule.** Todo desenho de lane encaixa na célula de 24px e usa só verticais, horizontais e 45°. Curva só no laço de clarificação do mapa do login.

**The Fixed Column Rule.** Chamadas de tool são tabela, não prosa: altura fixa por linha e colunas que não mudam de largura entre chamadas.

## Elevation & Depth

O sistema é plano sobre tons (ground, surface, raised) com uma única sombra suave. A profundidade vem do degrau de superfície e das bordas de 1px em `line`; a sombra marca só o que está pronto para agir.

### Shadow Vocabulary
- **Raised** (`--shadow-raised`, com variante mais densa no escuro): composer, "Criar Issue", "Continuar com GitHub", item ativo do trilho de sessões, gavetas.

### Named Rules
**The Single Shadow Rule.** Existe uma sombra. Ela vai no ponto de ação corrente, não em cada container.

## Shapes

Cantos suaves e progressivos por escala: 4px para código inline e nós quadrados, 6px para campos e tags de referência, 8px para botões, 12px para os dois containers da thread (draft e composer), pílula para chips, labels e nós. Nós do trilho seguem uma gramática fixa: vazado com borda (você), cheio (agente), anel grosso âmbar (pergunta), cápsula verde (merge), cheio verde com check ou ponto (publicada), círculo tracejado (HEAD). Traços de lane têm 2px na thread e 6-7px no mapa do login, sempre com pontas e junções arredondadas. Ícones são SVG de traço 1.75 num viewBox de 24.

## Components

### Buttons
- **Shape:** cantos de 8px; altura 40px nos botões de ação, 36px nos fantasmas, 48px no botão do login.
- **Publicar ("Criar Issue"):** verde merge, texto em `on-merge` (branco no claro, #101216 no escuro), 14px 600, marca do GitHub à esquerda, sombra raised; hover clareia (`brightness 110%`), active desce 1px. Durante o envio, o ícone vira um ponto pulsante e o rótulo vira "Publicando…". O rótulo fecha 4.5:1 contra o verde: `on-merge` sobre lane-merge mede ~4.9:1 no tema claro.
- **Primário:** fundo azul projeto, texto ground, na ação principal da tela ou da barra, em "Continuar com GitHub" (48px, largura total) e no envio do composer (quadrado de 36px).
- **Apoio (tonal):** fundo wash de projeto, texto project-ink e borda azul, em ações que mostram ou ajustam algo sem executar o fluxo ("Ver limites", "Trocar conta").
- **Perigo:** excluir, remover, descartar, desvincular, desconectar, parar, encerrar e cancelar automação são vermelhos. O gatilho usa wash de erro, texto state-error-ink e borda vermelha; só ícone fica sem borda; a confirmação é vermelho cheio (state-error com texto raised). "Cancelar" que apenas fecha um diálogo continua neutro.
- **Secundário:** fundo raised, borda line, que escurece para ink-3 no hover ("Editar", "Nova intenção").
- **Fantasma:** sem fundo, ink-3 que vai para ink com wash de tinta a 5% no hover (barra superior, remover critério). O toggle "Grade" usa `aria-pressed` e fica em tinta a 7% quando ligado.

### Chips
- **Respostas sugeridas:** pílula em wash âmbar, texto clarify-ink, borda âmbar a 40% que fica cheia no hover.
- **Labels da issue:** pílula mono 12px no wash da área com texto no `-ink` da área, sem borda. A `generica` fica em wash de tinta, borda line e ink-2. No editor, a label marcada usa o mesmo par e a desmarcada é um botão de contorno.
- **Referências:** retângulo de 6px no wash da lane de origem, mono 12px na tinta da lane.

### Cards / Containers
- **Draft da issue:** o único bloco da thread. Fundo raised, borda de 2px em verde merge a 45% que fica sólida ao publicar, cantos de 12px, cabeçalho de 52px com o repositório em mono, os sete campos canônicos divididos por linha, a proposta de refinamento e a prévia da publicação como seções do próprio bloco, e rodapé em surface com o estado do salvamento ("Nada é publicado até você aprovar."), a explicação do que bloqueia a publicação e as ações.
- **Planejamento:** segundo artefato tipado da tarefa publicada, depois do bloco da Issue. Abre com a barra da etapa (frase de estado e ações) e duas sub-abas: "Decisão", sempre a inicial, e "Linha do tempo". "Decisão" é um bloco raised com borda line de 1px e cantos de 12px, que vira 2px em verde merge quando aprovado, com a decisão em campos nomeados (analisado pelo agente de planejamento, complexidade, recomendação original, rota salva, motivos, pendências), o seletor de rota e, depois da aprovação, a seção "Onde trabalhar". "Linha do tempo" é o trilho de paradas real (horizontal a partir de sm, vertical abaixo): parada em `state-ok` com check quando concluída, anel de tinta com ponto pulsante na etapa corrente, anel de erro com X na falha, círculo tracejado na pendente, e trecho sólido em `state-ok` até a etapa alcançada ou tracejado até a que ainda não foi. O estado do planejamento (Aguardando, Em análise, Em revisão, Falhou, Aprovado) deixou de ser uma cápsula no cabeçalho do bloco: é a frase da barra. "Aprovar planejamento" usa o verde de aprovação (The Green Is Publication Rule) como ação principal da barra, com "Alterar rota" ao lado, que abre na sub-aba "Decisão" um grupo de rádio de três opções com salvar e cancelar explícitos; a aprovação fica desabilitada enquanto a escolha não foi salva. Em "Onde trabalhar", "Com worktree" e "Sem worktree" ficam em linhas rotuladas com borda line (a marcada em ink-3) e "Salvar escolha" em tinta; a branch fica em mono. "Iniciar sessão" é a ação principal da barra depois da aprovação e fica desabilitado, com o motivo escrito ao lado, até a escolha; depois da primeira sessão, a seção mostra só a escolha fixa. Sem barras de progresso, durações inventadas ou botão de execução; usa os mesmos tokens, foco e movimento reduzido do restante da thread. Leitores veem a mesma decisão e a mesma frase, sem controles.
- **Abas de etapa (Trabalho atribuído):** o detalhe do trabalho mostra uma etapa por vez. A lista de abas é um controle segmentado em surface, com borda line, cantos de 12px, 8px de respiro e 8px entre as abas; cada aba tem 14px nas laterais e separa o nome do estado. Ela e a barra da etapa formam a faixa fixa do topo: ficam grudadas na rolagem, procuram ficar baixas (até 35% da altura da viewport), mas cedem quando é preciso para mostrar todas as etapas, e mantêm a frase e a ação principal à vista, para que dê para voltar a uma etapa anterior de qualquer ponto da leitura. Cada aba traz a parada do estado na gramática do Planejamento, com "aguardando você" em anel âmbar de 3px, o nome da etapa (14px, 600 na selecionada) e o estado em 12px na tinta do estado. Na base da aba, um traço de 2px na cor da etapa. Nome e estado nunca são cortados: a partir de lg, quando as etapas não cabem em uma linha, elas quebram para a seguinte e todas ficam à vista; abaixo disso a lista rola na horizontal e traz a selecionada para a vista. A aba selecionada sobe para raised, com borda e nome na cor da etapa e a sombra raised; as demais ganham wash de tinta a 5% no hover. A tela abre na etapa da vez e acompanha o fluxo quando ela avança; a escolha manual vale até a etapa da vez mudar. Setas esquerda e direita trocam de aba. A lista sempre existe, também quando só há o Planejamento, porque "Detalhes" é sempre a última aba. A ordem é Planejamento · Spec · Tarefas · Revisão · QA · Publicação · Detalhes; Spec e Tarefas só aparecem com a spec capturada, Revisão, QA e Publicação pelas regras de cada etapa. Não existe aba de execução: com uma sessão ativa, a tela abre na etapa dela, e a aba dessa etapa mostra "aguardando você" enquanto a sessão espera resposta.
- **Faixa da automação:** acima das abas, uma linha com o estado (14px, 600), o motivo da pausa em 12px ink-2 e, à direita, só a ação da vez (Pausar, Retomar, Ver conversa ou ir para a etapa) e "Opções", que abre Alterar, Cancelar automação e o que aconteceu.
- **Barra da etapa:** `region` com o nome "Estado e ações da etapa", logo abaixo da lista de abas: fundo raised, borda na cor da etapa a 50%, cantos de 12px, 12px de respiro lateral. À esquerda, o chip com o nome da etapa no wash dela, a frase de estado (14px, 600, numa região `aria-live="polite"`) e, embaixo, uma linha opcional de detalhe em 12px ink-2 (motivo do bloqueio, quem removeu o worktree, link do PR em mono). O motivo longo de uma pausa do plano deixa a primeira frase no estado e o resto numa linha de detalhe cortada, que abre inteira com um clique. À direita, as ações: as secundárias em botão contornado de 14px, "Automatizar até a PR" em botão `tonal` quando o trabalho pode ser automatizado (ou desabilitado, com o motivo, enquanto o plano está incompleto) e, por último, a principal, em tinta (ou no verde de aprovação e publicação em "Aprovar planejamento" e "Publicar"). Em telas estreitas as ações quebram para uma segunda linha dentro da barra, sem rolagem horizontal. Ação bloqueada fica desabilitada com o motivo escrito ao lado em 12px ink-2 e ligado ao botão por `aria-describedby`. Mensagens do servidor (recusa, conflito, falha de leitura) ocupam a linha inteira da barra como `alert`. Quando a sessão da etapa espera resposta, a frase passa a "Sessão aguardando sua resposta" e "Ver terminal" vira a ação principal; para quem só lê, "Aguardando a pessoa operadora". Quem não opera vê a mesma frase e só ações de leitura ("Ver terminal", "Abrir conversa", link do PR). Nenhuma animação própria.
- **Sub-abas da etapa:** dentro de Planejamento ("Decisão", "Linha do tempo"), Revisão ("Andamento", "Rodadas") e QA ("Plano de QA", "Rodadas"), uma lista de abas sublinhada, mais leve que a lista de etapas: linha inferior em line, aba selecionada em 600 na tinta com sublinhado de 2px em ink, demais em ink-2 e sublinhado transparente, rolagem horizontal quando não cabe, desabilitada a 40%. Setas esquerda e direita trocam de sub-aba. A inicial vem da regra da etapa (por exemplo "Rodadas" quando o ciclo é final e tem relatório) e acompanha o fluxo; a escolha manual vale até o fluxo mudar. Um painel vazio diz o que falta em texto simples ("Nenhuma rodada ainda."), sem erro.
- **Dialog de início:** os formulários que começam trabalho ("Iniciar revisão", "Iniciar QA", "Tentar de novo" do QA, "Publicar", "Tentar de novo" e "Publicar de novo" da publicação) abrem num modal raised de cantos 12px e até 672px, com o título como cabeçalho, e não ficam mais inline na etapa. O foco vai para o título ao abrir, Esc fecha e o foco volta ao botão da barra. Recusa do servidor mantém o dialog aberto com os valores e o erro; aceite fecha o formulário e abre o terminal da sessão nova. Confirmações (parar, iniciar mesmo assim, remover worktree) continuam como modal pequeno por cima.
- **Detalhes:** última aba da lista, sem parada de estado e com a legenda "Fonte, permissões e contas". Reúne a Issue de origem, a reivindicação com a explicação longa, as contas de IA do trabalho e a exclusão da Issue, que antes ocupavam o cabeçalho. O cabeçalho do trabalho ficou numa linha só: número em mono, título e o selo da reivindicação ("Reivindicada · você", "Reivindicada · outra pessoa do projeto", e "Somente leitura" ao lado para quem não opera). Nunca é a aba inicial.
- **Terminal da sessão (Trabalho atribuído):** a barra de cada etapa traz um botão contornado "Ver terminal · <estado>" ligado à sessão da etapa (Planejamento e Spec: a sessão da rota; Tarefas: a geração e cada cartão do plano; Revisão: o passo atual). O botão abre um dialog que ocupa a janela inteira, com a conversa ao vivo (ou os eventos, para a sessão aberta no terminal externo), a conta, os anexos e, ao lado, os documentos do trabalho. Voltar ao trabalho é sempre fácil: o botão "Voltar ao trabalho" com seta, no canto superior esquerdo, Esc e o botão voltar do navegador fazem a mesma coisa. Com uma pergunta ou permissão pendente e sem documentos ao lado, o conteúdo alarga para até 1152px e o pedido ganha coluna própria, com a altura toda, ao lado da conversa (empilhado quando não há 896px); Em qualquer estado, o quadro de tokens e limites é baixo (sem o título dos limites nem a hora da leitura): os tokens correm em linha e cada janela de limite ocupa uma linha, com nome, barra, percentual e quando reinicia; o cartão da revisão da execução também é baixo, com o resultado e "Ver relatório" na mesma linha; o estado e a última consulta dividem uma linha, e o campo de mensagem fica numa linha só até receber o foco. Sem documentos ao lado, a coluna tem até 896px. O topo do dialog é uma faixa em surface numa linha só: voltar, um divisor, "Terminal" e, à direita, uma pílula por sessão do trabalho (ponto na cor do estado, etapa, horário e estado); a pílula selecionada usa wash e borda de projeto, e a sessão da etapa vem selecionada. Iniciar uma sessão abre esse dialog sozinho; fechar não encerra a sessão.
- **Spec:** aba própria que abre sozinha a spec mais recente no visualizador de artefatos, sem botão de fechar, com a barra "Spec capturada" e o horário da captura em mono, a troca entre specs em botões de caminho mono quando há mais de uma e, enquanto não há tarefas, "Gerar tarefas" como ação principal da barra.
- **Visualizador de artefatos:** bloco raised de 12px com cabeçalho em surface (caminho em mono, versão e fechar). O frontmatter não entra no texto: fica num `details` fechado "Metadados do arquivo". Tabelas de markdown ganham moldura de linha, cabeçalho em surface e rolagem horizontal, sem quebrar palavra no meio.
- **Tarefas:** uma tela só, sem sub-abas: o painel "Conjunto de tarefas" à esquerda e o "Plano de execução" à direita a partir de lg; abaixo disso, um sobre o outro, com as tarefas primeiro. O painel é raised, com borda line e cantos de 12px, e fica grudado abaixo da faixa fixa, com a lista em rolagem própria (`--stage-fixed-height` traz a altura da faixa). No topo, a pasta em mono, "Visão geral" e o filtro "Todas" / "Sem sessão" com as contagens. Cada tarefa tem alça de arrastar, caixa de seleção, número em mono, título, uma linha de fatos (estado com a parada, área, dependências, mini-tarefas) e a etiqueta do lugar: "Sessão N" neutra ou "Sem sessão" em `state-attention`. Linha marcada fica em wash de projeto. No pé, sempre à vista, "Selecionar todas", a contagem ou o resultado do último movimento (`role="status"`) e o menu "Mover para…". A tarefa e a "Visão geral" abrem num diálogo de até 1320px por cima da etapa, que rola inteiro (roda e teclado) com o título e "Fechar" fixos no topo; ao fechar, o foco volta à linha.
- **Composer:** fundo raised, borda line que vira azul projeto no foco, cantos de 12px, sombra raised, textarea que cresce com o conteúdo até 12rem.
- **Plano de execução:** ao lado das tarefas, uma lista de cartões raised com borda line de 1px e cantos de 12px, um por sessão, com os atalhos "Montar" em botões secundários acima (os que refazem sessões pedem confirmação quando há sessões não iniciadas). O cartão mostra o título "Sessão N", agente, modelo e esforço numa linha com "Alterar", que abre os três seletores (já abertos quando a escolha não está disponível), as condições de início, o aviso de dependência em sessão posterior em wash de `state-attention` e as tarefas em linhas divididas com alça e "Remover da sessão" em ícone. "Opções" abre "Começa depois de", "Subir", "Descer" e "Remover sessão". Agente indisponível aparece desabilitado, com o motivo dito uma vez acima da lista. No fim, uma área tracejada com "Nova sessão" que também recebe tarefas. Ao arrastar, a sessão, a área tracejada ou a lista de tarefas sob o ponteiro ganha borda, contorno e wash de projeto. No cartão há ainda um rodapé em surface com o estado em texto (Pronta, Bloqueada, Em execução, Encerrada, Concluída) à esquerda e as ações da sessão ("Iniciar", "Ver terminal") à direita, no próprio cartão. Quem salva, recarrega e executa fica na barra da etapa, não mais num pé de rolagem: com alterações não salvas a frase é "Alterações não salvas", com "Salvar" como principal e "Recarregar o plano"; sem alterações, "Executar o plano" (e "Pausar" ou "Retomar" durante a execução, com a frase "Executando · Sessão N"). Sessão iniciada aparece sem controles de edição. Sem verde merge: iniciar é uma ação comum, em tinta.
- **Pergunta da sessão:** enquanto espera resposta, fica fixa no pé da conversa, fora da rolagem das mensagens: cartão raised com borda âmbar de 2px, `fieldset` e `legend` por pergunta e escolhas em linhas rotuladas. As opções rolam dentro do cartão e "Enviar respostas" fica sempre à vista. O campo de mensagem recolhe para uma linha e abre com um toque, sem perder o texto. Respondida, vira resumo na conversa. O grupo de rádio e o campo “Outra” são únicos por pergunta e por cartão.
- **Aprovação da sessão:** na mesma posição fixa, cartão raised com a cor da lane de permissão, resumo da ferramenta e ações explícitas para permitir, permitir sempre quando houver regra sugerida, ou recusar com motivo opcional. Leitores veem o mesmo registro sem controles.
- **Documentos da sessão:** lista de todos os `.md` capturados, do mais recente para o mais antigo. O mais recente abre sozinho até a pessoa escolher um; depois disso, os que chegam ou mudam recebem o selo "Novo" em texto e a leitura não troca. Documentos com experiência têm "Experiência | Texto".
- **Barra de limite:** uma por janela, com nome, porcentagem usada e reinício escritos; trilho de 8px (6px na versão compacta). Normal até 69%, atenção de 70% a 89% e crítica a partir de 90%, as duas últimas com ícone e palavra. Sem leitura não há barra: o motivo vai em texto. Na faixa do trabalho, o nome da conta quebra linha e nunca é cortado. Aparece na sessão, na faixa e em "Contas deste trabalho", em Contas de IA e no menu do projeto. Na faixa, recolhida por padrão, cada conta é uma linha de texto sem barra nem cartão (nome, janela e porcentagem, com ícone e palavra a partir de 70%); "Ver limites" abre os cartões raised com barra, reinício e troca de conta.
- **Carregando:** skeleton no formato do que vem (linhas, lista, cartões ou documento), com o texto de carregamento só para leitor de tela; a troca de tela dentro do projeto mostra o esqueleto do cabeçalho e do conteúdo, sem coluna lateral. Sem movimento quando a pessoa pede movimento reduzido.
- **Conversa da sessão:** tem cor por quem fala e pelo tipo de ação. A mensagem da pessoa é um bloco em wash de projeto, à direita e com até 85% da coluna; a do agente é um bloco em surface com borda e nome em `sense-decision`; aviso do sistema usa wash de atenção. Cada ação registrada fica num fundo da cor do tipo: comando em `sense-behavior`, edição de arquivo em `state-ok`, skill em `sense-decision`, prompt em projeto e pedido de atenção em `state-attention`. O nome de quem fala e o verbo da ação continuam escritos, para a cor nunca ser o único sinal.
- **Painel sem conteúdo:** nunca fica em branco. Bloco tracejado em line, com cantos de 12px, título e uma frase que diz quando o conteúdo aparece ou o que fazer (Decisão do Planejamento, Andamento da Revisão, Tarefas).
- **Skill Human (lista):** ocupa a largura da área (até 1600px) em grade de cartões, com os grupos Instruções, Rules e Skills e a contagem de cada um. Cada item é um cartão de 12px: nome como link, estado em texto (Sem experiência, Em geração, Pronta, A fonte mudou, Falhou), motivo quando o arquivo não pode ser gerado, descrição, caminhos em mono e o aviso "Existe outra versão em <caminho>" como link. Com um item aberto, a partir de lg a lista fica ao lado, com o atual em `aria-current`; abaixo disso, só o conteúdo e o caminho de volta. Grupo vazio é um bloco de borda tracejada que diz onde o Flow Dev procura.
- **Skill Human (experiência):** ocupa a largura da área, não uma coluna de leitura. O painel abre com a barra "Estado e ações da experiência" (estado, etapa em andamento — "Lendo a fonte" ou "Montando a explicação" —, motivo e uma ação: Gerar, Atualizar, Gerar de novo, Tentar de novo ou Cancelar), seguida do aviso de leitura parcial ou de versão anterior, da abertura quando há (modelo mental, erro típico e perguntas), das seções, de "Tudo o que a fonte diz", de "Limites da leitura", das relações "Cita" e "Citado por" e da fonte.
- **Leitura de documento (Trabalho atribuído):** a spec, a tarefa ou o conjunto aberto, os critérios de aceite nos documentos da sessão e o relatório da rodada (Revisão, revisão da execução, QA e Regressão) têm uma barra com a alternância "Experiência | Texto" (lista de abas segmentada compacta em surface, opção escolhida em raised com anel de 1px em line, setas esquerda e direita), o estado em 14px ink-2 ao lado (em geração, "A fonte mudou", motivo da falha com "Tentar de novo" contornado, ou "A experiência ficou pronta.") e, nas tarefas, o botão de fechar. Não há Gerar, Atualizar nem Cancelar; só uma experiência no formato antigo mostra o aviso e "Gerar no novo formato" contornado, que some durante a geração. A coluna do trabalho ocupa a largura da área, até 1440px, em todas as etapas e nos dois modos de leitura; no markdown, tabelas, código e diagramas usam a largura toda, e parágrafos e listas vão até 75ch. Em Revisão e QA, o bloco com veredito, achados, lotes e bugs fica acima da alternância, sempre visível.
- **Leitura em etapas:** a experiência dos documentos do trabalho abre com a trilha numerada (pílulas que quebram linha, a atual em `aria-current="step"`, com borda ink e peso 600), a posição "Etapa 2 de 6" em 14px ink-2 e o título da etapa, que recebe o foco na troca. Embaixo, Anterior contornado e Próxima sólido; a primeira não tem Anterior e a última não tem Próxima. No Objetivo, a frase vem em 24px peso 600 e as quatro respostas em duas colunas, separadas por fio line. Nas outras, o resumo em 17px, um módulo principal, os visuais e interativos (ilustração, mapa, jornada, simulação, comparação, storyboard, telas e gráfico) sempre abertos e "Ver mais (n)" recolhido só com texto, tabela, casos e código de apoio. No Objetivo, a ilustração aparece logo abaixo das respostas. Etapa vazia mostra só a sua frase em ink-2. "Tudo o que a fonte diz" e "Limites da leitura" ficam recolhidos abaixo, em toda etapa.
- **Seções e módulos:** a seção tem arranjo largo, dividido ou em colunas; em painel estreito tudo vira uma coluna. O destaque do módulo é de estrutura: principal (raised, borda ink-3), padrão (raised, borda line) e compacto (filete à esquerda). Cada módulo mostra o título, o ícone de evidências, a pergunta que responde e, nos interativos, o que se aprende; o de aprofundamento vem fechado num `details`. Texto, tabela, ilustração, gráfico, casos e código vão até 896px; a ilustração tem até 352px, com as correspondências ao lado quando há largura.
- **Representações:** texto em coluna de até 65ch; tabela com cabeçalho em surface; **mapa** com nós ligados por traços `sense-structure` que encolhe até 75% para caber no painel e, abaixo disso, vira lista por região com as ligações em texto; **jornada** em passos com desvios e cenários; **simulação** com um `fieldset` por condição e o resultado numa região viva, sempre com "Nada é executado", destacando o mapa ligado; **comparação** e **código anotado** com aspectos que marcam as linhas dos dois lados; **storyboard** com quadros e "Protótipo ilustrativo"; **prévia de telas** com a tela desenhada numa moldura de até 34rem de altura (página, diálogo ou painel; cabeçalho, conteúdo, lateral e rodapé), botões que levam a outra tela com seta, notas numeradas ao lado ligadas ao elemento e "Prévia ilustrativa, com valores de exemplo. Nada é executado."; **casos** com filtro por severidade e situação; **gráfico** com valor, unidade, total e origem em texto; **ilustração** com as correspondências em texto e a legenda "Ilustração gerada por IA. Não é fonte.". Seleção, foco e estado sempre têm texto, ícone ou forma junto da cor, e as transições duram até 200 ms e somem com movimento reduzido.
- **Evidências:** o ícone de cada elemento abre um painel lateral com natureza, força, condições, exceções e o trecho em `<mark>` no arquivo que gerou a experiência; o foco volta ao ícone ao fechar. Interpretação, inferência e exemplo hipotético são marcados no próprio módulo.
- **Fonte:** sempre texto com número de linha, sem renderizar Markdown nem HTML. "Ver na fonte" e "Não coberto" abrem um painel lateral com o texto que gerou a experiência, o trecho em `<mark>`, rolado até ele e com o foco no painel.
- **Mapa (System Design):** canvas sobre ground com a grade de 24px, caminho do nível acima e inspetor à direita. No canto superior direito do canvas ficam **Ajustar** (sólido, com ponto pulsante e nome acessível próprio durante um pedido) e **Abrir chat** (contornado, com `aria-expanded`). O chat começa minimizado em qualquer largura; aberto, fica ao lado do inspetor a partir de xl, em abas com ele entre lg e xl e em gaveta própria abaixo de lg. O mini diálogo de ajustes é um popover raised de até 24rem sobre o canvas, que não bloqueia o mapa: traz o nível e o item selecionado, o resultado só do pedido em curso, o campo e as ações "Ajustar o mapa" (sólida) e "Criar issue" (contornada, só para administradores). "Criar issue" abre um painel lateral de até 48rem com a conversa da tela de Issues, sem trilho nem fontes. No mapa vazio, um bloco central traz a orientação e o botão "Montar mapa do projeto". Cada entidade é uma figura raised de 240×128 com borda ink-3 e forma própria por tipo (frontend com topo arredondado, backend em retângulo, banco em cilindro, worker com borda dupla, fila em pílula, serviço externo em retângulo reto de 2px), sempre com ícone e o tipo escrito, nome em 14px 600, tecnologia em mono, estado em texto e o botão "Abrir" contornado. Só neutros: hues de label, lane, etapa e sentido têm uso reservado e não entram. A figura selecionada ganha borda e anel azul projeto. A figura de fora do nível é tracejada sobre surface, traz "Fora deste nível" e o botão "Ir ao nível". Conexões são traços ink-3 com seta (nas duas pontas quando vão nos dois sentidos) e um rótulo em pílula com tipo e protocolo, ou a quantidade quando agrupam várias. Controles no canto inferior esquerdo: "Aproximar", "Afastar" e "Enquadrar tudo". O canvas e o inspetor não têm controle de edição da estrutura; só os pedidos ao agente (mini diálogo, chat e leitura do projeto) mudam o mapa.

### Inputs / Fields
- **Style:** fundo surface, borda line, cantos de 6px, 15px com entrelinha relaxada.
- **Focus:** borda azul projeto, sem glow; o anel global de foco é 2px azul projeto com afastamento de 2px.
- **Error:** mensagem no rodapé do draft com `role="alert"`. Texto em `state-error-ink`; quando há bloco, fundo `state-error-wash`.

### Navigation
- **Barra superior:** 48px, fundo ground, linha inferior, marca Flow Dev, repositório em mono com ícone de branch, ações fantasmas à direita.
- **Menu do projeto:** gaveta modal em surface em qualquer largura, de até 17rem (86vw em tela estreita), sobre o conteúdo e sem empurrá-lo. Abre pelo botão de hambúrguer no início do cabeçalho, começa fechada em cada tela e fecha ao escolher um link, por Esc, pelo botão de fechar ou pelo clique fora. Traz marca Flow Dev, cartão raised do projeto ativo (inicial em tinta, nome, repositório em mono, "Trocar projeto"), menus com ícone (item ativo em raised com anel de 1px em line, sem sombra), Configurações por último, o bloco de limites do Claude e do Codex (login padrão e contas da pessoa, cada uma num cartão raised com borda line, sem sombra e sempre inteiro, sem rolagem própria: quando falta altura, o menu todo rola; link para Contas de IA) e o estado do acesso ao repositório na base. Os limites e o estado do acesso só aparecem com o menu aberto. O cabeçalho de 48px ocupa toda a largura e traz o botão do menu, a trilha Projetos › projeto › seção, o link do repositório e Sair. O trilho de sessões do workspace aparece a partir de xl e a coluna de contexto a partir de 2xl.
- **Trilho de sessões:** cada intenção é uma parada numa linha vertical de 1px; o nó reflete a fase (âmbar vazado aguardando, quadrado verde draft pronto, azul pulsante consultando, verde cheio publicada, tracejado vazio). Título, branch em mono e status na cor da fase. O rótulo da busca fica escrito acima do campo, porque não cabe dentro dele. O item ativo sobe para raised com sombra.

### Tool Run (signature)
Bloco de chamadas de tool registradas: cabeçalho de 32px ("Contexto consultado · N chamadas" com os nomes das fontes na tinta de lane), linhas de altura fixa que entram com `row-strike`, e na calha as lanes que se desenham (`lane-draw`), com parada de raio 5 por chamada (tracejada quando o resultado é vazio ou indisponível) e um fio fino a 45% de opacidade da parada até a linha. A atividade chega junto com o resultado da geração; o bloco nunca anima chamadas em andamento nem mostra tempos que não foram medidos.

### Merge e publicação (signature)
No draft, cada lane citada desce até uma cápsula verde que agrupa trilho e lanes; um fio verde liga a cápsula ao bloco. Ao publicar, a cápsula se preenche, a borda do draft fica sólida e o trilho cresce em verde (`trunk-grow`) até o nó `origin · repo · #N`; dali em diante o trilho da sessão corre em verde.

### Motion
Uma curva só: `ease-out-expo` (cubic-bezier(0.16, 1, 0.3, 1)). Lanes se desenham em 700ms, linhas de tool entram em 420ms, o trilho cresce em 600ms, estados em andamento pulsam a 1.1s. Tudo isso é desligado com `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- **Do** encaixar lanes na célula de 24px (trilho em 12px, lanes em 36px e 60px) e usar só verticais, horizontais e 45°.
- **Do** usar o trio de cada lane com papéis fixos: traço no tom de lane, texto no `-ink`, fundo no `-wash`.
- **Do** mostrar chamadas de tool como linhas de 36px com colunas fixas tool · alvo · resultado · ms.
- **Do** manter a grade de 24px como estado do visitante, alternável e persistido.
- **Do** reservar a sombra raised para o ponto de ação corrente (composer, publicar, entrar, item ativo).
- **Do** desligar lane-draw, row-strike, trunk-grow e o pulso sob `prefers-reduced-motion`.

### Don't:
- **Don't** colocar mensagens em balões ou cards: na thread, só o draft e o composer têm caixa.
- **Don't** usar verde merge fora de draft, aprovação e publicação; sucesso genérico é `state-ok`.
- **Don't** usar faixa colorida na lateral de cartões para indicar estado.
- **Don't** usar Geist Mono para prosa, rótulos ou botões.
- **Don't** usar hues de lane como decoração ou em elementos que não pertencem àquela fonte.
- **Don't** usar rótulos em caixa-alta espaçada acima de títulos.
- **Don't** adicionar uma segunda sombra ou sombras duras deslocadas.
