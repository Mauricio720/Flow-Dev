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
  thread: "768px"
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
    backgroundColor: "{colors.ink}"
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

**Creative North Star: "O Mapa de Trilhos do Branch"**

A conversa com o Issue Author é desenhada como um grafo de commits lido como mapa de metrô. Um trilho principal em tinta desce pela calha esquerda; cada consulta de tool se ramifica a 45° numa lane da cor da sua fonte, marca uma parada por chamada e volta ao trilho; o draft é o nó de merge; publicar estende o trilho em verde até o nó `origin #N`. O chão é cinza-papel frio, com uma grade de 24px que o próprio usuário liga e desliga, porque a grade é o sistema de coordenadas em que as lanes encaixam. Na execução local, a conversa preserva esse chão neutro e usa cartões apenas para perguntas que bloqueiam o Claude e aprovações de ferramentas.

A densidade é de ferramenta, não de marketing: linhas de altura fixa, colunas fixas, texto solto ao lado de nós, sem balões. Na conversa de planejamento, só o draft (o merge, a única coisa que vai ao GitHub) e o composer (o HEAD tracejado, o ponto onde o próximo commit nasce) ganham caixa. Na sessão local, perguntas e aprovações são cartões de ação raised com borda da lane correspondente; mensagens e eventos permanecem como texto solto. A cor é informação: quatro lanes, cada uma com três degraus (traço, tinta de texto, wash), e o resto da interface é neutra.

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

Neutros frios de papel e tinta, com quatro hues de lane usados como sinalização de fonte, nunca como decoração.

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

### Labels de área
Quatro pares `-ink` / `-wash` que só existem nos chips de label de uma tarefa. Os hues ficam fora das quatro lanes para não serem lidos como fonte ou etapa do fluxo.
- **Violeta Frontend** (label-frontend), **Petróleo Backend** (label-backend), **Rosa Infra** (label-infra), **Oliva Docs** (label-docs). A label `generica` não tem hue: fica em tinta 2 sobre wash de tinta.
- No GitHub, as mesmas áreas usam os tons cheios do catálogo (`TASK_LABEL_COLOR` em `packages/api/src/schemas/taskLabels.ts`), porque lá a pílula é pintada pelo próprio GitHub.

### Named Rules
**The Label Hue Is the Area Rule.** Os hues de label identificam a área técnica de uma tarefa e só aparecem no chip da própria label, no draft, na prévia, no histórico e no seletor do editor. Texto usa o `-ink`, fundo usa o `-wash`; nenhum outro elemento usa esses tons.

**The Lane Is the Source Rule.** Cada hue de lane identifica uma fonte ou etapa do fluxo e só aparece onde essa fonte aparece. Traço usa o tom de lane, texto usa o `-ink`, preenchimento usa o `-wash`; nunca texto no tom de traço sobre wash.

**The Green Is Publication Rule.** O verde merge é reservado para draft, aprovação e publicação. Nenhum outro botão, badge ou estado de sucesso genérico usa verde.

**The One Voice of Neutrals Rule.** Fora das lanes, a interface é tinta sobre papel. Hierarquia vem de ink / ink-2 / ink-3 e de peso, não de cor nova.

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

Workspace: barra superior de 48px; trilho de sessões de 256px à esquerda a partir de lg (gaveta modal abaixo disso); thread central de até 768px centralizada sobre a grade; coluna "Contexto consultado" de 288px à direita a partir de xl. O composer fica grudado no pé da thread com um degradê de 1.5rem para o chão.

Linhas de tool têm 36px (52px no compacto, onde o alvo desce para a segunda linha) com colunas fixas de 9.5rem · flexível · 7rem · 3.25rem. Campos do draft usam rótulo em coluna de 7.5rem e conteúdo flexível, divididos por linha fina.

Login: grade de duas colunas a partir de lg, mapa do fluxo em ~58% (1.35fr) sobre superfície com grade, painel de entrada com mínimo de 420px e conteúdo de até 400px. No celular o painel vem primeiro e o mapa é redesenhado de cima para baixo (FlowMapVertical) em vez de encolhido.

### Named Rules
**The Cell Rule.** Todo desenho de lane encaixa na célula de 24px e usa só verticais, horizontais e 45°. Curva só no laço de clarificação do mapa do login.

**The Fixed Column Rule.** Chamadas de tool são tabela, não prosa: altura fixa por linha e colunas que não mudam de largura entre chamadas.

## Elevation & Depth

O sistema é plano sobre tons (ground, surface, raised) com uma única sombra suave. A profundidade vem do degrau de superfície e das bordas de 1px em `line`; a sombra marca só o que está pronto para agir.

### Shadow Vocabulary
- **Raised** (`--shadow-raised`, com variante mais densa no escuro): composer, "Criar Issue", "Continuar com GitHub", item ativo do trilho de sessões, gaveta móvel.

### Named Rules
**The Single Shadow Rule.** Existe uma sombra. Ela vai no ponto de ação corrente, não em cada container.

## Shapes

Cantos suaves e progressivos por escala: 4px para código inline e nós quadrados, 6px para campos e tags de referência, 8px para botões, 12px para os dois containers da thread (draft e composer), pílula para chips, labels e nós. Nós do trilho seguem uma gramática fixa: vazado com borda (você), cheio (agente), anel grosso âmbar (pergunta), cápsula verde (merge), cheio verde com check ou ponto (publicada), círculo tracejado (HEAD). Traços de lane têm 2px na thread e 6-7px no mapa do login, sempre com pontas e junções arredondadas. Ícones são SVG de traço 1.75 num viewBox de 24.

## Components

### Buttons
- **Shape:** cantos de 8px; altura 40px nos botões de ação, 36px nos fantasmas, 48px no botão do login.
- **Publicar ("Criar Issue"):** verde merge, texto em `on-merge` (branco no claro, #101216 no escuro), 14px 600, marca do GitHub à esquerda, sombra raised; hover clareia (`brightness 110%`), active desce 1px. Durante o envio, o ícone vira um ponto pulsante e o rótulo vira "Publicando…". O rótulo fecha 4.5:1 contra o verde: `on-merge` sobre lane-merge mede ~4.9:1 no tema claro.
- **Primário (tinta):** fundo ink, texto ground, usado em "Continuar com GitHub" (48px, largura total) e no envio do composer (quadrado de 36px, opacidade 25% quando desabilitado).
- **Secundário:** fundo raised, borda line, que escurece para ink-3 no hover ("Editar", "Nova intenção").
- **Fantasma:** sem fundo, ink-3 que vai para ink com wash de tinta a 5% no hover (barra superior, remover critério). O toggle "Grade" usa `aria-pressed` e fica em tinta a 7% quando ligado.

### Chips
- **Respostas sugeridas:** pílula em wash âmbar, texto clarify-ink, borda âmbar a 40% que fica cheia no hover.
- **Labels da issue:** pílula mono 12px no wash da área com texto no `-ink` da área, sem borda. A `generica` fica em wash de tinta, borda line e ink-2. No editor, a label marcada usa o mesmo par e a desmarcada é um botão de contorno.
- **Referências:** retângulo de 6px no wash da lane de origem, mono 12px na tinta da lane.

### Cards / Containers
- **Draft da issue:** o único bloco da thread. Fundo raised, borda de 2px em verde merge a 45% que fica sólida ao publicar, cantos de 12px, cabeçalho de 52px com o repositório em mono, os sete campos canônicos divididos por linha, a proposta de refinamento e a prévia da publicação como seções do próprio bloco, e rodapé em surface com o estado do salvamento ("Nada é publicado até você aprovar."), a explicação do que bloqueia a publicação e as ações.
- **Planejamento:** segundo artefato tipado da tarefa publicada, depois do bloco da Issue. Abre com a barra da etapa (frase de estado e ações) e duas sub-abas: "Decisão", sempre a inicial, e "Linha do tempo". "Decisão" é um bloco raised com borda line de 1px e cantos de 12px, que vira 2px em verde merge quando aprovado, com a decisão em campos nomeados (analisado pelo agente de planejamento, complexidade, recomendação original, rota salva, motivos, pendências), o seletor de rota e, depois da aprovação, a seção "Onde trabalhar". "Linha do tempo" é o trilho de paradas real (horizontal a partir de sm, vertical abaixo): parada verde com check quando concluída, anel de tinta com ponto pulsante na etapa corrente, anel de erro com X na falha, círculo tracejado na pendente, e trecho verde sólido até a etapa alcançada ou tracejado até a que ainda não foi. O estado do planejamento (Aguardando, Em análise, Em revisão, Falhou, Aprovado) deixou de ser uma cápsula no cabeçalho do bloco: é a frase da barra. "Aprovar planejamento" usa o verde de aprovação (The Green Is Publication Rule) como ação principal da barra, com "Alterar rota" ao lado, que abre na sub-aba "Decisão" um grupo de rádio de três opções com salvar e cancelar explícitos; a aprovação fica desabilitada enquanto a escolha não foi salva. Em "Onde trabalhar", "Com worktree" e "Sem worktree" ficam em linhas rotuladas com borda line (a marcada em ink-3) e "Salvar escolha" em tinta; a branch fica em mono. "Iniciar sessão" é a ação principal da barra depois da aprovação e fica desabilitado, com o motivo escrito ao lado, até a escolha; depois da primeira sessão, a seção mostra só a escolha fixa. Sem barras de progresso, durações inventadas ou botão de execução; usa os mesmos tokens, foco e movimento reduzido do restante da thread. Leitores veem a mesma decisão e a mesma frase, sem controles.
- **Abas de etapa (Trabalho atribuído):** o detalhe do trabalho mostra uma etapa por vez. A lista de abas é um controle segmentado em surface, com borda line, cantos de 12px e 4px de respiro. Ela e a barra da etapa formam a faixa fixa do topo: ficam grudadas na rolagem, ocupam no máximo 35% da altura da viewport (em 1280×720 e em 390×844) e mantêm a frase e a ação principal à vista, para que dê para voltar a uma etapa anterior de qualquer ponto da leitura. Cada aba traz a parada do estado na gramática do Planejamento, com "aguardando você" em anel âmbar de 3px, o nome da etapa (14px, 600 na selecionada) e o estado em 12px na tinta do estado. A aba selecionada sobe para raised com anel de 1px em line e a sombra raised; as demais ganham wash de tinta a 5% no hover. A tela abre na etapa da vez e acompanha o fluxo quando ela avança; a escolha manual vale até a etapa da vez mudar. Setas esquerda e direita trocam de aba; em telas estreitas a lista rola na horizontal. A lista sempre existe, também quando só há o Planejamento, porque "Detalhes" é sempre a última aba. A ordem é Planejamento · Spec · Tarefas · Revisão · QA · Publicação · Detalhes; Spec e Tarefas só aparecem com a spec capturada, Revisão, QA e Publicação pelas regras de cada etapa. Não existe aba de execução: com uma sessão ativa, a tela abre na etapa dela, e a aba dessa etapa mostra "aguardando você" enquanto a sessão espera resposta.
- **Barra da etapa:** `region` com o nome "Estado e ações da etapa", logo abaixo da lista de abas: fundo surface, borda line, cantos de 12px, 12px de respiro lateral. À esquerda, a frase de estado (14px, 600, numa região `aria-live="polite"`) e, embaixo, uma linha opcional de detalhe em 12px ink-2 (motivo do bloqueio, quem removeu o worktree, link do PR em mono). À direita, as ações: as secundárias em botão contornado de 14px e, por último, a principal, em tinta (ou no verde de aprovação e publicação em "Aprovar planejamento" e "Publicar"). Em telas estreitas as ações quebram para uma segunda linha dentro da barra, sem rolagem horizontal. Ação bloqueada fica desabilitada com o motivo escrito ao lado em 12px ink-2 e ligado ao botão por `aria-describedby`. Mensagens do servidor (recusa, conflito, falha de leitura) ocupam a linha inteira da barra como `alert`. Quando a sessão da etapa espera resposta, a frase passa a "Sessão aguardando sua resposta" e "Ver terminal" vira a ação principal; para quem só lê, "Aguardando a pessoa operadora". Quem não opera vê a mesma frase e só ações de leitura ("Ver terminal", "Abrir conversa", link do PR). Nenhuma animação própria.
- **Sub-abas da etapa:** dentro de Planejamento ("Decisão", "Linha do tempo"), Tarefas ("Tarefas", "Plano de execução"), Revisão ("Andamento", "Rodadas") e QA ("Plano de QA", "Rodadas"), uma lista de abas sublinhada, mais leve que a lista de etapas: linha inferior em line, aba selecionada em 600 na tinta com sublinhado de 2px em ink, demais em ink-2 e sublinhado transparente, rolagem horizontal quando não cabe, desabilitada a 40% (o "Plano de execução" sem conjunto legível). Setas esquerda e direita trocam de sub-aba. A inicial vem da regra da etapa (por exemplo "Rodadas" quando o ciclo é final e tem relatório) e acompanha o fluxo; a escolha manual vale até o fluxo mudar. Um painel vazio diz o que falta em texto simples ("Nenhuma rodada ainda."), sem erro. O rascunho do plano não salvo sobrevive à troca de sub-aba e de etapa.
- **Dialog de início:** os formulários que começam trabalho ("Iniciar revisão", "Iniciar QA", "Tentar de novo" do QA, "Publicar", "Tentar de novo" e "Publicar de novo" da publicação) abrem num modal raised de cantos 12px e até 672px, com o título como cabeçalho, e não ficam mais inline na etapa. O foco vai para o título ao abrir, Esc fecha e o foco volta ao botão da barra. Recusa do servidor mantém o dialog aberto com os valores e o erro; aceite fecha o formulário e abre o terminal da sessão nova. Confirmações (parar, iniciar mesmo assim, remover worktree) continuam como modal pequeno por cima.
- **Detalhes:** última aba da lista, sem parada de estado e com a legenda "Fonte, permissões e contas". Reúne a Issue de origem, a reivindicação com a explicação longa, as contas de IA do trabalho e a exclusão da Issue, que antes ocupavam o cabeçalho. O cabeçalho do trabalho ficou numa linha só: número em mono, título e o selo da reivindicação ("Reivindicada · você", "Reivindicada · outra pessoa do projeto", e "Somente leitura" ao lado para quem não opera). Nunca é a aba inicial.
- **Terminal da sessão (Trabalho atribuído):** a barra de cada etapa traz um botão contornado "Ver terminal · <estado>" ligado à sessão da etapa (Planejamento e Spec: a sessão da rota; Tarefas: a geração e cada cartão do plano; Revisão: o passo atual). O botão abre um dialog raised de até 768px com a conversa ao vivo (ou os eventos, para a sessão aberta no terminal externo), a conta e os anexos. No topo do dialog, uma lista de abas no mesmo controle segmentado, uma por sessão do trabalho (rótulo da etapa, horário e estado); a sessão da etapa vem selecionada. Iniciar uma sessão abre esse dialog sozinho; fechar não encerra a sessão.
- **Spec:** aba própria que abre sozinha a spec mais recente no visualizador de artefatos, sem botão de fechar, com a barra "Spec capturada" e o horário da captura em mono, a troca entre specs em botões de caminho mono quando há mais de uma e, enquanto não há tarefas, "Gerar tarefas" como ação principal da barra.
- **Visualizador de artefatos:** bloco raised de 12px com cabeçalho em surface (caminho em mono, versão e fechar). O frontmatter não entra no texto: fica num `details` fechado "Metadados do arquivo". Tabelas de markdown ganham moldura de linha, cabeçalho em surface e rolagem horizontal, sem quebrar palavra no meio.
- **Tarefas:** sub-aba "Tarefas" com o cabeçalho "Conjunto de tarefas", a pasta em mono e o resumo (tarefas, concluídas, mini-tarefas) e "Visão geral" como botão secundário; "Gerar tarefas" e "Gerar tarefas de novo" ficam na barra da etapa. A lista é uma tabela de colunas fixas (# · Tarefa com a complexidade embaixo · Área no chip de label · Depende de · Mini · Estado com a parada do estado) num bloco surface de 12px com linhas divididas; abaixo de sm, os metadados descem para uma segunda linha. A tarefa aberta sobe para raised e o visualizador abre logo abaixo da tabela.
- **Composer:** fundo raised, borda line que vira azul projeto no foco, cantos de 12px, sombra raised, textarea que cresce com o conteúdo até 12rem.
- **Plano de execução:** sub-aba da etapa Tarefas, desabilitada sem conjunto legível e inicial quando há conjunto e um plano salvo com sessões. Uma lista de cartões raised com borda line de 1px e cantos de 12px, um por sessão, com os atalhos "Montar" em botões secundários acima: título "Sessão N", agente, modelo e esforço em três seletores numa linha (agente indisponível aparece desabilitado, com o motivo dito uma vez acima da lista), as tarefas em linhas divididas com o número em mono e o seletor nativo "Sessão", e um rodapé em surface com o estado em texto (Pronta, Bloqueada, Em execução, Encerrada, Concluída) à esquerda e as ações da sessão ("Iniciar", "Ver terminal") à direita, no próprio cartão. Quem salva, recarrega e executa fica na barra da etapa, não mais num pé de rolagem: com alterações não salvas a frase é "Alterações não salvas", com "Salvar" como principal e "Recarregar o plano"; sem alterações, "Executar o plano" (e "Pausar" ou "Retomar" durante a execução, com a frase "Executando · Sessão N"). Tarefas fora de qualquer sessão ficam num bloco de borda tracejada "Sem sessão". Sessão iniciada aparece sem controles de edição. Sem verde merge: iniciar é uma ação comum, em tinta.
- **Pergunta da sessão:** cartão raised com borda âmbar de 2px, `fieldset` e `legend` para cada pergunta, escolhas em linhas rotuladas e ação de envio depois de todas as respostas válidas. O grupo de rádio e o campo “Outra” são únicos por pergunta e por cartão.
- **Aprovação da sessão:** cartão raised com a cor da lane de permissão, resumo da ferramenta e ações explícitas para permitir, permitir sempre quando houver regra sugerida, ou recusar com motivo opcional. Leitores veem o mesmo registro sem controles.
- **Skill Human (lista):** coluna de até 768px com os grupos Instruções, Rules e Skills e a contagem de cada um. Cada item é um cartão surface de 12px: nome como link, estado em texto à direita (Sem experiência, Em geração, Pronta, A fonte mudou, Falhou), motivo quando o arquivo não pode ser gerado, descrição, caminhos em mono e o aviso "Existe outra versão em <caminho>" como link. Grupo vazio é um bloco de borda tracejada que diz onde o Flow Dev procura.
- **Skill Human (experiência):** ocupa a largura da área, não uma coluna de leitura. O painel abre com a barra "Estado e ações da experiência" (estado, etapa em andamento — "Lendo a fonte" ou "Montando a explicação" —, motivo e uma ação: Gerar, Atualizar, Gerar de novo, Tentar de novo ou Cancelar), seguida do aviso de leitura parcial ou de versão anterior, da abertura quando há (modelo mental, erro típico e perguntas), das seções, de "Tudo o que a fonte diz", de "Limites da leitura", das relações "Cita" e "Citado por" e da fonte.
- **Leitura de documento (Trabalho atribuído):** a spec, a tarefa ou o conjunto aberto e o relatório da rodada têm uma barra com a alternância "Experiência | Texto" (lista de abas segmentada compacta em surface, opção escolhida em raised com anel de 1px em line, setas esquerda e direita), o estado em 14px ink-2 ao lado (em geração, "A fonte mudou", motivo da falha com "Tentar de novo" contornado, ou "A experiência ficou pronta.") e, nas tarefas, o botão de fechar. Não há Gerar, Atualizar nem Cancelar. A coluna do trabalho ocupa a largura da área, até 1440px, em todas as etapas e nos dois modos de leitura; no markdown, tabelas, código e diagramas usam a largura toda, e parágrafos e listas vão até 75ch. Em Revisão e QA, o bloco com veredito, achados, lotes e bugs fica acima da alternância, sempre visível.
- **Seções e módulos:** a seção tem arranjo largo, dividido ou em colunas; abaixo de lg tudo vira uma coluna. O destaque do módulo é de estrutura: principal (raised, borda ink-3), padrão (raised, borda line) e compacto (filete à esquerda). Cada módulo mostra o título, o ícone de evidências, a pergunta que responde e, nos interativos, o que se aprende; o de aprofundamento vem fechado num `details`. Texto, tabela, ilustração, gráfico, casos e código vão até 896px; a ilustração tem até 352px, com as correspondências ao lado quando há largura.
- **Representações:** texto em coluna de até 65ch; tabela com cabeçalho em surface; **mapa** com nós ligados por traços `sense-structure` e, abaixo de 768px, lista por região com as ligações em texto; **jornada** em passos com desvios e cenários; **simulação** com um `fieldset` por condição e o resultado numa região viva, sempre com "Nada é executado", destacando o mapa ligado; **comparação** e **código anotado** com aspectos que marcam as linhas dos dois lados; **storyboard** com quadros e "Protótipo ilustrativo"; **prévia de telas** com a tela desenhada numa moldura de até 34rem de altura (página, diálogo ou painel; cabeçalho, conteúdo, lateral e rodapé), botões que levam a outra tela com seta, notas numeradas ao lado ligadas ao elemento e "Prévia ilustrativa, com valores de exemplo. Nada é executado."; **casos** com filtro por severidade e situação; **gráfico** com valor, unidade, total e origem em texto; **ilustração** com as correspondências em texto e a legenda "Ilustração gerada por IA. Não é fonte.". Seleção, foco e estado sempre têm texto, ícone ou forma junto da cor, e as transições duram até 200 ms e somem com movimento reduzido.
- **Evidências:** o ícone de cada elemento abre um painel lateral com natureza, força, condições, exceções e o trecho em `<mark>` no arquivo que gerou a experiência; o foco volta ao ícone ao fechar. Interpretação, inferência e exemplo hipotético são marcados no próprio módulo.
- **Fonte:** sempre texto com número de linha, sem renderizar Markdown nem HTML. "Ver na fonte" e "Não coberto" abrem um painel lateral com o texto que gerou a experiência, o trecho em `<mark>`, rolado até ele e com o foco no painel.

### Inputs / Fields
- **Style:** fundo surface, borda line, cantos de 6px, 15px com entrelinha relaxada.
- **Focus:** borda azul projeto, sem glow; o anel global de foco é 2px azul projeto com afastamento de 2px.
- **Error:** mensagem no rodapé do draft com `role="alert"`. O sistema ainda não tem cor de erro própria; a build pinta erros em `lane-github-ink`, o que colide com The Lane Is the Source Rule e fica registrado como dívida, não como regra.

### Navigation
- **Barra superior:** 48px, fundo ground, linha inferior, marca Flow Dev, repositório em mono com ícone de branch, ações fantasmas à direita.
- **Sidebar do projeto:** 240px em surface a partir de lg (gaveta modal abaixo disso): marca Flow Dev, cartão raised do projeto ativo (inicial em tinta, nome, repositório em mono, "Trocar projeto"), menus com ícone (item ativo em raised com anel de 1px em line, sem sombra), Configurações no pé e o estado do acesso ao repositório na base. O cabeçalho de 48px ao lado traz a trilha Projetos › projeto › seção, o link do repositório e Sair. Com a sidebar, o trilho de sessões do workspace aparece a partir de xl e a coluna de contexto a partir de 2xl.
- **Trilho de sessões:** cada intenção é uma parada numa linha vertical de 1px; o nó reflete a fase (âmbar vazado aguardando, quadrado verde draft pronto, azul pulsante consultando, verde cheio publicada, tracejado vazio). Título, branch em mono e status na cor da fase. O item ativo sobe para raised com sombra.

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
- **Don't** usar verde merge fora de draft, aprovação e publicação.
- **Don't** usar Geist Mono para prosa, rótulos ou botões.
- **Don't** usar hues de lane como decoração ou em elementos que não pertencem àquela fonte.
- **Don't** usar rótulos em caixa-alta espaçada acima de títulos.
- **Don't** adicionar uma segunda sombra ou sombras duras deslocadas.
