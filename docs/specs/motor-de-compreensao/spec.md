# Spec: Motor de compreensão — experiências visuais adaptativas no Skill Human

> **Status:** Em revisão · **Data:** 2026-12-25 · **Nível:** L4 ancorada (segue para spec-to-tasks) · **Origem:** Issue #64 (rota Tech Spec, complexidade Alta)
> **Base:** [spec do Skill Human](../skill-human/spec.md); os IDs dela levam o prefixo `SH-`. **Apêndice:** [contrato.md](contrato.md) (formatos, limites e regras de descarte).
> **Contexto lido:** Issue #64 completa e os três anexos; `apps/web/{PRODUCT,DESIGN,AGENTS}.md`; `apps/web/src/features/{comprehension,skill-human}/`; em `packages/api/src`: `application/comprehension/`, `application/services/{comprehension,skill-human}/`, `controllers/comprehension*`, `infra/{agents,comprehension}/`, esquema e DAOs `comprehension`

## Resumo para revisão

- **O que muda:** a experiência deixa de ser uma coluna de blocos parecidos e passa a ser uma explicação composta para cada documento, em tela ampla, com mapas, jornadas, simulações, comparações, storyboards e código anotado. O mesmo motor passa a ter perfis para spec, tarefa, revisão e QA.
- **Por quê:** hoje a IA extrai afirmações e já escolhe os blocos. Nada decide como ensinar, e quem lê precisa montar as relações sozinho.
- **Decisões principais:** DEC-01 duas etapas de IA, leitura e composição, com conferência entre elas; DEC-02 contrato versão 2, com a versão 1 convertida ao abrir; DEC-03 módulo inválido sai inteiro; DEC-05 cinco cores de significado; DEC-06 exemplos gerados pelo motor real sobre documentos do repositório.
- **Riscos principais:** composição pobre com o modelo padrão (sonnet, Baixo); consumo maior da assinatura; interpretação errada de um trecho que existe.
- **Como vamos verificar:** regras de conferência sem dublê, worker com Postgres real e CLI falsa, telas com RTL, e e2e da jornada e dos exemplos em três tamanhos de tela.
- **Pendências:** nenhuma.

---

# Parte 1 — Produto

## 1. Contexto e problema

O Skill Human já lista os itens, gera no clique, confere cada afirmação e avisa quando a fonte muda. Isso fica. O problema está na explicação:
- **Não há estratégia.** O único critério de escolha é "fluxo quando houver etapas, simulação quando houver condições".
- **A tela é uniforme.** Coluna de 768 px, blocos com o mesmo peso e, sob cada um, cartões de afirmações com "Ver na fonte" repetido.
- **As interações não se ligam.** Mudar uma condição troca um texto; nenhum desenho mostra o que mudou.
- **Os escopos se perdem.** O `AGENTS.md` da raiz e o de `apps/web` são lidos separados, embora os dois valham em `apps/web`.

**Termos:**
- *Leitura:* primeira etapa, que extrai as afirmações da fonte.
- *Composição:* segunda etapa, que planeja como ensinar e monta a explicação.
- *Plano:* as perguntas que a pessoa precisa responder, com a representação escolhida para cada uma e o motivo.
- *Módulo:* cada parte da explicação. *Representação:* o tipo do módulo (mapa, simulação etc.).
- *Leitura parcial:* experiência só com as afirmações conferidas, sem composição.
- *Exemplo de desenvolvimento:* experiência de um documento real, mostrada fora do produto.

Fonte, experiência, afirmação, evidência e perfil têm o sentido da spec base.

## 2. Usuários e papéis

- **Membro do projeto e administrador:** como hoje (SH-7.5).
- **Quem constrói o Flow Dev:** confere o motor com documentos que ainda não têm entrada no produto.

## 3. Objetivos

- **G1:** a pessoa descobre propósito, condições, exceções e consequências explorando, sem ler o Markdown inteiro.
- **G2:** documentos diferentes recebem composições diferentes, inclusive dentro do mesmo tipo.
- **G3:** nenhuma regra some: o que não entrou na explicação aparece à parte, e a fonte integral continua a um clique.
- **G4:** uma falha na composição ou na imagem não impede a leitura.
- **G5:** spec, tarefa, revisão e QA usam o mesmo motor, sem tela própria.

## 4. Fora de escopo

- **Ligar Spec, Tarefas, Revisão ou QA ao produto:** a Issue pede só perfis e exemplos identificados.
- **Executar skills ou código, aprovar, criar fluxos, grafo global, gamificação:** excluídos pela Issue.
- **Redesenhar a lista do Skill Human:** o pedido é sobre a experiência de leitura.
- **Rótulos desenhados sobre a ilustração:** a posição dos elementos numa imagem gerada não é conhecida. A correspondência aparece em legenda.
- **Refazer sozinho as experiências antigas:** gastaria a assinatura sem pedido.

## 5. Histórias de usuário

### US-01 — Entender explorando (P1)
Como membro, quero uma explicação composta para o documento que abri, para formar o modelo mental antes dos detalhes.
- **Teste independente:** gerar uma skill e uma rule e usar cada interação.
- **Cenários de aceite:**
  1. **Dado** `layered-backend` sem experiência, **quando** Ana clica em Gerar, **então** vê "Lendo a fonte", depois "Montando a explicação" e, sem recarregar, a explicação em tela ampla.
  2. **Dado** um mapa com 8 nós, **quando** Ana seleciona "Serviço", **então** as ligações e os vizinhos dele se destacam, e ela vê o detalhe e a evidência.
  3. **Dado** a rule `code-standards`, **quando** Ana escolhe o aspecto "Sair cedo", **então** as linhas correspondentes se destacam no exemplo certo e no errado, com a consequência.
  4. **Dado** uma simulação com um caso que a fonte não trata, **quando** Ana chega a ele, **então** lê "A fonte não especifica este caso".
  5. **Dado** uma rule de 60 linhas sem fluxo nem condição, **quando** a experiência fica pronta, **então** ela pode ter só texto e exemplo, sem abertura nem imagem.

### US-02 — Saber que instruções valem aqui (P1)
Como membro, quero ver que instruções valem conforme o que vou alterar, para não esquecer uma regra de outra pasta.
- **Teste independente:** gerar a experiência do `AGENTS.md` da raiz deste repositório.
- **Cenários de aceite:**
  1. **Dado** `AGENTS.md` na raiz e em `apps/web`, **quando** Ana abre qualquer um dos dois, **então** a fonte traz os dois, com o caminho de cada um.
  2. **Dado** a simulação ligada ao mapa, **quando** Ana marca "frontend" e "cliente tRPC", **então** o mapa destaca as instruções das duas opções e mostra qual regra decidiu cada uma.
  3. **Dado** uma regra que só existe em `apps/web/AGENTS.md`, **quando** Ana abre a evidência, **então** o painel mostra esse arquivo, e não o da raiz.

### US-03 — Conferir e não perder nada (P1)
Como membro, quero conferir cada parte e ver o que ficou de fora, para confiar na explicação.
- **Teste independente:** abrir uma experiência pronta e conferir um elemento de cada módulo.
- **Cenários de aceite:**
  1. **Dado** um elemento apoiado em 3 afirmações, **quando** Ana aciona o ícone de evidências, **então** um painel lista as 3 com natureza, força, condições e exceções, e abre a fonte no trecho.
  2. **Dado** 40 afirmações, 6 fora dos módulos, **quando** Ana chega ao fim, **então** vê "6 afirmações não aparecem na explicação acima" e pode lê-las.
  3. **Dado** um gráfico com um valor que não está na evidência, **quando** a composição termina, **então** o gráfico não aparece, e os limites da leitura dizem por quê.

### US-04 — Continuar lendo quando algo falha (P1)
Como membro, quero aproveitar o que ficou pronto, para não recomeçar do zero.
- **Teste independente:** provocar uma falha em cada etapa.
- **Cenários de aceite:**
  1. **Dado** um item sem experiência, **quando** a leitura termina e a composição falha, **então** Ana lê as afirmações conferidas, vê o motivo e Tentar de novo.
  2. **Dado** o cenário 1, **quando** ela tenta de novo, **então** só a composição roda.
  3. **Dado** uma experiência da versão anterior, **quando** Ana abre o item, **então** ela a lê na nova tela, com o aviso "Gerada na versão anterior" e Gerar de novo.

### US-05 — Usar o mesmo motor em outros documentos (P1)
Como quem constrói o Flow Dev, quero ver spec, tarefa, revisão e QA no mesmo motor, para saber o que já funciona antes de ligar essas etapas.
- **Teste independente:** abrir a página de exemplos sem gerar nada.
- **Cenários de aceite:**
  1. **Dado** o exemplo de uma revisão real, **quando** Caio o abre, **então** vê os achados com a severidade da fonte, filtra por ela e compara esperado e observado.
  2. **Dado** o exemplo de QA, **quando** Caio o abre, **então** distingue o que passou, falhou, não foi executado e não foi informado.
  3. **Dado** qualquer exemplo, **quando** ele abre, **então** a tela diz que é um exemplo de desenvolvimento, de qual documento veio e se esse tipo já tem entrada no produto.

### US-06 — Ver uma analogia quando ela ajuda (P2)
Como membro, quero uma ilustração ligada à ideia que ela explica, para entender um conceito abstrato mais rápido.
- **Teste independente:** gerar uma experiência com ilustração.
- **Cenários de aceite:**
  1. **Dado** a analogia "planta e construção", **quando** a imagem fica pronta, **então** a legenda liga cada elemento da cena ao conceito e à evidência.
  2. **Dado** uma ilustração pronta, **quando** Ana gera de novo e a explicação dela não muda, **então** a imagem é mantida, sem novo pedido.
  3. **Dado** o Codex sem login, **quando** a imagem falha, **então** Ana lê a analogia em texto e a legenda, com o motivo e Tentar de novo.

## 6. Requisitos funcionais

**Leitura**
- **REQ-001** (US-01): O sistema DEVE extrair e conferir as afirmações antes de planejar a explicação.
- **REQ-002** (US-02): O sistema DEVE ler, com cada instrução, as instruções de mesmo nome das pastas acima e abaixo dela e os arquivos que cada uma importa.
- **REQ-003** (US-05): O sistema DEVE reconhecer também requisitos, tarefas, achados e resultados como tipos de afirmação.
- **REQ-004** (US-05): O sistema DEVE guardar severidade e situação de uma afirmação somente quando a evidência as trouxer (regra 7.2).
- **REQ-005** (US-03): SE a força de uma afirmação divergir das palavras da evidência (regra 7.3), ENTÃO o sistema DEVE marcá-la com "Confira a força na fonte".
- **REQ-006** (US-03): O sistema DEVE listar em "Não coberto" os trechos com palavra de regra (7.3) sem afirmação, além das seções de SH-REQ-035.

**Plano**
- **REQ-010** (US-01): O sistema DEVE produzir um plano com modelo mental, erro típico quando houver e de 1 a 6 perguntas por ordem de prioridade.
- **REQ-011** (US-01): O sistema DEVE registrar, em cada pergunta, o que a torna difícil, a representação escolhida, por que ela reduz o esforço e as afirmações que a sustentam.
- **REQ-012** (US-01): ONDE a representação for interativa, o plano DEVE registrar o que a pessoa aprende ao mexer nela.
- **REQ-013** (US-01): O sistema DEVE descartar todo módulo que não responda a uma pergunta do plano.
- **REQ-014** (US-04): SE uma pergunta de prioridade 1 ficar sem módulo válido na representação planejada, ENTÃO o sistema DEVE recusar a composição e pedir outra uma única vez, informando os motivos.
- **REQ-015** (US-01): O sistema DEVE mostrar, em cada módulo, a pergunta que ele responde e, nos interativos, o que se aprende.

**Composição e tela**
- **REQ-020** (US-01): O sistema DEVE apresentar os módulos em seções, na ordem, no arranjo e no destaque definidos para aquele documento.
- **REQ-021** (US-01): O sistema DEVE apresentar uma abertura somente quando a composição a definir.
- **REQ-022** (US-01): O sistema DEVE manter recolhidos os módulos marcados como aprofundamento.
- **REQ-023** (US-01, US-05): O sistema DEVE oferecer as onze representações da tabela 7.1.
- **REQ-024** (US-01): QUANDO a pessoa selecionar um elemento de mapa, jornada, storyboard, comparação ou lista de casos, o sistema DEVE destacar o que se liga a ele e mostrar seu detalhe.
- **REQ-025** (US-01, US-02): QUANDO a pessoa mudar uma condição, o sistema DEVE mostrar o resultado, a regra que o decidiu e o que mudou em relação ao anterior.
- **REQ-026** (US-02): ONDE a simulação estiver ligada a um mapa, o sistema DEVE destacar no mapa os nós do resultado.
- **REQ-027** (US-02): ONDE a simulação aceitar mais de uma opção, o sistema DEVE reunir os resultados de todas as regras atendidas.
- **REQ-028** (US-01): SE nenhuma regra atender à escolha e a fonte não definir o resultado, ENTÃO o sistema DEVE mostrar "A fonte não especifica este caso".
- **REQ-029** (US-05): O sistema DEVE permitir filtrar a lista de casos pela severidade e pela situação presentes nela.

**Evidência**
- **REQ-030** (US-03): O sistema DEVE oferecer, em cada elemento apoiado em afirmações, um ícone que abre o painel de evidências.
- **REQ-031** (US-03): O painel DEVE mostrar cada afirmação com natureza, força, condições, exceções e o trecho destacado no arquivo que gerou a experiência.
- **REQ-032** (US-03): O sistema DEVE mostrar, sem abrir o painel, quando um elemento se apoia em interpretação, inferência ou exemplo hipotético.
- **REQ-033** (US-03): O sistema DEVE listar todas as afirmações em "Tudo o que a fonte diz", com o número das que não aparecem em módulos.
- **REQ-034** (US-03): O sistema DEVE reunir em "Limites da leitura" as afirmações e os módulos descartados, com o motivo, o não coberto, os elementos do perfil não encontrados e as referências não lidas.
- **REQ-035** (US-03): SE um valor de gráfico não estiver na evidência, ENTÃO o sistema DEVE descartar o gráfico inteiro.
- **REQ-036** (US-03): O sistema DEVE identificar como "Exemplo ilustrativo" todo código que não exista literalmente na fonte.

**Falha e versões**
- **REQ-040** (US-01): ENQUANTO um pedido estiver em execução, o sistema DEVE informar se está lendo a fonte ou montando a explicação.
- **REQ-041** (US-04): SE a composição falhar e não houver outra experiência para a mesma fonte, ENTÃO o sistema DEVE mostrar a leitura parcial, com o motivo e Tentar de novo.
- **REQ-042** (US-04): SE a composição falhar e houver uma experiência para a mesma fonte, ENTÃO o sistema DEVE mantê-la, com o motivo e Tentar de novo.
- **REQ-043** (US-04): QUANDO a pessoa tentar de novo depois de uma falha na composição, o sistema DEVE reaproveitar a leitura já conferida.
- **REQ-044** (US-04): QUANDO a pessoa abrir uma experiência da versão anterior, o sistema DEVE mostrá-la inteira na nova tela, sem usar IA, com o aviso "Gerada na versão anterior" e Gerar de novo.

**Ilustrações**
- **REQ-050** (US-06): O sistema DEVE aceitar uma ilustração somente com finalidade, cena, correspondências com a evidência e uma pergunta do plano.
- **REQ-051** (US-06): SE a cena trouxer texto da fonte, caminho, código ou segredo (regra 7.4), ENTÃO o sistema DEVE descartar a ilustração.
- **REQ-052** (US-06): QUANDO uma experiência for gerada de novo, o sistema DEVE manter a imagem cuja identidade (regra 7.4) não mudou e pedir só as demais.
- **REQ-053** (US-06): O sistema DEVE mostrar as correspondências da analogia em texto, com ou sem a imagem.

**Outros documentos**
- **REQ-060** (US-05): O sistema DEVE ter perfis de skill, rule, instrução, spec, tarefa, revisão, QA e um genérico, todos no mesmo motor.
- **REQ-061** (US-05): O sistema DEVE recusar, no produto, a geração de tipos sem entrada própria.
- **REQ-062** (US-05): O sistema DEVE oferecer, só em desenvolvimento e a quem entrou, uma página com os exemplos da tabela 7.6.
- **REQ-063** (US-05): O sistema DEVE identificar em cada exemplo o documento, o commit, o agente, o modelo, a data e se o tipo já tem entrada no produto.
- **REQ-064** (US-05): O sistema DEVE oferecer um comando que gera um exemplo pelo mesmo caminho do produto.

## 7. Regras de negócio

### 7.1 Representações

| Representação | Serve para | A pessoa pode |
|---|---|---|
| Texto | síntese, precisão, documento simples | ler |
| Tabela | fatos, requisito × critério, cobertura | filtrar por situação, quando houver |
| Mapa | escopos, camadas, dependências | selecionar nó ou ligação e ver vizinhos |
| Jornada | processo, linha do tempo, estados | selecionar passo e destacar um cenário |
| Simulação | condição e consequência | mudar condições |
| Comparação | certo × errado, esperado × observado, antes × depois | escolher um aspecto e ver as linhas dos dois lados |
| Código anotado | responsabilidade de cada trecho | escolher um aspecto e ver as linhas |
| Storyboard | requisito de tela ou fluxo | avançar pelos quadros e ver os critérios |
| Casos | achados, cenários de QA | filtrar e abrir um caso |
| Gráfico | valores que a fonte traz | ler valor, unidade, total e origem |
| Ilustração | analogia ou cena | ler a legenda e gerar outra |

A simulação mostra sempre "Nada é executado", e o storyboard, "Protótipo ilustrativo". Nenhuma representação é obrigatória. Limites no apêndice.

### 7.2 Severidade e situação

- **Situações:** planejado, feito, passou, falhou, não executado, não informado.
- Só valem com natureza "Na fonte". A severidade precisa aparecer literalmente em uma evidência da afirmação. Fora disso, a situação vira "não informado" e a severidade fica vazia.
- Módulos nunca declaram severidade nem situação: mostram a da afirmação.
- Nos perfis skill, rule e instrução, as duas ficam sempre vazias: uma skill que ensina a revisar não é uma revisão.
- Requisito e critério não provam implementação: sem evidência de situação, o elemento mostra "não informado".

### 7.3 Palavras de regra

- **Obrigação ou proibição:** deve, obrigatório, sempre, nunca, não pode, proibido; must, shall, always, never, required.
- **Recomendação:** recomenda, prefira, evite, convém; should, prefer, avoid, recommended.
- A força diverge quando a evidência só traz palavras do outro grupo. Sem nenhuma palavra, não há marca. Blocos de código não contam.

### 7.4 Ilustrações

- No máximo 4 por experiência. Fora de documentos simples, a composição busca de 2 a 4, começando pelo modelo mental.
- A ilustração acompanha qualquer pergunta válida do plano, sem precisar de uma pergunta própria, e sozinha não responde a uma pergunta de outra representação.
- **Texto da fonte na cena:** 8 palavras seguidas iguais às da fonte.
- **Identidade:** fonte, finalidade, cena e gerador. Se uma delas muda, a imagem é refeita.
- A legenda "Ilustração gerada por IA. Não é fonte." continua. Arquitetura, dependência, resultado e valor nunca são representados por imagem.

### 7.5 Situação depois de cada falha

| Falha em | Havia experiência para esta fonte | A pessoa vê | Tentar de novo refaz |
|---|---|---|---|
| Leitura | não | motivo, fonte e relações | leitura e composição |
| Leitura | sim | a experiência e o motivo | leitura e composição |
| Composição | não | leitura parcial e motivo | só a composição |
| Composição | sim | a experiência e o motivo | só a composição |
| Imagem | — | experiência completa e analogia em texto | só a imagem |

"Gerar de novo" numa experiência pronta refaz as duas etapas.

### 7.6 Exemplos de desenvolvimento

| Tipo | Documento real | Tem entrada no produto |
|---|---|---|
| Instrução | `AGENTS.md` da raiz com `apps/web/AGENTS.md` | sim |
| Skill de execução | `flow-pull-request` | sim |
| Skill de arquitetura | `layered-backend` | sim |
| Rule | `code-standards` | sim |
| Documento curto e incompleto | `e2e-testing` (termina no item 4) | sim |
| Spec | `selecao-de-tarefas-por-sessao/spec.md` | não |
| Tarefa | `consumo-de-tokens/_tasks.md` | não |
| Revisão | `trabalho-por-maquina/reviews/review-002.md` | não |
| QA | relatório de 2026-12-17 da revisão simples, rodada 1 | não |

A página traz também estados simulados, identificados assim: imagem pendente, imagem com erro, leitura parcial e versão anterior.

### 7.7 Permissões

Não mudam (SH-7.5). A página de exemplos segue REQ-062.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado |
|---|---|---|
| B-01 | Instruções que, somadas, passam de 200 KB ou de 20 arquivos | entram primeiro a aberta e o que ela importa, depois as pastas acima e abaixo; o resto vai para "referências não lidas" |
| B-02 | O serviço cai entre a leitura e a composição | a retomada começa na composição |
| B-03 | A fonte muda entre a falha e o Tentar de novo | gera tudo para a fonte nova |
| B-04 | Módulo cita afirmação que não existe | o módulo sai inteiro e entra em "Limites da leitura" |
| B-05 | Simulação aponta para nó inexistente do mapa | a simulação sai; o mapa fica |
| B-06 | Documento ambíguo | o ponto aparece como "Não definido", sem resultado inventado |
| B-07 | Tela estreita | o mapa vira lista por região, com as ligações em texto |
| B-08 | Movimento reduzido no sistema | as mudanças aparecem sem animação |
| B-09 | Experiência em formato mais novo que o programa | aviso e Gerar de novo, com a fonte legível (SH-B-09) |
| B-10 | Marcação ou ordem à IA dentro de rótulo, código ou cena | aparece como texto; nada é executado |

## 9. Comportamento que não muda

- O sistema DEVE CONTINUAR A gerar só no clique, com o agente "Skill Human", e a atender um texto e uma imagem por máquina.
- O sistema DEVE CONTINUAR A falhar com mais de 20% das afirmações descartadas (SH-REQ-034).
- O sistema DEVE CONTINUAR A reaproveitar a experiência por conteúdo idêntico, a avisar "A fonte mudou" e a negar acesso a quem nunca teve o conteúdo (SH-REQ-040 a 043).
- O sistema DEVE CONTINUAR A mostrar as relações "Cita" e "Citado por" só com o arquivo do item e o que ele importa, sem somar as das outras pastas.
- A lista do Skill Human, a barra de estado e ações, o menu e as rotas DEVEM CONTINUAR A funcionar como hoje, com a lista de 100 itens em até 2 s.
- Issue Author, Planejamento e publicação DEVEM CONTINUAR A não disputar vaga com o Skill Human.

**Requisitos da spec base substituídos:** SH-REQ-021 (a mensagem vai para "Limites da leitura"), SH-REQ-022 (ordem fixa → REQ-020 e REQ-021), SH-REQ-025 (→ representação Comparação), SH-REQ-031 (botão repetido → REQ-030 e REQ-031), SH-DEC-02 (→ DEC-01) e, em SH-7.1, a linha de instrução (→ REQ-002).

## 10. Requisitos não funcionais

- **NFR-01** (consumo): abrir, recarregar ou mexer em um controle não usa IA; mexer em um controle também não faz chamada de rede.
- **NFR-02** (latência): cada chamada de texto dura no máximo 10 min; a recusa de REQ-014 permite no máximo duas composições por execução.
- **NFR-03** (tela): em 1440×900, a explicação usa pelo menos 1.100 px de largura, até 1.440 px em telas maiores; texto corrido tem no máximo 65 caracteres por linha. Em 1440×900, 1366×768 e 390×844 a página não rola na horizontal; código e tabela rolam dentro da própria moldura.
- **NFR-04** (acessibilidade): toda interação funciona por teclado, com foco visível, nome acessível e equivalente em texto. Nenhuma informação depende só de cor. Contraste mínimo de 4,5:1 em texto e 3:1 em traços, nos dois temas.
- **NFR-05** (privacidade): o pedido de imagem leva só finalidade e cena, já conferidas.
- **NFR-06** (movimento): transições de até 200 ms, desligadas com movimento reduzido.

## 11. Premissas e dependências

- **P-01:** valem as premissas da spec base.
- **P-02:** os limites do apêndice e as listas de palavras de 7.3 são valores iniciais propostos aqui.
- **P-03:** os exemplos são gerados na implementação com a assinatura da pessoa solicitante: nove documentos, mais as repetições necessárias. No máximo três têm imagem, para não pesar o repositório.
- **P-04:** o agente padrão continua o atual. Se os exemplos saírem rasos com ele, o relatório registra e recomenda outro.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

O núcleo `comprehension` continua sem conhecer skills. Um **pipeline** sem banco faz as duas etapas e as conferências; o worker cuida de fila, lease e gravação. O comando de exemplos usa o mesmo pipeline.

```mermaid
flowchart LR
  F[Fonte e perfil] --> L[IA: leitura]
  L --> V1[Confere afirmações]
  V1 -->|guarda no pedido| C[IA: plano e composição]
  C --> V2[Confere plano e módulos]
  V2 -->|recusada, 1 vez| C
  V2 --> E[(Experiência v2)]
  V2 -->|falhou| P[(Leitura parcial)]
  E --> I[Ilustrações novas]
  E --> R[Renderer]
  X[Experiência v1] -->|converte ao abrir| R
```

## 13. Componentes e responsabilidades

Caminhos relativos a `packages/api/src` ou `apps/web/src`.

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| Contrato v2 | tipos e esquemas do apêndice, um arquivo por família | `application/comprehension/contract/` | Novo |
| Conversão v1 → v2 | função pura usada ao abrir | `application/comprehension/` | Novo |
| Conferência da leitura | trechos (atual), situação, força, cobertura de regras | `verifyUnits.ts` e vizinhos | Alterado |
| Conferência da composição | plano, módulos, números, código, cena | `application/comprehension/composition/` | Novo |
| Pipeline | encadeia etapas e conferências, sem banco | `application/services/comprehension/` | Novo |
| Perfis | orientação de leitura e de ensino, perguntas; os cinco novos ficam no núcleo | `application/comprehension/profiles/`, `services/skill-human/` | Novo/Alterado |
| Fonte das instruções | pastas acima e abaixo; relações sem os arquivos extras | `guideBundle.ts`, `guideRelations.ts` | Alterado |
| Gateway de texto | `read` e `compose`, cada um com esquema e instruções | `infra/comprehension/`, `resources/agents/skill-human/` | Alterado |
| Worker e DAOs | etapa, leitura guardada, leitura parcial, imagens mantidas | `controllers/`, `infra/database/dao/comprehension/` | Alterado |
| Exemplos | comando, arquivos e leitura no servidor | `cli/`, `packages/api/resources/comprehension-examples/` | Novo |
| Renderer | seções, onze módulos, painel de evidências | `features/comprehension/` | Alterado |
| Página de exemplos | lista e exemplo, com o mesmo renderer | `features/comprehension-examples/`, rotas `/dev/comprehension` e `/[exampleId]` | Novo |
| Cores e documentação | tokens `sense-*`, regra nova, produto | `globals.css`, `DESIGN.md`, `PRODUCT.md` | Alterado |

A máscara de segredos passa ao núcleo, porque a conferência da cena também a usa.

## 14. Modelo de dados

Migration `0077_comprehension_stages.sql`, aditiva, com rollback:

- **`comprehension_requests`:** `stage` (`reading`, `composing`; nulo em imagens e pedidos antigos) e `knowledge` (jsonb nulo: versão do contrato, afirmações e relatório já conferidos). `knowledge` é apagado quando o pedido fica pronto.
- **`comprehension_images`:** `identity` (sha256, nulo nas imagens antigas).

`comprehension_experiences` não muda: `contract_version` passa a receber 2 e `content` guarda afirmações, plano e seções. Leitura parcial é um conteúdo v2 com `plan` nulo e nenhuma seção.

**Dados existentes:** as linhas v1 ficam como estão e só viram v2 quando alguém gera de novo. As instruções já geradas passam a "A fonte mudou" onde houver outra de mesmo nome. Daí em diante, alterar uma delas marca todas.

## 15. Interfaces e contratos

Os formatos completos estão no [apêndice](contrato.md). O essencial:

```ts
type ExperienceContent = { version: 2; units: Unit[]; plan: Plan | null; sections: Section[] };
type Plan = { mentalModel: string; typicalMistake: Claim | null; questions: Question[] };
type Question = {
  id: string; text: string; priority: 1 | 2 | 3; difficulty: string;
  representation: ModuleType; why: string; learns: string | null;
  unitIds: string[]; assumptions: string[];
};
type Section = { id: string; title: string | null; layout: "wide" | "split" | "columns"; opening: boolean; modules: Module[] };

interface ComprehensionTextGateway {
  read(input: ReadInput): Promise<Unit[]>;
  compose(input: ComposeInput & { refusals: string[] }): Promise<unknown>;
}
type ComprehensionProfile = {
  id: string; roles: Role[]; reading: string; teaching: string;
  questions: string[]; reportsState: boolean;
};
```

`compose` devolve dado cru: a conferência valida módulo a módulo, para um erro não derrubar os demais.

| Procedimento | O que muda |
|---|---|
| `comprehension.view` | `experience.content` sempre em v2; `experience.origin` (`composed`, `partial`, `legacy`); `request.stage` |
| `comprehension.generate` | mesma entrada; o servidor decide se reaproveita a leitura |
| `cancel`, `redoIllustration`, `skillHuman.catalog` | nada |

Motivo de falha novo: `composition_invalid`. Os demais continuam e passam a dizer em que etapa ocorreram.

Comando: `pnpm --dir packages/api comprehension:example -- --id <exemplo> [--provider --model --effort] [--images]`. Grava a fonte, o conteúdo, o relatório e os dados de REQ-063, e recusa gravar uma leitura parcial.

## 16. Fluxos principais

**Gerar**
1. `generate` resolve a fonte e cria o pedido, como hoje. Se o último pedido de texto da mesma experiência falhou com `knowledge` da versão atual, o novo pedido o copia.
2. O worker pega o pedido. Sem `knowledge`: grava `stage = reading`, chama `read`, confere e grava `knowledge`, tudo sob o mesmo lease e fence.
3. Grava `stage = composing` e chama `compose` com perfil, afirmações conferidas, relatório e fonte delimitada.
4. A conferência descarta módulos inválidos. Pela REQ-014, uma recusa volta a `compose` com os motivos; a segunda encerra com `composition_invalid`.
5. Aceita: uma transação grava o conteúdo, mantém as imagens de mesma identidade, apaga as outras, cria os pedidos de imagem que faltam, registra a abertura e conclui o pedido.
6. Falha definitiva na composição: uma transação marca o pedido como falho, mantém `knowledge` e, se a experiência não tem conteúdo, grava a leitura parcial e a abertura.

A segunda tentativa automática de `provider_failed` e `interrupted` continua e retoma do passo 3 quando há `knowledge`.

**Abrir:** `view` lê a linha e converte a v1 para v2 em memória. Cada bloco antigo vira uma seção, na ordem em que aparecia; o fluxo vira jornada; `plan` é nulo e as evidências já localizadas são mantidas.

**Montar a fonte de uma instrução:** lê o arquivo e seus `@imports`; depois as instruções de mesmo nome, das pastas acima (da mais próxima à raiz) e das abaixo (por caminho), cada uma com seus `@imports`. `.claude/CLAUDE.md` conta como instrução da pasta que contém `.claude`.

## 17. Decisões técnicas

### DEC-01 — Duas chamadas de IA, com conferência entre elas
- **Decisão:** leitura e composição são chamadas separadas dentro do mesmo pedido. Substitui SH-DEC-02.
- **Alternativas:** uma chamada — o descarte posterior mutila diagramas e qualquer falha refaz tudo; uma terceira chamada só para o plano — mais espera, e a conferência já obriga a composição a seguir o plano.
- **Consequências:** mais consumo e tempo por geração; a composição só enxerga afirmações válidas e pode ser refeita sozinha.

### DEC-02 — Contrato v2 e conversão ao abrir
- **Decisão:** gravar só v2 e converter v1 em memória.
- **Alternativas:** migrar as linhas no banco — irreversível e sem ganho; exigir nova geração — tira a leitura de quem já tem; manter dois renderers — dobra a manutenção.
- **Consequências:** a conversão existe enquanto houver v1; experiências antigas ganham a tela nova, não a estratégia.

### DEC-03 — Módulo inválido sai inteiro
- **Decisão:** nenhuma poda parcial; o descarte entra no relatório.
- **Alternativas:** podar nós e regras, como na v1 — um mapa sem um nó ensina errado; recusar tudo por um erro — desperdiça módulos bons.
- **Consequências:** REQ-014 protege o que é essencial; o resto pode faltar, mas de forma visível.

### DEC-04 — Plano validado, e não só pedido no prompt
- **Decisão:** o plano é dado persistido, aparece na tela (REQ-015) e decide que módulos entram.
- **Alternativas:** estratégia só nas instruções — não dá para conferir se existiu.
- **Consequências:** a conferência prova coerência entre plano e módulos, não a qualidade didática.

### DEC-05 — Família de cores `sense-*`
- **Decisão:** estrutura, decisão, comportamento, atenção e restrição, cada uma com traço, tinta e fundo nos dois temas, só dentro da experiência e sempre com ícone ou texto. Valores e contrastes no apêndice. O `DESIGN.md` ganha "The Sense Hue Is Meaning Rule".
- **Alternativas:** só neutros — mais distante da prancha; reaproveitar as lanes ou as labels — quebra regras que as reservam.
- **Consequências:** "Certo" usa comportamento e "Errado" usa restrição; o verde de publicação não aparece.

### DEC-06 — Exemplos gerados pelo motor e versionados
- **Decisão:** os exemplos da tabela 7.6 saem do comando e ficam no repositório com a fonte da época.
- **Alternativas:** escritos à mão — não provam a composição; gerados na hora — gastam a assinatura a cada visita e não são reproduzíveis.
- **Consequências:** viram também dados de teste do contrato; uma versão 3 exigirá gerar de novo ou converter.

### DEC-07 — Desenho próprio, sem dependência nova
- **Decisão:** mapa, jornada e gráfico em HTML e SVG, estendendo SH-DEC-08.
- **Alternativas:** React Flow, biblioteca de gráficos ou realce de sintaxe — peso novo para no máximo 24 nós, barras simples e trechos de 40 linhas.
- **Consequências:** o arranjo do mapa (camadas, centro ou escopos) é nosso para manter; código sem cores de sintaxe.

## 18. Segurança, privacidade e permissões

- Acesso, leitura dentro da pasta e máscara de segredos seguem SH-18, inclusive para as instruções adicionais.
- As duas chamadas rodam sem ferramentas, com a fonte delimitada como dado. A segunda trata também as afirmações como dado.
- O renderer só conhece os onze tipos. Todo texto entra como texto: sem HTML, Markdown, link ou endereço vindos da IA.
- `/dev/comprehension` responde 404 em produção. Os exemplos passam pela máscara antes de ir para o repositório.

## 19. Observabilidade

A linha de log por pedido ganha etapa final, duração de cada etapa, leitura reaproveitada, tentativas de composição, módulos por tipo, módulos descartados por motivo e imagens mantidas. Continua sem texto da fonte nem do prompt.

## 20. Migração, rollout e reversão

1. Parar as instâncias em todas as máquinas, aplicar a 0077 e subir a versão nova. Não misturar versões: o worker antigo não entende a leitura guardada.
2. Para reverter, voltar o código e rodar o rollback, que apaga as três colunas. As experiências v2 ficam no banco, e o código antigo já as trata com aviso e Gerar de novo (SH-B-09).

## 21. Riscos técnicos

| Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|
| Composição rasa com sonnet no esforço Baixo | Média | Alto | exemplos avaliados antes de fechar; P-04; administrador muda em Configurações |
| Esquema grande recusado por uma das CLIs | Média | Alto | esquema por etapa, até 10 níveis; teste de tamanho e profundidade; o comando de exemplos exercita a CLI real cedo |
| Consumo e espera maiores | Alta | Médio | leitura reaproveitada, imagem mantida, no máximo duas composições |
| Trecho certo com interpretação errada | Média | Alto | natureza visível, painel de evidências, marca de força |
| Mapa ilegível com muitas ligações | Média | Médio | limites do apêndice, três arranjos, lista em tela estreita |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

- **Real:** conferências, conversão, Postgres de teste, pasta temporária com git, tRPC e telas.
- **Dublê:** CLIs do Claude e do Codex pela CLI falsa, que passa a responder conforme a etapa. Relógio e máquina injetados.
- **E2E:** a jornada do Skill Human e a página de exemplos em três tamanhos de tela. Os testes salvam as capturas usadas no relatório.
- **Exemplos como prova:** cada exemplo versionado passa de novo pelas conferências, contra a fonte gravada com ele.
- **Sem prova automática:** se a explicação é mais clara que o Markdown, se as interpretações e analogias estão certas e quanto da assinatura cada geração consome. Bons casos para o seu teste: `AGENTS.md` da raiz, `layered-backend` e `code-standards`.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | US-02 (1, 3), REQ-002, B-01, relações da seção 9 | pasta irmã incluída; regra da raiz perdida; relação duplicada | leitor + pasta git temporária | acima e abaixo; import de cada uma; `.claude/CLAUDE.md`; pasta irmã fora; limite; relações iguais às de hoje |
| V-02 | REQ-003–006, regras 7.2 e 7.3, B-06 | situação inventada; recomendação lida como obrigação sem aviso | conferência pública, sem dublê | severidade fora da evidência; "passou" por inferência; skill de revisão sem situação; força divergente; código ignorado; regra sem afirmação |
| V-03 | US-03 (3), REQ-010–014, REQ-035–036, B-04, B-05 | módulo solto aceito; mapa mutilado; número inventado | conferência pública, sem dublê | pergunta inexistente; interativo sem aprendizado; prioridade 1 sem módulo; número em formato brasileiro; código fora da fonte; simulação com nó inexistente |
| V-04 | REQ-050–052, regra 7.4, NFR-05 | fonte ou segredo no pedido de imagem; imagem refeita sem motivo | conferência + worker de imagem + Postgres; CLI falsa | 7 e 8 palavras iguais; caminho; segredo; mesma identidade mantida; cena mudada refaz; imagem antiga sem identidade |
| V-05 | US-01 (1), US-04 (1, 2), REQ-001, REQ-040–043, regra 7.5, B-02, B-03, NFR-02 | falha apaga a anterior; leitura refeita; terceira composição | serviço + worker + Postgres; CLI falsa | cada linha de 7.5; recusada e depois aceita; duas recusas; queda entre etapas; tentar de novo com fonte igual e com fonte nova |
| V-06 | US-04 (3), REQ-044, B-09 | experiência antiga some ou perde evidência | conversão pura; tRPC + Postgres | os seis blocos v1; resultado padrão; evidências iguais; linha v1 intacta depois de abrir; versão 3 |
| V-07 | REQ-020–023, REQ-015, B-10, US-01 (5) | ordem ou destaque ignorado; marcação executada | componentes com RTL | três arranjos; sem abertura; aprofundamento recolhido; só texto; `<script>` em rótulo e código |
| V-08 | US-01 (2–4), US-02 (2), REQ-024–029, NFR-01, NFR-04, NFR-06, B-07, B-08 | controle que não muda o desenho; resultado inventado; só por mouse | componentes com RTL | vizinhos do nó; cenário da jornada; duas opções somadas; destaque no mapa; o que mudou; caso não especificado; linhas nos dois lados; filtro; tudo por teclado, sem chamada de rede |
| V-09 | US-03 (1, 2), REQ-030–034, REQ-053, US-06 (1, 3) | inferência passa por fato; regra some em silêncio | telas com RTL, API simulada | painel com 3 afirmações; marca de hipótese; contagem de fora; descartes com motivo; analogia sem imagem |
| V-10 | US-05, REQ-060–064, regra 7.6 | perfil novo exige outro motor; exemplo passa por produto; exemplo inválido | registro + exemplos versionados; comando com CLI falsa | oito perfis; tipo sem fonte recusado; os nove exemplos passam nas conferências; identificação; 404 em produção; sem login |
| V-11 | G2, aceite "composições diferentes" | mesmo molde para todos | exemplos versionados | instrução, rule, spec e revisão com representações principais distintas; as duas skills com composições distintas |
| V-12 | Seções 14 e 20 | dado antigo perdido; esquema recusado | migration e rollback em Postgres; esquemas gerados | aplica com experiências v1; reverte com v2; profundidade, campos obrigatórios e tamanho do esquema |
| V-13 | US-01–03 ponta a ponta | partes não ligadas | UI + API + worker + banco; CLI falsa | gera, vê as duas etapas, muda uma condição, vê o mapa mudar, abre a evidência e vê a ilustração |
| V-14 | NFR-03, NFR-04, US-05 (1, 2) | rolagem horizontal; controle inacessível | navegador + exemplos versionados | quatro exemplos em 1440×900, 1366×768 e 390×844; tema claro e escuro; percurso por teclado; capturas |
| V-15 | NFR-04, DEC-05 | cor ilegível ou verde de publicação | tokens de `globals.css` | contraste de cada par nos dois temas; experiência sem token de publicação |

## 24. Definição de pronto

- V-01 a V-15 implementados e passando, com os testes da feature rodados por arquivo, conforme o `AGENTS.md`.
- `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros; `pnpm build`, porque há rotas novas.
- E2E de V-13 e V-14 depois de `pnpm --dir apps/web e2e:prepare`.
- Os nove exemplos gerados pelo motor real e versionados.
- `docs/specs/motor-de-compreensao/relatorio.md` com verificações executadas e resultados, capturas, cobertura real × prevista por tipo, disponibilidade de imagem, migração, decisões e limitações. Para instrução, rule, spec e revisão, compara Markdown, experiência anterior (quando houver) e nova: propósito, duas condições, uma consequência, onde está a evidência e atritos, sem percentual de ganho.
- `PRODUCT.md`, `DESIGN.md`, `MIGRATION.md` e o histórico da spec base atualizados, e esta spec corrigida no que mudou.

---

## Questões em aberto

Nenhuma.

## Sugestões fora do escopo

- **Ligar a aba Spec primeiro:** as specs já têm versões no banco, e o perfil ficará pronto aqui.
- **Agente próprio para a composição:** leitura num modelo barato e composição num mais forte reduziria o consumo. Vale decidir depois de ver os exemplos.
- **Cores de sintaxe no código:** melhoram a leitura, mas pedem uma dependência.
- **Completar `e2e-testing.md`:** a rule termina no item 4, no meio dos exemplos. Parece cortada.

## Histórico

- 2026-12-25 — Criação da spec. Decisões da pessoa solicitante: duas etapas de IA; instruções da raiz e das subpastas lidas juntas; família nova de cores só na experiência; exemplos gerados pelo motor real sobre documentos reais.
- 2026-12-25 — Implementação. Premissas aceitas de `_tasks.md`: (1) instruções com o caminho a partir da raiz; duas com o mesmo conjunto de arquivos dividem a experiência, e uma de subpasta sem outra de mesmo nome passa uma vez a "A fonte mudou", o que a §14 não previa; (2) leitura parcial aparece na lista como "Falhou", ou "Em geração" durante a nova tentativa; (3) a leitura guardada registra o agente, o modelo e o esforço que a fizeram; (4) pedido abandonado na composição também deixa a leitura parcial, e cancelar uma nova tentativa não a perde; (5) a origem do código é calculada ao abrir e vai na `view`, um acréscimo à §15; (6) a força "restrição" conta como obrigação na comparação de palavras; (7) módulos e seções além do limite saem, e os primeiros ficam; (8) o commit do exemplo é o `HEAD` na geração, o comando recusa documento com alteração não commitada e há no máximo três gerações por exemplo; (9) textos novos: "A explicação montada não passou na conferência.", "Na leitura da fonte:", "Ao montar a explicação:" e "Gerada em uma versão mais nova do Flow Dev".
- 2026-12-25 — Ajustes da implementação: a situação é reconhecida por palavra inteira, com plural e os termos em inglês `passed`, `failed` e `not run`.
- 2026-12-26 — Mais ilustrações, a pedido da pessoa solicitante: as experiências reais não tinham nenhuma. O limite passa de 2 para 4, a composição busca de 2 a 4 fora de documentos simples e a ilustração acompanha qualquer pergunta válida (§7.4).
- 2026-12-26 — Prévia de telas, a pedido da pessoa solicitante: a experiência da spec mostrava rótulos soltos e códigos de requisito. Entra a representação `screens` (telas desenhadas, navegação pelos botões e notas ligadas à fonte), que passa a ser o destaque da spec; o `storyboard` fica para percurso sem tela. A spec mostra as decisões pendentes num módulo próprio e a cobertura fechada no fim. Os módulos de leitura ganham largura máxima.
- 2026-12-26 — A geração das tarefas pede também a experiência de cada tarefa, sem esperar que alguém a abra; esses pedidos ficam no fim da fila da máquina. Substitui, para tarefas novas, o pedido só ao abrir do CA-07 da Issue #66.
